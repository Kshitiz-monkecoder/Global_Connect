"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, ok, parseInput, type ActionResult } from "@/lib/action";
import { assertAdmin } from "@/lib/auth/guards";
import { messages } from "@/lib/messages";
import { getPrisma } from "@/lib/prisma";
import {
  revalidateCatalog,
  revalidateSiteSettings,
} from "@/server/queries/cache-tags";
import { writeAudit } from "@/server/audit";

const imagePath = z
  .string()
  .trim()
  .min(1, "Add an image")
  .max(500)
  .refine(
    (value) => value.startsWith("/") || /^https?:\/\//i.test(value),
    "Enter a valid image path or URL"
  );

const optionalDateTime = z.preprocess(
  (value) => (value === "" || value === null || value === undefined ? null : value),
  z
    .string()
    .refine((value) => !Number.isNaN(Date.parse(value)), "Enter a valid date")
    .nullable()
);

const optionalLink = z
  .string()
  .trim()
  .max(500)
  .refine(
    (value) =>
      value === "" ||
      value.startsWith("/") ||
      /^https?:\/\//i.test(value) ||
      /^mailto:/i.test(value),
    "Enter a valid link"
  )
  .default("");

function revalidateSite(): void {
  revalidatePath("/", "layout");
  revalidateSiteSettings();
  revalidateCatalog();
}

async function upsertSetting(
  tx: Prisma.TransactionClient,
  key: string,
  value: Prisma.InputJsonValue,
  actorId: string
) {
  await tx.siteSetting.upsert({
    where: { key },
    update: { value, updatedById: actorId },
    create: { key, value, updatedById: actorId },
  });
}

const homepageSchema = z.object({
  eyebrow: z.string().trim().min(1).max(80),
  headlineLines: z.array(z.string().trim().min(1).max(80)).min(1).max(3),
  scriptWord: z.string().trim().min(1).max(40),
  subtitle: z.string().trim().min(1).max(240),
  image: imagePath,
  trustBar: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(80),
        description: z.string().trim().min(1).max(200),
        icon: z.string().trim().min(1).max(40),
      })
    )
    .max(6),
  stats: z.object({
    travelers: z.string().trim().max(40).default(""),
    topRated: z.string().trim().max(40).default(""),
  }),
});

export async function updateHomepageContent(
  rawInput: unknown
): Promise<ActionResult<{ saved: true }>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);
  const parsed = parseInput(homepageSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
  const data = parsed.data;

  await getPrisma().$transaction(async (tx) => {
    await upsertSetting(
      tx,
      "hero",
      {
        eyebrow: data.eyebrow,
        headlineLines: data.headlineLines,
        scriptWord: data.scriptWord,
        subtitle: data.subtitle,
        image: data.image,
      },
      guard.data.id
    );
    await upsertSetting(
      tx,
      "trustBar",
      data.trustBar.map((point, index) => ({
        id: `point-${index + 1}`,
        ...point,
      })),
      guard.data.id
    );
    await upsertSetting(
      tx,
      "stats",
      {
        ...(data.stats.travelers ? { travelers: data.stats.travelers } : {}),
        ...(data.stats.topRated ? { topRated: data.stats.topRated } : {}),
      },
      guard.data.id
    );
    await writeAudit(
      {
        actorId: guard.data.id,
        action: "content.homepage",
        entity: "site_setting",
        entityId: "hero",
        meta: { keys: ["hero", "trustBar", "stats"] },
      },
      tx
    );
  });
  revalidateSite();
  return ok({ saved: true });
}

const contactSchema = z.object({
  name: z.string().trim().min(1).max(100),
  tagline: z.string().trim().max(160).default(""),
  phone: z.string().trim().max(40).default(""),
  whatsapp: z.string().trim().max(40).default(""),
  email: z.string().trim().max(160).default(""),
  supportEmail: z.string().trim().max(160).default(""),
  address: z.string().trim().max(400).default(""),
  hours: z.string().trim().max(160).default(""),
  social: z
    .array(
      z.object({
        icon: z.enum(["Instagram", "Facebook", "Youtube", "Twitter", "Linkedin"]),
        href: z.string().trim().max(300),
        color: z.string().trim().max(20).default("#0A66C2"),
      })
    )
    .max(10),
});

