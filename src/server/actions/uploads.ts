"use server";

import { z } from "zod";
import { fail, ok, parseInput, type ActionResult } from "@/lib/action";
import { assertAdmin } from "@/lib/auth/guards";
import {
  buildBrochurePath,
  buildObjectPath,
  detectImageType,
  DOCUMENT_MAX_BYTES,
  IMAGE_BUCKET,
  IMAGE_MAX_BYTES,
  isPdfBytes,
  storagePathFromPublicUrl,
} from "@/lib/admin/image";
import { messages } from "@/lib/messages";
import { createAdminClient } from "@/lib/supabase/admin";
import { writeAudit } from "@/server/audit";

const folderSchema = z
  .string()
  .trim()
  .max(40)
  .regex(/^[a-zA-Z0-9-]*$/, "Invalid folder")
  .optional();

const imageUrlSchema = z.string().url();

export async function uploadImage(
  formData: FormData
): Promise<ActionResult<{ url: string; path: string }>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0 || file.size > IMAGE_MAX_BYTES) {
    return fail(messages.upload.failure());
  }

  const folderParsed = parseInput(folderSchema, formData.get("folder") ?? undefined);
  if (!folderParsed.success) return fail(folderParsed.error, folderParsed.fieldErrors);

  const bytes = new Uint8Array(await file.arrayBuffer());
  const detected = detectImageType(bytes);
  if (!detected) return fail(messages.upload.failure());

  const objectPath = buildObjectPath(folderParsed.data, detected.ext);

  try {
    const storage = createAdminClient().storage.from(IMAGE_BUCKET);
    const { error } = await storage.upload(objectPath, bytes, {
      contentType: detected.mime,
      cacheControl: "31536000",
      upsert: false,
    });
    if (error) return fail(messages.upload.failure());

    const { data } = storage.getPublicUrl(objectPath);

    await writeAudit({
      actorId: guard.data.id,
      action: "media.upload",
      entity: "media",
      entityId: objectPath,
      meta: { url: data.publicUrl, folder: objectPath.split("/")[0], size: bytes.byteLength, mime: detected.mime },
    });

    return ok({ url: data.publicUrl, path: objectPath });
  } catch {
    return fail(messages.upload.failure());
  }
}

export async function uploadBrochure(
  formData: FormData
): Promise<ActionResult<{ url: string; path: string }>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const file = formData.get("file");
  if (
    !(file instanceof File) ||
    file.size === 0 ||
    file.size > DOCUMENT_MAX_BYTES
  ) {
    return fail(messages.upload.brochureFailure());
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!isPdfBytes(bytes)) return fail(messages.upload.brochureFailure());

  const objectPath = buildBrochurePath();

  try {
    const storage = createAdminClient().storage.from(IMAGE_BUCKET);
    const { error } = await storage.upload(objectPath, bytes, {
      contentType: "application/pdf",
      cacheControl: "31536000",
      upsert: false,
    });
    if (error) return fail(messages.upload.brochureFailure());

    const { data } = storage.getPublicUrl(objectPath);

    await writeAudit({
      actorId: guard.data.id,
      action: "media.upload",
      entity: "media",
      entityId: objectPath,
      meta: {
        url: data.publicUrl,
        folder: "brochures",
        size: bytes.byteLength,
        mime: "application/pdf",
      },
    });

    return ok({ url: data.publicUrl, path: objectPath });
  } catch {
    return fail(messages.upload.brochureFailure());
  }
}

export async function deleteImage(
  rawUrl: unknown
): Promise<ActionResult<{ path: string }>> {
  const guard = await assertAdmin();
  if (!guard.ok) return fail(guard.error, guard.fieldErrors);

  const parsed = parseInput(imageUrlSchema, rawUrl);
  if (!parsed.success) return fail(parsed.error, parsed.fieldErrors);

  const path = storagePathFromPublicUrl(parsed.data);
  if (!path) return fail(messages.common.genericFailure());

  try {
    const storage = createAdminClient().storage.from(IMAGE_BUCKET);
    const { error } = await storage.remove([path]);
    if (error) return fail(messages.common.genericFailure());

    await writeAudit({
      actorId: guard.data.id,
      action: "media.delete",
      entity: "media",
      entityId: path,
      meta: { url: parsed.data },
    });

    return ok({ path });
  } catch {
    return fail(messages.common.genericFailure());
  }
}
