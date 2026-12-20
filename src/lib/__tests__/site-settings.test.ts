import { describe, expect, it } from "vitest";
import {
  defaultSiteSettings,
  normalizeAnnouncement,
  normalizeContactSettings,
  normalizeCurrencySettings,
  normalizeFxSettings,
  normalizeHeroSettings,
  normalizeLegalSettings,
  normalizeSiteStats,
  normalizeSocialLinks,
  normalizeTrustBar,
} from "../site-settings";

describe("site settings normalizers", () => {
  it("returns defaults for missing or malformed keys", () => {
    expect(normalizeHeroSettings(null)).toEqual(defaultSiteSettings.hero);
    expect(normalizeContactSettings("bad")).toEqual(defaultSiteSettings.contact);
    expect(normalizeAnnouncement(undefined)).toEqual(
      defaultSiteSettings.announcement
    );
    expect(normalizeLegalSettings(null)).toEqual(defaultSiteSettings.legal);
    expect(normalizeTrustBar([])).toEqual(defaultSiteSettings.trustBar);
  });

  it("hides empty stats and social links", () => {
    expect(normalizeSiteStats({ travelers: "  ", topRated: "" })).toEqual({});
    expect(normalizeSiteStats({ travelers: "10,000+" })).toEqual({
      travelers: "10,000+",
    });
    expect(
      normalizeSocialLinks([
        { icon: "Instagram", href: "" },
        { icon: "Facebook", href: "#" },
        { icon: "Youtube", href: "https://youtube.com/@gc" },
      ])
    ).toEqual([
      {
        id: "youtube",
        icon: "Youtube",
        href: "https://youtube.com/@gc",
        color: "#0A66C2",
      },
    ]);
  });

  it("keeps currency and fx values typed", () => {
    expect(normalizeFxSettings({ jpyPerInr: 1.75 })).toEqual({
      jpyPerInr: 1.75,
      updatedAt: null,
    });
    expect(normalizeFxSettings({ jpyPerInr: -2 })).toEqual({
      jpyPerInr: 0,
      updatedAt: null,
    });
    expect(
      normalizeCurrencySettings({ defaultCurrency: "JPY", showSwitcher: false })
    ).toEqual({ defaultCurrency: "JPY", showSwitcher: false });
    expect(normalizeCurrencySettings({ defaultCurrency: "USD" })).toEqual({
      defaultCurrency: "INR",
      showSwitcher: true,
    });
  });
});
