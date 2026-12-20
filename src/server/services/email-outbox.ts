import "server-only";
import { isDatabaseConfigured } from "@/lib/env";
import { getPrisma } from "@/lib/prisma";
import {
  renderEmailTemplate,
  type EmailTemplateId,
  type EmailTemplatePayload,
} from "@/lib/email/templates";
import { getSiteSettings } from "@/server/queries/site-settings";
import type { Currency } from "@/config/currency";
import type { EmailOutboxRow, EmailOutboxStatus } from "@/types/email";

interface RawOutboxRow {
  id: string;
  to: string;
  template: string;
  payload: unknown;
  status: string;
  attempts: number;
  lastError: string | null;
  createdAt: Date;
  updatedAt: Date;
}

function parsePayload(value: unknown): unknown {
  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      return {};
    }
  }
  return value ?? {};
}

function mapRow(row: RawOutboxRow): EmailOutboxRow {
  return {
    id: row.id,
    to: row.to,
    template: row.template,
    payload: parsePayload(row.payload),
    status:
      row.status === "SENT" || row.status === "FAILED" ? row.status : "PENDING",
    attempts: Number(row.attempts) || 0,
    lastError: row.lastError ?? null,
    createdAt:
      row.createdAt instanceof Date
        ? row.createdAt.toISOString()
        : String(row.createdAt),
    updatedAt:
      row.updatedAt instanceof Date
        ? row.updatedAt.toISOString()
        : String(row.updatedAt),
  };
}

export async function listEmailOutboxRows(
  limit = 50
): Promise<EmailOutboxRow[]> {
  if (!isDatabaseConfigured()) return [];
  try {
    const rows = await getPrisma().$queryRaw<RawOutboxRow[]>`
      select
        id::text as id,
        "to",
        template,
        payload,
        status,
        attempts,
        last_error as "lastError",
        created_at as "createdAt",
        updated_at as "updatedAt"
      from public.email_outbox
      order by created_at desc
      limit ${Math.min(200, Math.max(1, limit))}
    `;
    return rows.map(mapRow);
  } catch {
    return [];
  }
}

async function getOutboxRowById(id: string): Promise<EmailOutboxRow | null> {
  if (!isDatabaseConfigured()) return null;
  try {
    const rows = await getPrisma().$queryRaw<RawOutboxRow[]>`
      select
        id::text as id,
        "to",
        template,
        payload,
        status,
        attempts,
        last_error as "lastError",
        created_at as "createdAt",
        updated_at as "updatedAt"
      from public.email_outbox
      where id = cast(${id} as uuid)
      limit 1
    `;
    return rows[0] ? mapRow(rows[0]) : null;
  } catch {
    return null;
  }
}

async function updateOutboxStatus(
  id: string,
  status: EmailOutboxStatus,
  lastError: string | null
): Promise<void> {
  if (!isDatabaseConfigured()) return;
  try {
    await getPrisma().$executeRaw`
      update public.email_outbox
      set status = ${status},
          attempts = attempts + 1,
          last_error = ${lastError},
          updated_at = now()
      where id = cast(${id} as uuid)
    `;
  } catch {
    // The outbox row remains retryable if the status write fails.
  }
}

async function insertOutboxRow(
  to: string,
  template: EmailTemplateId,
  payload: EmailTemplatePayload
): Promise<string | null> {
  try {
    const rows = await getPrisma().$queryRaw<{ id: string }[]>`
      insert into public.email_outbox ("to", template, payload, status)
      values (
        ${to},
        ${template},
        cast(${JSON.stringify(payload)} as jsonb),
        'PENDING'
      )
      returning id::text as id
    `;
    return rows[0]?.id ?? null;
  } catch {
    return null;
  }
}

export async function deliverOutboxRow(id: string): Promise<void> {
  const row = await getOutboxRowById(id);
  if (!row || row.status === "SENT") return;

  const rendered = renderEmailTemplate(row.template, row.payload);
  if (!rendered) {
    await updateOutboxStatus(id, "FAILED", `Unknown email template: ${row.template}`);
    return;
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();
  if (!apiKey || !from) {
    await updateOutboxStatus(
      id,
      "FAILED",
      "Email provider is not configured (set RESEND_API_KEY and EMAIL_FROM)."
    );
    return;
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [row.to],
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      await updateOutboxStatus(
        id,
        "FAILED",
        `Resend ${response.status}: ${body.slice(0, 400) || "request failed"}`
      );
      return;
    }

    await updateOutboxStatus(id, "SENT", null);
  } catch (error) {
    await updateOutboxStatus(
      id,
      "FAILED",
      error instanceof Error
        ? error.message.slice(0, 500)
        : "Email delivery failed"
    );
  }
}

export async function sendEmailNotification(
  template: EmailTemplateId,
  to: string,
  payload: EmailTemplatePayload,
  locale: "en" | "ja" = "en"
): Promise<string | null> {
  if (!isDatabaseConfigured()) return null;
  const recipient = to.trim();
  if (!recipient || !recipient.includes("@")) return null;

  try {
    const settings = await getSiteSettings();
    if (!settings.emailTemplates[template]) return null;
    const id = await insertOutboxRow(recipient, template, {
      ...payload,
      locale,
    });
    if (!id) return null;
    await deliverOutboxRow(id);
    return id;
  } catch {
    return null;
  }
}

export async function resendFailedOutboxRow(id: string): Promise<boolean> {
  if (!isDatabaseConfigured()) return false;
  try {
    const prisma = getPrisma();
    const rows = await prisma.$queryRaw<{ id: string }[]>`
      update public.email_outbox
      set status = 'PENDING', last_error = null, updated_at = now()
      where id = cast(${id} as uuid) and status = 'FAILED'
      returning id::text as id
    `;
    return rows.length > 0;
  } catch {
    return false;
  }
}

