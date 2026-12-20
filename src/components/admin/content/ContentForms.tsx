"use client";

import { useRouter } from "next/navigation";
import { useState, type Dispatch, type SetStateAction } from "react";
import {
  Field,
  FormShell,
  ImageUploader,
  Repeater,
  Select,
  TextInput,
  Textarea,
  Toggle,
} from "@/components/admin/kit";
import { useToast } from "@/components/feedback/ToastProvider";
import type { ActionResult } from "@/lib/action";
import { formatDate } from "@/lib/format";
import { messages } from "@/lib/messages";
import {
  isFxStale,
  type ContactSettings,
  type CurrencySetting,
  type FxSetting,
  type LegalSettings,
  type PaymentInstructionsSetting,
  type SiteSettings,
  type SocialLinkSetting,
} from "@/lib/site-settings";
import type {
  AdminFaqRow,
  AdminOfferRow,
  AdminTripOption,
} from "@/types/admin-content";
import {
  deleteFaq,
  deleteOffer,
  moveFaq,
  moveOffer,
  saveFaq,
  saveOffer,
  updateAnnouncement,
  updateContactContent,
  updateCurrencySettings,
  updateHomepageContent,
  updateLegalPages,
  updatePaymentInstructions,
} from "@/server/actions/site-content";

function useDraft<T>(initial: T): {
  value: T;
  setValue: Dispatch<SetStateAction<T>>;
  dirty: boolean;
  reset: () => void;
} {
  const [value, setValue] = useState(initial);
  return {
    value,
    setValue,
    dirty: JSON.stringify(value) !== JSON.stringify(initial),
    reset: () => setValue(initial),
  };
}

function useActionRunner() {
  const router = useRouter();
  const toast = useToast();
  return async function run<T>(
    resultPromise: Promise<ActionResult<T>>,
    successMessage: string
  ): Promise<T> {
    const result = await resultPromise;
    if (!result.ok) {
      throw new Error(result.error || messages.common.genericFailure());
    }
    toast.success(successMessage);
    router.refresh();
    return result.data;
  };
}

