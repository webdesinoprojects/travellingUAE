import { test } from "node:test";
import assert from "node:assert/strict";

import {
  SERVICE_ENQUIRIES,
  SERVICE_ENQUIRY_KEYS,
  buildServiceEnquiryMessage,
  initialEnquiryValues,
  isServiceEnquiryKey,
  prefillEnquiryValues,
  validateServiceEnquiry,
} from "./service-enquiry.ts";

const TODAY = "2026-11-30";
const contact = {
  fullName: "Aisha Khan",
  email: "Aisha@Example.com ",
  phoneCode: "+971",
  phoneNumber: "50 123-4567",
  consent: true,
};

function flight(overrides: Record<string, unknown> = {}) {
  return {
    ...contact,
    tripType: "round-trip",
    cabin: "economy",
    from: "Dubai",
    to: "London",
    departDate: "2026-12-10",
    returnDate: "2026-12-20",
    adults: "2",
    children: "0",
    infants: "0",
    ...overrides,
  };
}

test("accepts a valid flight enquiry and normalises contact fields", () => {
  const result = validateServiceEnquiry("flight", flight(), { today: TODAY });
  assert.equal(result.ok, true);
  assert.ok(result.data);
  assert.equal(result.data.contact.email, "aisha@example.com");
  assert.equal(result.data.contact.phone, "+971 501234567");
  assert.equal(result.data.details.adults, 2);
});

test("rejects unknown services", () => {
  const result = validateServiceEnquiry("spaceship", flight(), { today: TODAY });
  assert.equal(result.ok, false);
  assert.ok(result.errors.service);
  assert.equal(isServiceEnquiryKey("__proto__"), false);
});

test("hotel enquiry prefills from the hotel page link and checks date order", () => {
  const prefilled = prefillEnquiryValues("hotel", {
    hotel: "Premier Inn Dubai Ibn Battuta Mall",
    destination: "Dubai",
    checkIn: "2026-12-10",
    checkOut: "2026-12-12",
    rooms: "1",
    adults: "2",
    children: "0",
    room: "Standard Double room - Room Only - quoted SAR 466",
  });
  assert.equal(prefilled.hotelName, "Premier Inn Dubai Ibn Battuta Mall");
  assert.equal(prefilled.checkOut, "2026-12-12");
  assert.equal(prefilled.roomPreference, "Standard Double room - Room Only - quoted SAR 466");

  const valid = validateServiceEnquiry("hotel", { ...prefilled, ...contact }, { today: TODAY });
  assert.equal(valid.ok, true);

  const reversed = validateServiceEnquiry(
    "hotel",
    { ...prefilled, ...contact, checkIn: "2026-12-12", checkOut: "2026-12-10" },
    { today: TODAY },
  );
  assert.equal(reversed.ok, false);
  assert.ok(reversed.errors.checkOut);
});

test("requires consent, valid email, phone and name", () => {
  const result = validateServiceEnquiry(
    "flight",
    flight({ consent: false, email: "nope", phoneNumber: "12", fullName: "<script>" }),
    { today: TODAY },
  );
  assert.equal(result.ok, false);
  for (const key of ["consent", "email", "phoneNumber", "fullName"]) {
    assert.ok(result.errors[key], `expected error for ${key}`);
  }
});

test("rejects past dates and dates beyond two years", () => {
  const past = validateServiceEnquiry("flight", flight({ departDate: "2026-11-01" }), { today: TODAY });
  assert.ok(past.errors.departDate);

  const yesterday = validateServiceEnquiry(
    "flight",
    flight({ departDate: "2026-11-29" }),
    { today: TODAY },
  );
  assert.equal(yesterday.errors.departDate, undefined, "one day of timezone slack");

  const far = validateServiceEnquiry("flight", flight({ departDate: "2029-01-01", returnDate: "2029-01-05" }), { today: TODAY });
  assert.ok(far.errors.departDate);

  const invalid = validateServiceEnquiry("flight", flight({ departDate: "2026-02-31" }), { today: TODAY });
  assert.ok(invalid.errors.departDate);
});

