import type { HeroSettings, SiteStats } from "@/types/catalog";
import {
  EMAIL_TEMPLATE_IDS,
  type EmailTemplateId,
} from "@/lib/email/templates";
import { normalizePaymentInstructions } from "@/lib/payments/instructions";

export interface ContactSettings {
  name: string;
  tagline: string;
  phone: string;
  whatsapp: string;
  email: string;
  supportEmail: string;
  address: string;
  hours: string;
}

export interface SocialLinkSetting {
  id: string;
  icon: string;
  href: string;
  color: string;
}

export interface TrustBarSetting {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export interface AnnouncementSetting {
  text: string;
  link: string;
  tone: "info" | "success" | "warning";
  active: boolean;
  expiresAt: string | null;
}

export interface FxSetting {
  jpyPerInr: number;
  updatedAt: string | null;
}

export interface CurrencySetting {
  defaultCurrency: "INR" | "JPY";
  showSwitcher: boolean;
}

export interface PaymentInstructionsSetting {
  INR: string;
  JPY: string;
}

export interface LegalSettings {
  about: string;
  terms: string;
  privacy: string;
  cancellation: string;
}

export type EmailTemplatesSetting = Record<EmailTemplateId, boolean>;

export interface SiteSettings {
  hero: HeroSettings;
  stats: SiteStats;
  trustBar: TrustBarSetting[];
  contact: ContactSettings;
  social: SocialLinkSetting[];
  announcement: AnnouncementSetting;
  fx: FxSetting;
  currency: CurrencySetting;
  paymentInstructions: PaymentInstructionsSetting;
  legal: LegalSettings;
  legalJa: LegalSettings;
  emailTemplates: EmailTemplatesSetting;
}

export const defaultHeroSettings: HeroSettings = {
  eyebrow: "The World Awaits You",
  headlineLines: ["Explore.", "Dream."],
  scriptWord: "Discover.",
  subtitle: "Handpicked journeys across India and Japan.",
  image: "/images/hero-boat.jpg",
};

export const defaultContactSettings: ContactSettings = {
  name: "MGR Global Connect",
  tagline: "Explore Beyond Limits",
  phone: "",
  whatsapp: "",
  email: "info@globalconnect.com",
  supportEmail: "support@globalconnect.com",
  address: "",
  hours: "",
};

export const defaultTrustBar: TrustBarSetting[] = [
  { id: "best-price", title: "Best Price Guarantee", description: "We offer the best prices for unforgettable journeys.", icon: "Award" },
  { id: "handpicked", title: "Handpicked Experiences", description: "Curated tours and experiences just for you.", icon: "Map" },
  { id: "support", title: "24/7 Customer Support", description: "We're here to help you anytime, anywhere.", icon: "Headphones" },
  { id: "safe-booking", title: "Safe & Secure Booking", description: "Your safety and satisfaction are our top priority.", icon: "ShieldCheck" },
];

export const defaultLegalSettings: LegalSettings = {
  about:
    "MGR Global Connect is a boutique travel company crafting handpicked journeys across India and Japan, one trip at a time.",
  terms:
    "By requesting a booking you agree to our booking conditions. A booking request is not confirmed until our team confirms availability and shares payment details.",
  privacy:
    "We collect only the details needed to manage your booking and enquiries. We do not sell your personal data.",
  cancellation:
    "Cancellation requests must be submitted from your bookings page. Seats are released once a booking is cancelled. Refunds are reviewed by our team and recorded against the booking.",
};

export const defaultLegalSettingsJa: LegalSettings = {
  about:
    "MGR Global Connectは、インドと日本の厳選された旅を一つずつ丁寧に企画するブティック旅行会社です。",
  terms:
    "予約リクエストの送信により、当社の予約条件に同意したものとみなされます。空席確認とお支払い案内の連絡後に予約が確定します。",
  privacy:
    "当社は予約とお問い合わせの管理に必要な情報のみを収集し、お客様の個人情報を第三者に販売することはありません。",
  cancellation:
    "キャンセルは予約一覧ページから申請してください。キャンセル後、座席は解放されます。返金は担当者が確認し、予約に記録します。",
};

export const defaultEmailTemplates: EmailTemplatesSetting = {
  booking_received: true,
  booking_confirmed: true,
  booking_cancelled: true,
  payment_recorded: true,
  enquiry_received: true,
  review_approved: true,
};

export const defaultSiteSettings: SiteSettings = {
  hero: defaultHeroSettings,
  stats: {},
  trustBar: defaultTrustBar,
  contact: defaultContactSettings,
  social: [],
  announcement: {
    text: "",
    link: "",
    tone: "info",
    active: false,
    expiresAt: null,
  },
  fx: { jpyPerInr: 0, updatedAt: null },
  currency: { defaultCurrency: "INR", showSwitcher: true },
  paymentInstructions: { INR: "", JPY: "" },
  legal: defaultLegalSettings,
  legalJa: defaultLegalSettingsJa,
  emailTemplates: defaultEmailTemplates,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function text(value: unknown, fallback = ""): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function optionalText(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

export function normalizeHeroSettings(value: unknown): HeroSettings {
  if (!isRecord(value)) return defaultHeroSettings;
  const headlineLines =
    Array.isArray(value.headlineLines) &&
    value.headlineLines.length > 0 &&
    value.headlineLines.every((line): line is string => typeof line === "string")
      ? value.headlineLines
      : defaultHeroSettings.headlineLines;

  return {
    eyebrow: text(value.eyebrow, defaultHeroSettings.eyebrow),
    headlineLines,
    scriptWord: text(value.scriptWord, defaultHeroSettings.scriptWord),
    subtitle: text(value.subtitle, defaultHeroSettings.subtitle),
    image: text(value.image, defaultHeroSettings.image),
  };
}

export function normalizeSiteStats(value: unknown): SiteStats {
  if (!isRecord(value)) return {};
  const stats: SiteStats = {};
  const travelers = optionalText(value.travelers);
  const topRated = optionalText(value.topRated);
  if (travelers) stats.travelers = travelers;
  if (topRated) stats.topRated = topRated;
  return stats;
}

export function normalizeContactSettings(value: unknown): ContactSettings {
  if (!isRecord(value)) return defaultContactSettings;
  return {
    name: text(value.name, defaultContactSettings.name),
    tagline: text(value.tagline, defaultContactSettings.tagline),
    phone: text(value.phone),
    whatsapp: text(value.whatsapp),
    email: text(value.email, defaultContactSettings.email),
    supportEmail: text(value.supportEmail, defaultContactSettings.supportEmail),
    address: text(value.address),
    hours: text(value.hours),
  };
}

export function normalizeSocialLinks(value: unknown): SocialLinkSetting[] {
  if (!Array.isArray(value)) return [];
  const links: SocialLinkSetting[] = [];
  for (const item of value) {
    if (!isRecord(item)) continue;
    const href = text(item.href);
    if (!href || href === "#") continue;
    const icon = text(item.icon, "Instagram");
    const id = text(item.id, icon.toLowerCase());
    links.push({
      id,
      icon,
      href,
      color: text(item.color, "#0A66C2"),
    });
  }
  return links;
}

export function normalizeTrustBar(value: unknown): TrustBarSetting[] {
  if (!Array.isArray(value) || value.length === 0) return defaultTrustBar;
  const points: TrustBarSetting[] = [];
  value.forEach((item, index) => {
    if (!isRecord(item)) return;
    const title = text(item.title);
    const description = text(item.description);
    if (!title && !description) return;
    points.push({
      id: text(item.id, `point-${index + 1}`),
      title: title || defaultTrustBar[index]?.title || "Trusted",
      description: description || defaultTrustBar[index]?.description || "",
      icon: text(item.icon, defaultTrustBar[index]?.icon ?? "Award"),
    });
  });
  return points.length > 0 ? points : defaultTrustBar;
}

export function normalizeAnnouncement(value: unknown): AnnouncementSetting {
  if (!isRecord(value)) return defaultSiteSettings.announcement;
  const tone =
    value.tone === "success" || value.tone === "warning" ? value.tone : "info";
  const expiresAt =
    typeof value.expiresAt === "string" && value.expiresAt.trim()
      ? value.expiresAt
      : null;
  return {
    text: text(value.text),
    link: text(value.link),
    tone,
    active: value.active === true,
    expiresAt,
  };
}

export function normalizeFxSettings(value: unknown): FxSetting {
  if (!isRecord(value)) return defaultSiteSettings.fx;
  const rate = value.jpyPerInr;
  return {
    jpyPerInr:
      typeof rate === "number" && Number.isFinite(rate) && rate > 0 ? rate : 0,
    updatedAt:
      typeof value.updatedAt === "string" && value.updatedAt.trim()
        ? value.updatedAt
        : null,
  };
}

export function normalizeCurrencySettings(value: unknown): CurrencySetting {
  if (!isRecord(value)) return defaultSiteSettings.currency;
  return {
    defaultCurrency: value.defaultCurrency === "JPY" ? "JPY" : "INR",
    showSwitcher: value.showSwitcher !== false,
  };
}

export function normalizeLegalSettings(value: unknown): LegalSettings {
  if (!isRecord(value)) return defaultLegalSettings;
  return {
    about: text(value.about, defaultLegalSettings.about),
    terms: text(value.terms, defaultLegalSettings.terms),
    privacy: text(value.privacy, defaultLegalSettings.privacy),
    cancellation: text(value.cancellation, defaultLegalSettings.cancellation),
  };
}

export function normalizeLegalSettingsJa(value: unknown): LegalSettings {
  if (!isRecord(value)) return defaultLegalSettingsJa;
  return {
    about: text(value.about, defaultLegalSettingsJa.about),
    terms: text(value.terms, defaultLegalSettingsJa.terms),
    privacy: text(value.privacy, defaultLegalSettingsJa.privacy),
    cancellation: text(
      value.cancellation,
      defaultLegalSettingsJa.cancellation
    ),
  };
}

export function normalizeEmailTemplates(
  value: unknown
): EmailTemplatesSetting {
  if (!isRecord(value)) return defaultEmailTemplates;
  const templates = { ...defaultEmailTemplates };
  for (const id of EMAIL_TEMPLATE_IDS) {
    if (value[id] === false) templates[id] = false;
  }
  return templates;
}

export function isFxStale(fx: FxSetting): boolean {
  if (!fx.updatedAt) return true;
  return Date.now() - new Date(fx.updatedAt).getTime() > 30 * 86400000;
}

export { normalizePaymentInstructions };
