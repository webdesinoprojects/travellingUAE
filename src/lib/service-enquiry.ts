/**
 * Shared, config-driven enquiry forms for services that have no live provider
 * yet (flights, transfers, car rental, insurance, customised packages, assist
 * service, cruise), plus hotel enquiries used while online hotel booking is off.
 *
 * Pure module: imported by the client form AND the server mutation, so both
 * sides run exactly the same validation. Do not add `server-only` or any
 * runtime `@/` imports here (node:test runs this file directly).
 */

export type ServiceEnquiryKey =
  | "flight"
  | "transfers"
  | "car-rental"
  | "insurance"
  | "customized-packages"
  | "assist-service"
  | "cruise"
  | "hotel"
  | "private-jet"
  | "dining"
  | "yacht"
  | "vip-concierge";

export type EnquiryFieldType =
  | "text"
  | "date"
  | "time"
  | "number"
  | "select"
  | "textarea";

export type EnquiryFieldOption = { value: string; label: string };

export type EnquiryFieldConfig = {
  key: string;
  label: string;
  type: EnquiryFieldType;
  required?: boolean;
  placeholder?: string;
  /** text/textarea: character limits. */
  minLength?: number;
  maxLength?: number;
  /** number: integer range. */
  min?: number;
  max?: number;
  /** date: reject dates before today (1 day of timezone slack). */
  notPast?: boolean;
  options?: EnquiryFieldOption[];
  /** Search-param names that may prefill this field (first match wins). */
  prefill?: string[];
  /** Grid hint for the form layout. */
  wide?: boolean;
  defaultValue?: string;
};

export type EnquiryRule =
  | { type: "dateOrder"; start: string; end: string; message: string }
  | {
      type: "requiredIf";
      field: string;
      when: { field: string; equals: string };
      message: string;
    }
  | { type: "notGreaterThan"; field: string; other: string; message: string };

export type ServiceEnquiryConfig = {
  key: ServiceEnquiryKey;
  label: string;
  title: string;
  intro: string;
  subject: string;
  fields: EnquiryFieldConfig[];
  rules?: EnquiryRule[];
  /** Field keys copied into metadata for admin list columns. */
  primaryDateField?: string;
  primaryCountField?: string;
};

export type BaseEnquiryField =
  | "fullName"
  | "email"
  | "phoneCode"
  | "phoneNumber"
  | "nationality"
  | "consent";

export type EnquiryFieldErrors = Record<string, string>;

export type ValidatedServiceEnquiry = {
  service: ServiceEnquiryKey;
  contact: {
    fullName: string;
    email: string;
    phoneCode: string;
    phoneNumber: string;
    phone: string;
    nationality: string;
  };
  details: Record<string, string | number>;
};

export type ServiceEnquiryValidationResult =
  | { ok: true; data: ValidatedServiceEnquiry; errors: EnquiryFieldErrors }
  | { ok: false; data: null; errors: EnquiryFieldErrors };

export const ENQUIRY_SOURCE = "service-enquiry";
export const ENQUIRY_MAX_BODY_BYTES = 16 * 1024;
/** Submissions faster than this after the form rendered are treated as bots. */
export const ENQUIRY_MIN_FILL_MS = 2500;
export const ENQUIRY_HONEYPOT_FIELD = "website";

const CABIN_OPTIONS: EnquiryFieldOption[] = [
  { value: "economy", label: "Economy" },
  { value: "premium-economy", label: "Premium Economy" },
  { value: "business", label: "Business" },
  { value: "first", label: "First" },
];

const notesField = (label = "Anything else we should know?"): EnquiryFieldConfig => ({
  key: "notes",
  label,
  type: "textarea",
  maxLength: 1500,
  placeholder: "Preferences, special requests, flexibility on dates...",
  wide: true,
});

