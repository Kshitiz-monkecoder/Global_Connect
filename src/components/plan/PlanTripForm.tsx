"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import FormError from "@/components/feedback/FormError";
import { useToast } from "@/components/feedback/ToastProvider";
import Spinner from "@/components/ui/Spinner";
import { CURRENCIES } from "@/config/currency";
import { useCurrency } from "@/components/currency/CurrencyProvider";
import {
  PLAN_COUNTRIES,
  PLAN_INTERESTS,
  PLAN_TRIP_LENGTHS,
} from "@/lib/enquiry/schemas";
import { getIcon } from "@/lib/icons";
import { messages } from "@/lib/messages";
import { MONTHS } from "@/lib/trips/filters";
import { createEnquiry } from "@/server/actions/enquiries";

const Send = getIcon("Send");
const Check = getIcon("Check");

const inputClass = (invalid: boolean) =>
  `mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition-colors placeholder:text-body/70 focus:ring-2 focus:ring-brand-gold/40 ${
    invalid ? "border-red-300" : "border-line"
  }`;

export default function PlanTripForm() {
  const currency = useCurrency();
  const bands = CURRENCIES[currency].budgetBands;
  const toast = useToast();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState<(typeof PLAN_COUNTRIES)[number]>(
    "India"
  );
  const [month, setMonth] = useState("");
  const [tripLength, setTripLength] = useState("");
  const [selectedBandId, setSelectedBandId] = useState("");
  const [travellers, setTravellers] = useState("2");
  const [interests, setInterests] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successRef, setSuccessRef] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const honeypotRef = useRef<HTMLInputElement>(null);
  const startedAtRef = useRef(0);
  const runningRef = useRef(false);

  useEffect(() => {
    startedAtRef.current = Date.now();
  }, []);

  const selectedBand = bands.find((band) => band.id === selectedBandId) ?? null;

  function toggleInterest(interest: string) {
    setInterests((current) =>
      current.includes(interest)
        ? current.filter((item) => item !== interest)
        : [...current, interest]
    );
  }

  function resetForm() {
    setName("");
    setEmail("");
    setPhone("");
    setCountry("India");
    setMonth("");
    setTripLength("");
    setSelectedBandId("");
    setTravellers("2");
    setInterests([]);
    setMessage("");
    setErrors({});
    setErrorMessage(null);
    startedAtRef.current = Date.now();
    if (honeypotRef.current) honeypotRef.current.value = "";
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || runningRef.current) return;

    if (!selectedBand) {
      setErrors({ budgetBand: "Choose a budget range." });
      setErrorMessage("Please check the highlighted fields.");
      toast.error(messages.booking.checkForm());
      return;
    }

    runningRef.current = true;
    setPending(true);
    setErrorMessage(null);
    const handle = toast.loading(messages.enquiry.loading());

    try {
      const result = await createEnquiry({
        source: "PLAN",
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        country,
        month,
        tripLength,
        currency,
        budgetBand: selectedBand.label,
        travellers,
        interests,
        message: message.trim(),
        website: honeypotRef.current?.value ?? "",
        startedAt: startedAtRef.current,
      });

      if (!result.ok) {
        handle.update(result.error, { kind: "error" });
        setErrors(result.fieldErrors ?? {});
        setErrorMessage(result.error);
        return;
      }

      handle.update(messages.enquiry.success(), { kind: "success" });
      setSuccessRef(result.data.ref);
      resetForm();
    } catch {
      const failure = messages.enquiry.failure();
      handle.update(failure, { kind: "error" });
      setErrorMessage(failure);
    } finally {
      runningRef.current = false;
      setPending(false);
    }
  }

  return (
    <div className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-7">
      {successRef && (
        <div
          role="status"
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3"
        >
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
              <Check size={14} />
            </span>
            <div>
              <p className="text-sm font-semibold text-ink">
                Trip request sent &mdash; Ref {successRef}
              </p>
              <p className="mt-0.5 text-xs text-body">
                Quote this reference when you contact us.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSuccessRef(null)}
            className="text-xs font-semibold text-emerald-700 hover:underline"
          >
            Plan another trip
          </button>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        aria-busy={pending}
        className="relative flex flex-col gap-4"
      >
        <input
          ref={honeypotRef}
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="pointer-events-none absolute -left-[9999px] h-0 w-0 opacity-0"
        />

        <FormError message={errorMessage} />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="planName"
              className="block text-sm font-semibold text-ink"
            >
              Name
            </label>
            <input
              id="planName"
              name="name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-invalid={errors.name ? true : undefined}
              className={inputClass(Boolean(errors.name))}
            />
            {errors.name && (
              <p className="mt-1 text-xs text-red-600">{errors.name}</p>
            )}
          </div>
          <div>
            <label
              htmlFor="planEmail"
              className="block text-sm font-semibold text-ink"
            >
              Email
            </label>
            <input
              id="planEmail"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={errors.email ? true : undefined}
              className={inputClass(Boolean(errors.email))}
            />
            {errors.email && (
              <p className="mt-1 text-xs text-red-600">{errors.email}</p>
            )}
          </div>
          <div>
            <label
              htmlFor="planPhone"
              className="block text-sm font-semibold text-ink"
            >
              Phone <span className="font-normal text-body">(optional)</span>
            </label>
            <input
              id="planPhone"
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder="+91 98765 43210 or +81 90 1234 5678"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              aria-invalid={errors.phone ? true : undefined}
              className={inputClass(Boolean(errors.phone))}
            />
            {errors.phone && (
              <p className="mt-1 text-xs text-red-600">{errors.phone}</p>
            )}
          </div>
          <div>
            <label
              htmlFor="planCountry"
              className="block text-sm font-semibold text-ink"
            >
              Country
            </label>
            <select
              id="planCountry"
              name="country"
              value={country}
              onChange={(event) =>
                setCountry(event.target.value as (typeof PLAN_COUNTRIES)[number])
              }
              className={inputClass(Boolean(errors.country))}
            >
              {PLAN_COUNTRIES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            {errors.country && (
              <p className="mt-1 text-xs text-red-600">{errors.country}</p>
            )}
          </div>
          <div>
            <label
              htmlFor="planMonth"
              className="block text-sm font-semibold text-ink"
            >
              Approximate month
            </label>
            <select
              id="planMonth"
              name="month"
              value={month}
              onChange={(event) => setMonth(event.target.value)}
              className={inputClass(false)}
            >
              <option value="">Flexible / not sure</option>
              {MONTHS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="planTripLength"
              className="block text-sm font-semibold text-ink"
            >
              Trip length
            </label>
            <select
              id="planTripLength"
              name="tripLength"
              value={tripLength}
              onChange={(event) => setTripLength(event.target.value)}
              aria-invalid={errors.tripLength ? true : undefined}
              className={inputClass(Boolean(errors.tripLength))}
            >
              <option value="">Select trip length</option>
              {PLAN_TRIP_LENGTHS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            {errors.tripLength && (
              <p className="mt-1 text-xs text-red-600">
                {errors.tripLength}
              </p>
            )}
          </div>
          <div>
            <label
              htmlFor="planBudget"
              className="block text-sm font-semibold text-ink"
            >
              Budget per person ({CURRENCIES[currency].symbol} {currency})
            </label>
            <select
              id="planBudget"
              name="budgetBand"
              value={selectedBand?.id ?? ""}
              onChange={(event) => setSelectedBandId(event.target.value)}
              aria-invalid={errors.budgetBand ? true : undefined}
              className={inputClass(Boolean(errors.budgetBand))}
            >
              <option value="">Select a budget range</option>
              {bands.map((band) => (
                <option key={band.id} value={band.id}>
                  {band.label}
                </option>
              ))}
            </select>
            {errors.budgetBand && (
              <p className="mt-1 text-xs text-red-600">{errors.budgetBand}</p>
            )}
          </div>
          <div>
            <label
              htmlFor="planTravellers"
              className="block text-sm font-semibold text-ink"
            >
              Travellers
            </label>
            <input
              id="planTravellers"
              name="travellers"
              type="number"
              min={1}
              max={20}
              inputMode="numeric"
              value={travellers}
              onChange={(event) => setTravellers(event.target.value)}
              aria-invalid={errors.travellers ? true : undefined}
              className={inputClass(Boolean(errors.travellers))}
            />
            {errors.travellers && (
              <p className="mt-1 text-xs text-red-600">{errors.travellers}</p>
            )}
          </div>
        </div>

        <fieldset>
          <legend className="text-sm font-semibold text-ink">
            Interests <span className="font-normal text-body">(optional)</span>
          </legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {PLAN_INTERESTS.map((interest) => {
              const active = interests.includes(interest);
              return (
                <button
                  key={interest}
                  type="button"
                  aria-pressed={active}
                  disabled={pending}
                  onClick={() => toggleInterest(interest)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                    active
                      ? "border-brand-gold bg-brand-gold/15 text-brand-dark"
                      : "border-line bg-white text-body hover:bg-cream"
                  }`}
                >
                  {interest}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div>
          <label
            htmlFor="planMessage"
            className="block text-sm font-semibold text-ink"
          >
            Tell us about your ideal trip
          </label>
          <textarea
            id="planMessage"
            name="message"
            rows={4}
            maxLength={2000}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            aria-invalid={errors.message ? true : undefined}
            aria-describedby="planMessage-hint"
            className={inputClass(Boolean(errors.message))}
          />
          <div className="mt-1 flex items-center justify-between gap-2">
            {errors.message ? (
              <p className="text-xs text-red-600">{errors.message}</p>
            ) : (
              <p id="planMessage-hint" className="text-xs text-body">
                10–2000 characters.
              </p>
            )}
            <span className="shrink-0 text-xs text-body">
              {message.length}/2000
            </span>
          </div>
        </div>

        <div className="pt-1">
          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-dark to-brand-gold-dark px-6 py-3.5 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? (
              <>
                <Spinner size={16} />
                {messages.enquiry.loading()}
              </>
            ) : (
              <>
                Send trip request
                <Send size={15} />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
