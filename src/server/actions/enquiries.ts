"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { fail, parseInput, type ActionResult } from "@/lib/action";
import { getCurrentUser } from "@/lib/auth/guards";
import {
  enquirySchema,
  newsletterSchema,
} from "@/lib/enquiry/schemas";
import {
  submitEnquiry,
  subscribeNewsletter as subscribeNewsletterService,
} from "@/server/services/enquiries";
import { notifyEnquiryById } from "@/server/services/email-outbox";
import { getLocale } from "@/lib/i18n/server";

async function getClientIpHash(): Promise<string> {
  const store = await headers();
  const forwarded = store.get("x-forwarded-for");
  const rawIp =
    forwarded?.split(",")[0]?.trim() ||
    store.get("x-real-ip")?.trim() ||
    "unknown";
  const salt =
    process.env.FORM_RATE_LIMIT_SALT ??
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    "global-connect-local-form-salt";
  return createHash("sha256")
    .update(`${salt}:${rawIp.slice(0, 120)}`)
    .digest("hex");
}

export async function createEnquiry(
  rawInput: unknown
): Promise<ActionResult<{ ref: string; id: string }>> {
  const parsed = parseInput(enquirySchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  const ipHash = await getClientIpHash();

  let userId: string | null = null;
  try {
    const user = await getCurrentUser();
    userId = user?.id ?? null;
  } catch {
    userId = null;
  }

  const data = parsed.data;
  const base = {
    name: data.name,
    email: data.email,
    phone: data.phone,
    message: data.message,
    website: data.website,
    startedAt: data.startedAt,
    ipHash,
    userId,
  };

  const result =
    data.source === "CONTACT"
      ? await submitEnquiry({
          ...base,
          source: "CONTACT",
          topic: data.topic,
        })
      : data.source === "TRIP"
        ? await submitEnquiry({
            ...base,
            source: "TRIP",
            tripId: data.tripId,
          })
        : await submitEnquiry({
            ...base,
            source: "PLAN",
            country: data.country,
            month: data.month,
            tripLength: data.tripLength,
            currency: data.currency,
            budgetBand: data.budgetBand,
            travellers: data.travellers,
            interests: data.interests,
          });

  if (!result.ok) return result;

  revalidatePath("/admin/enquiries");
  const enquiryId = result.data.id;
  const locale = await getLocale();
  after(async () => {
    await notifyEnquiryById(enquiryId, locale);
  });
  return result;
}

export async function subscribeNewsletter(
  rawInput: unknown
): Promise<ActionResult<{ alreadySubscribed: boolean; email: string }>> {
  const parsed = parseInput(newsletterSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  const ipHash = await getClientIpHash();
  return subscribeNewsletterService({
    email: parsed.data.email,
    website: parsed.data.website,
    startedAt: parsed.data.startedAt,
    ipHash,
  });
}