export const SERVICE_ENQUIRIES: Record<ServiceEnquiryKey, ServiceEnquiryConfig> = {
  flight: {
    key: "flight",
    label: "Flights",
    title: "Request a flight quote",
    intro:
      "Tell us your route and dates. Our ticketing desk will send you the best fares available.",
    subject: "Flight enquiry",
    primaryDateField: "departDate",
    primaryCountField: "adults",
    fields: [
      {
        key: "tripType",
        label: "Trip type",
        type: "select",
        required: true,
        defaultValue: "round-trip",
        prefill: ["mode"],
        options: [
          { value: "round-trip", label: "Round trip" },
          { value: "one-way", label: "One way" },
          { value: "multi-city", label: "Multi-city" },
        ],
      },
      {
        key: "cabin",
        label: "Cabin",
        type: "select",
        required: true,
        defaultValue: "economy",
        prefill: ["cabin"],
        options: CABIN_OPTIONS,
      },
      { key: "from", label: "From", type: "text", required: true, minLength: 2, maxLength: 120, placeholder: "City or airport", prefill: ["from", "leg1From"] },
      { key: "to", label: "To", type: "text", required: true, minLength: 2, maxLength: 120, placeholder: "City or airport", prefill: ["to", "leg1To"] },
      { key: "departDate", label: "Departure date", type: "date", required: true, notPast: true, prefill: ["depart", "leg1Date", "date"] },
      { key: "returnDate", label: "Return date", type: "date", notPast: true, prefill: ["return"] },
      { key: "adults", label: "Adults (12+)", type: "number", required: true, min: 1, max: 9, defaultValue: "1", prefill: ["adults", "travelers"] },
      { key: "children", label: "Children (2-11)", type: "number", min: 0, max: 8, defaultValue: "0", prefill: ["children"] },
      { key: "infants", label: "Infants (under 2)", type: "number", min: 0, max: 4, defaultValue: "0", prefill: ["infants"] },
      notesField("Other legs or notes"),
    ],
    rules: [
      {
        type: "requiredIf",
        field: "returnDate",
        when: { field: "tripType", equals: "round-trip" },
        message: "Select a return date for a round trip.",
      },
      {
        type: "dateOrder",
        start: "departDate",
        end: "returnDate",
        message: "Return date must be on or after departure.",
      },
      {
        type: "notGreaterThan",
        field: "infants",
        other: "adults",
        message: "Each infant must travel with an adult.",
      },
    ],
  },
  transfers: {
    key: "transfers",
    label: "Transfers",
    title: "Book an airport transfer",
    intro: "Share your pickup details and we will confirm a vehicle and fixed price.",
    subject: "Transfer enquiry",
    primaryDateField: "pickupDate",
    primaryCountField: "passengers",
    fields: [
      { key: "from", label: "Pickup location", type: "text", required: true, minLength: 2, maxLength: 160, placeholder: "Airport, hotel or address", prefill: ["from", "destination"] },
      { key: "to", label: "Drop-off location", type: "text", required: true, minLength: 2, maxLength: 160, placeholder: "Hotel, address or airport", prefill: ["to"] },
      { key: "pickupDate", label: "Pickup date", type: "date", required: true, notPast: true, prefill: ["pickupDate", "date"] },
      { key: "pickupTime", label: "Pickup time", type: "time", required: true, prefill: ["pickupTime"] },
      { key: "passengers", label: "Passengers", type: "number", required: true, min: 1, max: 50, defaultValue: "1", prefill: ["passengers", "travelers"] },
      { key: "luggage", label: "Suitcases", type: "number", min: 0, max: 60, defaultValue: "1" },
      {
        key: "vehicle",
        label: "Vehicle preference",
        type: "select",
        required: true,
        defaultValue: "any",
        options: [
          { value: "any", label: "No preference" },
          { value: "sedan", label: "Sedan" },
          { value: "suv", label: "SUV" },
          { value: "van", label: "Mini van" },
          { value: "coach", label: "Coach / bus" },
        ],
      },
      { key: "flightNumber", label: "Flight number", type: "text", maxLength: 12, placeholder: "e.g. EK501" },
      notesField(),
    ],
  },
  "car-rental": {
    key: "car-rental",
    label: "Car Rental",
    title: "Rent a car",
    intro: "Tell us where and when you need the car and we will send available options.",
    subject: "Car rental enquiry",
    primaryDateField: "pickupDate",
    fields: [
      { key: "pickupLocation", label: "Pickup location", type: "text", required: true, minLength: 2, maxLength: 160, placeholder: "City, airport or address", prefill: ["pickupLocation", "destination"] },
      { key: "dropoffLocation", label: "Drop-off location", type: "text", maxLength: 160, placeholder: "Same as pickup if empty" },
      { key: "pickupDate", label: "Pickup date", type: "date", required: true, notPast: true, prefill: ["pickupDate", "date"] },
      { key: "pickupTime", label: "Pickup time", type: "time", required: true, defaultValue: "10:00" },
      { key: "returnDate", label: "Return date", type: "date", required: true, notPast: true },
      { key: "returnTime", label: "Return time", type: "time", required: true, defaultValue: "10:00" },
      {
        key: "carType",
        label: "Car type",
        type: "select",
        required: true,
        defaultValue: "any",
        options: [
          { value: "any", label: "No preference" },
          { value: "economy", label: "Economy" },
          { value: "compact", label: "Compact" },
          { value: "suv", label: "SUV" },
          { value: "luxury", label: "Luxury" },
          { value: "van", label: "Van / 7+ seats" },
        ],
      },
      { key: "driverAge", label: "Driver age", type: "number", required: true, min: 18, max: 99, defaultValue: "30" },
      notesField(),
    ],
    rules: [
      {
        type: "dateOrder",
        start: "pickupDate",
        end: "returnDate",
        message: "Return date must be on or after pickup.",
      },
    ],
  },
  insurance: {
    key: "insurance",
    label: "Insurance",
    title: "Get a travel insurance quote",
    intro: "Share your trip details and we will recommend cover that fits.",
    subject: "Travel insurance enquiry",
    primaryDateField: "startDate",
    primaryCountField: "travelers",
    fields: [
      { key: "destination", label: "Destination country", type: "text", required: true, minLength: 2, maxLength: 120, placeholder: "Country or region", prefill: ["destination"] },
      {
        key: "coverType",
        label: "Cover type",
        type: "select",
        required: true,
        defaultValue: "single-trip",
        options: [
          { value: "single-trip", label: "Single trip" },
          { value: "annual", label: "Annual multi-trip" },
          { value: "schengen", label: "Schengen visa cover" },
        ],
      },
      { key: "startDate", label: "Cover starts", type: "date", required: true, notPast: true, prefill: ["startDate", "date"] },
      { key: "endDate", label: "Cover ends", type: "date", required: true, notPast: true },
      { key: "travelers", label: "Travellers", type: "number", required: true, min: 1, max: 20, defaultValue: "1", prefill: ["travelers"] },
      { key: "oldestAge", label: "Age of oldest traveller", type: "number", required: true, min: 0, max: 110 },
      notesField("Pre-existing conditions or notes"),
    ],
    rules: [
      {
        type: "dateOrder",
        start: "startDate",
        end: "endDate",
        message: "Cover end must be on or after the start date.",
      },
    ],
  },
  "customized-packages": {
    key: "customized-packages",
    label: "Customised Packages",
    title: "Plan a customised package",
    intro:
      "Describe the trip you have in mind. A travel designer will build an itinerary around it.",
    subject: "Customised package enquiry",
    primaryDateField: "startDate",
    primaryCountField: "adults",
    fields: [
      { key: "destinations", label: "Destinations", type: "text", required: true, minLength: 2, maxLength: 200, placeholder: "e.g. Baku and Tbilisi", prefill: ["destination"] },
      { key: "departureCity", label: "Departing from", type: "text", maxLength: 120, placeholder: "Dubai, Abu Dhabi..." },
      { key: "startDate", label: "Start date", type: "date", required: true, notPast: true, prefill: ["startDate", "date"] },
      { key: "nights", label: "Nights", type: "number", required: true, min: 1, max: 90, defaultValue: "5" },
      { key: "adults", label: "Adults", type: "number", required: true, min: 1, max: 50, defaultValue: "2", prefill: ["adults", "travelers"] },
      { key: "children", label: "Children", type: "number", min: 0, max: 20, defaultValue: "0" },
      {
        key: "budget",
        label: "Budget per person",
        type: "select",
        required: true,
        defaultValue: "flexible",
        options: [
          { value: "flexible", label: "Flexible" },
          { value: "under-3000", label: "Under AED 3,000" },
          { value: "3000-6000", label: "AED 3,000 - 6,000" },
          { value: "6000-12000", label: "AED 6,000 - 12,000" },
          { value: "12000-plus", label: "AED 12,000+" },
        ],
      },
      {
        key: "hotelClass",
        label: "Hotel class",
        type: "select",
        required: true,
        defaultValue: "4",
        options: [
          { value: "3", label: "3 star" },
          { value: "4", label: "4 star" },
          { value: "5", label: "5 star" },
        ],
      },
      {
        key: "notes",
        label: "Describe your ideal trip",
        type: "textarea",
        required: true,
        minLength: 10,
        maxLength: 1500,
        placeholder: "Interests, pace, must-see places, occasion...",
        wide: true,
        // Set by "Book this package" when online booking is unavailable.
        prefill: ["notes"],
      },
    ],
  },
  "assist-service": {
    key: "assist-service",
    label: "Assist Service",
    title: "Request airport assistance",
    intro: "Meet and greet, fast track and special assistance at the airport.",
    subject: "Assist service enquiry",
    primaryDateField: "travelDate",
    primaryCountField: "travelers",
    fields: [
      {
        key: "serviceType",
        label: "Service",
        type: "select",
        required: true,
        defaultValue: "arrival",
        options: [
          { value: "arrival", label: "Meet & greet - arrival" },
          { value: "departure", label: "Meet & greet - departure" },
          { value: "transit", label: "Transit assistance" },
          { value: "wheelchair", label: "Wheelchair / special assistance" },
          { value: "lounge", label: "Lounge access" },
        ],
      },
      { key: "airport", label: "Airport", type: "text", required: true, minLength: 2, maxLength: 120, placeholder: "e.g. Dubai International (DXB)", prefill: ["airport", "destination"] },
      { key: "travelDate", label: "Travel date", type: "date", required: true, notPast: true, prefill: ["travelDate", "date"] },
      { key: "flightNumber", label: "Flight number", type: "text", maxLength: 12, placeholder: "e.g. EK501" },
      { key: "travelers", label: "Travellers", type: "number", required: true, min: 1, max: 50, defaultValue: "1", prefill: ["travelers"] },
      notesField(),
    ],
  },
  cruise: {
    key: "cruise",
    label: "Cruise",
    title: "Plan a cruise",
    intro: "Tell us the region and timing and we will share sailings that match.",
    subject: "Cruise enquiry",
    primaryDateField: "sailingDate",
    primaryCountField: "guests",
    fields: [
      { key: "region", label: "Cruise region", type: "text", required: true, minLength: 2, maxLength: 120, placeholder: "Arabian Gulf, Mediterranean...", prefill: ["region", "destination"] },
      { key: "sailingDate", label: "Earliest sailing date", type: "date", required: true, notPast: true, prefill: ["sailingDate", "date"] },
      { key: "nights", label: "Nights", type: "number", min: 1, max: 60, defaultValue: "7" },
      { key: "guests", label: "Guests", type: "number", required: true, min: 1, max: 20, defaultValue: "2", prefill: ["guests", "travelers"] },
      {
        key: "cabin",
        label: "Cabin",
        type: "select",
        required: true,
        defaultValue: "any",
        options: [
          { value: "any", label: "No preference" },
          { value: "interior", label: "Interior" },
          { value: "ocean-view", label: "Ocean view" },
          { value: "balcony", label: "Balcony" },
          { value: "suite", label: "Suite" },
        ],
      },
      notesField(),
    ],
  },
  hotel: {
    key: "hotel",
    label: "Hotel",
    title: "Book a hotel with our team",
    intro: "Tell us the hotel and dates and our team will confirm availability and the best rate for you.",
    subject: "Hotel enquiry",
    primaryDateField: "checkIn",
    primaryCountField: "adults",
    fields: [
      { key: "hotelName", label: "Hotel", type: "text", maxLength: 160, placeholder: "Hotel name, if you have one in mind", prefill: ["hotel"] },
      { key: "destination", label: "City or area", type: "text", required: true, minLength: 2, maxLength: 120, placeholder: "Dubai, Abu Dhabi...", prefill: ["destination"] },
      { key: "checkIn", label: "Check-in", type: "date", required: true, notPast: true, prefill: ["checkIn", "date"] },
      { key: "checkOut", label: "Check-out", type: "date", required: true, notPast: true, prefill: ["checkOut"] },
      { key: "rooms", label: "Rooms", type: "number", required: true, min: 1, max: 10, defaultValue: "1", prefill: ["rooms"] },
      { key: "adults", label: "Adults", type: "number", required: true, min: 1, max: 40, defaultValue: "2", prefill: ["adults", "travelers"] },
      { key: "children", label: "Children", type: "number", min: 0, max: 20, defaultValue: "0", prefill: ["children"] },
      { key: "roomPreference", label: "Room and meal preference", type: "text", maxLength: 240, placeholder: "e.g. Double room with breakfast", prefill: ["room"], wide: true },
      notesField(),
    ],
    rules: [
      {
        type: "dateOrder",
        start: "checkIn",
        end: "checkOut",
        message: "Check-out can't be before check-in.",
      },
    ],
  },
  "private-jet": {
    key: "private-jet",
    label: "Private Jet",
    title: "Charter a private jet",
    intro:
      "Share your route, dates and party size. Our aviation desk sources suitable aircraft from vetted operators and comes back with options.",
    subject: "Private jet charter enquiry",
    primaryDateField: "departDate",
    primaryCountField: "passengers",
    fields: [
      {
        key: "tripType",
        label: "Trip type",
        type: "select",
        required: true,
        defaultValue: "one-way",
        options: [
          { value: "one-way", label: "One way" },
          { value: "return", label: "Return" },
          { value: "multi-leg", label: "Multi-leg" },
        ],
      },
      {
        key: "aircraft",
        label: "Aircraft category",
        type: "select",
        required: true,
        defaultValue: "any",
        prefill: ["aircraft"],
        options: [
          { value: "any", label: "Recommend for me" },
          { value: "light", label: "Light jet (6-8 seats)" },
          { value: "midsize", label: "Midsize jet (7-9 seats)" },
          { value: "super-midsize", label: "Super midsize jet (8-10 seats)" },
          { value: "heavy", label: "Heavy jet (10-16 seats)" },
          { value: "ultra-long-range", label: "Ultra long range (12-19 seats)" },
        ],
      },
      { key: "from", label: "From", type: "text", required: true, minLength: 2, maxLength: 120, placeholder: "City or airport", prefill: ["from"] },
      { key: "to", label: "To", type: "text", required: true, minLength: 2, maxLength: 120, placeholder: "City or airport", prefill: ["to", "destination"] },
      { key: "departDate", label: "Departure date", type: "date", required: true, notPast: true, prefill: ["depart", "date"] },
      { key: "returnDate", label: "Return date", type: "date", notPast: true, prefill: ["return"] },
      { key: "passengers", label: "Passengers", type: "number", required: true, min: 1, max: 19, defaultValue: "2", prefill: ["passengers", "travelers"] },
      notesField("Other legs, catering or special requests"),
    ],
    rules: [
      {
        type: "requiredIf",
        field: "returnDate",
        when: { field: "tripType", equals: "return" },
        message: "Select a return date for a return trip.",
      },
      {
        type: "dateOrder",
        start: "departDate",
        end: "returnDate",
        message: "Return date must be on or after departure.",
      },
    ],
  },
  dining: {
    key: "dining",
    label: "Restaurant Reservations",
    title: "Reserve a table",
    intro:
      "Tell us where and when. We secure tables at sought-after restaurants, rooftop lounges and chef's tables, and arrange special occasions.",
    subject: "Restaurant reservation enquiry",
    primaryDateField: "date",
    primaryCountField: "guests",
    fields: [
      { key: "city", label: "City", type: "text", required: true, minLength: 2, maxLength: 120, defaultValue: "Dubai", prefill: ["city", "destination"] },
      { key: "restaurant", label: "Restaurant", type: "text", maxLength: 160, placeholder: "Name, or the kind of place you want", prefill: ["restaurant"] },
      { key: "date", label: "Date", type: "date", required: true, notPast: true, prefill: ["date"] },
      { key: "time", label: "Time", type: "time", required: true, defaultValue: "20:00" },
      { key: "guests", label: "Guests", type: "number", required: true, min: 1, max: 40, defaultValue: "2", prefill: ["guests", "travelers"] },
      {
        key: "occasion",
        label: "Occasion",
        type: "select",
        required: true,
        defaultValue: "none",
        options: [
          { value: "none", label: "No special occasion" },
          { value: "birthday", label: "Birthday" },
          { value: "anniversary", label: "Anniversary" },
          { value: "proposal", label: "Proposal" },
          { value: "business", label: "Business dinner" },
          { value: "other", label: "Other celebration" },
        ],
      },
      notesField("Seating, dietary needs or arrangements"),
    ],
  },
  yacht: {
    key: "yacht",
    label: "Yacht Charter",
    title: "Charter a yacht",
    intro:
      "Private yacht charters along the Dubai coastline, from sunset cruises to full-day celebrations with onboard hospitality.",
    subject: "Yacht charter enquiry",
    primaryDateField: "date",
    primaryCountField: "guests",
    fields: [
      { key: "location", label: "Departure marina", type: "text", required: true, minLength: 2, maxLength: 120, defaultValue: "Dubai Marina", prefill: ["location", "destination"] },
      { key: "date", label: "Date", type: "date", required: true, notPast: true, prefill: ["date"] },
      { key: "startTime", label: "Start time", type: "time", required: true, defaultValue: "17:00" },
      { key: "hours", label: "Hours on board", type: "number", required: true, min: 2, max: 24, defaultValue: "3" },
      { key: "guests", label: "Guests", type: "number", required: true, min: 1, max: 150, defaultValue: "6", prefill: ["guests", "travelers"] },
      {
        key: "yachtSize",
        label: "Yacht size",
        type: "select",
        required: true,
        defaultValue: "any",
        options: [
          { value: "any", label: "Recommend for me" },
          { value: "up-to-50", label: "Up to 50 ft" },
          { value: "50-80", label: "50 - 80 ft" },
          { value: "80-120", label: "80 - 120 ft" },
          { value: "120-plus", label: "120 ft and above" },
        ],
      },
      notesField("Catering, decor, water sports or other requests"),
    ],
  },
  "vip-concierge": {
    key: "vip-concierge",
    label: "VIP Concierge",
    title: "Request VIP concierge assistance",
    intro:
      "Personal assistance for special requests: VIP arrangements and protocol, event access, celebrations and lifestyle sourcing.",
    subject: "VIP concierge enquiry",
    primaryDateField: "date",
    primaryCountField: "guests",
    fields: [
      {
        key: "requestType",
        label: "Request",
        type: "select",
        required: true,
        defaultValue: "vip-arrangements",
        prefill: ["request"],
        options: [
          { value: "vip-arrangements", label: "VIP arrangements & protocol" },
          { value: "events", label: "Event & entertainment access" },
          { value: "celebration", label: "Private celebration" },
          { value: "lifestyle", label: "Personal lifestyle sourcing" },
          { value: "multi-destination", label: "Multi-destination coordination" },
          { value: "other", label: "Something else" },
        ],
      },
      { key: "city", label: "City", type: "text", required: true, minLength: 2, maxLength: 120, defaultValue: "Dubai", prefill: ["city", "destination"] },
      { key: "date", label: "Date needed", type: "date", required: true, notPast: true, prefill: ["date"] },
      { key: "guests", label: "Guests", type: "number", required: true, min: 1, max: 200, defaultValue: "1", prefill: ["guests", "travelers"] },
      {
        key: "notes",
        label: "Tell us about your request",
        type: "textarea",
        required: true,
        minLength: 10,
        maxLength: 1500,
        placeholder: "What you have in mind, timings, preferences...",
        wide: true,
      },
    ],
  },
};

