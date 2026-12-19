import type { HeroSettings, SiteStats } from "@/types/catalog";

export const defaultHeroSettings: HeroSettings = {
  eyebrow: "The World Awaits You",
  headlineLines: ["Explore.", "Dream."],
  scriptWord: "Discover.",
  subtitle: "Handpicked journeys across India and Japan.",
  image: "/images/hero-boat.jpg",
};

export function normalizeHeroSettings(value: unknown): HeroSettings {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return defaultHeroSettings;
  }

  const raw = value as Record<string, unknown>;
  const headlineLines =
    Array.isArray(raw.headlineLines) &&
    raw.headlineLines.length > 0 &&
    raw.headlineLines.every((line): line is string => typeof line === "string")
      ? raw.headlineLines
      : defaultHeroSettings.headlineLines;

  return {
    eyebrow:
      typeof raw.eyebrow === "string" && raw.eyebrow.trim()
        ? raw.eyebrow
        : defaultHeroSettings.eyebrow,
    headlineLines,
    scriptWord:
      typeof raw.scriptWord === "string" && raw.scriptWord.trim()
        ? raw.scriptWord
        : defaultHeroSettings.scriptWord,
    subtitle:
      typeof raw.subtitle === "string" && raw.subtitle.trim()
        ? raw.subtitle
        : defaultHeroSettings.subtitle,
    image:
      typeof raw.image === "string" && raw.image.trim()
        ? raw.image
        : defaultHeroSettings.image,
  };
}

export function normalizeSiteStats(value: unknown): SiteStats {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const raw = value as Record<string, unknown>;
  const stats: SiteStats = {};
  if (typeof raw.travelers === "string" && raw.travelers.trim()) {
    stats.travelers = raw.travelers.trim();
  }
  if (typeof raw.topRated === "string" && raw.topRated.trim()) {
    stats.topRated = raw.topRated.trim();
  }
  return stats;
}
