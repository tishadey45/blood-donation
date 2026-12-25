const EMPTY_DISPLAY = "—";

const currencyFormatter = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  currencyDisplay: "narrowSymbol",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_ONLY_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

function parseDateOnly(value: string): Date | null {
  const match = DATE_ONLY_PATTERN.exec(value);
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return date;
}

export function formatCurrencyBDT(amount: number): string {
  if (!Number.isFinite(amount)) {
    return EMPTY_DISPLAY;
  }

  return currencyFormatter.format(amount);
}

export function formatDate(value: string | Date | null | undefined): string {
  if (value === null || value === undefined) {
    return EMPTY_DISPLAY;
  }

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      return EMPTY_DISPLAY;
    }

    return dateFormatter.format(value);
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return EMPTY_DISPLAY;
  }

  if (DATE_ONLY_PATTERN.test(trimmed)) {
    const dateOnly = parseDateOnly(trimmed);
    return dateOnly ? dateFormatter.format(dateOnly) : EMPTY_DISPLAY;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return EMPTY_DISPLAY;
  }

  return dateFormatter.format(parsed);
}

export function formatTime(value: string | null | undefined): string {
  if (!value) {
    return EMPTY_DISPLAY;
  }

  const match = TIME_ONLY_PATTERN.exec(value.trim());
  if (!match) {
    return EMPTY_DISPLAY;
  }

  const hours = Number(match[1]);
  const minutes = match[2];
  const period = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 || 12;

  return `${hour12}:${minutes} ${period}`;
}
