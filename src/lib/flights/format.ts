const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const WEEKDAYS = [
  "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday",
];

const CURRENCY_SYMBOLS: Record<string, string> = {
  INR: "\u20b9",
  USD: "$",
  EUR: "\u20ac",
  GBP: "\u00a3",
  AED: "AED",
  SGD: "S$",
  AUD: "A$",
  CAD: "C$",
  CHF: "CHF",
  JPY: "\u00a5",
  THB: "\u0e3f",
  MYR: "RM",
  QAR: "QAR",
  SAR: "SAR",
  HKD: "HK$",
  CNY: "\u00a5",
  ZAR: "R",
  TRY: "\u20ba",
};

export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

export function formatDateLabel(iso: string): { date: string; weekday: string } {
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) {
    return { date: iso, weekday: "" };
  }
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return {
    date: `${day} ${MONTHS[month - 1]}, ${year}`,
    weekday: WEEKDAYS[parsed.getUTCDay()],
  };
}

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}h ${String(mins).padStart(2, "0")}m`;
}

export function formatPrice(amount: number, currency = "INR"): string {
  const locale = currency === "INR" ? "en-IN" : "en-US";
  const value = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
  const symbol = CURRENCY_SYMBOLS[currency] ?? currency;
  return `${symbol} ${value}`;
}

export function stopsLabel(stops: number): string {
  if (stops === 0) return "Non Stop";
  if (stops === 1) return "1 Stop";
  return `${stops} Stops`;
}

export function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return (hours || 0) * 60 + (minutes || 0);
}

export function minutesToTime(total: number): string {
  const normalized = ((total % 1440) + 1440) % 1440;
  const hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function dayOffsetForMinutes(minutes: number): number {
  return Math.floor(minutes / 1440);
}

export function durationFromIso(duration?: string): number {
  if (!duration) return 0;
  const match = /P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/.exec(duration);
  if (!match) return 0;
  const days = Number(match[1] ?? 0);
  const hours = Number(match[2] ?? 0);
  const mins = Number(match[3] ?? 0);
  return days * 1440 + hours * 60 + mins;
}
