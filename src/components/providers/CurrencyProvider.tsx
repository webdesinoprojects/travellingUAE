"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useState } from "react";

import {
  CURRENCY_COOKIE_NAME,
  PRIMARY_CURRENCY,
  convertCurrencyAmount,
  convertFormattedPriceString,
  formatConvertedMoney,
  formatCurrencyAmount,
  resolveDisplayCurrency,
  type DisplayCurrency,
} from "@/lib/currency";
import { useLocaleCode } from "@/components/providers/LocaleProvider";

type CurrencyContextValue = {
  currency: DisplayCurrency;
  setCurrency: (next: DisplayCurrency) => void;
  formatAmount: (
    amount: number,
    sourceCurrency?: string | null,
    options?: { showSettlementNote?: boolean },
  ) => {
    label: string;
    converted: boolean;
    settlementLabel: string | null;
    currency: string;
    amount: number;
  };
  formatPriceString: (raw: string) => string;
  formatRaw: (amount: number, currency: string) => string;
  convert: (
    amount: number,
    sourceCurrency?: string | null,
  ) => { amount: number; currency: string; converted: boolean };
};

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export function CurrencyProvider({
  initialCurrency = PRIMARY_CURRENCY,
  children,
}: {
  initialCurrency?: DisplayCurrency;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const locale = useLocaleCode();
  const [currency, setCurrencyState] = useState<DisplayCurrency>(
    resolveDisplayCurrency(initialCurrency),
  );

  const setCurrency = useCallback(
    (next: DisplayCurrency) => {
      const resolved = resolveDisplayCurrency(next);
      setCurrencyState(resolved);

      try {
        document.cookie = `${CURRENCY_COOKIE_NAME}=${resolved}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
      } catch {
        // Cookie write may fail in restricted browser contexts; state still updates.
      }

      router.refresh();
    },
    [router],
  );

  const formatAmount = useCallback(
    (amount: number, sourceCurrency?: string | null) =>
      formatConvertedMoney({
        amount,
        sourceCurrency,
        displayCurrency: currency,
        locale,
      }),
    [currency, locale],
  );

  const formatPriceString = useCallback(
    (raw: string) => convertFormattedPriceString(raw, currency, locale),
    [currency, locale],
  );

  const formatRaw = useCallback(
    (amount: number, code: string) =>
      formatCurrencyAmount(amount, code, { locale }),
    [locale],
  );

  const convert = useCallback(
    (amount: number, sourceCurrency?: string | null) =>
      convertCurrencyAmount(amount, sourceCurrency, currency),
    [currency],
  );

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        setCurrency,
        formatAmount,
        formatPriceString,
        formatRaw,
        convert,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext);

  if (ctx) {
    return ctx;
  }

  return {
    currency: PRIMARY_CURRENCY,
    setCurrency: () => {},
    formatAmount: (amount, sourceCurrency) =>
      formatConvertedMoney({
        amount,
        sourceCurrency,
        displayCurrency: PRIMARY_CURRENCY,
      }),
    formatPriceString: (raw) =>
      convertFormattedPriceString(raw, PRIMARY_CURRENCY),
    formatRaw: (amount, code) => formatCurrencyAmount(amount, code),
    convert: (amount, sourceCurrency) =>
      convertCurrencyAmount(amount, sourceCurrency, PRIMARY_CURRENCY),
  };
}
