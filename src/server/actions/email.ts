"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { fail, ok, parseInput, type ActionResult } from "@/lib/action";
import { assertAdmin } from "@/lib/auth/guards";
import { writeAudit } from "@/server/audit";
import {
  deliverOutboxRow,
  resendFailedOutboxRow,
} from "@/server/services/email-outbox";

export async function resendOutboxEmail(
  rawId: unknown
): Promise<ActionResult<{ id: string }>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);
  const parsed = parseInput(z.string().uuid(), rawId);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  const queued = await resendFailedOutboxRow(parsed.data);
  if (!queued) return fail("Only failed emails can be resent.");

  try {
    await writeAudit({
      actorId: guard.data.id,
      action: "email.resend",
      entity: "email_outbox",
      entityId: parsed.data,
      meta: {},
    });
  } catch {
    // Audit failure should not block the resend.
  }

  revalidatePath("/admin/content");
  const id = parsed.data;
  after(async () => {
    await deliverOutboxRow(id);
  });
  return ok({ id });
}
