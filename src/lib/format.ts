const ZERO_DECIMAL_CURRENCIES = new Set([
  "bif",
  "clp",
  "djf",
  "gnf",
  "jpy",
  "kmf",
  "krw",
  "mga",
  "pyg",
  "rwf",
  "ugx",
  "vnd",
  "vuv",
  "xaf",
  "xof",
  "xpf",
]);

export function isZeroDecimalCurrency(currency: string): boolean {
  return ZERO_DECIMAL_CURRENCIES.has(currency.toLowerCase());
}

export function toMinorUnits(amountMajor: number, currency: string): number {
  if (isZeroDecimalCurrency(currency)) {
    return Math.round(amountMajor);
  }
  return Math.round(amountMajor * 100);
}

export function fromMinorUnits(amountMinor: number, currency: string): number {
  if (isZeroDecimalCurrency(currency)) {
    return amountMinor;
  }
  return amountMinor / 100;
}

export function formatCurrency(
  amountMinor: number,
  currency = "usd"
): string {
  const code = currency.toUpperCase();
  const value = fromMinorUnits(amountMinor, currency);
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code,
      minimumFractionDigits: isZeroDecimalCurrency(currency) ? 0 : 2,
      maximumFractionDigits: isZeroDecimalCurrency(currency) ? 0 : 2,
    }).format(value);
  } catch {
    return `${value.toFixed(2)} ${code}`;
  }
}

export function formatDate(unixSeconds: number): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(unixSeconds * 1000));
}

export function formatShortDate(unixSeconds: number): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(new Date(unixSeconds * 1000));
}

export const SUPPORTED_CURRENCIES = [
  { code: "usd", label: "USD ($)" },
  { code: "eur", label: "EUR (€)" },
  { code: "gbp", label: "GBP (£)" },
  { code: "cad", label: "CAD ($)" },
  { code: "aud", label: "AUD ($)" },
  { code: "jpy", label: "JPY (¥)" },
  { code: "chf", label: "CHF" },
  { code: "sgd", label: "SGD ($)" },
  { code: "aed", label: "AED" },
  { code: "kes", label: "KES" },
];
