// Form storage + security smoke test.
//
// Submits every public form through the real API routes, then checks the
// database with the service-role key (did it store the right row, would the
// admin inbox show it?) and with the public anon key (is customer data
// protected by RLS?).
//
//   npm run test:forms                      # against http://localhost:3000
//   npm run test:forms -- --cleanup         # delete this run's rows afterwards
//   npm run test:forms -- --base-url http://localhost:3001
//   npm run test:forms -- --destination armenia --trip yerevan-flexible-city-break
//
// Needs a running dev server and NEXT_PUBLIC_SUPABASE_URL,
// NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY in .env.
//
// Side effects (local/sandbox databases only):
// - Inserts rows tagged with a unique qa.<run>@example.com email.
// - Each service enquiry emails ADMIN_NOTIFICATION_EMAIL via Resend when set
//   (7 emails per run).
// - Sends a different x-forwarded-for per request so the per-IP rate limits
//   don't block the run. The app trusts that header, so this only works
//   against a server that isn't behind a real proxy - hence the localhost guard.
//
// Never prints secrets: only status codes, counts and the fake test email.

import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(path.join(process.cwd(), "package.json"));
const { assertTestDatabase } = await import(new URL("../scripts/lib/test-database-guard.mjs", import.meta.url).href);
const { createClient } = require("@supabase/supabase-js");

const args = parseArgs(process.argv.slice(2));
const BASE = (args["base-url"] ?? "http://localhost:3000").replace(/\/$/, "");
const DESTINATION = args.destination ?? "armenia";
const TRIP = args.trip ?? "yerevan-flexible-city-break";
const REPORT = args.report ?? "api-test/reports/forms-latest";
const CLEANUP = Boolean(args.cleanup);

const baseHost = new URL(BASE).hostname;
if (!["localhost", "127.0.0.1", "::1"].includes(baseHost) && !args["allow-remote"]) {
  console.error(`Refusing to run against ${BASE}: this test writes data. Pass --allow-remote to override.`);
  process.exit(2);
}

assertTestDatabase(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "", "test:forms");

for (const key of ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"]) {
  if (!process.env[key]) {
    console.error(`Missing ${key} in .env`);
    process.exit(2);
  }
}

const RUN = Date.now().toString(36);
const EMAIL = `qa.${RUN}@example.com`;
const BOT_EMAIL = `qa.${RUN}.bot@example.com`;
const BAD_EMAIL = `qa.${RUN}.bad@example.com`;

const service = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const anon = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });

const results = [];
const record = (area, name, pass, detail = "") => results.push({ area, name, pass: Boolean(pass), detail });

let ipCounter = Math.floor(Math.random() * 200);
async function post(url, body, { cookie, origin, raw } = {}) {
  ipCounter = (ipCounter + 1) % 250;
  const headers = { "content-type": "application/json", "x-forwarded-for": `10.77.${(Date.now() >> 8) % 250}.${ipCounter + 1}` };
  if (cookie) headers.cookie = cookie;
  if (origin) headers.origin = origin;
  const res = await fetch(BASE + url, { method: "POST", headers, body: raw ?? JSON.stringify(body) });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // Non-JSON body; status code is what matters.
  }
  return { status: res.status, json, setCookie: res.headers.get("set-cookie") };
}

const day = (n) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
const started = () => Date.now() - 10_000;
const contact = { fullName: "QA Tester", email: EMAIL, phoneCode: "+971", phoneNumber: "50 123 4567", nationality: "Indian", consent: true };

// Keep in sync with SERVICE_ENQUIRIES in src/lib/service-enquiry.ts.
const SERVICES = {
  flight: { tripType: "round-trip", cabin: "economy", from: "Dubai", to: "London", departDate: day(10), returnDate: day(20), adults: "2", children: "0", infants: "0" },
  transfers: { from: "DXB Terminal 3", to: "Dubai Marina hotel", pickupDate: day(10), pickupTime: "10:30", passengers: "2", luggage: "2", vehicle: "sedan" },
  "car-rental": { pickupLocation: "Dubai Airport", pickupDate: day(10), pickupTime: "10:00", returnDate: day(15), returnTime: "10:00", carType: "suv", driverAge: "30" },
  insurance: { destination: "Japan", coverType: "single-trip", startDate: day(10), endDate: day(20), travelers: "2", oldestAge: "40" },
  "customized-packages": { destinations: "Baku and Tbilisi", startDate: day(30), nights: "6", adults: "2", children: "0", budget: "3000-6000", hotelClass: "4", notes: "Relaxed pace with food tours please" },
  "assist-service": { serviceType: "arrival", airport: "Dubai International (DXB)", travelDate: day(10), travelers: "2" },
  cruise: { region: "Arabian Gulf", sailingDate: day(40), nights: "7", guests: "2", cabin: "balcony" },
};

