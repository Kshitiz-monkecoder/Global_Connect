"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, ok, parseInput, type ActionResult } from "@/lib/action";
import { assertAdmin } from "@/lib/auth/guards";
import { getPrisma } from "@/lib/prisma";
import { revalidateCatalog } from "@/server/queries/cache-tags";
import { writeAudit } from "@/server/audit";

const payloadSchema = z.object({
  title: z.string().trim().max(200).optional(),
  route: z.string().trim().max(300).optional(),
  summary: z.string().trim().max(400).optional(),
  about: z.string().trim().max(12000).optional(),
  highlights: z
    .array(z.object({ icon: z.string().max(40).optional(), label: z.string().trim().min(1).max(240) }))
    .max(30)
    .optional(),
  itinerary: z
    .array(
      z.object({
        day: z.union([z.number(), z.string()]).optional(),
        title: z.string().trim().max(200).optional(),
        description: z.string().trim().max(3000).optional(),
        overnight: z.string().trim().max(200).optional(),
      })
    )
    .max(60)
    .optional(),
  inclusions: z.array(z.string().trim().min(1).max(400)).max(60).optional(),
  exclusions: z.array(z.string().trim().min(1).max(400)).max(60).optional(),
  faqs: z
    .array(
      z.object({
        question: z.string().trim().min(1).max(300),
        answer: z.string().trim().min(1).max(3000),
      })
    )
    .max(40)
    .optional(),
});

const inputSchema = z.object({
  tripId: z.string().uuid(),
  payload: payloadSchema,
});

export async function saveTripTranslation(
  rawInput: unknown
): Promise<ActionResult<{ saved: true }>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);
  const parsed = parseInput(inputSchema, rawInput);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);
  const { tripId, payload } = parsed.data;

  try {
    const result = await getPrisma().$transaction(async (tx) => {
      const trip = await tx.trip.findUnique({
        where: { id: tripId },
        select: { id: true, slug: true },
      });
      if (!trip) return null;
      await tx.$executeRaw`
        insert into public.trip_translations
          (trip_id, locale, payload, updated_by_id, updated_at)
        values (
          cast(${tripId} as uuid),
          'ja',
          cast(${JSON.stringify(payload)} as jsonb),
          cast(${guard.data.id} as uuid),
          now()
        )
        on conflict (trip_id, locale) do update
        set payload = excluded.payload,
            updated_by_id = excluded.updated_by_id,
            updated_at = now()
      `;
      await writeAudit(
        {
          actorId: guard.data.id,
          action: "trip.translation.update",
          entity: "trip",
          entityId: tripId,
          meta: { locale: "ja" },
        },
        tx
      );
      return trip;
    });
    if (!result) return fail("Trip not found.");
    revalidatePath(`/tours/${result.slug}`);
    revalidatePath(`/ja/tours/${result.slug}`);
    revalidatePath(`/admin/trips/${tripId}`);
    revalidateCatalog();
    return ok({ saved: true });
  } catch {
    return fail("Couldn't save the translation. Run the M24 migration first.");
  }
}
