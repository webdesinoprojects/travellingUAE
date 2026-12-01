# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## What this is

"Fly Time", a UAE travel agency site: holiday packages (trips), live hotel booking (RateHawk/ETG), eSIM sales (Airhub), Gulf/global visa enquiry pages, Hajj & Umrah enquiries, and a full admin CMS. Next.js 16 App Router (React 19, React Compiler on, Tailwind v4), Supabase (Postgres + Auth), Stripe Checkout, ImageKit media, Resend email. EN/AR with RTL (`<html dir>` comes from the locale cookie).

## Commands

```powershell
npm run dev                      # next dev
npm run build                    # production build (also the main type check)
npm run lint                     # eslint
npm test                         # node:test, RateHawk booking tests only
npm run test:typecheck           # tsc over the RateHawk booking tests
```

- Tests use Node's built-in runner on raw `.ts` files (type stripping). On Node < 22.18 set `$env:NODE_OPTIONS="--experimental-strip-types"` first, or every test fails with `ERR_UNKNOWN_FILE_EXTENSION`.
- `npm test` only globs `src/server/providers/ratehawk/booking/**`. Other `*.test.ts` files (in `src/lib`, `src/server/esim`, `src/server/providers/airhub`, `src/server/admin`, `src/server/public`, `src/server/hotels`) run one at a time:
  `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/lib/hotel-rate-filter.test.ts`
