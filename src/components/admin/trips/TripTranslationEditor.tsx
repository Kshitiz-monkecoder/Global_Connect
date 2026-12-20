"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Field, FormShell, TextInput, Textarea } from "@/components/admin/kit";
import { useToast } from "@/components/feedback/ToastProvider";
import type { TripTranslationPayload } from "@/server/queries/trip-translations";
import { saveTripTranslation } from "@/server/actions/trip-translations";

function toDraft(payload: TripTranslationPayload | null) {
  return {
    title: payload?.title ?? "",
    route: payload?.route ?? "",
    summary: payload?.summary ?? "",
    about: payload?.about ?? "",
    highlights: (payload?.highlights ?? []).map((item) => item.label).join("\n"),
    itinerary: (payload?.itinerary ?? [])
      .map((item) =>
        [item.title ?? "", item.description ?? "", item.overnight ?? ""]
          .join(" | ")
          .replace(/\s*\|\s*$/, "")
      )
      .join("\n"),
    inclusions: (payload?.inclusions ?? []).join("\n"),
    exclusions: (payload?.exclusions ?? []).join("\n"),
    faqs: (payload?.faqs ?? [])
      .map((item) => `${item.question} | ${item.answer}`)
      .join("\n"),
  };
}

function lines(value: string): string[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

export default function TripTranslationEditor({
  tripId,
  initial,
}: {
  tripId: string;
  initial: TripTranslationPayload | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const [lang, setLang] = useState<"en" | "ja">("ja");
  const [draft, setDraft] = useState(() => toDraft(initial));
  const dirty = JSON.stringify(draft) !== JSON.stringify(toDraft(initial));
  const update = (patch: Partial<typeof draft>) =>
    setDraft((current) => ({ ...current, ...patch }));

  return (
    <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-sans text-base font-bold text-slate-900">
            Trip content language
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Edit Japanese trip content. Empty fields fall back to English on /ja.
          </p>
        </div>
        <div className="inline-flex rounded-xl border border-slate-200 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setLang("en")}
            className={`rounded-lg px-3 py-1.5 ${lang === "en" ? "bg-brand-dark text-white" : "text-slate-600"}`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => setLang("ja")}
            className={`rounded-lg px-3 py-1.5 ${lang === "ja" ? "bg-brand-dark text-white" : "text-slate-600"}`}
          >
            日本語
          </button>
        </div>
      </div>

      {lang === "en" ? (
        <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
          English content is edited in the trip sections above. Switch to 日本語
          to add or update Japanese translations.
        </p>
      ) : (
        <FormShell
          hasChanges={dirty}
          onDiscard={() => setDraft(toDraft(initial))}
          submitLabel="Save Japanese translation"
          onSubmit={async () => {
            const payload: TripTranslationPayload = {
              title: draft.title.trim() || undefined,
              route: draft.route.trim() || undefined,
              summary: draft.summary.trim() || undefined,
              about: draft.about.trim() || undefined,
              highlights: lines(draft.highlights).map((label) => ({
                icon: "Star",
                label,
              })),
              itinerary: lines(draft.itinerary).map((line, index) => {
                const [title = "", description = "", overnight = ""] = line
                  .split("|")
                  .map((part) => part.trim());
                return {
                  day: index + 1,
                  title,
                  description,
                  overnight: overnight || undefined,
                };
              }),
              inclusions: lines(draft.inclusions),
              exclusions: lines(draft.exclusions),
              faqs: lines(draft.faqs)
                .map((line) => {
                  const [question = "", ...rest] = line.split("|");
                  return {
                    question: question.trim(),
                    answer: rest.join("|").trim(),
                  };
                })
                .filter((item) => item.question && item.answer),
            };
            const result = await saveTripTranslation({ tripId, payload });
            if (!result.ok) throw new Error(result.error);
            toast.success("Japanese translation saved");
            router.refresh();
          }}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Title (JA)">
              <TextInput
                value={draft.title}
                maxLength={200}
                onChange={(e) => update({ title: e.target.value })}
              />
            </Field>
            <Field label="Route / cities (JA)">
              <TextInput
                value={draft.route}
                maxLength={300}
                onChange={(e) => update({ route: e.target.value })}
              />
            </Field>
            <Field label="Summary (JA)" className="sm:col-span-2">
              <TextInput
                value={draft.summary}
                maxLength={400}
                onChange={(e) => update({ summary: e.target.value })}
              />
            </Field>
            <Field label="About (JA)" className="sm:col-span-2">
              <Textarea
                rows={5}
                value={draft.about}
                onChange={(e) => update({ about: e.target.value })}
              />
            </Field>
            <Field label="Highlights (JA)" hint="One highlight per line.">
              <Textarea
                rows={5}
                value={draft.highlights}
                onChange={(e) => update({ highlights: e.target.value })}
              />
            </Field>
            <Field
              label="Itinerary (JA)"
              hint="One day per line: title | description | overnight"
            >
              <Textarea
                rows={5}
                value={draft.itinerary}
                onChange={(e) => update({ itinerary: e.target.value })}
              />
            </Field>
            <Field label="Inclusions (JA)" hint="One item per line.">
              <Textarea
                rows={4}
                value={draft.inclusions}
                onChange={(e) => update({ inclusions: e.target.value })}
              />
            </Field>
            <Field label="Exclusions (JA)" hint="One item per line.">
              <Textarea
                rows={4}
                value={draft.exclusions}
                onChange={(e) => update({ exclusions: e.target.value })}
              />
            </Field>
            <Field
              label="FAQs (JA)"
              hint="One per line: question | answer"
              className="sm:col-span-2"
            >
              <Textarea
                rows={4}
                value={draft.faqs}
                onChange={(e) => update({ faqs: e.target.value })}
              />
            </Field>
          </div>
        </FormShell>
      )}
    </section>
  );
}
