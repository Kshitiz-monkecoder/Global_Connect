import { CURRENCIES, type Currency } from "@/config/currency";

export function formatMoney(amount: number, currency: Currency): string {
  const { symbol, locale } = CURRENCIES[currency];
  const sign = amount < 0 ? "-" : "";
  const value = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.abs(amount));
  return `${sign}${symbol}${value}`;
}

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function formatDate(value: Date | string | number): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return dateFormatter.format(date);
}

const dateTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "UTC",
});

export function formatDateTime(value: Date | string | number): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return dateTimeFormatter.format(date);
}

export function formatDateRange(
  start: Date | string | number,
  end: Date | string | number
): string {
  const startLabel = formatDate(start);
  const endLabel = formatDate(end);
  if (!startLabel || !endLabel) return startLabel || endLabel;
  if (startLabel === endLabel) return startLabel;
  return `${startLabel} \u2013 ${endLabel}`;
}

export function pluralize(
  count: number,
  singular: string,
  plural?: string
): string {
  const word = count === 1 ? singular : plural ?? `${singular}s`;
  return `${count} ${word}`;
}

export function formatDuration(nights: number, days: number): string {
  return `${pluralize(nights, "Night")} / ${pluralize(days, "Day")}`;
}
