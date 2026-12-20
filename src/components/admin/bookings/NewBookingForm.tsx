"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Field from "@/components/admin/kit/Field";
import Select from "@/components/admin/kit/Select";
import Textarea from "@/components/admin/kit/Textarea";
import TextInput from "@/components/admin/kit/TextInput";
import Toggle from "@/components/admin/kit/Toggle";
import FormError from "@/components/feedback/FormError";
import { useToast } from "@/components/feedback/ToastProvider";
import {
  MAX_ADULTS,
  MAX_CHILDREN,
  MAX_SPECIAL_REQUESTS,
  MAX_TRAVELLERS,
  travellerKindForAge,
} from "@/config/booking";
import { PAYMENT_METHOD_OPTIONS } from "@/lib/admin/bookings";
import { formatDate, formatMoney } from "@/lib/format";
import { messages } from "@/lib/messages";
import {
  createAdminBooking,
  createClientAccount,
  findClientByEmail,
} from "@/server/actions/admin-bookings";
import { calculateTotal } from "@/server/domain/pricing";
import type {
  AdminBookableTrip,
  AdminBookingClient,
  AdminPaymentMethod,
} from "@/types/admin-bookings";

interface TravellerDraft {
  fullName: string;
  age: string;
  passportNumber: string;
  nationality: string;
}

function emptyTraveller(): TravellerDraft {
  return { fullName: "", age: "", passportNumber: "", nationality: "India" };
}

const sectionClass =
  "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6";
const primaryButtonClass =
  "inline-flex items-center justify-center rounded-xl bg-brand-dark px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark-2 disabled:cursor-not-allowed disabled:opacity-50";