export const SERVICE_ENQUIRY_KEYS = Object.keys(SERVICE_ENQUIRIES) as ServiceEnquiryKey[];

export function isServiceEnquiryKey(value: unknown): value is ServiceEnquiryKey {
  return typeof value === "string" && Object.hasOwn(SERVICE_ENQUIRIES, value);
}

export function getServiceEnquiryConfig(service: ServiceEnquiryKey): ServiceEnquiryConfig {
  return SERVICE_ENQUIRIES[service];
}

/** Empty form state (strings) with defaults applied. */
export function initialEnquiryValues(service: ServiceEnquiryKey): Record<string, string> {
  const values: Record<string, string> = {
    fullName: "",
    email: "",
    phoneCode: "+971",
    phoneNumber: "",
    nationality: "",
    consent: "",
  };

  for (const field of SERVICE_ENQUIRIES[service].fields) {
    values[field.key] = field.defaultValue ?? "";
  }

  return values;
}

/**
 * Prefill form state from hero-search query params. Values are only accepted if
 * they would pass that field's shape check, so a crafted URL can't inject
 * arbitrary select values or oversized text.
 */
export function prefillEnquiryValues(
  service: ServiceEnquiryKey,
  params: Record<string, string | undefined>,
): Record<string, string> {
  const values = initialEnquiryValues(service);
  const config = SERVICE_ENQUIRIES[service];

  for (const field of config.fields) {
    for (const name of field.prefill ?? []) {
      const raw = params[name];

      if (typeof raw !== "string" || !raw.trim()) continue;

      const candidate = raw.trim().slice(0, field.maxLength ?? 160);

      if (checkFieldShape(field, candidate) === null) {
        values[field.key] = candidate;
        break;
      }
    }
  }

  if (service === "flight") {
    const legs: string[] = [];

    for (let index = 2; index <= 4; index += 1) {
      const from = params[`leg${index}From`]?.trim().slice(0, 60);
      const to = params[`leg${index}To`]?.trim().slice(0, 60);
      const date = params[`leg${index}Date`]?.trim();

      if (from || to) {
        legs.push(
          `Leg ${index}: ${from || "?"} to ${to || "?"}${date && DATE_PATTERN.test(date) ? ` on ${date}` : ""}`,
        );
      }
    }

    if (legs.length > 0) values.notes = legs.join("\n");
  }

  if (service === "transfers" && !params.passengers) {
    const total = ["adults", "children", "infants"].reduce((sum, key) => {
      const value = Number(params[key]);
      return Number.isInteger(value) && value > 0 ? sum + value : sum;
    }, 0);

    if (total > 0 && total <= 50) values.passengers = String(total);
  }

  return values;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_CODE_PATTERN = /^\+[1-9]\d{0,3}$/;
const PHONE_RAW_PATTERN = /^[0-9\s-]+$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
// Letters (any script), spaces and common name punctuation only.
const NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M}' .-]*$/u;
// Disallow control characters (except newline/tab in textareas).
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const MAX_DAYS_AHEAD = 730;

