"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useConfirm } from "@/components/feedback/ConfirmDialog";
import { useToast } from "@/components/feedback/ToastProvider";
import Field from "@/components/admin/kit/Field";
import FormShell from "@/components/admin/kit/FormShell";
import ImageUploader from "@/components/admin/kit/ImageUploader";
import Textarea from "@/components/admin/kit/Textarea";
import TextInput from "@/components/admin/kit/TextInput";
import Toggle from "@/components/admin/kit/Toggle";
import { adminLabelClass } from "@/components/admin/kit/fieldStyles";
import { messages } from "@/lib/messages";
import { updateCountry } from "@/server/actions/destinations";
import type { AdminDestination } from "@/types/admin";

interface DestinationFormValues {
  tagline: string;
  description: string;
  bestTime: string;
  visaNote: string;
  heroImage: string | null;
  cardImage: string | null;
  sortOrder: string;
  isActive: boolean;
}

function toFormValues(country: AdminDestination): DestinationFormValues {
  return {
    tagline: country.tagline,
    description: country.description,
    bestTime: country.bestTime,
    visaNote: country.visaNote,
    heroImage: country.heroImage,
    cardImage: country.cardImage,
    sortOrder: String(country.sortOrder),
    isActive: country.isActive,
  };
}

export default function DestinationForm({
  country,
}: {
  country: AdminDestination;
}) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();

  const [values, setValues] = useState<DestinationFormValues>(() =>
    toFormValues(country)
  );
  const [baseline, setBaseline] = useState<DestinationFormValues>(() =>
    toFormValues(country)
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const update = <K extends keyof DestinationFormValues>(
    key: K,
    value: DestinationFormValues[K]
  ) => {
    setValues((previous) => ({ ...previous, [key]: value }));
    setFieldErrors((previous) => {
      if (!previous[key]) return previous;
      const next = { ...previous };
      delete next[key];
      return next;
    });
  };

  const hasChanges = JSON.stringify(values) !== JSON.stringify(baseline);

  const handleActiveChange = async (next: boolean) => {
    if (!next && values.isActive) {
      const confirmed = await confirm({
        title: `Hide ${country.name}?`,
        description: messages.destinations.hideConfirm(
          country.name,
          country.publishedTrips
        ),
        confirmLabel: "Hide destination",
        cancelLabel: "Cancel",
        tone: "danger",
      });
      if (!confirmed) return;
    }
    update("isActive", next);
  };

  const handleSubmit = async () => {
    setFieldErrors({});
    const result = await updateCountry({
      slug: country.slug,
      tagline: values.tagline,
      description: values.description,
      bestTime: values.bestTime,
      visaNote: values.visaNote,
      heroImage: values.heroImage ?? "",
      cardImage: values.cardImage ?? "",
      sortOrder: values.sortOrder,
      isActive: values.isActive,
    });

    if (!result.ok) {
      setFieldErrors(result.fieldErrors ?? {});
      toast.error(result.error);
      throw new Error(result.error);
    }

    setBaseline({ ...values });
    toast.success(messages.destinations.saved());
    router.refresh();
  };

  const handleDiscard = () => {
    setValues(baseline);
    setFieldErrors({});
  };

  return (
    <FormShell
      onSubmit={handleSubmit}
      onDiscard={handleDiscard}
      hasChanges={hasChanges}
      submitLabel="Save destination"
    >
      <div className="flex flex-col gap-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="font-sans text-base font-bold text-slate-900">
            Page copy
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Shown on the public destination hero, cards and destination page.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Field
              label="Country name"
              hint="Country names and URL slugs are fixed."
            >
              <TextInput value={country.name} readOnly disabled />
            </Field>

            <Field label="URL slug" hint={`/destinations/${country.slug}`}>
              <TextInput value={country.slug} readOnly disabled />
            </Field>

            <Field
              label="Tagline"
              required
              error={fieldErrors.tagline}
              hint="Short line shown on destination cards."
              className="lg:col-span-2"
            >
              <TextInput
                value={values.tagline}
                onChange={(event) => update("tagline", event.target.value)}
                maxLength={160}
                invalid={Boolean(fieldErrors.tagline)}
              />
            </Field>

            <Field
              label="Description"
              required
              error={fieldErrors.description}
              className="lg:col-span-2"
            >
              <Textarea
                rows={5}
                value={values.description}
                onChange={(event) => update("description", event.target.value)}
                maxLength={4000}
                invalid={Boolean(fieldErrors.description)}
              />
            </Field>

            <Field
              label="Best time to visit"
              required
              error={fieldErrors.bestTime}
            >
              <TextInput
                value={values.bestTime}
                onChange={(event) => update("bestTime", event.target.value)}
                maxLength={160}
                invalid={Boolean(fieldErrors.bestTime)}
              />
            </Field>

            <Field label="Visa note" required error={fieldErrors.visaNote}>
              <Textarea
                rows={4}
                value={values.visaNote}
                onChange={(event) => update("visaNote", event.target.value)}
                maxLength={2000}
                invalid={Boolean(fieldErrors.visaNote)}
              />
            </Field>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="font-sans text-base font-bold text-slate-900">
            Images
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Hero image appears on the country page; card image appears on the
            destinations picker.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-2">
            <ImageUploader
              label="Hero image"
              hint="JPG, PNG or WebP up to 5 MB. Wide image recommended."
              folder="destinations"
              value={values.heroImage}
              onChange={(url) => update("heroImage", url)}
              error={fieldErrors.heroImage}
            />
            <ImageUploader
              label="Card image"
              hint="JPG, PNG or WebP up to 5 MB. Shown on the destination cards."
              folder="destinations"
              value={values.cardImage}
              onChange={(url) => update("cardImage", url)}
              error={fieldErrors.cardImage}
            />
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="font-sans text-base font-bold text-slate-900">
            Visibility &amp; ordering
          </h2>

          <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Field
              label="Sort order"
              hint="Lower numbers appear first on the destinations picker."
              error={fieldErrors.sortOrder}
            >
              <TextInput
                type="number"
                min={0}
                max={9999}
                value={values.sortOrder}
                onChange={(event) => update("sortOrder", event.target.value)}
                invalid={Boolean(fieldErrors.sortOrder)}
              />
            </Field>

            <div className="flex flex-col gap-1.5">
              <span className={adminLabelClass}>Status</span>
              <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-3">
                <Toggle
                  checked={values.isActive}
                  onChange={(next) => void handleActiveChange(next)}
                  label={
                    values.isActive
                      ? "Live on the public site"
                      : "Hidden from the public site"
                  }
                  description={`When hidden, ${country.name} and its ${country.publishedTrips} published trips are not shown publicly.`}
                />
              </div>
              {fieldErrors.isActive && (
                <p role="alert" className="text-xs font-medium text-red-600">
                  {fieldErrors.isActive}
                </p>
              )}
            </div>
          </div>
        </section>
      </div>
    </FormShell>
  );
}