- Test files import siblings with explicit `.ts` extensions, and use `@/` aliases only for type-only imports (types are stripped at runtime; value imports through `@/` won't resolve). Modules under test must avoid `import "server-only"` or keep it out of the tested pure helper files. That's why logic lives in `*-helpers.ts` files.
- API smoke tests are PowerShell scripts against a running dev server: `.\api-test\run-smoke.ps1 -BaseUrl http://localhost:3000 [-AdminToken $env:ADMIN_PREVIEW_TOKEN] [-SkipMutations]`, plus provider-specific `run-ratehawk-*-smoke.ps1` / `run-stripe-sp1-smoke.ps1`. Reports go to `api-test/reports/`. Only run mutation mode against local/sandbox DBs.

Database (Supabase CLI):

- `npm run db:push` applies `supabase/migrations/*` in timestamp order; `npm run db:migration:new <name>` creates one; `npm run db:types` regenerates `src/types/supabase.ts`.
- `npm run admin:bootstrap` creates/resets the local admin from `ADMIN_DEV_EMAIL`/`ADMIN_DEV_PASSWORD`. `npm run seed:home` restores homepage/footer CMS rows.

**Test databases only:** `supabase/seed.sql` (`npm run db:reset`, or `db push --include-seed`), `npm run test:forms`, `npm run admin:bootstrap`, `npm run seed:home` and `scripts/seed-visa-cms-from-static.mjs` write demo/test data. Never run them against the client's live Supabase project (`hwsqyvellomgrhegiraa`). The Node scripts call `assertTestDatabase()` (`scripts/lib/test-database-guard.mjs`) and exit if `.env` points at a protected project; extra protected refs go in `PROTECTED_SUPABASE_REFS`, and `ALLOW_PROTECTED_DATABASE=yes` overrides for a deliberate one-off. `seed.sql` has no guard, so for the live project run `npm run db:push` without `--include-seed`. Any new script that writes data should call the guard too.
- `npm run sync:ratehawk:{full,full:resume,incremental}` imports RateHawk static hotel content (names, images, room groups, autocomplete index) into `provider_hotel_*` tables. Hotel detail/search pages depend on this local copy.

## Architecture

### Layers

- `src/app/**/route.ts`: thin Route Handlers. Pattern: parse → `verifyAdminApiAccess` (admin) or rate limit (public provider routes) → call a `src/server/*` function → `jsonOk(data)` / `jsonError(status, msg)` from `src/server/http/response.ts`. Response envelope is always `{ ok: true, data }` or `{ ok: false, message }`. Errors go to `logServerError(scope, err)`; clients get a generic message, never the raw error.
- `src/server/**`: all business logic, `import "server-only"`. Subfolders: `public/` (public DALs and DTO shaping), `admin/` (admin DALs, CRUD definitions, audit, revalidation), `mutations/` (bookings/contact/newsletter), `hotels/` (standalone hotel search and booking), `itinerary/` (trip segments and options), `esim/`, `payments/stripe.ts`, `media/imagekit.ts`, `providers/{ratehawk,airhub}/`.
- `src/components/**`: public UI by feature; `src/features/admin/**`: admin UI components plus admin types.
- shadcn/ui (new-york style, Radix) lives in `src/components/ui/*.tsx` (lowercase files, next to older custom components like `BrandLogo.tsx`); `cn()` is in `src/lib/utils.ts`. It was set up by hand (no `shadcn init`) so the CLI doesn't rewrite `globals.css`. The shadcn colour tokens (`--primary`, `--input`, `--ring`...) are mapped onto the brand palette in `globals.css` for light and `.dark`, and a base rule gives `[data-slot]` elements the theme border colour. Add components with `npx shadcn@latest add @shadcn/<name>`, then check the new file imports `cn` from `@/lib/utils` (the CLI once wrote `from "cn"` and installed an unrelated `cn` package). Shared form controls built on it are in `src/components/forms/` (date picker, phone input with dial codes, number stepper).
- `src/lib/**`: shared, mostly pure helpers safe for client or tests. `src/lib/supabase/` has browser/admin clients and env checks.
- `src/types/**`: DTO types shared between server and UI.
- `src/data/*.ts`: static fallback content (trips, visa, countries). Public DALs fall back to it only when Supabase env is missing (`hasSupabasePublicEnv()`). When Supabase is configured, show empty states instead of fake data. Admin operational resources (`OPERATIONAL_RESOURCES` in `src/server/admin/dal.ts`) return empty lists on DB failure, never mock rows.

### Supabase access

- All browser data access goes through our API routes. Customer forms never call Supabase directly. The server uses the service-role client (`src/server/supabase/client.ts`). RLS is enabled on every table and public reads are limited to published rows.
- Public reads use compact views (`published_trip_cards`, `published_destination_cards`) and selective columns, not `select *`.
- `contact_submissions` is the shared enquiry inbox: visa and Hajj/Umrah forms both POST to `/api/contact`, and the admin visa/Hajj enquiry pages are filtered views of that table.

### Admin auth

- Supabase Auth plus `profiles.role` (`admin` | `editor`) and `profiles.is_active`. Login (`/api/admin/session`) sets HTTP-only cookies. `src/proxy.ts` (Next 16's replacement for middleware) refreshes expiring access tokens for `/admin/*` and `/api/admin/*`, with an optional 30-day "remember" cookie.
- `verifyAdminApiAccess(request, role)` in `src/server/supabase/auth.ts` also accepts an `x-admin-preview-token` header equal to `ADMIN_PREVIEW_TOKEN` (local smoke tests only).
- Generic admin CRUD: `/api/admin/resources/[resource]` is driven by `getCrudDefinition` in `src/server/admin/resources.ts` (destinations, trips, categories, pages, navigation, media, bookings, newsletter, translations, home, users). Feature-specific editors (home CMS, footer, trip content and segments, visa, eSIM, Hajj) have their own routes.
- Every admin mutation should write an audit row (`src/server/admin/audit.ts`) and call the matching `revalidate*Surfaces` in `src/server/admin/revalidation.ts`, because public pages are cached and refresh through `revalidatePath`.

### Trips (packages)

`/trips` → `/trips/[destination]` → `/trips/[destination]/[tripSlug]`. A trip has itinerary segments (flight / hotel / transfer / activity) with selectable options. Flights, transfers and activities are manual, admin-entered options only (no provider API). Hotel segments with `metadata.hotel_source` = `live`/`hybrid` plus `metadata.ratehawk.region_id` pull live RateHawk rates and fall back to manual `trip_hotel_options`. User choices live in a server-side `trip_option_selection_sessions` row keyed by an HTTP-only cookie (`/selection`). Checkout POSTs `/api/bookings`; the optional hotel add-on is paid through Stripe (`/checkout/stripe-session`).

### Standalone hotels (RateHawk/ETG)

- Flow: suggest → search (`hotel_search_sessions`, cookie-owned) → hotel detail rates → prebook (`provider_quote_snapshots`; provider hashes stay server-side) → checkout. Then either Stripe deposit followed by ETG booking, or the ETG "now" card flow (Payota tokenize → 3-D Secure → `etg-finish`) → status polling → webhook.
- The booking state machine lives in `src/server/providers/ratehawk/booking/` (orchestrator, job worker, reconcile, webhook signature/handler, cancellation guards) and `src/server/hotels/booking*.ts`. Cancellation jobs are processed when an admin triggers them (`process-cancel-job`); there is no scheduler.
- Real bookings are off by default and gated by `RATEHAWK_ENV`, `RATEHAWK_BOOKING_ENABLED`, `RATEHAWK_NOW_PAYMENT_ENABLED` (see `flags.ts`). Don't loosen these gates.
- The RateHawk client has timeouts, retry, a circuit breaker and a concurrency limiter. Public provider routes are rate limited through the `consume_api_rate_limit` RPC (`src/server/security/provider-rate-limit.ts`).

### eSIM (Airhub)

Countries are synced from Airhub (admin `sync-countries`) and plans are fetched live and cached. Admin visibility and pricing rules (markup and rounding, `src/server/esim/pricing-helpers.ts`) are applied before plans reach the public, and `stripInternalPricing` removes cost fields. Checkout requires an email OTP (`/esim/email-otp/*`, Resend), then Stripe, then the webhook marks the order paid, then fulfillment (`PurchaseSim`, gated by `AIRHUB_ENABLED`/`AIRHUB_PURCHASE_ENABLED`/`AIRHUB_TEST_PURCHASE_ONLY`), then an activation QR email. Airhub env vars are read in `src/server/providers/airhub/config.ts` and are not listed in `.env.example`.

### Stripe

One webhook (`/api/webhook/stripe`, raw-body signature check) dispatches on `session.metadata.charge_type`: `standalone_hotel_deposit`, `esim_airhub`, or trip booking by default (`booking_id`). The handler is idempotent: paid is terminal, failed/expired only move from pending, and a DB failure returns 500 so Stripe retries. Amount conversion goes through `toStripeAmount`/`fromStripeAmount`.

### Service enquiries (no live provider)

Flights, transfers, car rental, insurance, customised packages, assist service and cruise use one config-driven form. `src/lib/service-enquiry.ts` holds each service's fields, cross-field rules, prefill mapping and the validator; the client form (`src/components/enquiry/ServiceEnquiryForm.tsx`) and the server run the same validator. Page: `/enquire/[service]` (hero searches redirect here with prefill params). API: `POST /api/public/enquiries` has a rate limit, same-origin check, 16 KB body cap, honeypot and minimum fill time, then saves to `contact_submissions` with `metadata.source = "service-enquiry"` and emails `ADMIN_NOTIFICATION_EMAIL` via Resend. Admin inbox: `/admin/service-enquiries`. To add a service, add an entry to `SERVICE_ENQUIRIES`; no route or DB change is needed.

### Visa and Hajj/Umrah

The `/gulf-visa` and `/global-visa` listing and detail pages, and `/hajj-umrah`, are CMS-driven (visa CMS migration `20260711140000_visa_cms.sql`, normalized in `src/server/public/visa-normalize.ts`), with static `src/data/visa.ts` as fallback. They're enquiry-only, with no payment.

## Project rules (from the planning docs)

- Secrets (service role, RateHawk/Airhub/Stripe/ImageKit private keys, Resend) are only used under `src/server/**`. Only `NEXT_PUBLIC_*` reaches the browser.
- Never return provider hashes, raw provider payloads, admin notes or contact PII in public DTOs, logs, or smoke reports.
- Every new API slice needs a frontend consumer and smoke coverage in `api-test/` (or a documented blocker).
- Planning and status docs: `full-bakcned-plan.md` (progress tracker; older than the eSIM, visa and standalone-hotel work), `docs/*.md`, and `docs/sql-run-order.md` for applying migrations by hand. `dev/`, `dev-left/` and `dev.ref.md` are git-ignored local handoff notes; `api-test/README.md` refers to `dev/testing-contract.md`, which may not exist on every machine.