let optionSessionId = null;

try {
  await reachServer();
  await submitValidForms();
  await submitInvalidForms();
  await new Promise((resolve) => setTimeout(resolve, 1500));
  await verifyStoredRows();
  await verifyRowLevelSecurity();
  await verifyNoPublicExposure();
} catch (error) {
  record("run", "test run completed", false, error instanceof Error ? error.message : String(error));
}

if (CLEANUP) {
  await cleanup();
}

writeReport();

// ---------------------------------------------------------------------------

async function reachServer() {
  const res = await fetch(`${BASE}/api/public/trips`).catch(() => null);
  if (!res) throw new Error(`Dev server not reachable at ${BASE}`);
  const body = await res.json().catch(() => null);
  const slugs = (body?.data?.destinations ?? []).map((d) => d.slug);
  record("setup", "dev server reachable", res.ok, `HTTP ${res.status}`);
  record("setup", `destination "${DESTINATION}" served from the database`, slugs.includes(DESTINATION), `destinations: ${slugs.join(", ") || "none"}`);
}

async function submitValidForms() {
  for (const [svc, fields] of Object.entries(SERVICES)) {
    const r = await post("/api/public/enquiries", { service: svc, ...contact, ...fields, startedAt: started(), website: "" });
    record("submit", `service enquiry: ${svc}`, r.status === 201, `HTTP ${r.status}`);
  }

  let r = await post("/api/contact", { source: "visa-apply-online", fullName: "QA Tester", email: EMAIL, phone: "971501234567", subject: "QA visa application enquiry", message: "QA visa application enquiry\nVisa type: Tourist", travelers: 2 });
  record("submit", "visa apply online", r.status === 201, `HTTP ${r.status}`);
  r = await post("/api/contact", { source: "visa-call-request", fullName: "QA Tester", email: EMAIL, phone: "971501234567", subject: "QA visa call request", message: "Call back requested for QA visa support." });
  record("submit", "visa call request", r.status === 201, `HTTP ${r.status}`);
  r = await post("/api/contact", { source: "hajj-umrah-page", fullName: "QA Tester", email: EMAIL, phoneCode: "+971", phoneNumber: "501234567", travelDate: day(60), departureCity: "Dubai", travelers: 3, nationality: "Indian", remarks: "Family of three" });
  record("submit", "hajj & umrah enquiry", r.status === 201, `HTTP ${r.status}`);
  r = await post("/api/newsletter", { email: EMAIL, source: "qa-test" });
  record("submit", "newsletter signup", r.status === 201, `HTTP ${r.status}`);

  const book = await post(`/api/public/trips/${DESTINATION}/${TRIP}/book`, { travelersCount: 2 });
  const sessionCookie = book.setCookie?.split(";")[0];
  record("submit", "package: start checkout session (Book this package)", book.status === 201 && Boolean(sessionCookie), `HTTP ${book.status}`);
  r = await post(
    "/api/bookings",
    {
      destinationSlug: DESTINATION,
      tripSlug: TRIP,
      firstName: "QA",
      lastName: "Tester",
      email: EMAIL,
      phone: "+971 501234567",
      nationality: "Indian",
      travelDate: day(30),
      travelersCount: 2,
      message: "QA booking request",
      // Mass-assignment attempt: the server must ignore these.
      status: "confirmed",
      admin_notes: "injected",
      payment_status: "paid",
      paid_amount: 1,
    },
    { cookie: sessionCookie },
  );
  record("submit", "package booking request", r.status === 201, `HTTP ${r.status}`);
}