/**
 * Validate a submission. `input` is untrusted (parsed JSON or form state):
 * only keys from the base contact fields and the service config are read,
 * everything else is ignored.
 */
export function validateServiceEnquiry(
  service: unknown,
  input: Record<string, unknown>,
  options: { today?: string } = {},
): ServiceEnquiryValidationResult {
  const errors: EnquiryFieldErrors = {};

  if (!isServiceEnquiryKey(service)) {
    return { ok: false, data: null, errors: { service: "Unknown service." } };
  }

  const config = SERVICE_ENQUIRIES[service];
  const today = options.today ?? todayIso();

  const fullName = text(input.fullName).replace(/\s+/g, " ");
  const email = text(input.email).toLowerCase();
  const phoneCode = text(input.phoneCode);
  const phoneRaw = text(input.phoneNumber);
  const phoneNumber = phoneRaw.replace(/[\s-]/g, "");
  const nationality = text(input.nationality);
  const consent = input.consent === true || input.consent === "true" || input.consent === "yes";

  if (fullName.length < 2 || fullName.length > 120 || !NAME_PATTERN.test(fullName)) {
    errors.fullName = "Enter your full name (letters only).";
  }

  if (!EMAIL_PATTERN.test(email) || email.length > 180) {
    errors.email = "Enter a valid email address.";
  }

  if (!PHONE_CODE_PATTERN.test(phoneCode)) {
    errors.phoneCode = "Enter a valid dialing code, e.g. +971.";
  }

  if (!PHONE_RAW_PATTERN.test(phoneRaw) || phoneNumber.length < 6 || phoneNumber.length > 15) {
    errors.phoneNumber = "Enter 6-15 digits.";
  }

  if (nationality && (nationality.length < 2 || nationality.length > 80 || CONTROL_CHARS.test(nationality))) {
    errors.nationality = "Enter a valid nationality.";
  }

  if (!consent) {
    errors.consent = "Please agree so we can contact you about this enquiry.";
  }

  const details: Record<string, string | number> = {};

  for (const field of config.fields) {
    const raw = input[field.key];
    const value =
      typeof raw === "number" && Number.isFinite(raw) ? String(raw) : text(raw);

    if (!value) {
      if (field.required) errors[field.key] = `${field.label} is required.`;
      continue;
    }

    const shapeError = checkFieldShape(field, value);

    if (shapeError) {
      errors[field.key] = shapeError;
      continue;
    }

    if (field.type === "date" && field.notPast) {
      if (value < addDays(today, -1)) {
        errors[field.key] = `${field.label} can't be in the past.`;
        continue;
      }

      if (value > addDays(today, MAX_DAYS_AHEAD)) {
        errors[field.key] = `${field.label} must be within the next 2 years.`;
        continue;
      }
    }

    details[field.key] = field.type === "number" ? Number(value) : value;
  }

  for (const rule of config.rules ?? []) {
    applyRule(rule, details, errors);
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, data: null, errors };
  }

  return {
    ok: true,
    errors: {},
    data: {
      service,
      contact: {
        fullName,
        email,
        phoneCode,
        phoneNumber,
        phone: `${phoneCode} ${phoneNumber}`,
        nationality,
      },
      details,
    },
  };
}