export async function updateContactContent(
  rawInput: unknown
): Promise<ActionResult<{ saved: true }>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);
  const parsed = parseInput(contactSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
  const data = parsed.data;

  await getPrisma().$transaction(async (tx) => {
    await upsertSetting(tx, "contact", data, guard.data.id);
    const links = data.social
      .filter((link) => link.href.trim() && link.href.trim() !== "#")
      .map((link) => ({
        id: link.icon.toLowerCase(),
        icon: link.icon,
        href: link.href.trim(),
        color: link.color || "#0A66C2",
      }));
    await upsertSetting(tx, "social", links, guard.data.id);
    await writeAudit(
      {
        actorId: guard.data.id,
        action: "content.contact",
        entity: "site_setting",
        entityId: "contact",
        meta: { keys: ["contact", "social"], phone: data.phone },
      },
      tx
    );
  });
  revalidateSite();
  return ok({ saved: true });
}

const announcementSchema = z.object({
  text: z.string().trim().max(300).default(""),
  link: optionalLink,
  tone: z.enum(["info", "success", "warning"]),
  active: z.boolean(),
  expiresAt: optionalDateTime,
});

export async function updateAnnouncement(
  rawInput: unknown
): Promise<ActionResult<{ saved: true }>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);
  const parsed = parseInput(announcementSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  await getPrisma().$transaction(async (tx) => {
    await upsertSetting(tx, "announcement", parsed.data, guard.data.id);
    await writeAudit(
      {
        actorId: guard.data.id,
        action: "content.announcement",
        entity: "site_setting",
        entityId: "announcement",
        meta: { active: parsed.data.active },
      },
      tx
    );
  });
  revalidateSite();
  return ok({ saved: true });
}

const currencySchema = z.object({
  jpyPerInr: z.coerce
    .number({ message: "Enter a valid exchange rate" })
    .min(0.01, "Rate must be greater than 0")
    .max(1000, "Rate is too large"),
  defaultCurrency: z.enum(["INR", "JPY"]),
  showSwitcher: z.boolean(),
});

export async function updateCurrencySettings(
  rawInput: unknown
): Promise<ActionResult<{ saved: true }>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);
  const parsed = parseInput(currencySchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
  const data = parsed.data;

  await getPrisma().$transaction(async (tx) => {
    await upsertSetting(
      tx,
      "fx",
      { jpyPerInr: data.jpyPerInr, updatedAt: new Date().toISOString() },
      guard.data.id
    );
    await upsertSetting(
      tx,
      "currency",
      {
        defaultCurrency: data.defaultCurrency,
        showSwitcher: data.showSwitcher,
      },
      guard.data.id
    );
    await writeAudit(
      {
        actorId: guard.data.id,
        action: "content.currency",
        entity: "site_setting",
        entityId: "fx",
        meta: { jpyPerInr: data.jpyPerInr, defaultCurrency: data.defaultCurrency },
      },
      tx
    );
  });
  revalidateSite();
  return ok({ saved: true });
}

const paymentInstructionsSchema = z.object({
  INR: z.string().trim().max(4000).default(""),
  JPY: z.string().trim().max(4000).default(""),
});

export async function updatePaymentInstructions(
  rawInput: unknown
): Promise<ActionResult<{ saved: true }>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);
  const parsed = parseInput(paymentInstructionsSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  await getPrisma().$transaction(async (tx) => {
    await upsertSetting(
      tx,
      "payment_instructions",
      parsed.data,
      guard.data.id
    );
    await writeAudit(
      {
        actorId: guard.data.id,
        action: "content.payment_instructions",
        entity: "site_setting",
        entityId: "payment_instructions",
        meta: {},
      },
      tx
    );
  });
  revalidateSite();
  return ok({ saved: true });
}

const legalContentSchema = z.object({
  about: z.string().trim().max(30000).default(""),
  terms: z.string().trim().max(30000).default(""),
  privacy: z.string().trim().max(30000).default(""),
  cancellation: z.string().trim().max(30000).default(""),
});

const legalSchema = legalContentSchema.extend({
  ja: legalContentSchema.optional(),
});

export async function updateLegalPages(
  rawInput: unknown
): Promise<ActionResult<{ saved: true }>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);
  const parsed = parseInput(legalSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
  const { ja, ...english } = parsed.data;

  await getPrisma().$transaction(async (tx) => {
    await upsertSetting(tx, "legal", english, guard.data.id);
    if (ja) {
      await upsertSetting(tx, "legal_ja", ja, guard.data.id);
    }
    await writeAudit(
      {
        actorId: guard.data.id,
        action: "content.legal",
        entity: "site_setting",
        entityId: "legal",
        meta: {},
      },
      tx
    );
  });
  revalidateSite();
  return ok({ saved: true });
}

