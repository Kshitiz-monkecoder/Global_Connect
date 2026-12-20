import { formatDate, formatMoney } from "@/lib/format";
import type { Currency } from "@/config/currency";

export const EMAIL_TEMPLATE_IDS = [
  "booking_received",
  "booking_confirmed",
  "booking_cancelled",
  "payment_recorded",
  "enquiry_received",
  "review_approved",
] as const;

export type EmailTemplateId = (typeof EMAIL_TEMPLATE_IDS)[number];

export const EMAIL_TEMPLATE_LABELS: Record<EmailTemplateId, string> = {
  booking_received: "Booking received",
  booking_confirmed: "Booking confirmed",
  booking_cancelled: "Booking cancelled",
  payment_recorded: "Payment recorded",
  enquiry_received: "Enquiry received (to admin)",
  review_approved: "Review approved",
};

export const EMAIL_TEMPLATE_DESCRIPTIONS: Record<EmailTemplateId, string> = {
  booking_received: "Sent to the client when a booking request is created.",
  booking_confirmed: "Sent to the client when a booking is confirmed.",
  booking_cancelled: "Sent to the client when a booking is cancelled.",
  payment_recorded: "Sent to the client when a payment is recorded.",
  enquiry_received: "Sent to the support inbox when a new enquiry arrives.",
  review_approved: "Sent to the client when their review is approved.",
};

export interface BookingEmailPayload {
  bookingRef: string;
  contactName: string;
  tripTitle: string;
  departureDate: string;
  adults: number;
  children: number;
  totalAmount: number;
  currency: Currency;
}

export interface PaymentEmailPayload {
  bookingRef: string;
  contactName: string;
  tripTitle: string;
  amount: number;
  currency: Currency;
  methodLabel: string;
}

export interface EnquiryEmailPayload {
  reference: string;
  name: string;
  email: string;
  phone: string;
  source: string;
  message: string;
}

export interface ReviewEmailPayload {
  contactName: string;
  tripTitle: string;
  rating: number;
  reviewTitle: string;
}

export type EmailTemplatePayload = (
  | BookingEmailPayload
  | PaymentEmailPayload
  | EnquiryEmailPayload
  | ReviewEmailPayload
) & { locale?: "en" | "ja" };

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (char) => {
    switch (char) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });
}

function brandedHtml(title: string, paragraphs: string[]): string {
  const body = paragraphs
    .filter(Boolean)
    .map(
      (line) =>
        `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#3f4a43;">${line}</p>`
    )
    .join("");
  return `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f8f6f1;font-family:Arial,Helvetica,sans-serif;color:#16241c;">
    <div style="max-width:600px;margin:0 auto;overflow:hidden;border-radius:16px;background:#ffffff;border:1px solid #e5e1d6;">
      <div style="background:#123322;padding:20px 28px;">
        <div style="font-size:18px;font-weight:700;letter-spacing:1px;color:#ffffff;">MGR GLOBAL CONNECT</div>
        <div style="margin-top:4px;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#f3c37a;">Explore Beyond Limits</div>
      </div>
      <div style="padding:28px;">
        <h1 style="margin:0 0 18px;font-size:22px;line-height:1.3;color:#16241c;">${escapeHtml(title)}</h1>
        ${body}
      </div>
      <div style="border-top:1px solid #e5e1d6;padding:16px 28px;font-size:12px;color:#5c685f;">
        MGR Global Connect &middot; Handpicked journeys across India and Japan
      </div>
    </div>
  </body>
</html>`;
}

function bookingLines(payload: BookingEmailPayload): string[] {
  const travellers = `${payload.adults} ${payload.adults === 1 ? "adult" : "adults"}${
    payload.children > 0
      ? `, ${payload.children} ${payload.children === 1 ? "child" : "children"}`
      : ""
  }`;
  return [
    `Reference: ${payload.bookingRef}`,
    `Trip: ${payload.tripTitle}`,
    `Departure: ${formatDate(payload.departureDate)}`,
    `Travellers: ${travellers}`,
    `Total: ${formatMoney(payload.totalAmount, payload.currency)}`,
  ];
}

