import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { isDatabaseConfigured } from "@/lib/env";
import { getPrisma } from "@/lib/prisma";
import {
  CATALOG_REVALIDATE_SECONDS,
  SITE_SETTINGS_TAG,
} from "@/server/queries/cache-tags";
import {
  defaultSiteSettings,
  normalizeAnnouncement,
  normalizeContactSettings,
  normalizeCurrencySettings,
  normalizeEmailTemplates,
  normalizeFxSettings,
  normalizeHeroSettings,
  normalizeLegalSettings,
  normalizeLegalSettingsJa,
  normalizePaymentInstructions,
  normalizeSiteStats,
  normalizeSocialLinks,
  normalizeTrustBar,
  type SiteSettings,
} from "@/lib/site-settings";

const SETTING_KEYS = [
  "hero",
  "stats",
  "trustBar",
  "contact",
  "social",
  "announcement",
  "fx",
  "currency",
  "payment_instructions",
  "legal",
  "legal_ja",
  "email_templates",
] as const;

async function loadSiteSettings(): Promise<SiteSettings> {
  if (!isDatabaseConfigured()) return defaultSiteSettings;

  try {
    const rows = await getPrisma().siteSetting.findMany({
      where: { key: { in: [...SETTING_KEYS] } },
      select: { key: true, value: true },
    });
    const map = new Map(rows.map((row) => [row.key, row.value]));
    const announcement = normalizeAnnouncement(map.get("announcement"));
    if (
      announcement.active &&
      announcement.expiresAt &&
      new Date(announcement.expiresAt).getTime() <= Date.now()
    ) {
      announcement.active = false;
    }
    return {
      hero: normalizeHeroSettings(map.get("hero")),
      stats: normalizeSiteStats(map.get("stats")),
      trustBar: normalizeTrustBar(map.get("trustBar")),
      contact: normalizeContactSettings(map.get("contact")),
      social: normalizeSocialLinks(map.get("social")),
      announcement,
      fx: normalizeFxSettings(map.get("fx")),
      currency: normalizeCurrencySettings(map.get("currency")),
      paymentInstructions: normalizePaymentInstructions(
        map.get("payment_instructions")
      ),
      legal: normalizeLegalSettings(map.get("legal")),
      legalJa: normalizeLegalSettingsJa(map.get("legal_ja")),
      emailTemplates: normalizeEmailTemplates(map.get("email_templates")),
    };
  } catch {
    return defaultSiteSettings;
  }
}

const cachedSiteSettings = unstable_cache(loadSiteSettings, ["site-settings"], {
  tags: [SITE_SETTINGS_TAG],
  revalidate: CATALOG_REVALIDATE_SECONDS,
});

export const getSiteSettings = cache(cachedSiteSettings);
