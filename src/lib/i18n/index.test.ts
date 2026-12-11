import assert from "node:assert/strict";
import test from "node:test";

import { tr, trDynamic } from "./index.ts";

test("tr returns English for non-ar locales and Arabic for ar", () => {
  assert.equal(tr("en", "Experience the art of luxury travel."), "Experience the art of luxury travel.");
  assert.equal(tr("ar", "Experience the art of luxury travel."), "اكتشف فن السفر الفاخر.");
  assert.equal(tr("ar", "Unknown Dynamic Hotel Name"), "Unknown Dynamic Hotel Name");
});

test("trDynamic translates common count patterns for Arabic", () => {
  assert.equal(trDynamic("ar", "4 Days"), "4 أيام");
  assert.equal(trDynamic("ar", "3 nights"), "3 ليالٍ");
  assert.equal(trDynamic("ar", "5 star hotels"), "فنادق 5 نجوم");
});
