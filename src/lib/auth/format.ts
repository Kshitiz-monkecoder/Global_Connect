/** Two-letter initials for an avatar fallback, from a name or email. */
export function getInitials(
  name?: string | null,
  email?: string | null
): string {
  const source = (name?.trim() || email?.split("@")[0] || "?").trim();
  const parts = source.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** First word of a display name, for compact labels. */
export function getFirstName(name?: string | null): string {
  return (name?.trim().split(/\s+/)[0] || "").trim();
}
