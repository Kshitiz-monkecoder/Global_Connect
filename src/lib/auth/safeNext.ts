import type { AppRole } from "@/types/auth";

const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;

/**
 * Only allow a same-site, single-leading-slash path. Rejects protocol-relative
 * (`//`), backslashes, schemes (`:` before the first `/`) and control chars.
 */
export function safeNext(
  value: string | null | undefined,
  fallback = "/"
): string {
  if (typeof value !== "string" || value.length === 0) return fallback;
  if (CONTROL_CHARS.test(value)) return fallback;
  if (value.includes("\\")) return fallback;
  if (!value.startsWith("/")) return fallback;
  if (value.startsWith("//")) return fallback;

  const firstSlash = value.indexOf("/");
  if (value.slice(0, firstSlash).includes(":")) return fallback;

  try {
    const parsed = new URL(value, "http://localhost");
    if (parsed.origin !== "http://localhost") return fallback;
  } catch {
    return fallback;
  }

  return value;
}

export function resolvePostLoginDestination(
  role: AppRole,
  value: string | null | undefined
): string {
  const next = safeNext(value);
  if (role === "admin") {
    return next === "/admin" || next.startsWith("/admin/") ? next : "/admin";
  }
  return next;
}