export default function NewBookingForm({
  trips,
}: {
  trips: AdminBookableTrip[];
}) {
  const router = useRouter();
  const toast = useToast();

  const [email, setEmail] = useState("");
  const [client, setClient] = useState<AdminBookingClient | null>(null);
  const [lookupDone, setLookupDone] = useState(false);
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [creatingClient, setCreatingClient] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");

  const [tripId, setTripId] = useState("");
  const [departureId, setDepartureId] = useState("");
  const [currency, setCurrency] = useState<"INR" | "JPY">("INR");

  const [adults, setAdultsState] = useState(1);
  const [children, setChildrenState] = useState(0);
  const [travellers, setTravellers] = useState<TravellerDraft[]>([
    emptyTraveller(),
  ]);

  const [specialRequests, setSpecialRequests] = useState("");
  const [markConfirmed, setMarkConfirmed] = useState(false);
  const [recordPayment, setRecordPayment] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] =
    useState<AdminPaymentMethod>("CASH");
  const [paymentReference, setPaymentReference] = useState("");

  const [generalError, setGeneralError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  const selectedTrip = trips.find((trip) => trip.id === tripId) ?? null;
  const selectedDeparture =
    selectedTrip?.departures.find((dep) => dep.id === departureId) ?? null;

  let totals: ReturnType<typeof calculateTotal> | null = null;
  if (selectedTrip && selectedDeparture) {
    try {
      totals = calculateTotal({
        adults,
        children,
        currency,
        trip: { prices: selectedTrip.prices },
        departure: { priceOverrides: selectedDeparture.priceOverrides },
      });
    } catch {
      totals = null;
    }
  }

  const setCounts = (nextAdults: number, nextChildren: number) => {
    if (
      nextAdults < 1 ||
      nextAdults > MAX_ADULTS ||
      nextChildren < 0 ||
      nextChildren > MAX_CHILDREN ||
      nextAdults + nextChildren > MAX_TRAVELLERS
    ) {
      return;
    }
    setAdultsState(nextAdults);
    setChildrenState(nextChildren);
    const count = nextAdults + nextChildren;
    setTravellers((previous) =>
      Array.from({ length: count }, (_, index) =>
        previous[index] ? previous[index] : emptyTraveller()
      )
    );
    setErrors((previous) => {
      if (!previous.travellers) return previous;
      const next = { ...previous };
      delete next.travellers;
      return next;
    });
  };

  const updateTraveller = (
    index: number,
    field: keyof TravellerDraft,
    value: string
  ) => {
    setTravellers((previous) =>
      previous.map((traveller, position) =>
        position === index ? { ...traveller, [field]: value } : traveller
      )
    );
    setErrors((previous) => {
      const key = `travellers.${index}.${field}`;
      if (!previous[key]) return previous;
      const next = { ...previous };
      delete next[key];
      return next;
    });
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);
    if (client) setClient(null);
    if (lookupDone) setLookupDone(false);
    setLookupError(null);
    setCreateError(null);
  };

  const handleLookup = async () => {
    if (lookupBusy) return;
    const trimmed = email.trim();
    if (!trimmed) {
      setLookupError("Enter a client email first.");
      return;
    }
    setLookupBusy(true);
    setLookupError(null);
    setCreateError(null);
    const handle = toast.loading(messages.admin.clientLookupLoading());
    try {
      const result = await findClientByEmail(trimmed);
      if (!result.ok) {
        handle.update(result.error, { kind: "error" });
        setLookupError(result.fieldErrors?.email ?? result.error);
        return;
      }
      if (result.data.found && result.data.client) {
        const found = result.data.client;
        handle.update(messages.admin.clientFound(found.fullName || found.email), {
          kind: "success",
        });
        setClient(found);
        setLookupDone(true);
        if (!contactName && found.fullName) setContactName(found.fullName);
        if (!contactPhone && found.phone) setContactPhone(found.phone);
      } else {
        handle.update(messages.admin.clientNotFound(), { kind: "info" });
        setClient(null);
        setLookupDone(true);
      }
    } catch {
      handle.update(messages.common.genericFailure(), { kind: "error" });
    } finally {
      setLookupBusy(false);
    }
  };

  const handleCreateClient = async () => {
    if (creatingClient) return;
    if (!email.trim()) {
      setCreateError("Enter a client email first.");
      return;
    }
    if (contactName.trim().length < 2) {
      setCreateError("Enter the client's full name first.");
      return;
    }
    setCreatingClient(true);
    setCreateError(null);
    const handle = toast.loading(messages.admin.clientCreating());
    try {
      const result = await createClientAccount({
        email: email.trim(),
        fullName: contactName.trim(),
        phone: contactPhone.trim(),
      });
      if (!result.ok) {
        handle.update(result.error, { kind: "error" });
        setCreateError(result.fieldErrors?.email ?? result.error);
        setErrors((previous) => ({ ...previous, ...(result.fieldErrors ?? {}) }));
        return;
      }
      handle.update(messages.admin.clientCreated(result.data.fullName), {
        kind: "success",
      });
      setClient(result.data);
      setLookupDone(true);
      if (!contactName) setContactName(result.data.fullName);
      if (!contactPhone && result.data.phone) setContactPhone(result.data.phone);
    } catch {
      handle.update(messages.common.genericFailure(), { kind: "error" });
    } finally {
      setCreatingClient(false);
    }
  };

  const handleSubmit = async () => {
    if (pending) return;
    setGeneralError(null);
    const nextErrors: Record<string, string> = {};

    if (!client) nextErrors.clientId = "Find or create a client account first.";
    if (!tripId) nextErrors.tripId = "Select a trip.";
    if (!departureId) nextErrors.departureId = "Select a departure.";
    if (contactName.trim().length < 2) {
      nextErrors.contactName = "Enter the lead contact's full name.";
    }
    if (contactPhone.trim().length < 6) {
      nextErrors.contactPhone = "Enter a contact phone.";
    }
    let hasTravellerFieldError = false;
    travellers.forEach((traveller, index) => {
      if (traveller.fullName.trim().length < 2) {
        nextErrors[`travellers.${index}.fullName`] =
          "Enter the traveller's full name.";
        hasTravellerFieldError = true;
      }
      const age = Number(traveller.age);
      if (
        traveller.age.trim() === "" ||
        !Number.isInteger(age) ||
        age < 0 ||
        age > 120
      ) {
        nextErrors[`travellers.${index}.age`] = "Enter a valid age.";
        hasTravellerFieldError = true;
      }
    });
    if (!hasTravellerFieldError) {
      const adultKinds = travellers.filter(
        (traveller) => travellerKindForAge(Number(traveller.age)) === "ADULT"
      ).length;
      if (adultKinds !== adults || travellers.length - adultKinds !== children) {
        nextErrors.travellers = messages.booking.travellersMismatch();
      }
    }

    let paymentPayload: {
      amount: number;
      method: AdminPaymentMethod;
      reference: string;
    } | null = null;
    if (recordPayment) {
      const amount = Number(paymentAmount);
      if (
        paymentAmount.trim() === "" ||
        !Number.isInteger(amount) ||
        amount < 1
      ) {
        nextErrors["initialPayment.amount"] = "Enter a payment amount.";
      } else {
        paymentPayload = {
          amount,
          method: paymentMethod,
          reference: paymentReference.trim(),
        };
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setGeneralError(messages.booking.checkForm());
      toast.error(messages.booking.checkForm());
      return;
    }

    setErrors({});
    setPending(true);
    const handle = toast.loading(messages.admin.bookingCreating());
    try {
      const result = await createAdminBooking({
        clientId: client?.id ?? "",
        tripId,
        departureId,
        adults,
        children,
        currency,
        contactName: contactName.trim(),
        contactPhone: contactPhone.trim(),
        travellers: travellers.map((traveller) => ({
          fullName: traveller.fullName.trim(),
          age: Number(traveller.age),
          passportNumber: traveller.passportNumber.trim(),
          nationality: traveller.nationality.trim() || "India",
        })),
        specialRequests: specialRequests.trim(),
        markConfirmed,
        initialPayment: paymentPayload,
      });
      if (!result.ok) {
        handle.update(result.error, { kind: "error" });
        setErrors(result.fieldErrors ?? {});
        setGeneralError(result.error);
        return;
      }
      handle.update(messages.admin.bookingCreated(result.data.ref), {
        kind: "success",
      });
      router.push(`/admin/bookings/${result.data.id}`);
      router.refresh();
    } catch {
      handle.update(messages.common.genericFailure(), { kind: "error" });
      setGeneralError(messages.common.genericFailure());
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <FormError
        message={
          generalError ??
          errors.travellers ??
          errors.seats ??
          errors.clientId ??
          null
        }
      />

      {/* Client */}
      <section className={sectionClass}>
        <h2 className="font-sans text-base font-bold text-slate-900">Client</h2>
        <p className="mt-1 text-sm text-slate-500">
          Find an existing client by email, or create a new client account. New
          clients can log in using Forgot password.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-end gap-2">
              <Field
                label="Client email"
                required
                error={errors.email ?? lookupError}
                className="flex-1"
              >
                <TextInput
                  type="email"
                  value={email}
                  onChange={(event) => handleEmailChange(event.target.value)}
                  placeholder="client@example.com"
                  invalid={Boolean(errors.email ?? lookupError)}
                />
              </Field>
              <button
                type="button"
                disabled={lookupBusy}
                onClick={() => void handleLookup()}
                className="h-[42px] shrink-0 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {lookupBusy ? messages.admin.clientLookupLoading() : "Find client"}
              </button>
            </div>
            <p className="text-xs text-slate-500">
              The booking and client account use this email.
            </p>
          </div>

          <Field
            label="Lead contact name"
            required
            error={errors.contactName}
            hint="Also used as the client account name if one is created."
          >
            <TextInput
              value={contactName}
              onChange={(event) => setContactName(event.target.value)}
              maxLength={100}
              invalid={Boolean(errors.contactName)}
            />
          </Field>

          <Field
            label="Contact phone"
            required
            error={errors.contactPhone}
          >
            <TextInput
              type="tel"
              value={contactPhone}
              onChange={(event) => setContactPhone(event.target.value)}
              placeholder="+91 98765 43210 or +81 90 1234 5678"
              maxLength={30}
              invalid={Boolean(errors.contactPhone)}
            />
          </Field>
        </div>

        {client && (
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <span className="font-semibold">Client selected:</span>
            {client.fullName} · {client.email}
            {client.phone ? ` · ${client.phone}` : ""}
          </div>
        )}
        {errors.clientId && (
          <p role="alert" className="mt-3 text-xs font-medium text-red-600">
            {errors.clientId}
          </p>
        )}

        {lookupDone && !client && (
          <div className="mt-4 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <p>{lookupError ?? messages.admin.clientNotFound()}</p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={creatingClient || contactName.trim().length < 2}
                onClick={() => void handleCreateClient()}
                className="rounded-xl bg-brand-dark px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-dark-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {creatingClient
                  ? messages.admin.clientCreating()
                  : "Create client account"}
              </button>
              {contactName.trim().length < 2 && (
                <span className="text-xs">
                  Enter the lead contact name above first.
                </span>
              )}
            </div>
            {createError && (
              <p role="alert" className="text-xs font-medium text-red-600">
                {createError}
              </p>
            )}
          </div>
        )}
      </section>

      {/* Trip */}
      <section className={sectionClass}>
        <h2 className="font-sans text-base font-bold text-slate-900">
          Trip &amp; departure
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Field label="Trip" required error={errors.tripId}>
            <Select
              value={tripId}
              invalid={Boolean(errors.tripId)}
              onChange={(event) => {
                setTripId(event.target.value);
                setDepartureId("");
                setErrors((previous) => {
                  const next = { ...previous };
                  delete next.tripId;
                  delete next.departureId;
                  delete next.seats;
                  return next;
                });
              }}
            >
              <option value="">Select a trip…</option>
              {trips.map((trip) => (
                <option key={trip.id} value={trip.id}>
                  {trip.title} · {trip.countryName}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Departure" required error={errors.departureId ?? errors.seats}>
            <Select
              value={departureId}
              disabled={!selectedTrip}
              invalid={Boolean(errors.departureId ?? errors.seats)}
              onChange={(event) => {
                setDepartureId(event.target.value);
                setErrors((previous) => {
                  const next = { ...previous };
                  delete next.departureId;
                  delete next.seats;
                  return next;
                });
              }}
            >
              <option value="">
                {selectedTrip ? "Select a departure…" : "Select a trip first"}
              </option>
              {(selectedTrip?.departures ?? []).map((departure) => (
                <option
                  key={departure.id}
                  value={departure.id}
                  disabled={departure.seatsLeft < adults + children}
                >
                  {formatDate(departure.startDate)} · {departure.seatsLeft} seats
                  left
                </option>
              ))}
            </Select>
          </Field>
        </div>

        {trips.length === 0 && (
          <p className="mt-3 text-sm text-amber-700">
            No published trips have open future departures with seats available.
          </p>
        )}

        {selectedTrip && (
          <div className="mt-4 flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              {selectedTrip.departures[0] ? (
                <div className="text-sm">
                  <p className="font-semibold text-slate-800">
                    {selectedTrip.title}
                  </p>
                  <p className="text-xs text-slate-500">
                    {selectedTrip.countryName} · {selectedTrip.route}
                  </p>
                  {selectedDeparture && (
                    <p className="mt-1 text-xs text-slate-600">
                      Departure {formatDate(selectedDeparture.startDate)} ·{" "}
                      {selectedDeparture.seatsLeft} seats left
                    </p>
                  )}
                </div>
              ) : null}
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Booking currency
              </p>
              <div className="mt-1.5 flex gap-2">
                {(["INR", "JPY"] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={currency === option}
                    onClick={() => setCurrency(option)}
                    className={`rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors ${
                      currency === option
                        ? "border-brand-dark bg-brand-dark text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {option === "INR" ? "₹ INR" : "¥ JPY"}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {totals && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4 text-sm">
            <p className="text-xs text-slate-600">
              {adults} {adults === 1 ? "adult" : "adults"} ×{" "}
              {formatMoney(totals.adultPrice, totals.currency)}
              {children > 0 &&
                ` + ${children} ${children === 1 ? "child" : "children"} × ${formatMoney(
                  totals.childPrice,
                  totals.currency
                )}`}
            </p>
            <p className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2 font-bold text-slate-900">
              <span>Total</span>
              <span className="font-sans text-lg">
                {formatMoney(totals.total, totals.currency)}
              </span>
            </p>
          </div>
        )}
        {errors.currency && (
          <p role="alert" className="mt-2 text-xs font-medium text-red-600">
            {errors.currency}
          </p>
        )}
      </section>

      {/* Travellers */}
      <section className={sectionClass}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-sans text-base font-bold text-slate-900">
            Travellers
          </h2>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2 text-sm">
              <span className="font-medium text-slate-700">Adults</span>
              <button
                type="button"
                aria-label="Decrease adults"
                disabled={adults <= 1}
                onClick={() => setCounts(adults - 1, children)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-600 disabled:opacity-40"
              >
                −
              </button>
              <span className="w-5 text-center font-semibold">{adults}</span>
              <button
                type="button"
                aria-label="Increase adults"
                disabled={adults >= MAX_ADULTS || adults + children >= MAX_TRAVELLERS}
                onClick={() => setCounts(adults + 1, children)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-600 disabled:opacity-40"
              >
                +
              </button>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span className="font-medium text-slate-700">Children</span>
              <button
                type="button"
                aria-label="Decrease children"
                disabled={children <= 0}
                onClick={() => setCounts(adults, children - 1)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-600 disabled:opacity-40"
              >
                −
              </button>
              <span className="w-5 text-center font-semibold">{children}</span>
              <button
                type="button"
                aria-label="Increase children"
                disabled={children >= MAX_CHILDREN || adults + children >= MAX_TRAVELLERS}
                onClick={() => setCounts(adults, children + 1)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-600 disabled:opacity-40"
              >
                +
              </button>
            </div>
          </div>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Up to {MAX_TRAVELLERS} travellers at once. Kind is set automatically
          from age (under 12 = child).
        </p>

        <div className="mt-4 flex flex-col gap-4">
          {travellers.map((traveller, index) => {
            const ageNumber = Number(traveller.age);
            const kind =
              traveller.age.trim() !== "" &&
              Number.isInteger(ageNumber) &&
              ageNumber >= 0
                ? travellerKindForAge(ageNumber)
                : index < adults
                  ? "ADULT"
                  : "CHILD";
            return (
              <div
                key={index}
                className="rounded-xl border border-slate-200 bg-slate-50/40 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-800">
                    Traveller {index + 1}
                  </h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      kind === "ADULT"
                        ? "bg-blue-50 text-blue-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {kind === "ADULT" ? "Adult" : "Child"} (auto)
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field
                    label="Full name (as on passport)"
                    required
                    error={errors[`travellers.${index}.fullName`]}
                  >
                    <TextInput
                      value={traveller.fullName}
                      onChange={(event) =>
                        updateTraveller(index, "fullName", event.target.value)
                      }
                      invalid={Boolean(errors[`travellers.${index}.fullName`])}
                    />
                  </Field>
                  <Field
                    label="Age"
                    required
                    error={errors[`travellers.${index}.age`]}
                  >
                    <TextInput
                      type="number"
                      min={0}
                      max={120}
                      value={traveller.age}
                      onChange={(event) =>
                        updateTraveller(index, "age", event.target.value)
                      }
                      invalid={Boolean(errors[`travellers.${index}.age`])}
                    />
                  </Field>
                  <Field
                    label="Nationality"
                    error={errors[`travellers.${index}.nationality`]}
                  >
                    <TextInput
                      value={traveller.nationality}
                      onChange={(event) =>
                        updateTraveller(
                          index,
                          "nationality",
                          event.target.value
                        )
                      }
                      maxLength={60}
                    />
                  </Field>
                  <Field
                    label="Passport number (optional)"
                    error={errors[`travellers.${index}.passportNumber`]}
                  >
                    <TextInput
                      value={traveller.passportNumber}
                      onChange={(event) =>
                        updateTraveller(
                          index,
                          "passportNumber",
                          event.target.value
                        )
                      }
                      maxLength={30}
                    />
                  </Field>
                </div>
              </div>
            );
          })}
        </div>
        {errors.travellers && (
          <p role="alert" className="mt-2 text-xs font-medium text-red-600">
            {errors.travellers}
          </p>
        )}
      </section>

      {/* Options */}
      <section className={sectionClass}>
        <h2 className="font-sans text-base font-bold text-slate-900">
          Options &amp; payment
        </h2>

        <div className="mt-4">
          <Field
            label="Special requests (optional)"
            hint={`${specialRequests.length}/${MAX_SPECIAL_REQUESTS} characters`}
            error={errors.specialRequests}
          >
            <Textarea
              rows={3}
              value={specialRequests}
              maxLength={MAX_SPECIAL_REQUESTS}
              onChange={(event) => setSpecialRequests(event.target.value)}
            />
          </Field>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 px-4 py-3">
            <Toggle
              checked={markConfirmed}
              onChange={setMarkConfirmed}
              label="Mark booking as Confirmed"
              description="Skip Pending and confirm the booking immediately."
            />
          </div>
          <div className="rounded-xl border border-slate-200 px-4 py-3">
            <Toggle
              checked={recordPayment}
              onChange={(checked) => {
                setRecordPayment(checked);
                if (checked && !paymentAmount && totals) {
                  setPaymentAmount(String(totals.total));
                }
              }}
              label="Record initial payment"
              description="Record an offline payment with this booking."
            />
          </div>
        </div>

        {recordPayment && (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field
              label="Payment amount"
              required
              error={errors["initialPayment.amount"]}
            >
              <TextInput
                type="number"
                min={1}
                value={paymentAmount}
                onChange={(event) => setPaymentAmount(event.target.value)}
                invalid={Boolean(errors["initialPayment.amount"])}
              />
            </Field>
            <Field label="Payment method" required>
              <Select
                value={paymentMethod}
                onChange={(event) =>
                  setPaymentMethod(event.target.value as AdminPaymentMethod)
                }
              >
                {PAYMENT_METHOD_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Reference (optional)">
              <TextInput
                value={paymentReference}
                onChange={(event) => setPaymentReference(event.target.value)}
                maxLength={120}
                placeholder="UTR / receipt no."
              />
            </Field>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            disabled={pending}
            onClick={() => router.push("/admin/bookings")}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => void handleSubmit()}
            className={primaryButtonClass}
          >
            {pending ? messages.admin.bookingCreating() : "Create booking"}
          </button>
        </div>
      </section>
    </div>
  );
}