async function submitInvalidForms() {
  const base = { service: "insurance", ...contact, ...SERVICES.insurance, email: BAD_EMAIL, startedAt: started() };
  const cases = [
    ["enquiry without consent -> 422", () => post("/api/public/enquiries", { ...base, consent: false }), (r) => r.status === 422 && r.json?.errors?.consent],
    ["enquiry with script tag in name -> 422", () => post("/api/public/enquiries", { ...base, fullName: "<script>alert(1)</script>" }), (r) => r.status === 422 && r.json?.errors?.fullName],
    ["enquiry with HTML in a text field -> 422", () => post("/api/public/enquiries", { ...base, destination: "<img src=x onerror=alert(1)>" }), (r) => r.status === 422],
    ["enquiry with a past date -> 422", () => post("/api/public/enquiries", { ...base, startDate: "2020-01-01" }), (r) => r.status === 422],
    ["enquiry for an unknown service -> 422", () => post("/api/public/enquiries", { ...base, service: "hotel" }), (r) => r.status === 422],
    ["enquiry posted from another website -> 400", () => post("/api/public/enquiries", base, { origin: "https://evil.example" }), (r) => r.status === 400],
    ["enquiry body over 16 KB -> 400", () => post("/api/public/enquiries", null, { raw: JSON.stringify({ ...base, notes: "x".repeat(20_000) }) }), (r) => r.status === 400],
    ["malformed JSON -> 400", () => post("/api/public/enquiries", null, { raw: "{not json" }), (r) => r.status === 400],
    ["honeypot filled -> fake 201, not stored", () => post("/api/public/enquiries", { ...base, email: BOT_EMAIL, website: "http://spam.example" }), (r) => r.status === 201],
    ["submitted too fast -> fake 201, not stored", () => post("/api/public/enquiries", { ...base, email: BOT_EMAIL, startedAt: Date.now() }), (r) => r.status === 201],
    ["contact without a message -> 400", () => post("/api/contact", { source: "website", fullName: "QA Tester", email: BAD_EMAIL }), (r) => r.status === 400],
    ["invalid hajj enquiry -> 400", () => post("/api/contact", { source: "hajj-umrah-page", fullName: "QA Tester", email: BAD_EMAIL, phoneCode: "+971", phoneNumber: "12", travelDate: "not-a-date", departureCity: "D", travelers: 0, nationality: "I" }), (r) => r.status === 400],
    ["booking with an invalid email -> 400", () => post("/api/bookings", { destinationSlug: DESTINATION, tripSlug: TRIP, firstName: "QA", lastName: "Tester", email: "not-an-email", phone: "+971 501234567" }), (r) => r.status === 400],
    ["newsletter with an invalid email -> 400", () => post("/api/newsletter", { email: "nope" }), (r) => r.status === 400],
  ];

  for (const [name, send, ok] of cases) {
    const r = await send();
    record("reject", name, ok(r), `HTTP ${r.status}`);
  }
}

async function verifyStoredRows() {
  const subs = await service
    .from("contact_submissions")
    .select("full_name,email,phone,subject,status,admin_notes,metadata,message")
    .eq("email", EMAIL);
  if (subs.error) {
    record("db", "read contact_submissions", false, subs.error.message);
    return;
  }

  const rows = subs.data ?? [];
  const bySource = (source) => rows.filter((row) => row.metadata?.source === source);
  const serviceRows = bySource("service-enquiry");

  for (const svc of Object.keys(SERVICES)) {
    const row = serviceRows.find((x) => x.metadata?.service === svc);
    record(
      "db",
      `stored: ${svc} enquiry (-> /admin/service-enquiries)`,
      row && row.status === "new" && row.metadata?.details && row.phone === "+971 501234567",
      row ? `${Object.keys(row.metadata.details).length} detail fields` : "missing",
    );
  }

  record("db", "stored: visa apply (-> /admin/visa-enquiries)", bySource("visa-apply-online").length === 1);
  record("db", "stored: visa call request (-> /admin/visa-enquiries)", bySource("visa-call-request").length === 1);
  const hajj = bySource("hajj-umrah-page")[0];
  record("db", "stored: hajj enquiry (-> /admin/hajj-umrah-enquiries)", hajj?.metadata?.travelers === 3, hajj ? `phone "${hajj.phone}"` : "missing");
  record("db", "no unexpected extra rows", rows.length === Object.keys(SERVICES).length + 3, `${rows.length} rows`);
  record("db", "every row starts as status 'new' with no admin notes", rows.every((row) => row.status === "new" && !row.admin_notes));
  record("db", "consent timestamp saved on enquiries", serviceRows.every((row) => typeof row.metadata?.consentAt === "string"));
  record(
    "db",
    "anti-spam fields not stored",
    !serviceRows.some((row) => "website" in (row.metadata ?? {}) || "startedAt" in (row.metadata ?? {}) || "website" in (row.metadata?.details ?? {})),
  );

  const bots = await service.from("contact_submissions").select("id").eq("email", BOT_EMAIL);
  record("db", "honeypot / too-fast submissions not stored", !bots.error && bots.data.length === 0);
  const bad = await service.from("contact_submissions").select("id").eq("email", BAD_EMAIL);
  record("db", "rejected submissions not stored", !bad.error && bad.data.length === 0);

  const bookings = await service
    .from("bookings")
    .select("customer_name,travelers_count,status,admin_notes,payment_status,paid_amount,option_session_id,trip_id")
    .eq("customer_email", EMAIL);
  const booking = bookings.data?.[0];
  optionSessionId = booking?.option_session_id ?? null;
  record("db", "stored: package booking (-> /admin/bookings)", booking, booking ? `"${booking.customer_name}", ${booking.travelers_count} travellers` : bookings.error?.message ?? "missing");
  record("db", "booking linked to trip and checkout session", booking?.trip_id && booking?.option_session_id);
  record(
    "db",
    "mass assignment ignored (status / notes / payment)",
    booking?.status === "new" && !booking?.admin_notes && booking?.payment_status !== "paid" && !booking?.paid_amount,
    booking ? `status=${booking.status}, payment_status=${booking.payment_status}` : "",
  );

  const news = await service.from("newsletter_subscribers").select("email,is_active").eq("email", EMAIL);
  record("db", "stored: newsletter subscriber", news.data?.length === 1 && news.data[0].is_active, news.error?.message ?? "");
}

