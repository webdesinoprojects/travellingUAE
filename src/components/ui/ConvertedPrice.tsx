"use client";

import { useCurrency } from "@/components/providers/CurrencyProvider";

export function ConvertedAmount({
  amount,
  sourceCurrency,
  prefix,
  suffix,
  showSettlementNote = false,
}: {
  amount: number;
  sourceCurrency?: string | null;
  prefix?: string;
  suffix?: string;
  showSettlementNote?: boolean;
}) {
  const { formatAmount } = useCurrency();
  const formatted = formatAmount(amount, sourceCurrency);

  return (
    <>
      {prefix ? `${prefix} ` : ""}
      <span dir="ltr">{formatted.label}</span>
      {suffix ? ` ${suffix}` : ""}
      {showSettlementNote && formatted.settlementLabel ? (
        <span className="ms-1.5 text-xs font-normal opacity-70" dir="ltr">
          ({formatted.settlementLabel})
        </span>
      ) : null}
    </>
  );
}

export function ConvertedPriceText({
  priceText,
  fallback = "",
}: {
  priceText?: string | null;
  fallback?: string;
}) {
  const { formatPriceString } = useCurrency();
  if (!priceText) {
    return <>{fallback}</>;
  }
  return <>{formatPriceString(priceText)}</>;
}