function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function fromLocalInput(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

const iconOptions = [
  "Award",
  "Map",
  "Headphones",
  "ShieldCheck",
  "Star",
  "Globe",
  "Clock",
  "Tag",
];

export function HomepageForm({ settings }: { settings: SiteSettings }) {
  const run = useActionRunner();
  const draft = useDraft({
    hero: settings.hero,
    trustBar: settings.trustBar.map(({ title, description, icon }) => ({
      title,
      description,
      icon,
    })),
    stats: {
      travelers: settings.stats.travelers ?? "",
      topRated: settings.stats.topRated ?? "",
    },
  });
  const { hero, trustBar, stats } = draft.value;

  return (
    <FormShell
      hasChanges={draft.dirty}
      onDiscard={draft.reset}
      onSubmit={async () => {
        await run(
          updateHomepageContent({
            eyebrow: hero.eyebrow,
            headlineLines: hero.headlineLines,
            scriptWord: hero.scriptWord,
            subtitle: hero.subtitle,
            image: hero.image,
            trustBar,
            stats,
          }),
          messages.content.saved()
        );
      }}
    >
      <div className="flex flex-col gap-5">
        <section className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
          <h2 className="font-sans text-base font-bold text-slate-900 sm:col-span-2">
            Hero
          </h2>
          <Field label="Eyebrow" required>
            <TextInput
              value={hero.eyebrow}
              maxLength={80}
              onChange={(e) =>
                draft.setValue({ ...draft.value, hero: { ...hero, eyebrow: e.target.value } })
              }
            />
          </Field>
          <Field label="Script word" required>
            <TextInput
              value={hero.scriptWord}
              maxLength={40}
              onChange={(e) =>
                draft.setValue({ ...draft.value, hero: { ...hero, scriptWord: e.target.value } })
              }
            />
          </Field>
          <Field label="Subtitle" required className="sm:col-span-2">
            <Textarea
              rows={2}
              value={hero.subtitle}
              maxLength={240}
              onChange={(e) =>
                draft.setValue({ ...draft.value, hero: { ...hero, subtitle: e.target.value } })
              }
            />
          </Field>
          <div className="sm:col-span-2">
            <p className="mb-2 text-sm font-medium text-slate-800">Headline lines</p>
            <Repeater
              items={hero.headlineLines}
              minItems={1}
              maxItems={3}
              addLabel="Add headline line"
              createItem={() => ""}
              onChange={(headlineLines) =>
                draft.setValue({ ...draft.value, hero: { ...hero, headlineLines } })
              }
              renderItem={(line, helpers) => (
                <TextInput
                  value={line}
                  aria-label={`Headline line ${helpers.index + 1}`}
                  maxLength={80}
                  onChange={(e) => helpers.update(e.target.value)}
                />
              )}
            />
          </div>
          <div className="sm:col-span-2">
            <ImageUploader
              label="Hero image"
              folder="site"
              value={hero.image || null}
              onChange={(url) =>
                draft.setValue({ ...draft.value, hero: { ...hero, image: url ?? "" } })
              }
            />
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-sans text-base font-bold text-slate-900">
            Trust bar
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Shown on the homepage under the hero.
          </p>
          <div className="mt-4">
            <Repeater
              items={trustBar}
              maxItems={6}
              addLabel="Add trust point"
              createItem={() => ({
                title: "",
                description: "",
                icon: "Award",
              })}
              onChange={(next) => draft.setValue({ ...draft.value, trustBar: next })}
              renderItem={(item, helpers) => (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_150px]">
                  <Field label="Title" required>
                    <TextInput
                      value={item.title}
                      maxLength={80}
                      onChange={(e) => helpers.update({ ...item, title: e.target.value })}
                    />
                  </Field>
                  <Field label="Description" required>
                    <TextInput
                      value={item.description}
                      maxLength={200}
                      onChange={(e) =>
                        helpers.update({ ...item, description: e.target.value })
                      }
                    />
                  </Field>
                  <Field label="Icon">
                    <Select
                      value={item.icon}
                      onChange={(e) => helpers.update({ ...item, icon: e.target.value })}
                    >
                      {iconOptions.map((icon) => (
                        <option key={icon} value={icon}>
                          {icon}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>
              )}
            />
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-sans text-base font-bold text-slate-900">
            Optional stats
          </h2>
          <p className="mt-1 text-xs text-amber-700">
            Only enter numbers that are true. Leave blank to hide these claims.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Travelers claim" hint="Shown as “Trusted by {value} Travelers”. Leave blank to hide.">
              <TextInput
                value={stats.travelers}
                maxLength={40}
                placeholder="Only if accurate"
                onChange={(e) =>
                  draft.setValue({
                    ...draft.value,
                    stats: { ...stats, travelers: e.target.value },
                  })
                }
              />
            </Field>
            <Field label="Top-rated claim" hint="Leave blank to hide.">
              <TextInput
                value={stats.topRated}
                maxLength={40}
                placeholder="e.g. 4.9/5"
                onChange={(e) =>
                  draft.setValue({
                    ...draft.value,
                    stats: { ...stats, topRated: e.target.value },
                  })
                }
              />
            </Field>
          </div>
        </section>
      </div>
    </FormShell>
  );
}

const defaultSocialRows: Array<{ icon: string; href: string; color: string }> = [
  { icon: "Instagram", href: "", color: "#E1306C" },
  { icon: "Facebook", href: "", color: "#1877F2" },
  { icon: "Youtube", href: "", color: "#FF0000" },
  { icon: "Twitter", href: "", color: "#1DA1F2" },
  { icon: "Linkedin", href: "", color: "#0A66C2" },
];

export function ContactContentForm({
  contact,
  social,
}: {
  contact: ContactSettings;
  social: SocialLinkSetting[];
}) {
  const run = useActionRunner();
  const draft = useDraft({
    contact,
    social:
      social.length > 0
        ? social.map(({ icon, href, color }) => ({ icon, href, color }))
        : defaultSocialRows,
  });
  const { contact: c, social: links } = draft.value;

  return (
    <FormShell
      hasChanges={draft.dirty}
      onDiscard={draft.reset}
      onSubmit={async () => {
        await run(updateContactContent(draft.value), messages.content.saved());
      }}
    >
      <div className="flex flex-col gap-5">
        <section className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
          <h2 className="font-sans text-base font-bold text-slate-900 sm:col-span-2">
            Company
          </h2>
          <Field label="Company name" required>
            <TextInput
              value={c.name}
              maxLength={100}
              onChange={(e) =>
                draft.setValue({ ...draft.value, contact: { ...c, name: e.target.value } })
              }
            />
          </Field>
          <Field label="Tagline">
            <TextInput
              value={c.tagline}
              maxLength={160}
              onChange={(e) =>
                draft.setValue({ ...draft.value, contact: { ...c, tagline: e.target.value } })
              }
            />
          </Field>
          <Field label="Phone" hint="Used in the navbar, footer, contact page and trip help box.">
            <TextInput
              value={c.phone}
              maxLength={40}
              onChange={(e) =>
                draft.setValue({ ...draft.value, contact: { ...c, phone: e.target.value } })
              }
            />
          </Field>
          <Field label="WhatsApp number">
            <TextInput
              value={c.whatsapp}
              maxLength={40}
              onChange={(e) =>
                draft.setValue({ ...draft.value, contact: { ...c, whatsapp: e.target.value } })
              }
            />
          </Field>
          <Field label="Email">
            <TextInput
              type="email"
              value={c.email}
              maxLength={160}
              onChange={(e) =>
                draft.setValue({ ...draft.value, contact: { ...c, email: e.target.value } })
              }
            />
          </Field>
          <Field label="Support email">
            <TextInput
              type="email"
              value={c.supportEmail}
              maxLength={160}
              onChange={(e) =>
                draft.setValue({
                  ...draft.value,
                  contact: { ...c, supportEmail: e.target.value },
                })
              }
            />
          </Field>
          <Field label="Working hours" className="sm:col-span-2">
            <TextInput
              value={c.hours}
              maxLength={160}
              onChange={(e) =>
                draft.setValue({ ...draft.value, contact: { ...c, hours: e.target.value } })
              }
            />
          </Field>
          <Field label="Address" className="sm:col-span-2">
            <Textarea
              rows={2}
              value={c.address}
              maxLength={400}
              onChange={(e) =>
                draft.setValue({ ...draft.value, contact: { ...c, address: e.target.value } })
              }
            />
          </Field>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-sans text-base font-bold text-slate-900">
            Social links
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Leave a link empty to hide it everywhere.
          </p>
          <div className="mt-4">
            <Repeater
              items={links}
              maxItems={10}
              addLabel="Add social link"
              createItem={() => ({ icon: "Instagram", href: "", color: "#0A66C2" })}
              onChange={(socialNext) =>
                draft.setValue({ ...draft.value, social: socialNext })
              }
              renderItem={(item, helpers) => (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-[150px_1fr_120px]">
                  <Field label="Network">
                    <Select
                      value={item.icon}
                      onChange={(e) => helpers.update({ ...item, icon: e.target.value })}
                    >
                      {defaultSocialRows.map((row) => (
                        <option key={row.icon} value={row.icon}>
                          {row.icon}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="URL">
                    <TextInput
                      value={item.href}
                      maxLength={300}
                      placeholder="https://"
                      onChange={(e) => helpers.update({ ...item, href: e.target.value })}
                    />
                  </Field>
                  <Field label="Color">
                    <TextInput
                      value={item.color}
                      maxLength={20}
                      onChange={(e) => helpers.update({ ...item, color: e.target.value })}
                    />
                  </Field>
                </div>
              )}
            />
          </div>
        </section>
      </div>
    </FormShell>
  );
}

export function AnnouncementForm({ settings }: { settings: SiteSettings }) {
  const run = useActionRunner();
  const draft = useDraft({
    text: settings.announcement.text,
    link: settings.announcement.link,
    tone: settings.announcement.tone,
    active: settings.announcement.active,
    expiresAt: toLocalInput(settings.announcement.expiresAt),
  });
  const a = draft.value;

  return (
    <FormShell
      hasChanges={draft.dirty}
      onDiscard={draft.reset}
      onSubmit={async () => {
        await run(
          updateAnnouncement({
            text: a.text,
            link: a.link,
            tone: a.tone,
            active: a.active,
            expiresAt: fromLocalInput(a.expiresAt),
          }),
          messages.content.saved()
        );
      }}
    >
      <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5">
        <Field label="Banner text" hint="Shown above the header on all public pages.">
          <Textarea
            rows={2}
            value={a.text}
            maxLength={300}
            onChange={(e) => draft.setValue({ ...a, text: e.target.value })}
          />
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Optional link">
            <TextInput
              value={a.link}
              maxLength={500}
              placeholder="/tours or https://…"
              onChange={(e) => draft.setValue({ ...a, link: e.target.value })}
            />
          </Field>
          <Field label="Tone">
            <Select
              value={a.tone}
              onChange={(e) =>
                draft.setValue({
                  ...a,
                  tone: e.target.value as "info" | "success" | "warning",
                })
              }
            >
              <option value="info">Info</option>
              <option value="success">Success</option>
              <option value="warning">Warning</option>
            </Select>
          </Field>
          <Field label="Expires at" hint="Leave empty to never expire.">
            <TextInput
              type="datetime-local"
              value={a.expiresAt}
              onChange={(e) => draft.setValue({ ...a, expiresAt: e.target.value })}
            />
          </Field>
        </div>
        <Toggle
          checked={a.active}
          onChange={(active) => draft.setValue({ ...a, active })}
          label="Show announcement banner"
        />
      </section>
    </FormShell>
  );
}

export function CurrencyForm({
  fx,
  currency,
}: {
  fx: FxSetting;
  currency: CurrencySetting;
}) {
  const run = useActionRunner();
  const draft = useDraft({
    jpyPerInr: fx.jpyPerInr > 0 ? String(fx.jpyPerInr) : "",
    defaultCurrency: currency.defaultCurrency,
    showSwitcher: currency.showSwitcher,
  });
  const v = draft.value;
  const updatedLabel = fx.updatedAt ? formatDate(fx.updatedAt) : "never";
  const stale = isFxStale(fx);

  return (
    <FormShell
      hasChanges={draft.dirty}
      onDiscard={draft.reset}
      onSubmit={async () => {
        await run(
          updateCurrencySettings({
            jpyPerInr: v.jpyPerInr,
            defaultCurrency: v.defaultCurrency,
            showSwitcher: v.showSwitcher,
          }),
          messages.content.saved()
        );
      }}
    >
      <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-sans text-base font-bold text-slate-900">
          Currency &amp; exchange rate
        </h2>
        <p className="text-sm text-slate-600">
          Last updated: <span className="font-semibold">{updatedLabel}</span>
        </p>
        {stale && (
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            The exchange rate is older than 30 days (or has never been set). Refresh it
            before relying on admin auto-fill or the approximate dashboard total.
          </p>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label="JPY per 1 INR"
            hint="Changing the rate does not reprice existing trips or bookings. It only feeds the admin auto-fill button and the approximate dashboard total."
          >
            <TextInput
              type="number"
              step="0.0001"
              min="0"
              value={v.jpyPerInr}
              onChange={(e) => draft.setValue({ ...v, jpyPerInr: e.target.value })}
            />
          </Field>
          <Field label="Default currency">
            <Select
              value={v.defaultCurrency}
              onChange={(e) =>
                draft.setValue({
                  ...v,
                  defaultCurrency: e.target.value as "INR" | "JPY",
                })
              }
            >
              <option value="INR">INR (₹)</option>
              <option value="JPY">JPY (¥)</option>
            </Select>
          </Field>
        </div>
        <Toggle
          checked={v.showSwitcher}
          onChange={(showSwitcher) => draft.setValue({ ...v, showSwitcher })}
          label="Show currency switcher on the public site"
        />
      </section>
    </FormShell>
  );
}

export function PaymentInstructionsForm({
  settings,
}: {
  settings: PaymentInstructionsSetting;
}) {
  const run = useActionRunner();
  const draft = useDraft({ INR: settings.INR, JPY: settings.JPY });
  return (
    <FormShell
      hasChanges={draft.dirty}
      onDiscard={draft.reset}
      onSubmit={async () => {
        await run(updatePaymentInstructions(draft.value), messages.content.saved());
      }}
    >
      <section className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-5">
        <Field
          label="INR payment instructions"
          hint="Shown on booking pages for INR bookings."
        >
          <Textarea
            rows={8}
            value={draft.value.INR}
            maxLength={4000}
            onChange={(e) => draft.setValue({ ...draft.value, INR: e.target.value })}
          />
        </Field>
        <Field
          label="JPY payment instructions"
          hint="Shown on booking pages for JPY bookings."
        >
          <Textarea
            rows={8}
            value={draft.value.JPY}
            maxLength={4000}
            onChange={(e) => draft.setValue({ ...draft.value, JPY: e.target.value })}
          />
        </Field>
      </section>
    </FormShell>
  );
}

const legalPages: Array<{ key: keyof LegalSettings; label: string }> = [
  { key: "about", label: "About Us" },
  { key: "terms", label: "Terms & Conditions" },
  { key: "privacy", label: "Privacy Policy" },
  { key: "cancellation", label: "Cancellation Policy" },
];

export function LegalContentForm({
  legal,
  legalJa,
}: {
  legal: LegalSettings;
  legalJa: LegalSettings;
}) {
  const run = useActionRunner();
  const draft = useDraft({ en: legal, ja: legalJa });
  const [page, setPage] = useState<keyof LegalSettings>("about");
  const [lang, setLang] = useState<"en" | "ja">("en");

  return (
    <FormShell
      hasChanges={draft.dirty}
      onDiscard={draft.reset}
      onSubmit={async () => {
        await run(
          updateLegalPages({ ...draft.value.en, ja: draft.value.ja }),
          messages.content.saved()
        );
      }}
    >
      <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Page">
            <Select
              value={page}
              onChange={(e) => setPage(e.target.value as keyof LegalSettings)}
            >
              {legalPages.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Language">
            <Select
              value={lang}
              onChange={(e) => setLang(e.target.value as "en" | "ja")}
            >
              <option value="en">English</option>
              <option value="ja">日本語</option>
            </Select>
          </Field>
        </div>
        <Field
          label={`${legalPages.find((item) => item.key === page)?.label ?? ""} content (${lang === "ja" ? "日本語" : "English"})`}
          hint="Simple markdown. Raw HTML is not rendered — tags such as <script> show as text."
        >
          <Textarea
            rows={18}
            value={draft.value[lang][page]}
            maxLength={30000}
            onChange={(e) =>
              draft.setValue({
                ...draft.value,
                [lang]: { ...draft.value[lang], [page]: e.target.value },
              })
            }
          />
        </Field>
      </section>
    </FormShell>
  );
}

interface OfferDraft {
  id?: string;
  kind: "OFFER" | "DEAL";
  title: string;
  subtitle: string;
  image: string;
  tripId: string;
  priceInr: string;
  priceJpy: string;
  badge: string;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  sortOrder: string;
}

function blankOffer(sortOrder: number): OfferDraft {
  return {
    kind: "OFFER",
    title: "",
    subtitle: "",
    image: "",
    tripId: "",
    priceInr: "",
    priceJpy: "",
    badge: "",
    startsAt: "",
    endsAt: "",
    isActive: true,
    sortOrder: String(sortOrder),
  };
}

export function OffersManager({
  offers,
  trips,
}: {
  offers: AdminOfferRow[];
  trips: AdminTripOption[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [editing, setEditing] = useState<OfferDraft | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const openEdit = (offer: AdminOfferRow) => {
    setEditing({
      id: offer.id,
      kind: offer.kind,
      title: offer.title,
      subtitle: offer.subtitle ?? "",
      image: offer.image,
      tripId: offer.tripId ?? "",
      priceInr: offer.priceInr !== null ? String(offer.priceInr) : "",
      priceJpy: offer.priceJpy !== null ? String(offer.priceJpy) : "",
      badge: offer.badge ?? "",
      startsAt: toLocalInput(offer.startsAt),
      endsAt: toLocalInput(offer.endsAt),
      isActive: offer.isActive,
      sortOrder: String(offer.sortOrder),
    });
  };

  const move = async (id: string, direction: "up" | "down") => {
    setBusyId(id);
    try {
      const result = await moveOffer({ id, direction });
      if (!result.ok) throw new Error(result.error);
      toast.success(messages.content.reordered());
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : messages.common.genericFailure());
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm("Delete this offer/deal?")) return;
    setBusyId(id);
    try {
      const result = await deleteOffer(id);
      if (!result.ok) throw new Error(result.error);
      toast.success(messages.content.offerDeleted());
      if (editing?.id === id) setEditing(null);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : messages.common.genericFailure());
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-sans text-base font-bold text-slate-900">
            Offers &amp; deals
          </h2>
          <p className="text-xs text-slate-500">
            Linked trips take their price from the trip; unlinked offers can set a fixed ₹ and ¥ price.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing(blankOffer(offers.length))}
          className="rounded-xl bg-brand-dark px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark-2"
        >
          New offer
        </button>
      </div>

      {editing && (
        <OfferEditor
          draft={editing}
          setDraft={setEditing}
          trips={trips}
          onSaved={() => {
            setEditing(null);
            router.refresh();
          }}
          onCancel={() => setEditing(null)}
        />
      )}

      <div className="flex flex-col gap-2">
        {offers.length === 0 && (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-8 text-center text-sm text-slate-500">
            No offers or deals yet.
          </p>
        )}
        {offers.map((offer, index) => (
          <div
            key={offer.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4"
          >
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                {offer.title}
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                  {offer.kind}
                </span>
                {!offer.isActive && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                    Inactive
                  </span>
                )}
              </p>
              <p className="mt-0.5 truncate text-xs text-slate-500">
                {offer.tripTitle ? `Trip: ${offer.tripTitle}` : "Unlinked offer"} · sort {offer.sortOrder}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Move up"
                disabled={index === 0 || busyId === offer.id}
                onClick={() => void move(offer.id, "up")}
                className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-30"
              >
                ↑
              </button>
              <button
                type="button"
                aria-label="Move down"
                disabled={index === offers.length - 1 || busyId === offer.id}
                onClick={() => void move(offer.id, "down")}
                className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-30"
              >
                ↓
              </button>
              <button
                type="button"
                onClick={() => openEdit(offer)}
                className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Edit
              </button>
              <button
                type="button"
                disabled={busyId === offer.id}
                onClick={() => void remove(offer.id)}
                className="rounded-lg px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-40"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function OfferEditor({
  draft,
  setDraft,
  trips,
  onSaved,
  onCancel,
}: {
  draft: OfferDraft;
  setDraft: Dispatch<SetStateAction<OfferDraft | null>>;
  trips: AdminTripOption[];
  onSaved: () => void;
  onCancel: () => void;
}) {
  const toast = useToast();
  const update = (patch: Partial<OfferDraft>) =>
    setDraft((current) => (current ? { ...current, ...patch } : current));

  return (
    <FormShell
      className="rounded-2xl border border-slate-200 bg-white p-5"
      submitLabel={draft.id ? "Update offer" : "Create offer"}
      discardLabel="Cancel"
      hasChanges
      onDiscard={onCancel}
      onSubmit={async () => {
        const result = await saveOffer({
          id: draft.id,
          kind: draft.kind,
          title: draft.title,
          subtitle: draft.subtitle,
          image: draft.image,
          tripId: draft.tripId || null,
          priceInr: draft.tripId ? null : draft.priceInr,
          priceJpy: draft.tripId ? null : draft.priceJpy,
          badge: draft.badge,
          startsAt: fromLocalInput(draft.startsAt),
          endsAt: fromLocalInput(draft.endsAt),
          isActive: draft.isActive,
          sortOrder: draft.sortOrder,
        });
        if (!result.ok) throw new Error(result.error);
        toast.success(messages.content.offerSaved());
        onSaved();
      }}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Kind">
          <Select
            value={draft.kind}
            onChange={(e) => update({ kind: e.target.value as "OFFER" | "DEAL" })}
          >
            <option value="OFFER">Offer</option>
            <option value="DEAL">Deal</option>
          </Select>
        </Field>
        <Field label="Title" required>
          <TextInput
            value={draft.title}
            maxLength={160}
            onChange={(e) => update({ title: e.target.value })}
          />
        </Field>
        <Field label="Subtitle">
          <TextInput
            value={draft.subtitle}
            maxLength={240}
            onChange={(e) => update({ subtitle: e.target.value })}
          />
        </Field>
        <Field label="Badge">
          <TextInput
            value={draft.badge}
            maxLength={80}
            onChange={(e) => update({ badge: e.target.value })}
          />
        </Field>
        <div className="sm:col-span-2">
          <ImageUploader
            label="Image"
            folder="offers"
            value={draft.image || null}
            onChange={(url) => update({ image: url ?? "" })}
          />
        </div>
        <Field label="Linked trip" hint="Price comes from the trip when linked.">
          <Select
            value={draft.tripId}
            onChange={(e) => update({ tripId: e.target.value })}
          >
            <option value="">No linked trip (fixed price)</option>
            {trips.map((trip) => (
              <option key={trip.id} value={trip.id}>
                {trip.title}
                {trip.status !== "PUBLISHED" ? ` (${trip.status})` : ""}
              </option>
            ))}
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Price ₹">
            <TextInput
              type="number"
              min="0"
              disabled={Boolean(draft.tripId)}
              value={draft.priceInr}
              onChange={(e) => update({ priceInr: e.target.value })}
            />
          </Field>
          <Field label="Price ¥">
            <TextInput
              type="number"
              min="0"
              disabled={Boolean(draft.tripId)}
              value={draft.priceJpy}
              onChange={(e) => update({ priceJpy: e.target.value })}
            />
          </Field>
        </div>
        <Field label="Starts at">
          <TextInput
            type="datetime-local"
            value={draft.startsAt}
            onChange={(e) => update({ startsAt: e.target.value })}
          />
        </Field>
        <Field label="Ends at">
          <TextInput
            type="datetime-local"
            value={draft.endsAt}
            onChange={(e) => update({ endsAt: e.target.value })}
          />
        </Field>
        <Field label="Sort order">
          <TextInput
            type="number"
            min="0"
            value={draft.sortOrder}
            onChange={(e) => update({ sortOrder: e.target.value })}
          />
        </Field>
        <div className="flex items-end">
          <Toggle
            checked={draft.isActive}
            onChange={(isActive) => update({ isActive })}
            label="Active"
          />
        </div>
      </div>
    </FormShell>
  );
}

interface FaqDraft {
  id?: string;
  question: string;
  answer: string;
  sortOrder: string;
  isActive: boolean;
}

function blankFaq(sortOrder: number): FaqDraft {
  return { question: "", answer: "", sortOrder: String(sortOrder), isActive: true };
}

export function FaqsManager({ faqs }: { faqs: AdminFaqRow[] }) {
  const router = useRouter();
  const toast = useToast();
  const [editing, setEditing] = useState<FaqDraft | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const move = async (id: string, direction: "up" | "down") => {
    setBusyId(id);
    try {
      const result = await moveFaq({ id, direction });
      if (!result.ok) throw new Error(result.error);
      toast.success(messages.content.reordered());
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : messages.common.genericFailure());
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm("Delete this FAQ?")) return;
    setBusyId(id);
    try {
      const result = await deleteFaq(id);
      if (!result.ok) throw new Error(result.error);
      toast.success(messages.content.faqDeleted());
      if (editing?.id === id) setEditing(null);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : messages.common.genericFailure());
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-sans text-base font-bold text-slate-900">FAQs</h2>
          <p className="text-xs text-slate-500">
            Active FAQs appear on the homepage and /faq.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing(blankFaq(faqs.length))}
          className="rounded-xl bg-brand-dark px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark-2"
        >
          New FAQ
        </button>
      </div>

      {editing && (
        <FaqEditor
          draft={editing}
          setDraft={setEditing}
          onSaved={() => {
            setEditing(null);
            router.refresh();
          }}
          onCancel={() => setEditing(null)}
        />
      )}

      <div className="flex flex-col gap-2">
        {faqs.length === 0 && (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-8 text-center text-sm text-slate-500">
            No FAQs yet.
          </p>
        )}
        {faqs.map((faq, index) => (
          <div
            key={faq.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4"
          >
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <span className="truncate">{faq.question}</span>
                {!faq.isActive && (
                  <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                    Inactive
                  </span>
                )}
              </p>
              <p className="mt-0.5 truncate text-xs text-slate-500">
                sort {faq.sortOrder}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Move up"
                disabled={index === 0 || busyId === faq.id}
                onClick={() => void move(faq.id, "up")}
                className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-30"
              >
                ↑
              </button>
              <button
                type="button"
                aria-label="Move down"
                disabled={index === faqs.length - 1 || busyId === faq.id}
                onClick={() => void move(faq.id, "down")}
                className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-30"
              >
                ↓
              </button>
              <button
                type="button"
                onClick={() =>
                  setEditing({
                    id: faq.id,
                    question: faq.question,
                    answer: faq.answer,
                    sortOrder: String(faq.sortOrder),
                    isActive: faq.isActive,
                  })
                }
                className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Edit
              </button>
              <button
                type="button"
                disabled={busyId === faq.id}
                onClick={() => void remove(faq.id)}
                className="rounded-lg px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-40"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function FaqEditor({
  draft,
  setDraft,
  onSaved,
  onCancel,
}: {
  draft: FaqDraft;
  setDraft: Dispatch<SetStateAction<FaqDraft | null>>;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const toast = useToast();
  const update = (patch: Partial<FaqDraft>) =>
    setDraft((current) => (current ? { ...current, ...patch } : current));

  return (
    <FormShell
      className="rounded-2xl border border-slate-200 bg-white p-5"
      submitLabel={draft.id ? "Update FAQ" : "Create FAQ"}
      discardLabel="Cancel"
      hasChanges
      onDiscard={onCancel}
      onSubmit={async () => {
        const result = await saveFaq({
          id: draft.id,
          question: draft.question,
          answer: draft.answer,
          sortOrder: draft.sortOrder,
          isActive: draft.isActive,
        });
        if (!result.ok) throw new Error(result.error);
        toast.success(messages.content.faqSaved());
        onSaved();
      }}
    >
      <div className="flex flex-col gap-4">
        <Field label="Question" required>
          <TextInput
            value={draft.question}
            maxLength={300}
            onChange={(e) => update({ question: e.target.value })}
          />
        </Field>
        <Field label="Answer" required>
          <Textarea
            rows={5}
            value={draft.answer}
            maxLength={3000}
            onChange={(e) => update({ answer: e.target.value })}
          />
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Sort order">
            <TextInput
              type="number"
              min="0"
              value={draft.sortOrder}
              onChange={(e) => update({ sortOrder: e.target.value })}
            />
          </Field>
          <div className="flex items-end">
            <Toggle
              checked={draft.isActive}
              onChange={(isActive) => update({ isActive })}
              label="Active"
            />
          </div>
        </div>
      </div>
    </FormShell>
  );
}