async function verifyRowLevelSecurity() {
  for (const table of ["contact_submissions", "bookings", "newsletter_subscribers", "trip_option_selection_sessions", "audit_log", "profiles"]) {
    const q = await anon.from(table).select("*").limit(5);
    record("rls", `public key cannot read ${table}`, q.error || (q.data ?? []).length === 0, q.error ? "denied" : `${(q.data ?? []).length} rows visible`);
  }

  let attempt = await anon.from("contact_submissions").insert({ full_name: "Anon Insert", email: BAD_EMAIL, message: "direct insert attempt" });
  record("rls", "public key cannot insert enquiries directly", attempt.error, attempt.error ? "denied" : "INSERT ALLOWED");
  attempt = await anon.from("bookings").insert({ customer_name: "Anon", customer_email: BAD_EMAIL, customer_phone: "1" });
  record("rls", "public key cannot insert bookings directly", attempt.error, attempt.error ? "denied" : "INSERT ALLOWED");
  const update = await anon.from("bookings").update({ status: "confirmed" }).eq("customer_email", EMAIL).select();
  record("rls", "public key cannot change booking status", update.error || (update.data ?? []).length === 0);
  const trips = await anon.from("trips").select("slug").limit(5);
  record("rls", "public key can read published trips (expected)", !trips.error && (trips.data ?? []).length > 0);
}

async function verifyNoPublicExposure() {
  for (const url of ["/api/public/home", "/api/public/trips", "/api/public/navigation", `/api/public/trips/${DESTINATION}/${TRIP}`]) {
    const body = await (await fetch(BASE + url)).text();
    record("exposure", `${url} contains no customer data`, !body.includes(EMAIL) && !body.includes("QA Tester"));
  }
}

async function cleanup() {
  const emails = [EMAIL, BOT_EMAIL, BAD_EMAIL];
  const steps = [
    ["contact_submissions", () => service.from("contact_submissions").delete().in("email", emails)],
    ["bookings", () => service.from("bookings").delete().in("customer_email", emails)],
    ["newsletter_subscribers", () => service.from("newsletter_subscribers").delete().in("email", emails)],
  ];

  if (optionSessionId) {
    steps.push(["trip_option_selection_sessions", () => service.from("trip_option_selection_sessions").delete().eq("id", optionSessionId)]);
  }

  for (const [table, run] of steps) {
    const { error } = await run();
    record("cleanup", `deleted test rows from ${table}`, !error, error?.message ?? "");
  }
}

function writeReport() {
  const failed = results.filter((x) => !x.pass);
  const lines = [`# Form storage smoke`, "", `- Run: ${new Date().toISOString()}`, `- Base URL: ${BASE}`, `- Trip: ${DESTINATION}/${TRIP}`, `- Test email: ${EMAIL}`, `- Result: ${results.length - failed.length}/${results.length} passed`, ""];

  for (const area of [...new Set(results.map((x) => x.area))]) {
    lines.push(`## ${area}`, "");
    for (const x of results.filter((y) => y.area === area)) {
      lines.push(`- ${x.pass ? "PASS" : "FAIL"} ${x.name}${x.detail ? ` (${x.detail})` : ""}`);
    }
    lines.push("");
  }

  const text = lines.join("\n");
  console.log(text);
  mkdirSync(path.dirname(REPORT), { recursive: true });
  writeFileSync(`${REPORT}.md`, text);
  writeFileSync(`${REPORT}.json`, JSON.stringify({ run: RUN, baseUrl: BASE, email: EMAIL, results }, null, 2));
  console.log(`Report: ${REPORT}.md / .json`);
  process.exitCode = failed.length > 0 ? 1 : 0;
}

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith("--")) continue;
    const key = token.slice(2);
    const next = argv[i + 1];
    if (next && !next.startsWith("--")) {
      out[key] = next;
      i += 1;
    } else {
      out[key] = true;
    }
  }
  return out;
}