function renderJapaneseEmail(
  template: string,
  payload: Record<string, unknown>
): RenderedEmail | null {
  if (template === "booking_received" || template === "booking_confirmed" || template === "booking_cancelled") {
    const data = payload as unknown as BookingEmailPayload;
    const lines = [
      `予約番号：${data.bookingRef}`,
      `ツアー：${data.tripTitle}`,
      `出発日：${formatDate(data.departureDate)}`,
      `人数：大人${data.adults}名${data.children > 0 ? `・子ども${data.children}名` : ""}`,
      `合計：${formatMoney(data.totalAmount, data.currency)}`,
    ];
    const copy =
      template === "booking_received"
        ? {
            subject: `予約リクエストを受け付けました — ${data.bookingRef}`,
            title: "予約リクエストを受け付けました",
            intro: "ご予約リクエストを受け付けました。内容は以下の通りです。",
            outro: "担当者が空席を確認し、追ってご連絡いたします。",
          }
        : template === "booking_confirmed"
          ? {
              subject: `予約が確定しました — ${data.bookingRef}`,
              title: "予約が確定しました",
              intro: "ご予約が確定しました。内容は以下の通りです。",
              outro: "出発前に最新のご案内をお送りいたします。",
            }
          : {
              subject: `予約がキャンセルされました — ${data.bookingRef}`,
              title: "予約がキャンセルされました",
              intro: "ご予約がキャンセルされました。内容は以下の通りです。",
              outro: "ご不明な点や再予約のご相談はお気軽にご連絡ください。",
            };
    return {
      subject: copy.subject,
      text: [
        `${data.contactName}様`,
        copy.intro,
        ...lines,
        copy.outro,
        "MGR Global Connect",
      ].join("\n"),
      html: brandedHtml(copy.title, [
        `${escapeHtml(data.contactName)}様`,
        copy.intro,
        ...lines.map(escapeHtml),
        copy.outro,
      ]),
    };
  }
  if (template === "payment_recorded") {
    const data = payload as unknown as PaymentEmailPayload;
    const lines = [
      `予約番号：${data.bookingRef}`,
      `ツアー：${data.tripTitle}`,
      `ご入金：${formatMoney(data.amount, data.currency)}（${data.methodLabel}）`,
    ];
    return {
      subject: `ご入金を記録しました — ${data.bookingRef}`,
      text: [`${data.contactName}様`, "ご入金を記録いたしました。", ...lines, "MGR Global Connect"].join("\n"),
      html: brandedHtml("ご入金を記録しました", [
        `${escapeHtml(data.contactName)}様`,
        "ご入金を記録いたしました。",
        ...lines.map(escapeHtml),
      ]),
    };
  }
  if (template === "enquiry_received") {
    const data = payload as unknown as EnquiryEmailPayload;
    const lines = [
      `お問い合わせ番号：${data.reference || "—"}`,
      `お名前：${data.name} <${data.email}>`,
      `電話番号：${data.phone || "—"}`,
      `種別：${data.source}`,
      `内容：${data.message}`,
    ];
    return {
      subject: `新しいお問い合わせ${data.reference ? ` ${data.reference}` : ""} — ${data.name}`,
      text: ["新しいお問い合わせが届きました：", ...lines, "管理画面からご確認ください。"].join("\n"),
      html: brandedHtml("新しいお問い合わせ", [
        "新しいお問い合わせが届きました：",
        ...lines.map(escapeHtml),
        "管理画面からご確認ください。",
      ]),
    };
  }
  if (template === "review_approved") {
    const data = payload as unknown as ReviewEmailPayload;
    const lines = [
      `ツアー：${data.tripTitle}`,
      `評価：${data.rating}/5`,
      data.reviewTitle ? `タイトル：${data.reviewTitle}` : "",
    ].filter(Boolean);
    return {
      subject: `レビューが公開されました — ${data.tripTitle}`,
      text: [`${data.contactName}様`, "レビューが公開されました。ご投稿ありがとうございます。", ...lines, "MGR Global Connect"].join("\n"),
      html: brandedHtml("レビューが公開されました", [
        `${escapeHtml(data.contactName)}様`,
        "レビューが公開されました。ご投稿ありがとうございます。",
        ...lines.map(escapeHtml),
      ]),
    };
  }
  return null;
}