/** Human-readable message body stored in contact_submissions.message. */
export function buildServiceEnquiryMessage(data: ValidatedServiceEnquiry): string {
  const config = SERVICE_ENQUIRIES[data.service];
  const lines = [config.subject];

  for (const field of config.fields) {
    const value = data.details[field.key];

    if (value === undefined || value === "") continue;

    lines.push(`${field.label}: ${displayValue(field, value)}`);
  }

  if (data.contact.nationality) {
    lines.push(`Nationality: ${data.contact.nationality}`);
  }

  return lines.join("\n");
}

export function displayValue(field: EnquiryFieldConfig, value: string | number): string {
  if (field.type === "select") {
    return field.options?.find((option) => option.value === String(value))?.label ?? String(value);
  }

  return String(value);
}

function checkFieldShape(field: EnquiryFieldConfig, value: string): string | null {
  switch (field.type) {
    case "text":
    case "textarea": {
      const min = field.minLength ?? 0;
      const max = field.maxLength ?? (field.type === "textarea" ? 1500 : 160);

      if (value.length < min) return `${field.label} is too short.`;
      if (value.length > max) return `${field.label} must be ${max} characters or less.`;

      const disallowed =
        field.type === "text" ? /[\u0000-\u001F\u007F<>]/ : CONTROL_CHARS;

      if (disallowed.test(value)) return `${field.label} contains invalid characters.`;
      return null;
    }
    case "number": {
      if (!/^\d+$/.test(value)) return `${field.label} must be a whole number.`;

      const number = Number(value);

      if (field.min !== undefined && number < field.min) {
        return `${field.label} must be at least ${field.min}.`;
      }

      if (field.max !== undefined && number > field.max) {
        return `${field.label} must be ${field.max} or less.`;
      }

      return null;
    }
    case "date":
      return isValidIsoDate(value) ? null : `Select a valid ${field.label.toLowerCase()}.`;
    case "time":
      return TIME_PATTERN.test(value) ? null : `Select a valid ${field.label.toLowerCase()}.`;
    case "select":
      return field.options?.some((option) => option.value === value)
        ? null
        : `Choose a ${field.label.toLowerCase()}.`;
    default:
      return "Invalid value.";
  }
}

function applyRule(
  rule: EnquiryRule,
  details: Record<string, string | number>,
  errors: EnquiryFieldErrors,
) {
  switch (rule.type) {
    case "requiredIf": {
      if (
        details[rule.when.field] === rule.when.equals &&
        (details[rule.field] === undefined || details[rule.field] === "") &&
        !errors[rule.field]
      ) {
        errors[rule.field] = rule.message;
      }
      return;
    }
    case "dateOrder": {
      const start = details[rule.start];
      const end = details[rule.end];

      if (typeof start === "string" && typeof end === "string" && end < start && !errors[rule.end]) {
        errors[rule.end] = rule.message;
      }
      return;
    }
    case "notGreaterThan": {
      const value = details[rule.field];
      const other = details[rule.other];

      if (typeof value === "number" && typeof other === "number" && value > other && !errors[rule.field]) {
        errors[rule.field] = rule.message;
      }
      return;
    }
  }
}

function isValidIsoDate(value: string) {
  if (!DATE_PATTERN.test(value)) return false;

  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function addDays(isoDate: string, days: number) {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}