const emailTemplatesSchema = z.object({
  booking_received: z.boolean(),
  booking_confirmed: z.boolean(),
  booking_cancelled: z.boolean(),
  payment_recorded: z.boolean(),
  enquiry_received: z.boolean(),
  review_approved: z.boolean(),
});

export async function updateEmailTemplates(
  rawInput: unknown
): Promise<ActionResult<{ saved: true }>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);
  const parsed = parseInput(emailTemplatesSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  await getPrisma().$transaction(async (tx) => {
    await upsertSetting(tx, "email_templates", parsed.data, guard.data.id);
    await writeAudit(
      {
        actorId: guard.data.id,
        action: "content.email_templates",
        entity: "site_setting",
        entityId: "email_templates",
        meta: parsed.data,
      },
      tx
    );
  });
  revalidateSite();
  return ok({ saved: true });
}

const optionalUuid = z.preprocess(
  (value) => (value === "" || value === null || value === undefined ? null : value),
  z.string().uuid().nullable()
);

const optionalPrice = z.preprocess(
  (value) => {
    if (value === "" || value === null || value === undefined) return null;
    if (typeof value === "string") return Number(value);
    return value;
  },
  z
    .number()
    .int("Enter a whole number")
    .min(0, "Price cannot be negative")
    .max(500_000_000)
    .nullable()
);

const offerSchema = z.object({
  id: z.string().uuid().optional(),
  kind: z.enum(["OFFER", "DEAL"]),
  title: z.string().trim().min(1, "Add a title").max(160),
  subtitle: z.string().trim().max(240).default(""),
  image: imagePath,
  tripId: optionalUuid,
  priceInr: optionalPrice,
  priceJpy: optionalPrice,
  badge: z.string().trim().max(80).default(""),
  startsAt: optionalDateTime,
  endsAt: optionalDateTime,
  isActive: z.boolean(),
  sortOrder: z.coerce.number().int().min(0).max(9999),
});

export async function saveOffer(
  rawInput: unknown
): Promise<ActionResult<{ id: string }>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);
  const parsed = parseInput(offerSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
  const data = parsed.data;

  try {
    const id = await getPrisma().$transaction(async (tx) => {
      if (data.tripId) {
        const trip = await tx.trip.findUnique({
          where: { id: data.tripId },
          select: { id: true },
        });
        if (!trip) throw new Error("Trip not found");
      }
      const values = {
        kind: data.kind,
        title: data.title,
        subtitle: data.subtitle || null,
        image: data.image,
        tripId: data.tripId,
        priceInr: data.tripId ? null : data.priceInr,
        priceJpy: data.tripId ? null : data.priceJpy,
        badge: data.badge || null,
        startsAt: data.startsAt ? new Date(data.startsAt) : null,
        endsAt: data.endsAt ? new Date(data.endsAt) : null,
        isActive: data.isActive,
        sortOrder: data.sortOrder,
      };
      const saved = data.id
        ? await tx.offer.update({
            where: { id: data.id },
            data: values,
            select: { id: true },
          })
        : await tx.offer.create({ data: values, select: { id: true } });
      await writeAudit(
        {
          actorId: guard.data.id,
          action: data.id ? "offer.update" : "offer.create",
          entity: "offer",
          entityId: saved.id,
          meta: { kind: data.kind, title: data.title },
        },
        tx
      );
      return saved.id;
    });
    revalidateSite();
    return ok({ id });
  } catch {
    return fail(messages.common.genericFailure());
  }
}

export async function deleteOffer(
  rawId: unknown
): Promise<ActionResult<{ id: string }>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);
  const parsed = parseInput(z.string().uuid(), rawId);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
  try {
    await getPrisma().$transaction(async (tx) => {
      await tx.offer.delete({ where: { id: parsed.data } });
      await writeAudit(
        {
          actorId: guard.data.id,
          action: "offer.delete",
          entity: "offer",
          entityId: parsed.data,
          meta: {},
        },
        tx
      );
    });
    revalidateSite();
    return ok({ id: parsed.data });
  } catch {
    return fail(messages.common.genericFailure());
  }
}