export function renderEmailTemplate(
  template: string,
  rawPayload: unknown
): RenderedEmail | null {
  const payload = (rawPayload ?? {}) as Record<string, unknown>;
  if (payload.locale === "ja") return renderJapaneseEmail(template, payload);

  if (template === "booking_received") {
    const data = payload as unknown as BookingEmailPayload;
    const lines = bookingLines(data);
    return {
      subject: `Booking request received — ${data.bookingRef}`,
      text: [
        `Hi ${data.contactName},`,
        "We received your booking request. Here are the details:",
        ...lines,
        "Our team will review your request and confirm availability shortly.",
        "MGR Global Connect",
      ].join("\n"),
      html: brandedHtml(
        "Booking request received",
        [
          `Hi ${escapeHtml(data.contactName)},`,
          "We received your booking request. Here are the details:",
          ...lines.map(escapeHtml),
          "Our team will review your request and confirm availability shortly.",
        ]
      ),
    };
  }

  if (template === "booking_confirmed") {
    const data = payload as unknown as BookingEmailPayload;
    const lines = bookingLines(data);
    return {
      subject: `Booking confirmed — ${data.bookingRef}`,
      text: [
        `Hi ${data.contactName},`,
        "Good news — your booking is confirmed.",
        ...lines,
        "We'll be in touch with any final travel notes before departure.",
        "MGR Global Connect",
      ].join("\n"),
      html: brandedHtml(
        "Booking confirmed",
        [
          `Hi ${escapeHtml(data.contactName)},`,
          "Good news — your booking is confirmed.",
          ...lines.map(escapeHtml),
          "We'll be in touch with any final travel notes before departure.",
        ]
      ),
    };
  }

  if (template === "booking_cancelled") {
    const data = payload as unknown as BookingEmailPayload;
    const lines = bookingLines(data);
    return {
      subject: `Booking cancelled — ${data.bookingRef}`,
      text: [
        `Hi ${data.contactName},`,
        "Your booking has been cancelled.",
        ...lines,
        "If you have questions or want to rebook, reply to this email or contact our team.",
        "MGR Global Connect",
      ].join("\n"),
      html: brandedHtml(
        "Booking cancelled",
        [
          `Hi ${escapeHtml(data.contactName)},`,
          "Your booking has been cancelled.",
          ...lines.map(escapeHtml),
          "If you have questions or want to rebook, reply to this email or contact our team.",
        ]
      ),
    };
  }

  if (template === "payment_recorded") {
    const data = payload as unknown as PaymentEmailPayload;
    const lines = [
      `Booking reference: ${data.bookingRef}`,
      `Trip: ${data.tripTitle}`,
      `Payment: ${formatMoney(data.amount, data.currency)} (${data.methodLabel})`,
    ];
    return {
      subject: `Payment recorded — ${data.bookingRef}`,
      text: [
        `Hi ${data.contactName},`,
        "We have recorded your payment:",
        ...lines,
        "Thank you. Your booking page will show the updated balance.",
        "MGR Global Connect",
      ].join("\n"),
      html: brandedHtml(
        "Payment recorded",
        [
          `Hi ${escapeHtml(data.contactName)},`,
          "We have recorded your payment:",
          ...lines.map(escapeHtml),
          "Thank you. Your booking page will show the updated balance.",
        ]
      ),
    };
  }

  if (template === "enquiry_received") {
    const data = payload as unknown as EnquiryEmailPayload;
    const lines = [
      `Reference: ${data.reference || "—"}`,
      `From: ${data.name} <${data.email}>`,
      `Phone: ${data.phone || "—"}`,
      `Source: ${data.source}`,
      `Message: ${data.message}`,
    ];
    return {
      subject: `New enquiry${data.reference ? ` ${data.reference}` : ""} — ${data.name}`,
      text: ["A new enquiry arrived on the site:", ...lines, "Open the admin enquiries inbox to respond."].join("\n"),
      html: brandedHtml(
        "New enquiry received",
        [
          "A new enquiry arrived on the site:",
          ...lines.map(escapeHtml),
          "Open the admin enquiries inbox to respond.",
        ]
      ),
    };
  }

  if (template === "review_approved") {
    const data = payload as unknown as ReviewEmailPayload;
    const lines = [
      `Trip: ${data.tripTitle}`,
      `Rating: ${data.rating}/5`,
      data.reviewTitle ? `Review title: ${data.reviewTitle}` : "",
    ].filter(Boolean);
    return {
      subject: `Your review is live — ${data.tripTitle}`,
      text: [
        `Hi ${data.contactName},`,
        "Thanks for sharing your experience. Your review is now published on the trip page.",
        ...lines,
        "MGR Global Connect",
      ].join("\n"),
      html: brandedHtml(
        "Your review is live",
        [
          `Hi ${escapeHtml(data.contactName)},`,
          "Thanks for sharing your experience. Your review is now published on the trip page.",
          ...lines.map(escapeHtml),
        ]
      ),
    };
  }

  return null;
}
