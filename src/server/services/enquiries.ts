import { randomInt } from "node:crypto";
import { Prisma } from "@prisma/client";
import { fail, ok, type ActionResult } from "@/lib/action";
import { normalizePhone } from "@/lib/booking/phone";
import { isDatabaseConfigured } from "@/lib/env";
import { messages } from "@/lib/messages";
import { getPrisma } from "@/lib/prisma";

export const FORM_MIN_FILL_MS = 3000;
export const FORM_RATE_LIMIT = 5;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isSpamSubmission(input: {
  website?: string | null;
  startedAt: number;
  now?: number;
}): boolean {
  if ((input.website ?? "").trim().length > 0) return true;
  if (!Number.isFinite(input.startedAt)) return true;
  const elapsed = (input.now ?? Date.now()) - input.startedAt;
  return elapsed < FORM_MIN_FILL_MS;
}

export type EnquirySource = "CONTACT" | "TRIP" | "PLAN";

interface EnquiryBaseInput {
  name: string;
  email: string;
  phone?: string;
  message: string;
  website?: string;
  startedAt: number;
  ipHash: string;
  userId?: string | null;
}

export type SubmitEnquiryInput =
  | (EnquiryBaseInput & { source: "CONTACT"; topic: string })
  | (EnquiryBaseInput & { source: "TRIP"; tripId: string })
  | (EnquiryBaseInput & {
      source: "PLAN";
      country: string;
      month?: string;
      tripLength: string;
      currency: "INR" | "JPY";
      budgetBand: string;
      travellers: number;
      interests: string[];
    });

function generateEnquiryRef(): string {
  return `ENQ-${randomInt(100000, 1000000)}`;
}

export async function submitEnquiry(
  input: SubmitEnquiryInput
): Promise<ActionResult<{ ref: string; id: string }>> {
  if (!isDatabaseConfigured()) return fail(messages.enquiry.failure());

  if (
    isSpamSubmission({
      website: input.website,
      startedAt: input.startedAt,
    })
  ) {
    return fail(messages.enquiry.spamFailure());
  }

  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const message = input.message.trim();
  if (name.length < 2 || email.length < 3 || message.length < 10) {
    return fail(messages.booking.checkForm());
  }

  let phone: string | null = null;
  if (input.phone && input.phone.trim().length > 0) {
    const normalized = normalizePhone(input.phone);
    if (!normalized.ok) {
      return fail(messages.booking.phoneInvalid(), {
        phone: messages.booking.phoneInvalid(),
      });
    }
    phone = normalized.phone;
  }

  try {
    const prisma = getPrisma();

    let tripId: string | null = null;
    if (input.source === "TRIP") {
      if (!UUID_REGEX.test(input.tripId)) {
        return fail(messages.enquiry.tripUnavailable(), {
          tripId: messages.enquiry.tripUnavailable(),
        });
      }
      const trip = await prisma.trip.findFirst({
        where: {
          id: input.tripId,
          status: "PUBLISHED",
          country: { isActive: true },
        },
        select: { id: true },
      });
      if (!trip) {
        return fail(messages.enquiry.tripUnavailable(), {
          tripId: messages.enquiry.tripUnavailable(),
        });
      }
      tripId = trip.id;
    }

    let storedMessage = message;
    if (input.source === "CONTACT") {
      storedMessage = `Topic: ${input.topic.trim()}\n\n${message}`;
    } else if (input.source === "PLAN") {
      storedMessage = [
        `Country: ${input.country}`,
        `Approximate month: ${input.month?.trim() || "Flexible"}`,
        `Trip length: ${input.tripLength}`,
        `Budget: ${input.budgetBand} (${input.currency})`,
        `Travellers: ${input.travellers}`,
        `Interests: ${
          input.interests.length > 0 ? input.interests.join(", ") : "None"
        }`,
        "",
        message,
      ].join("\n");
    }

    const rateRows = await prisma.$queryRaw<Array<{ count: number }>>`
      select count(*)::int as count
      from public.enquiries
      where created_at >= now() - interval '1 hour'
        and (
          lower(email) = ${email}
          or (${input.ipHash} <> '' and ip_hash = ${input.ipHash})
        )
    `;
    if ((rateRows[0]?.count ?? 0) >= FORM_RATE_LIMIT) {
      return fail(messages.enquiry.spamFailure());
    }

    let userId: string | null = null;
    if (input.userId && UUID_REGEX.test(input.userId)) {
      const profile = await prisma.profile.findUnique({
        where: { id: input.userId },
        select: { id: true },
      });
      if (profile) userId = profile.id;
    }

    const created = await prisma.enquiry.create({
      data: {
        name,
        email,
        phone,
        message: storedMessage,
        tripId,
        userId,
        source: input.source,
        status: "NEW",
      },
      select: { id: true },
    });

    let ref = "";
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const candidate = generateEnquiryRef();
      try {
        await prisma.$executeRaw`
          update public.enquiries
          set ref = ${candidate}, ip_hash = ${input.ipHash}
          where id = ${created.id}::uuid
        `;
        ref = candidate;
        break;
      } catch {
        if (attempt === 4) {
          const fallback = `ENQ-${created.id
            .replace(/-/g, "")
            .slice(0, 8)
            .toUpperCase()}`;
          try {
            await prisma.$executeRaw`
              update public.enquiries
              set ref = ${fallback}, ip_hash = ${input.ipHash}
              where id = ${created.id}::uuid
            `;
            ref = fallback;
          } catch {
            ref = "";
          }
        }
      }
    }

    if (!ref) return fail(messages.enquiry.failure());
    return ok({ ref, id: created.id });
  } catch {
    return fail(messages.enquiry.failure());
  }
}

export interface SubscribeNewsletterInput {
  email: string;
  website?: string;
  startedAt: number;
  ipHash: string;
}

export async function subscribeNewsletter(
  input: SubscribeNewsletterInput
): Promise<ActionResult<{ alreadySubscribed: boolean; email: string }>> {
  if (!isDatabaseConfigured()) return fail(messages.newsletter.failure());

  if (
    isSpamSubmission({
      website: input.website,
      startedAt: input.startedAt,
    })
  ) {
    return fail(messages.enquiry.spamFailure());
  }

  const email = input.email.trim().toLowerCase();
  if (!email) return fail(messages.newsletter.failure());

  try {
    const prisma = getPrisma();

    if (input.ipHash) {
      const rateRows = await prisma.$queryRaw<Array<{ count: number }>>`
        select count(*)::int as count
        from public.newsletter_subscribers
        where created_at >= now() - interval '1 hour'
          and ip_hash = ${input.ipHash}
      `;
      if ((rateRows[0]?.count ?? 0) >= FORM_RATE_LIMIT) {
        return fail(messages.newsletter.rateLimited());
      }
    }

    const existing = await prisma.newsletterSubscriber.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existing) {
      return ok({ alreadySubscribed: true, email });
    }

    try {
      await prisma.newsletterSubscriber.create({ data: { email } });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        return ok({ alreadySubscribed: true, email });
      }
      throw error;
    }

    try {
      await prisma.$executeRaw`
        update public.newsletter_subscribers
        set ip_hash = ${input.ipHash}
        where email = ${email}
      `;
    } catch {
      // Migration should provide ip_hash; the subscriber row still exists.
    }

    return ok({ alreadySubscribed: false, email });
  } catch {
    return fail(messages.newsletter.failure());
  }
}
