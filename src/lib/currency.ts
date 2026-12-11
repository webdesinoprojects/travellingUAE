/**
 * Pure currency utilities for Fly Time.
 *
 * AED (UAE Dirham) is the primary currency across the site, with instant USD
 * conversion backed by the official UAE Central Bank USD/AED peg (1 USD = 3.6725 AED).
 * Legacy SAR values convert via the official USD/SAR peg (1 USD = 3.75 SAR).
 *
 * No IO and no `server-only`; safe for client components, server modules, and node:test.
 */

export const PRIMARY_CURRENCY = "AED" as const;
export const DISPLAY_CURRENCIES = ["AED", "USD"] as const;
export type DisplayCurrency = (typeof DISPLAY_CURRENCIES)[number];

export const CURRENCY_COOKIE_NAME = "flytime-currency";

/** Official UAE Central Bank peg: 1 USD = 3.6725 AED. */
export const USD_TO_AED_RATE = 3.6725;
/** Official SAMA peg: 1 USD = 3.75 SAR. */
export const USD_TO_SAR_RATE = 3.75;

const UNITS_PER_USD: Record<string, number> = {
  USD: 1,
  AED: USD_TO_AED_RATE,
  SAR: USD_TO_SAR_RATE,
};

export function resolveDisplayCurrency(value?: string | null): DisplayCurrency {
  const normalized = value?.trim().toUpperCase();
  return normalized === "USD" ? "USD" : "AED";
}

export function normalizeCurrencyCode(value?: string | null): string {
  const cleaned = value?.trim().toUpperCase();
  return cleaned && /^[A-Z]{3}$/.test(cleaned) ? cleaned : PRIMARY_CURRENCY;
}

export function canConvertCurrency(fromCurrency?: string | null): boolean {
  const normalized = fromCurrency?.trim().toUpperCase() ?? "";
  return Object.hasOwn(UNITS_PER_USD, normalized);
}

export function convertCurrencyAmount(
  amount: number,
  fromCurrency: string | null | undefined,
  toCurrency: DisplayCurrency,
): { amount: number; currency: string; converted: boolean } {
  const source = normalizeCurrencyCode(fromCurrency);

  if (!Number.isFinite(amount)) {
    return { amount: 0, currency: source, converted: false };
  }

  if (source === toCurrency) {
    return { amount, currency: toCurrency, converted: false };
  }

  const fromUnitsPerUsd = UNITS_PER_USD[source];
  const toUnitsPerUsd = UNITS_PER_USD[toCurrency];

  if (!fromUnitsPerUsd || !toUnitsPerUsd) {
    return { amount, currency: source, converted: false };
  }

  const usdAmount = amount / fromUnitsPerUsd;
  const convertedAmount = roundCurrency(usdAmount * toUnitsPerUsd);
  return { amount: convertedAmount, currency: toCurrency, converted: true };
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatCurrencyAmount(
  amount: number,
  currency: string,
  options?: { locale?: string; minimumFractionDigits?: number; maximumFractionDigits?: number },
): string {
  const code = normalizeCurrencyCode(currency);
  const hasDecimals = Math.abs(amount - Math.round(amount)) >= 0.005;
  const maxDigits = options?.maximumFractionDigits ?? (hasDecimals ? 2 : 0);
  const minDigits = options?.minimumFractionDigits ?? (hasDecimals ? 2 : 0);
  const formattedNumber = amount.toLocaleString("en-US", {
    minimumFractionDigits: minDigits,
    maximumFractionDigits: Math.max(minDigits, maxDigits),
  });
  const label = options?.locale === "ar" ? currencyLabelAr(code) : code;
  return options?.locale === "ar"
    ? `${formattedNumber} ${label}`
    : `${label} ${formattedNumber}`;
}

export function currencyLabelAr(currency: string): string {
  switch (normalizeCurrencyCode(currency)) {
    case "AED":
      return "د.إ";
    case "USD":
      return "دولار";
    case "SAR":
      return "ر.س";
    default:
      return normalizeCurrencyCode(currency);
  }
}

export function formatConvertedMoney(input: {
  amount: number;
  sourceCurrency?: string | null;
  displayCurrency: DisplayCurrency;
  locale?: string;
}): {
  label: string;
  currency: string;
  amount: number;
  converted: boolean;
  settlementLabel: string | null;
} {
  const source = normalizeCurrencyCode(input.sourceCurrency);
  const converted = convertCurrencyAmount(
    input.amount,
    source,
    input.displayCurrency,
  );
  const label = formatCurrencyAmount(converted.amount, converted.currency, {
    locale: input.locale,
  });
  const settlementLabel =
    converted.converted
      ? formatCurrencyAmount(input.amount, source, { locale: input.locale })
      : null;

  return {
    label,
    currency: converted.currency,
    amount: converted.amount,
    converted: converted.converted,
    settlementLabel,
  };
}

/**
 * Parses formatted price strings such as "AED 2,999", "Starts SAR 14,444",
 * or "USD 12.50" so legacy or pre-formatted strings can also be converted.
 */
export function parseFormattedPriceString(
  raw: string,
): { prefix: string; currency: string; amount: number } | null {
  const match = /^(.*?)\b(AED|USD|SAR)\s*([\d,]+(?:\.\d+)?)\b(.*)$/i.exec(
    raw.trim(),
  );
  if (!match || match[4]?.trim()) {
    return null;
  }

  const numeric = Number(match[3].replace(/,/g, ""));
  if (!Number.isFinite(numeric)) {
    return null;
  }

  return {
    prefix: match[1].trim(),
    currency: match[2].toUpperCase(),
    amount: numeric,
  };
}

export function convertFormattedPriceString(
  raw: string,
  displayCurrency: DisplayCurrency,
  locale?: string,
): string {
  const parsed = parseFormattedPriceString(raw);
  if (!parsed) {
    return raw;
  }

  const result = formatConvertedMoney({
    amount: parsed.amount,
    sourceCurrency: parsed.currency,
    displayCurrency,
    locale,
  });

  if (!parsed.prefix) {
    return result.label;
  }

  const localizedPrefix =
    locale === "ar" && /^starts$/i.test(parsed.prefix)
      ? "تبدأ من"
      : parsed.prefix;
  return `${localizedPrefix} ${result.label}`;
}
