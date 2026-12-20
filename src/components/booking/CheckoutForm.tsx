"use client";

import { useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Price from "@/components/currency/Price";
import FormError from "@/components/feedback/FormError";
import { useToast } from "@/components/feedback/ToastProvider";
import Spinner from "@/components/ui/Spinner";
import {
  CURRENCIES,
  type Currency,
} from "@/config/currency";
import {
  MAX_SPECIAL_REQUESTS,
  MAX_TRAVELLERS,
  travellerKindForAge,
  type TravellerKind,
} from "@/config/booking";
import { normalizePhone } from "@/lib/booking/phone";
import { formatDate } from "@/lib/format";
import { getIcon } from "@/lib/icons";
import { messages } from "@/lib/messages";
import { useRealtimeTable } from "@/lib/realtime/useRealtime";
import { createBooking } from "@/server/actions/bookings";
import { calculateTotal } from "@/server/domain/pricing";
import type { CheckoutData } from "@/types/booking";

const Lock = getIcon("Lock");
const Check = getIcon("Check");

interface TravellerDraft {
  fullName: string;
  age: string;
  passportNumber: string;
  nationality: string;
}

function initialTravellers(adults: number, children: number): TravellerDraft[] {
  return [
    ...Array.from({ length: adults }, () => ({
      fullName: "",
      age: "",
      passportNumber: "",
      nationality: "India",
    })),
    ...Array.from({ length: children }, () => ({
      fullName: "",
      age: "",
      passportNumber: "",
      nationality: "India",
    })),
  ];
}

const inputClass = (invalid: boolean) =>
  `w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition-colors placeholder:text-body/70 focus:ring-2 focus:ring-tours-purple/40 ${
    invalid ? "border-red-300" : "border-line"
  }`;

const labelClass = "block text-sm font-semibold text-ink";

export default function CheckoutForm({ data }: { data: CheckoutData }) {
  const router = useRouter();
  const toast = useToast();

  const [contactName, setContactName] = useState(data.contact.name);
  const [contactPhone, setContactPhone] = useState(data.contact.phone);
  const [travellers, setTravellers] = useState<TravellerDraft[]>(() =>
    initialTravellers(data.adults, data.children)
  );
  const [currency, setCurrency] = useState<Currency>(data.defaultCurrency);
  const [specialRequests, setSpecialRequests] = useState("");
  const [agree, setAgree] = useState(false);
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submittingRef = useRef(false);
  const idempotencyRef = useRef<string | null>(null);

  useRealtimeTable({
    table: "trip_prices",
    filter: `trip_id=eq.${data.trip.id}`,
    events: ["INSERT", "UPDATE", "DELETE"],
    onEvent: () => {
      toast.info(messages.realtime.priceUpdated());
      router.refresh();
    },
  });

  useRealtimeTable<{ price_overrides?: unknown }>({
    table: "departures",
    filter: `id=eq.${data.departure.id}`,
    events: ["UPDATE"],
    onEvent: (change) => {
      const nextPrice = change.new.price_overrides ?? null;
      const currentPrice = data.departure.priceOverrides ?? null;
      if (JSON.stringify(nextPrice) !== JSON.stringify(currentPrice)) {
        toast.info(messages.realtime.priceUpdated());
      }
      router.refresh();
    },
  });

  let totals: ReturnType<typeof calculateTotal> | null = null;
  try {
    totals = calculateTotal({
      adults: data.adults,
      children: data.children,
      currency,
      trip: { prices: data.prices },
      departure: { priceOverrides: data.departure.priceOverrides },
    });
  } catch {
    totals = null;
  }

  const travellerCountLabel = `${data.adults} ${
    data.adults === 1 ? "adult" : "adults"
  }${
    data.children > 0
      ? ` + ${data.children} ${data.children === 1 ? "child" : "children"}`
      : ""
  }`;

  const seatsText =
    data.departure.seatsLeft === 0
      ? "Sold out"
      : data.departure.seatsLeft <= 5
        ? `Only ${data.departure.seatsLeft} seats left`
        : `${data.departure.seatsLeft} seats left on ${formatDate(data.departure.startDate)}`;

  function updateTraveller(
    index: number,
    field: keyof TravellerDraft,
    value: string
  ) {
    setTravellers((current) =>
      current.map((traveller, i) =>
        i === index ? { ...traveller, [field]: value } : traveller
      )
    );
  }

  function kindForDraft(index: number, draft: TravellerDraft): TravellerKind {
    const age = Number(draft.age);
    if (draft.age.trim() !== "" && Number.isInteger(age) && age >= 0) {
      return travellerKindForAge(age);
    }
    return index < data.adults ? "ADULT" : "CHILD";
  }

  function validate(): {
    ok: boolean;
    nextErrors: Record<string, string>;
    phone: string;
    parsedTravellers: Array<{
      fullName: string;
      age: number;
      passportNumber: string;
      nationality: string;
    }>;
  } {
    const nextErrors: Record<string, string> = {};

    if (contactName.trim().length < 2) {
      nextErrors.contactName = "Enter the lead contact's full name.";
    }

    const phone = normalizePhone(contactPhone);
    if (!phone.ok) {
      nextErrors.contactPhone = messages.booking.phoneInvalid();
    }

    const parsedTravellers: Array<{
      fullName: string;
      age: number;
      passportNumber: string;
      nationality: string;
    }> = [];

    travellers.forEach((traveller, index) => {
      if (traveller.fullName.trim().length < 2) {
        nextErrors[`travellers.${index}.fullName`] =
          "Enter the traveller's full name as on their passport.";
      }
      const age = Number(traveller.age);
      if (
        traveller.age.trim() === "" ||
        !Number.isInteger(age) ||
        age < 0 ||
        age > 120
      ) {
        nextErrors[`travellers.${index}.age`] = "Enter a valid age.";
      }
      parsedTravellers.push({
        fullName: traveller.fullName.trim(),
        age,
        passportNumber: traveller.passportNumber.trim(),
        nationality: traveller.nationality.trim() || "India",
      });
    });

    const adultKinds = parsedTravellers.filter(
      (traveller) =>
        Number.isInteger(traveller.age) &&
        travellerKindForAge(traveller.age) === "ADULT"
    ).length;
    const childKinds = parsedTravellers.length - adultKinds;
    if (
      Object.keys(nextErrors).some((key) => key.startsWith("travellers.")) ===
        false &&
      (adultKinds !== data.adults || childKinds !== data.children)
    ) {
      nextErrors.travellers = messages.booking.travellersMismatch();
    }

    if (specialRequests.length > MAX_SPECIAL_REQUESTS) {
      nextErrors.specialRequests = messages.booking.specialRequestsLong();
    }

    if (!agree) {
      nextErrors.agree = messages.booking.termsRequired();
    }

    return {
      ok: Object.keys(nextErrors).length === 0,
      nextErrors,
      phone: phone.ok ? phone.phone : "",
      parsedTravellers,
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || submittingRef.current) return;

    setErrorMessage(null);
    const validation = validate();
    if (!validation.ok) {
      setErrors(validation.nextErrors);
      setErrorMessage(messages.booking.checkForm());
      toast.error(messages.booking.checkForm());
      return;
    }

    if (!idempotencyRef.current) {
      idempotencyRef.current =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `booking-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    }

    submittingRef.current = true;
    setPending(true);
    const handle = toast.loading(messages.booking.loading());

    try {
      const result = await createBooking({
        slug: data.trip.slug,
        departureId: data.departure.id,
        adults: data.adults,
        children: data.children,
        currency,
        contactName: contactName.trim(),
        contactPhone: validation.phone,
        travellers: validation.parsedTravellers,
        specialRequests: specialRequests.trim(),
        agree: true,
        idempotencyKey: idempotencyRef.current,
      });

      if (!result.ok) {
        handle.update(result.error, { kind: "error" });
        setErrors(result.fieldErrors ?? {});
        setErrorMessage(result.error);
        if (result.fieldErrors?.seats || result.fieldErrors?.departureId) {
          router.refresh();
        }
        return;
      }

      handle.update(messages.booking.success(result.data.ref), {
        kind: "success",
      });
      router.push(`/bookings/${result.data.ref}`);
      router.refresh();
    } catch {
      const failure = messages.common.genericFailure();
      handle.update(failure, { kind: "error" });
      setErrorMessage(failure);
    } finally {
      submittingRef.current = false;
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-busy={pending}
      className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start"
    >
      <div className="flex min-w-0 flex-col gap-6">
        <FormError
          message={
            errorMessage ??
            errors.travellers ??
            errors.seats ??
            errors.departureId ??
            null
          }
        />

        <section className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
          <h2 className="font-display text-lg font-bold text-ink">
            Contact details
          </h2>
          <p className="mt-1 text-xs text-body">
            We&apos;ll use these to reach you about this booking request.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="contactName" className={labelClass}>
                Full name
              </label>
              <input
                id="contactName"
                name="contactName"
                type="text"
                autoComplete="name"
                value={contactName}
                onChange={(event) => setContactName(event.target.value)}
                aria-invalid={errors.contactName ? true : undefined}
                aria-describedby={
                  errors.contactName ? "contactName-error" : undefined
                }
                className={`mt-1.5 ${inputClass(Boolean(errors.contactName))}`}
              />
              {errors.contactName && (
                <p
                  id="contactName-error"
                  className="mt-1 text-xs text-red-600"
                >
                  {errors.contactName}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="contactEmail" className={labelClass}>
                Email
              </label>
              <input
                id="contactEmail"
                name="contactEmail"
                type="email"
                value={data.contact.email}
                readOnly
                aria-readonly="true"
                className={`mt-1.5 cursor-default ${inputClass(false)} bg-cream/60`}
              />
            </div>
            <div>
              <label htmlFor="contactPhone" className={labelClass}>
                Phone
              </label>
              <input
                id="contactPhone"
                name="contactPhone"
                type="tel"
                autoComplete="tel"
                placeholder="+91 98765 43210 or +81 90 1234 5678"
                value={contactPhone}
                onChange={(event) => setContactPhone(event.target.value)}
                aria-invalid={errors.contactPhone ? true : undefined}
                aria-describedby={
                  errors.contactPhone ? "contactPhone-error" : "contactPhone-hint"
                }
                className={`mt-1.5 ${inputClass(Boolean(errors.contactPhone))}`}
              />
              {errors.contactPhone ? (
                <p
                  id="contactPhone-error"
                  className="mt-1 text-xs text-red-600"
                >
                  {errors.contactPhone}
                </p>
              ) : (
                <p id="contactPhone-hint" className="mt-1 text-xs text-body">
                  India (+91) or Japan (+81) number.
                </p>
              )}
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-ink">
                Travellers
              </h2>
              <p className="mt-1 text-xs text-body">
                One card per person. Kind is set automatically from age
                (under 12 = child). You can book up to {MAX_TRAVELLERS}{" "}
                travellers at once.
              </p>
            </div>
            <span className="rounded-full bg-cream px-3 py-1 text-xs font-semibold text-ink">
              {travellerCountLabel}
            </span>
          </div>

          <div className="mt-4 flex flex-col gap-4">
            {travellers.map((traveller, index) => {
              const kind = kindForDraft(index, traveller);
              const nameError = errors[`travellers.${index}.fullName`];
              const ageError = errors[`travellers.${index}.age`];
              const passportError = errors[`travellers.${index}.passportNumber`];
              const nationalityError = errors[`travellers.${index}.nationality`];
              return (
                <div
                  key={index}
                  className="rounded-xl border border-line bg-cream/30 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-ink">
                      Traveller {index + 1}
                    </h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        kind === "ADULT"
                          ? "bg-tours-purple-soft text-tours-purple"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      Kind: {kind === "ADULT" ? "Adult" : "Child"} (auto)
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor={`traveller-${index}-fullName`}
                        className={labelClass}
                      >
                        Full name (as on passport)
                      </label>
                      <input
                        id={`traveller-${index}-fullName`}
                        type="text"
                        autoComplete="off"
                        value={traveller.fullName}
                        onChange={(event) =>
                          updateTraveller(index, "fullName", event.target.value)
                        }
                        aria-invalid={nameError ? true : undefined}
                        className={`mt-1.5 ${inputClass(Boolean(nameError))}`}
                      />
                      {nameError && (
                        <p className="mt-1 text-xs text-red-600">{nameError}</p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor={`traveller-${index}-age`}
                        className={labelClass}
                      >
                        Age
                      </label>
                      <input
                        id={`traveller-${index}-age`}
                        type="number"
                        min={0}
                        max={120}
                        inputMode="numeric"
                        value={traveller.age}
                        onChange={(event) =>
                          updateTraveller(index, "age", event.target.value)
                        }
                        aria-invalid={ageError ? true : undefined}
                        className={`mt-1.5 ${inputClass(Boolean(ageError))}`}
                      />
                      {ageError && (
                        <p className="mt-1 text-xs text-red-600">{ageError}</p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor={`traveller-${index}-nationality`}
                        className={labelClass}
                      >
                        Nationality
                      </label>
                      <input
                        id={`traveller-${index}-nationality`}
                        type="text"
                        value={traveller.nationality}
                        onChange={(event) =>
                          updateTraveller(
                            index,
                            "nationality",
                            event.target.value
                          )
                        }
                        aria-invalid={nationalityError ? true : undefined}
                        className={`mt-1.5 ${inputClass(Boolean(nationalityError))}`}
                      />
                      {nationalityError && (
                        <p className="mt-1 text-xs text-red-600">
                          {nationalityError}
                        </p>
                      )}
                    </div>
                    <div className="sm:col-span-2">
                      <label
                        htmlFor={`traveller-${index}-passport`}
                        className={labelClass}
                      >
                        Passport number{" "}
                        <span className="font-normal text-body">(optional)</span>
                      </label>
                      <input
                        id={`traveller-${index}-passport`}
                        type="text"
                        autoComplete="off"
                        value={traveller.passportNumber}
                        onChange={(event) =>
                          updateTraveller(
                            index,
                            "passportNumber",
                            event.target.value
                          )
                        }
                        aria-invalid={passportError ? true : undefined}
                        aria-describedby={`traveller-${index}-passport-hint`}
                        className={`mt-1.5 ${inputClass(Boolean(passportError))}`}
                      />
                      {passportError ? (
                        <p className="mt-1 text-xs text-red-600">
                          {passportError}
                        </p>
                      ) : (
                        <p
                          id={`traveller-${index}-passport-hint`}
                          className="mt-1 text-xs text-body"
                        >
                          You can add this later.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {errors.travellers && (
            <p className="mt-3 text-xs text-red-600">{errors.travellers}</p>
          )}
        </section>

        <section className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
          <h2 className="font-display text-lg font-bold text-ink">
            Currency &amp; requests
          </h2>

          <div className="mt-3">
            <p className="text-sm font-semibold text-ink">
              You will be charged in{" "}
              <span className="text-tours-purple">
                {CURRENCIES[currency].symbol} {currency}
              </span>
            </p>
            <div
              role="group"
              aria-label="Booking currency"
              className="mt-2 flex flex-wrap gap-2"
            >
              {(["INR", "JPY"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={currency === option}
                  disabled={pending}
                  onClick={() => setCurrency(option)}
                  className={`rounded-xl border px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                    currency === option
                      ? "border-tours-purple bg-tours-purple-soft text-tours-purple"
                      : "border-line bg-white text-ink hover:bg-cream"
                  }`}
                >
                  {CURRENCIES[option].symbol} {option}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-body">
              Locked when you submit this request.
            </p>
          </div>

          <div className="mt-4">
            <label htmlFor="specialRequests" className={labelClass}>
              Special requests{" "}
              <span className="font-normal text-body">(optional)</span>
            </label>
            <textarea
              id="specialRequests"
              name="specialRequests"
              rows={4}
              maxLength={MAX_SPECIAL_REQUESTS}
              value={specialRequests}
              onChange={(event) => setSpecialRequests(event.target.value)}
              aria-invalid={errors.specialRequests ? true : undefined}
              className={`mt-1.5 ${inputClass(Boolean(errors.specialRequests))}`}
            />
            <div className="mt-1 flex items-center justify-between gap-2">
              {errors.specialRequests ? (
                <p className="text-xs text-red-600">
                  {errors.specialRequests}
                </p>
              ) : (
                <span />
              )}
              <span className="text-xs text-body">
                {specialRequests.length}/{MAX_SPECIAL_REQUESTS}
              </span>
            </div>
          </div>

          <div className="mt-4">
            <label className="flex items-start gap-2.5 text-sm text-body">
              <input
                type="checkbox"
                checked={agree}
                onChange={(event) => setAgree(event.target.checked)}
                aria-invalid={errors.agree ? true : undefined}
                aria-describedby={errors.agree ? "agree-error" : undefined}
                className="mt-0.5 h-4 w-4 rounded border-line text-tours-purple accent-tours-purple"
              />
              <span>
                I agree to the{" "}
                <Link
                  href="/terms"
                  target="_blank"
                  className="font-semibold text-tours-purple hover:underline"
                >
                  Terms
                </Link>{" "}
                and{" "}
                <Link
                  href="/cancellation"
                  target="_blank"
                  className="font-semibold text-tours-purple hover:underline"
                >
                  Cancellation policy
                </Link>
              </span>
            </label>
            {errors.agree && (
              <p id="agree-error" className="mt-1 text-xs text-red-600">
                {errors.agree}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={pending}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-tours-purple to-[#b23fc0] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? (
              <>
                <Spinner size={16} />
                {messages.booking.loading()}
              </>
            ) : (
              <>
                Request booking
                <Check size={16} />
              </>
            )}
          </button>
        </section>
      </div>

      <aside className="lg:sticky lg:top-6">
        <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
          <div className="relative h-40 w-full">
            <Image
              src={data.trip.heroImage}
              alt={data.trip.title}
              fill
              sizes="(max-width: 1024px) 100vw, 360px"
              className="object-cover"
            />
          </div>
          <div className="p-5">
            <h2 className="font-display text-base font-bold text-ink">
              Booking summary
            </h2>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-tours-purple">
              {data.trip.countryName}
            </p>
            <h3 className="mt-1 font-display text-lg font-bold text-ink">
              {data.trip.title}
            </h3>
            <p className="mt-0.5 text-xs text-body">{data.trip.route}</p>

            <dl className="mt-4 flex flex-col gap-2 border-t border-line pt-4 text-sm">
              <div className="flex items-start justify-between gap-3">
                <dt className="text-body">Departure</dt>
                <dd className="text-right font-semibold text-ink">
                  {formatDate(data.departure.startDate)}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-body">Travellers</dt>
                <dd className="text-right font-semibold text-ink">
                  {travellerCountLabel}
                </dd>
              </div>
              <p
                className={`text-xs font-semibold ${
                  data.departure.seatsLeft <= 5
                    ? "text-amber-600"
                    : "text-body"
                }`}
              >
                {seatsText}
              </p>
            </dl>

            <div className="mt-4 border-t border-line pt-4">
              {totals ? (
                <>
                  <p className="text-xs leading-relaxed text-body">
                    {data.adults} {data.adults === 1 ? "adult" : "adults"} ×{" "}
                    <Price
                      amount={totals.adultPrice}
                      currency={totals.currency}
                      className="font-semibold text-ink"
                    />
                    {data.children > 0 && (
                      <>
                        {" "}
                        + {data.children}{" "}
                        {data.children === 1 ? "child" : "children"} ×{" "}
                        <Price
                          amount={totals.childPrice}
                          currency={totals.currency}
                          className="font-semibold text-ink"
                        />
                      </>
                    )}
                  </p>
                  <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
                    <span className="text-sm font-bold text-ink">Total</span>
                    <Price
                      amount={totals.total}
                      currency={totals.currency}
                      className="font-display text-2xl font-extrabold text-tours-purple"
                    />
                  </div>
                  <p className="mt-1 text-right text-xs text-body">
                    You will be charged in {CURRENCIES[totals.currency].symbol}{" "}
                    {totals.currency}
                  </p>
                </>
              ) : (
                <p className="text-sm text-red-600">
                  This trip isn&apos;t priced in {currency}.
                </p>
              )}
            </div>

            <div className="mt-4 flex items-start gap-2 rounded-xl bg-cream/70 p-3 text-xs text-body">
              <Lock
                size={14}
                className="mt-0.5 shrink-0 text-tours-purple"
                aria-hidden="true"
              />
              No payment is taken now. Our team will confirm availability and
              share payment details within 24 hours.
            </div>
          </div>
        </div>
      </aside>
    </form>
  );
}