export async function moveOffer(
  rawInput: unknown
): Promise<ActionResult<{ saved: true }>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);
  const parsed = parseInput(
    z.object({ id: z.string().uuid(), direction: z.enum(["up", "down"]) }),
    rawInput
  );
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  await getPrisma().$transaction(async (tx) => {
    const rows = await tx.offer.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: { id: true },
    });
    const index = rows.findIndex((row) => row.id === parsed.data.id);
    const swapWith = parsed.data.direction === "up" ? index - 1 : index + 1;
    if (index < 0 || swapWith < 0 || swapWith >= rows.length) return;
    const order = rows.map((row) => row.id);
    [order[index], order[swapWith]] = [order[swapWith], order[index]];
    for (let position = 0; position < order.length; position += 1) {
      await tx.offer.update({
        where: { id: order[position] },
        data: { sortOrder: position },
      });
    }
    await writeAudit(
      {
        actorId: guard.data.id,
        action: "offer.reorder",
        entity: "offer",
        entityId: parsed.data.id,
        meta: { direction: parsed.data.direction },
      },
      tx
    );
  });
  revalidateSite();
  return ok({ saved: true });
}

const faqSchema = z.object({
  id: z.string().uuid().optional(),
  question: z.string().trim().min(1, "Add a question").max(300),
  answer: z.string().trim().min(1, "Add an answer").max(3000),
  sortOrder: z.coerce.number().int().min(0).max(9999),
  isActive: z.boolean(),
});

export async function saveFaq(
  rawInput: unknown
): Promise<ActionResult<{ id: string }>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);
  const parsed = parseInput(faqSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
  const data = parsed.data;
  try {
    const id = await getPrisma().$transaction(async (tx) => {
      const saved = data.id
        ? await tx.faq.update({
            where: { id: data.id },
            data: {
              question: data.question,
              answer: data.answer,
              sortOrder: data.sortOrder,
              isActive: data.isActive,
            },
            select: { id: true },
          })
        : await tx.faq.create({
            data: {
              question: data.question,
              answer: data.answer,
              sortOrder: data.sortOrder,
              isActive: data.isActive,
            },
            select: { id: true },
          });
      await writeAudit(
        {
          actorId: guard.data.id,
          action: data.id ? "faq.update" : "faq.create",
          entity: "faq",
          entityId: saved.id,
          meta: { question: data.question },
        },
        tx
      );
      return saved.id;
    });
    revalidateSite();
    return ok({ id });
  } catch {
    return fail(messages.common.genericFailure());
  }
}

export async function deleteFaq(
  rawId: unknown
): Promise<ActionResult<{ id: string }>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);
  const parsed = parseInput(z.string().uuid(), rawId);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
  try {
    await getPrisma().$transaction(async (tx) => {
      await tx.faq.delete({ where: { id: parsed.data } });
      await writeAudit(
        {
          actorId: guard.data.id,
          action: "faq.delete",
          entity: "faq",
          entityId: parsed.data,
          meta: {},
        },
        tx
      );
    });
    revalidateSite();
    return ok({ id: parsed.data });
  } catch {
    return fail(messages.common.genericFailure());
  }
}

export async function moveFaq(
  rawInput: unknown
): Promise<ActionResult<{ saved: true }>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);
  const parsed = parseInput(
    z.object({ id: z.string().uuid(), direction: z.enum(["up", "down"]) }),
    rawInput
  );
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  await getPrisma().$transaction(async (tx) => {
    const rows = await tx.faq.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: { id: true },
    });
    const index = rows.findIndex((row) => row.id === parsed.data.id);
    const swapWith = parsed.data.direction === "up" ? index - 1 : index + 1;
    if (index < 0 || swapWith < 0 || swapWith >= rows.length) return;
    const order = rows.map((row) => row.id);
    [order[index], order[swapWith]] = [order[swapWith], order[index]];
    for (let position = 0; position < order.length; position += 1) {
      await tx.faq.update({
        where: { id: order[position] },
        data: { sortOrder: position },
      });
    }
    await writeAudit(
      {
        actorId: guard.data.id,
        action: "faq.reorder",
        entity: "faq",
        entityId: parsed.data.id,
        meta: { direction: parsed.data.direction },
      },
      tx
    );
  });
  revalidateSite();
  return ok({ saved: true });
}
