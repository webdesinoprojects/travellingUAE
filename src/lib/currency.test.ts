import assert from "node:assert/strict";
import test from "node:test";

import {
  convertCurrencyAmount,
  convertFormattedPriceString,
  formatConvertedMoney,
  parseFormattedPriceString,
  resolveDisplayCurrency,
} from "./currency.ts";

test("resolveDisplayCurrency defaults to AED and accepts USD", () => {
  assert.equal(resolveDisplayCurrency(undefined), "AED");
  assert.equal(resolveDisplayCurrency("SAR"), "AED");
  assert.equal(resolveDisplayCurrency("usd"), "USD");
  assert.equal(resolveDisplayCurrency("AED"), "AED");
});

test("convertCurrencyAmount converts USD <-> AED using 3.6725 peg", () => {
  const usdToAed = convertCurrencyAmount(100, "USD", "AED");
  assert.equal(usdToAed.currency, "AED");
  assert.equal(usdToAed.amount, 367.25);
  assert.equal(usdToAed.converted, true);

  const aedToUsd = convertCurrencyAmount(367.25, "AED", "USD");
  assert.equal(aedToUsd.currency, "USD");
  assert.equal(aedToUsd.amount, 100);
  assert.equal(aedToUsd.converted, true);
});

test("convertCurrencyAmount preserves unknown currencies safely", () => {
  const eur = convertCurrencyAmount(50, "EUR", "AED");
  assert.equal(eur.currency, "EUR");
  assert.equal(eur.amount, 50);
  assert.equal(eur.converted, false);
});

test("parseFormattedPriceString and convertFormattedPriceString handle prefixed strings", () => {
  const parsed = parseFormattedPriceString("Starts SAR 3,750");
  assert.deepEqual(parsed, { prefix: "Starts", currency: "SAR", amount: 3750 });

  assert.equal(
    convertFormattedPriceString("Starts SAR 3,750", "USD"),
    "Starts USD 1,000",
  );
  assert.equal(
    convertFormattedPriceString("Starts SAR 3,750", "AED"),
    "Starts AED 3,672.50",
  );
  assert.equal(
    convertFormattedPriceString("Starts AED 3,672.50", "AED", "ar"),
    "تبدأ من 3,672.50 د.إ",
  );
});

test("formatConvertedMoney exposes settlementLabel when converted", () => {
  const res = formatConvertedMoney({
    amount: 10,
    sourceCurrency: "USD",
    displayCurrency: "AED",
  });
  assert.equal(res.label, "AED 36.73");
  assert.equal(res.settlementLabel, "USD 10");
});