function bookingTemplateForStatus(
  status: string
): "booking_received" | "booking_confirmed" | "booking_cancelled" | null {
  if (status === "PENDING") return "booking_received";
  if (status === "CONFIRMED") return "booking_confirmed";
  if (status === "CANCELLED") return "booking_cancelled";
  return null;
}

type BookingNotificationRow = {
  ref: string;
  contactName: string;
  contactEmail: string;
  adults: number;
  children: number;
  totalAmount: number;
  currency: Currency;
  status: string;
  trip: { title: string };
  departure: { startDate: Date };
};

async function dispatchBookingEmail(
  booking: BookingNotificationRow,
  template?: "booking_received" | "booking_confirmed" | "booking_cancelled",
  locale: "en" | "ja" = "en"
): Promise<void> {
  const chosen = template ?? bookingTemplateForStatus(booking.status);
  if (!chosen) return;
  await sendEmailNotification(
    chosen,
    booking.contactEmail,
    {
      bookingRef: booking.ref,
      contactName: booking.contactName,
      tripTitle: booking.trip.title,
      departureDate: booking.departure.startDate.toISOString(),
      adults: booking.adults,
      children: booking.children,
      totalAmount: booking.totalAmount,
      currency: booking.currency,
    },
    locale
  );
}

export async function notifyBookingByRef(
  ref: string,
  template?: "booking_received" | "booking_confirmed" | "booking_cancelled",
  locale: "en" | "ja" = "en"
): Promise<void> {
  if (!isDatabaseConfigured()) return;
  try {
    const booking = await getPrisma().booking.findUnique({
      where: { ref },
      select: {
        ref: true,
        contactName: true,
        contactEmail: true,
        adults: true,
        children: true,
        totalAmount: true,
        currency: true,
        status: true,
        trip: { select: { title: true } },
        departure: { select: { startDate: true } },
      },
    });
    if (booking) await dispatchBookingEmail(booking, template, locale);
  } catch {
    // Email failures are captured in the outbox / never block mutations.
  }
}

export async function notifyBookingById(
  id: string,
  template?: "booking_received" | "booking_confirmed" | "booking_cancelled"
): Promise<void> {
  if (!isDatabaseConfigured()) return;
  try {
    const booking = await getPrisma().booking.findUnique({
      where: { id },
      select: {
        ref: true,
        contactName: true,
        contactEmail: true,
        adults: true,
        children: true,
        totalAmount: true,
        currency: true,
        status: true,
        trip: { select: { title: true } },
        departure: { select: { startDate: true } },
      },
    });
    if (booking) await dispatchBookingEmail(booking, template);
  } catch {
    // Email failures are captured in the outbox / never block mutations.
  }
}

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  CASH: "Cash",
  UPI: "UPI",
  BANK_TRANSFER: "Bank transfer",
  CARD: "Card",
  OTHER: "Other",
};

export async function notifyPaymentById(paymentId: string): Promise<void> {
  if (!isDatabaseConfigured()) return;
  try {
    const payment = await getPrisma().payment.findUnique({
      where: { id: paymentId },
      select: {
        kind: true,
        amount: true,
        currency: true,
        method: true,
        booking: {
          select: {
            ref: true,
            contactName: true,
            contactEmail: true,
            trip: { select: { title: true } },
          },
        },
      },
    });
    if (!payment || payment.kind !== "PAYMENT") return;
    await sendEmailNotification("payment_recorded", payment.booking.contactEmail, {
      bookingRef: payment.booking.ref,
      contactName: payment.booking.contactName,
      tripTitle: payment.booking.trip.title,
      amount: payment.amount,
      currency: payment.currency,
      methodLabel: PAYMENT_METHOD_LABELS[payment.method] ?? payment.method,
    });
  } catch {
    // Never block the payment mutation.
  }
}

export async function notifyEnquiryById(
  enquiryId: string,
  locale: "en" | "ja" = "en"
): Promise<void> {
  if (!isDatabaseConfigured()) return;
  try {
    const [enquiry, settings] = await Promise.all([
      getPrisma().enquiry.findUnique({
        where: { id: enquiryId },
        select: {
          ref: true,
          name: true,
          email: true,
          phone: true,
          message: true,
          source: true,
        },
      }),
      getSiteSettings(),
    ]);
    if (!enquiry) return;
    const recipient =
      settings.contact.supportEmail || settings.contact.email || "";
    if (!recipient) return;
    await sendEmailNotification(
      "enquiry_received",
      recipient,
      {
        reference: enquiry.ref ?? "",
        name: enquiry.name,
        email: enquiry.email,
        phone: enquiry.phone ?? "",
        source: enquiry.source,
        message: enquiry.message,
      },
      locale
    );
  } catch {
    // Never block the enquiry response.
  }
}

export async function notifyReviewApprovedById(reviewId: string): Promise<void> {
  if (!isDatabaseConfigured()) return;
  try {
    const review = await getPrisma().review.findUnique({
      where: { id: reviewId },
      select: {
        rating: true,
        title: true,
        trip: { select: { title: true } },
        user: { select: { email: true, fullName: true } },
      },
    });
    if (!review?.user.email) return;
    await sendEmailNotification("review_approved", review.user.email, {
      contactName: review.user.fullName ?? "Traveller",
      tripTitle: review.trip.title,
      rating: review.rating,
      reviewTitle: review.title ?? "",
    });
  } catch {
    // Never block review moderation.
  }
}
