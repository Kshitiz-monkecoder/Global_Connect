"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Price from "@/components/currency/Price";
import SwitchCurrencyLink from "@/components/currency/SwitchCurrencyLink";
import AskAboutTripDialog from "@/components/tours/detail/AskAboutTripDialog";
import { useToast } from "@/components/feedback/ToastProvider";
import {
  MAX_ADULTS,
  MAX_CHILDREN,
  MAX_TRAVELLERS,
} from "@/config/booking";
import { formatDate, formatDuration } from "@/lib/format";
import { getIcon } from "@/lib/icons";
import { messages } from "@/lib/messages";
import { useRealtimeTable } from "@/lib/realtime/useRealtime";
import { calculateTotal } from "@/server/domain/pricing";
import type { TourDeparture, TourDetail } from "@/types/travel";

const Calendar = getIcon("Calendar");
const Minus = getIcon("Minus");
const Plus = getIcon("Plus");

const pad = (value: number) => String(value).padStart(2, "0");

function formatCountdown(targetMs: number, now: number) {
  const remaining = Math.max(0, targetMs - now);
  const totalSeconds = Math.floor(remaining / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return {
    days: String(days),
    hours: pad(hours),
    minutes: pad(minutes),
    seconds: pad(seconds),
  };
}

function seatsLabel(departure: TourDeparture) {
  if (departure.seatsLeft === 0) return "Sold out";
  if (departure.seatsLeft <= 5) return `Only ${departure.seatsLeft} seats left`;
  return `${departure.seatsLeft} seats left`;
}

export default function TourBookingCard({
  detail,
  isAuthenticated,
  notice,
}: {
  detail: TourDetail;
  isAuthenticated: boolean;
  notice?: string | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const noticeShownRef = useRef(false);
  const refreshTimer = useRef<number | null>(null);

  const scheduleRefresh = () => {
    if (refreshTimer.current !== null) {
      window.clearTimeout(refreshTimer.current);
    }
    refreshTimer.current = window.setTimeout(() => {
      refreshTimer.current = null;
      router.refresh();
    }, 400);
  };

  useEffect(
    () => () => {
      if (refreshTimer.current !== null) {
        window.clearTimeout(refreshTimer.current);
        refreshTimer.current = null;
      }
    },
    []
  );

  const [now, setNow] = useState(() => Date.now());
  const [seatOverrides, setSeatOverrides] = useState<Record<string, number>>(
    {}
  );
  const [unavailable, setUnavailable] = useState(false);

  useRealtimeTable<{
    id?: string;
    seats_total?: number;
    seats_booked?: number;
    status?: string;
  }>({
    table: "departures",
    filter: `trip_id=eq.${detail.id}`,
    events: ["INSERT", "UPDATE", "DELETE"],
    onEvent: (change) => {
      const row = change.new;
      if (
        change.eventType === "UPDATE" &&
        row.id &&
        typeof row.seats_total === "number" &&
        typeof row.seats_booked === "number"
      ) {
        const left =
          row.status && row.status !== "OPEN"
            ? 0
            : Math.max(0, row.seats_total - row.seats_booked);
        setSeatOverrides((prev) =>
          prev[row.id!] === left ? prev : { ...prev, [row.id!]: left }
        );
        if (row.status && row.status !== "OPEN") scheduleRefresh();
      } else {
        scheduleRefresh();
      }
    },
  });

  useRealtimeTable<{ status?: string }>({
    table: "trips",
    filter: `id=eq.${detail.id}`,
    events: ["UPDATE", "DELETE"],
    onEvent: (change) => {
      if (
        change.eventType === "DELETE" ||
        (typeof change.new.status === "string" &&
          change.new.status !== "PUBLISHED")
      ) {
        setUnavailable(true);
        return;
      }
      scheduleRefresh();
    },
  });

  useRealtimeTable({
    table: "trip_prices",
    filter: `trip_id=eq.${detail.id}`,
    events: ["INSERT", "UPDATE", "DELETE"],
    onEvent: () => scheduleRefresh(),
  });

  const departures = detail.departures.map((departure) => {
    const override = seatOverrides[departure.id];
    if (override === undefined) return departure;
    return {
      ...departure,
      seatsLeft: override,
      seatsBooked: Math.max(0, departure.seatsTotal - override),
    };
  });
  const availableDepartures = departures.filter(
    (departure) => departure.seatsLeft > 0
  );

  const [selectedId, setSelectedId] = useState<string | null>(
    () => availableDepartures[0]?.id ?? null
  );
  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const noticeMessage =
    notice === "invalid"
      ? messages.booking.invalidSelection()
      : notice === "soldout"
        ? messages.booking.failure()
        : null;

  useEffect(() => {
    if (!noticeMessage || noticeShownRef.current) return;
    noticeShownRef.current = true;
    toast.error(noticeMessage);
    router.replace(`/tours/${detail.slug}`, { scroll: false });
  }, [noticeMessage, detail.slug, router, toast]);

  const selectedDeparture =
    departures.find(
      (departure) => departure.id === selectedId && departure.seatsLeft > 0
    ) ??
    availableDepartures[0] ??
    null;

  const seatCap = selectedDeparture
    ? Math.min(MAX_TRAVELLERS, selectedDeparture.seatsLeft)
    : MAX_TRAVELLERS;

  function chooseDeparture(departure: TourDeparture) {
    if (departure.seatsLeft <= 0) return;
    setSelectedId(departure.id);
    const cap = Math.min(MAX_TRAVELLERS, departure.seatsLeft);
    const nextAdults = Math.min(adults, Math.max(1, cap));
    const nextChildren = Math.min(
      children,
      Math.min(MAX_CHILDREN, Math.max(0, cap - nextAdults))
    );
    setAdults(nextAdults);
    setChildren(nextChildren);
  }

  const decAdults = () => setAdults((current) => Math.max(1, current - 1));
  const incAdults = () =>
    setAdults((current) =>
      current < MAX_ADULTS && current + children < seatCap
        ? current + 1
        : current
    );
  const decChildren = () =>
    setChildren((current) => Math.max(0, current - 1));
  const incChildren = () =>
    setChildren((current) =>
      current < MAX_CHILDREN && adults + current < seatCap
        ? current + 1
        : current
    );

  let breakdown: ReturnType<typeof calculateTotal> | null = null;
  if (detail.price && selectedDeparture) {
    try {
      breakdown = calculateTotal({
        adults,
        children,
        currency: detail.price.currency,
        trip: {
          prices: [
            {
              currency: detail.price.currency,
              adult: detail.price.adult,
              child: detail.price.child,
            },
          ],
        },
        departure: {
          priceOverrides:
            selectedDeparture.priceOverride !== null
              ? { [detail.price.currency]: selectedDeparture.priceOverride }
              : null,
        },
      });
    } catch {
      breakdown = null;
    }
  }

  const targetMs = detail.offerEndsAt
    ? new Date(detail.offerEndsAt).getTime()
    : null;
  const showOffer =
    targetMs !== null && Number.isFinite(targetMs) && targetMs > now;
  const countdown = targetMs !== null ? formatCountdown(targetMs, now) : null;
  const units =
    countdown && Number(countdown.days) > 0
      ? ([
          ["days", "DAYS"],
          ["hours", "HRS"],
          ["minutes", "MINS"],
          ["seconds", "SECS"],
        ] as const)
      : ([
          ["hours", "HRS"],
          ["minutes", "MINS"],
          ["seconds", "SECS"],
        ] as const);

  const hasDates = departures.length > 0;
  const hasAvailable = availableDepartures.length > 0;

  function handleBookNow() {
    if (unavailable || !selectedDeparture) return;
    const nextPath = `/tours/${detail.slug}/book?departure=${selectedDeparture.id}&adults=${adults}&children=${children}`;
    if (!isAuthenticated) {
      toast.info(messages.booking.loginRequired());
      router.push(`/login?next=${encodeURIComponent(nextPath)}`);
      return;
    }
    router.push(nextPath);
  }

  return (
    <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
      {unavailable && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
        >
          {messages.realtime.tripUnavailable()}
        </div>
      )}
      {showOffer && countdown && (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-tours-purple-soft px-4 py-3">
          <span className="text-sm font-bold text-tours-purple">
            Offer ends in
          </span>
          <span className="flex items-start gap-1.5">
            {units.map(([key, label], index) => (
              <span key={key} className="flex items-start gap-1.5">
                <span className="flex flex-col items-center">
                  <span className="text-base font-bold leading-none text-tours-purple">
                    {countdown[key]}
                  </span>
                  <span className="mt-1 text-[8px] font-semibold tracking-wide text-tours-purple/80">
                    {label}
                  </span>
                </span>
                {index < units.length - 1 && (
                  <span className="text-base font-bold leading-none text-tours-purple/70">
                    :
                  </span>
                )}
              </span>
            ))}
          </span>
        </div>
      )}

      <div className={showOffer ? "mt-4" : ""}>
        <h3 className="font-display text-lg font-bold text-ink">
          {detail.heroTitle}
        </h3>
        <p className="mt-0.5 text-sm text-body">
          {formatDuration(detail.nights, detail.days)}
        </p>
      </div>

      {!hasDates ? (
        <div className="mt-4 rounded-xl border border-line bg-cream/60 p-4">
          <p className="text-sm font-semibold text-ink">
            No dates are open right now
          </p>
          <p className="mt-1 text-xs text-body">
            New departures are added regularly — ask us about upcoming dates.
          </p>
          <div className="mt-3">
            <AskAboutTripDialog
              tripId={detail.id}
              tripTitle={detail.heroTitle}
              triggerLabel="Notify me / Ask about dates"
              triggerClassName="w-full rounded-xl bg-tours-purple-soft px-4 py-2.5 text-sm font-semibold text-tours-purple transition-colors hover:bg-tours-purple/10"
            />
          </div>
        </div>
      ) : (
        <>
          <div className="mt-4">
            <h4 className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Calendar size={15} className="text-tours-purple" />
              Choose a departure
            </h4>
            <div
              role="radiogroup"
              aria-label="Departure dates"
              className="mt-2 flex flex-col gap-2"
            >
              {departures.map((departure) => {
                const soldOut = departure.seatsLeft === 0;
                const selected =
                  !soldOut && selectedDeparture?.id === departure.id;
                const low = !soldOut && departure.seatsLeft <= 5;
                return (
                  <button
                    key={departure.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={soldOut}
                    onClick={() => chooseDeparture(departure)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors ${
                      selected
                        ? "border-tours-purple bg-tours-purple-soft/60"
                        : "border-line bg-white hover:bg-cream"
                    } ${soldOut ? "cursor-not-allowed opacity-60" : ""}`}
                  >
                    <span className="min-w-0">
                      <span className="block font-medium text-ink">
                        {formatDate(departure.startDate)}
                      </span>
                      {departure.priceOverride !== null &&
                        detail.price && (
                          <span className="mt-0.5 block text-xs text-body">
                            Price{" "}
                            <Price
                              amount={departure.priceOverride}
                              currency={detail.price.currency}
                              className="font-semibold text-ink"
                            />
                          </span>
                        )}
                    </span>
                    <span
                      className={`shrink-0 text-xs font-semibold ${
                        soldOut
                          ? "text-red-500"
                          : low
                            ? "text-amber-600"
                            : "text-body"
                      }`}
                    >
                      {seatsLabel(departure)}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-body">
              You can book up to {MAX_TRAVELLERS} travellers at once.
            </p>
          </div>

          {hasAvailable && selectedDeparture && (
            <>
              <div className="mt-4 rounded-xl border border-line p-3.5">
                <h4 className="text-sm font-semibold text-ink">Travellers</h4>
                <div className="mt-3 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-ink">Adults</p>
                      <p className="text-[11px] text-body">Age 12+</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Decrease adults"
                        disabled={adults <= 1}
                        onClick={decAdults}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-ink transition-colors hover:bg-cream disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Minus size={14} />
                      </button>
                      <span
                        aria-live="polite"
                        className="w-5 text-center text-sm font-bold text-ink"
                      >
                        {adults}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase adults"
                        disabled={
                          adults >= MAX_ADULTS ||
                          adults + children >= seatCap
                        }
                        onClick={incAdults}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-ink transition-colors hover:bg-cream disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-ink">Children</p>
                      <p className="text-[11px] text-body">Age 0–11</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Decrease children"
                        disabled={children <= 0}
                        onClick={decChildren}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-ink transition-colors hover:bg-cream disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Minus size={14} />
                      </button>
                      <span
                        aria-live="polite"
                        className="w-5 text-center text-sm font-bold text-ink"
                      >
                        {children}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase children"
                        disabled={
                          children >= MAX_CHILDREN ||
                          adults + children >= seatCap
                        }
                        onClick={incChildren}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-ink transition-colors hover:bg-cream disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {breakdown && detail.price ? (
                <div className="mt-4 rounded-xl bg-cream/60 p-3.5">
                  <p className="text-xs leading-relaxed text-body">
                    {adults} {adults === 1 ? "adult" : "adults"} ×{" "}
                    <Price
                      amount={breakdown.adultPrice}
                      currency={breakdown.currency}
                      className="font-semibold text-ink"
                    />
                    {children > 0 && (
                      <>
                        {" "}
                        + {children} {children === 1 ? "child" : "children"} ×{" "}
                        <Price
                          amount={breakdown.childPrice}
                          currency={breakdown.currency}
                          className="font-semibold text-ink"
                        />
                      </>
                    )}
                  </p>
                  <div className="mt-2 flex items-center justify-between border-t border-line pt-2">
                    <span className="text-sm font-bold text-ink">Total</span>
                    <Price
                      amount={breakdown.total}
                      currency={breakdown.currency}
                      className="font-display text-xl font-extrabold text-tours-purple"
                    />
                  </div>
                  <SwitchCurrencyLink className="mt-1" />
                </div>
              ) : (
                <p className="mt-4 text-sm text-body">
                  Price not set for this currency.
                </p>
              )}

              <div className="mt-4">
                <button
                  type="button"
                  disabled={!breakdown || unavailable}
                  onClick={handleBookNow}
                  className="w-full rounded-xl bg-gradient-to-r from-tours-purple to-[#b23fc0] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Book Now
                </button>
                <div className="mt-2.5">
                  <AskAboutTripDialog
                    tripId={detail.id}
                    tripTitle={detail.heroTitle}
                    triggerLabel="Ask about this trip"
                  />
                </div>
              </div>
            </>
          )}

          {!hasAvailable && (
            <>
              <p className="mt-3 rounded-xl border border-line bg-cream/60 p-3.5 text-sm text-body">
                All open departures are sold out right now.
              </p>
              <div className="mt-2.5">
                <AskAboutTripDialog
                  tripId={detail.id}
                  tripTitle={detail.heroTitle}
                  triggerLabel="Notify me / Ask about dates"
                  triggerClassName="w-full rounded-xl bg-tours-purple-soft px-4 py-2.5 text-sm font-semibold text-tours-purple transition-colors hover:bg-tours-purple/10"
                />
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