test("applies cross-field rules", () => {
  const noReturn = validateServiceEnquiry("flight", flight({ returnDate: "" }), { today: TODAY });
  assert.ok(noReturn.errors.returnDate);

  const oneWay = validateServiceEnquiry("flight", flight({ tripType: "one-way", returnDate: "" }), { today: TODAY });
  assert.equal(oneWay.ok, true);

  const backwards = validateServiceEnquiry("flight", flight({ returnDate: "2026-12-05" }), { today: TODAY });
  assert.ok(backwards.errors.returnDate);

  const infants = validateServiceEnquiry("flight", flight({ adults: "1", infants: "2" }), { today: TODAY });
  assert.ok(infants.errors.infants);
});

test("rejects select values outside the options and out-of-range numbers", () => {
  const result = validateServiceEnquiry(
    "flight",
    flight({ cabin: "cockpit", adults: "40", children: "-1" }),
    { today: TODAY },
  );
  assert.ok(result.errors.cabin);
  assert.ok(result.errors.adults);
  assert.ok(result.errors.children);
});

test("ignores keys that are not part of the service config", () => {
  const result = validateServiceEnquiry(
    "flight",
    flight({ isAdmin: true, price: 1, notes: "Window seat" }),
    { today: TODAY },
  );
  assert.equal(result.ok, true);
  assert.ok(result.data);
  assert.deepEqual(Object.keys(result.data.details).sort(), [
    "adults",
    "cabin",
    "children",
    "departDate",
    "from",
    "infants",
    "notes",
    "returnDate",
    "to",
    "tripType",
  ]);
});

test("every service accepts a fully filled, type-appropriate submission", () => {
  for (const service of SERVICE_ENQUIRY_KEYS) {
    const values: Record<string, unknown> = { ...initialEnquiryValues(service), ...contact };

    for (const field of SERVICE_ENQUIRIES[service].fields) {
      if (values[field.key]) continue;
      values[field.key] =
        field.type === "date"
          ? "2026-12-15"
          : field.type === "time"
            ? "09:30"
            : field.type === "number"
              ? String(field.min ?? 1)
              : field.type === "select"
                ? field.options?.[0]?.value
                : "Dubai Marina and surroundings".slice(0, field.maxLength ?? 160);
    }

    const result = validateServiceEnquiry(service, values, { today: TODAY });
    assert.equal(result.ok, true, `${service}: ${JSON.stringify(result.errors)}`);
  }
});

test("prefill only accepts values that pass field checks", () => {
  const values = prefillEnquiryValues("flight", {
    mode: "one-way",
    cabin: "spaceship",
    from: "Dubai",
    to: "x".repeat(500),
    depart: "not-a-date",
    adults: "3",
    leg2From: "London",
    leg2To: "Paris",
    leg2Date: "2026-12-12",
  });

  assert.equal(values.tripType, "one-way");
  assert.equal(values.cabin, "economy");
  assert.equal(values.from, "Dubai");
  assert.equal(values.to.length, 120);
  assert.equal(values.departDate, "");
  assert.equal(values.adults, "3");
  assert.match(values.notes, /Leg 2: London to Paris on 2026-12-12/);
});

test("transfer prefill sums passenger counts", () => {
  const values = prefillEnquiryValues("transfers", { adults: "2", children: "1", infants: "1" });
  assert.equal(values.passengers, "4");
});

test("message uses option labels", () => {
  const result = validateServiceEnquiry("flight", flight({ cabin: "business" }), { today: TODAY });
  assert.ok(result.data);
  const message = buildServiceEnquiryMessage(result.data);
  assert.match(message, /^Flight enquiry/);
  assert.match(message, /Cabin: Business/);
  assert.match(message, /Trip type: Round trip/);
});
