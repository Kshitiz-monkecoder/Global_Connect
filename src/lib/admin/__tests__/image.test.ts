import { describe, expect, it } from "vitest";
import {
  buildObjectPath,
  detectImageType,
  sanitizeFolder,
  storagePathFromPublicUrl,
} from "../image";

describe("detectImageType", () => {
  it("recognises JPEG magic bytes", () => {
    const bytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    expect(detectImageType(bytes)).toEqual({ ext: "jpg", mime: "image/jpeg" });
  });

  it("recognises PNG magic bytes", () => {
    const bytes = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00,
    ]);
    expect(detectImageType(bytes)).toEqual({ ext: "png", mime: "image/png" });
  });

  it("recognises WebP magic bytes", () => {
    const bytes = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
    ]);
    expect(detectImageType(bytes)).toEqual({ ext: "webp", mime: "image/webp" });
  });

  it("rejects an executable renamed to .jpg", () => {
    // "MZ" DOS/PE header start of a Windows executable.
    const exe = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]);
    expect(detectImageType(exe)).toBeNull();
  });

  it("rejects an SVG/HTML payload pretending to be an image", () => {
    const text = new TextEncoder().encode("<script>alert(1)</script>");
    expect(detectImageType(text)).toBeNull();
  });

  it("rejects truncated magic bytes", () => {
    expect(detectImageType(new Uint8Array([0xff, 0xd8]))).toBeNull();
  });
});

describe("storage helpers", () => {
  it("sanitises folders and falls back to uploads", () => {
    expect(sanitizeFolder("Trip Images/2026")).toBe("trip-images-2026");
    expect(sanitizeFolder("---")).toBe("uploads");
    expect(sanitizeFolder(null)).toBe("uploads");
  });

  it("builds a randomized object path under the folder", () => {
    expect(buildObjectPath("trips", "png", "abc123")).toBe("trips/abc123.png");
    expect(buildObjectPath("", "jpg", "abc123")).toBe("uploads/abc123.jpg");
  });

  it("extracts the object path from a site-media public URL", () => {
    expect(
      storagePathFromPublicUrl(
        "https://demo.supabase.co/storage/v1/object/public/site-media/trips/hero.png"
      )
    ).toBe("trips/hero.png");
  });

  it("rejects URLs outside site-media or with traversal", () => {
    expect(storagePathFromPublicUrl("https://example.com/trips/hero.png")).toBeNull();
    expect(
      storagePathFromPublicUrl(
        "https://demo.supabase.co/storage/v1/object/public/site-media/../secret.png"
      )
    ).toBeNull();
  });
});
