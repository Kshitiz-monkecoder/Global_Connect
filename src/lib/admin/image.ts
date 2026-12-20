export type ImageExtension = "jpg" | "png" | "webp";
export type ImageMime = "image/jpeg" | "image/png" | "image/webp";

export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const DOCUMENT_MAX_BYTES = 10 * 1024 * 1024;
export const IMAGE_BUCKET = "site-media";

/** Verifies the `%PDF-` file signature. */
export function isPdfBytes(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 5 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  );
}

export function buildBrochurePath(
  randomName: string = crypto.randomUUID()
): string {
  return `brochures/${randomName}.pdf`;
}

export interface DetectedImage {
  ext: ImageExtension;
  mime: ImageMime;
}

/**
 * Sniffs the file signature (magic bytes) instead of trusting the filename
 * or the browser-supplied MIME type.
 */
export function detectImageType(bytes: Uint8Array): DetectedImage | null {
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return { ext: "jpg", mime: "image/jpeg" };
  }

  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { ext: "png", mime: "image/png" };
  }

  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { ext: "webp", mime: "image/webp" };
  }

  return null;
}

export function sanitizeFolder(folder: string | null | undefined): string {
  const cleaned = (folder ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return cleaned || "uploads";
}

export function buildObjectPath(
  folder: string | null | undefined,
  ext: ImageExtension,
  randomName: string = crypto.randomUUID()
): string {
  return `${sanitizeFolder(folder)}/${randomName}.${ext}`;
}

/** Extracts the object path from a public `site-media` URL, or null. */
export function storagePathFromPublicUrl(url: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }

  const marker = `/storage/v1/object/public/${IMAGE_BUCKET}/`;
  const index = parsed.pathname.indexOf(marker);
  if (index === -1) return null;

  let path: string;
  try {
    path = decodeURIComponent(parsed.pathname.slice(index + marker.length));
  } catch {
    return null;
  }

  path = path.replace(/^\/+/, "");
  if (!path || path.split("/").some((segment) => segment === ".." || segment === "")) {
    return null;
  }
  return path;
}
