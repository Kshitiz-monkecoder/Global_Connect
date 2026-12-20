# Global Connect — Build Progress

Running log for the module-by-module build. Module definitions live in `docs/BUILD_PROMPTS.md`.

## M0 — Foundation

**Status:** done

### What changed

- Installed `zod` and `server-only`; added `postinstall` (`prisma generate`), `build` (`prisma generate && next build`) and `typecheck` scripts.
- `src/lib/env.ts`: zod-validated public and server env schemas, `getPublicEnv()`, `getServerEnv()`, `getMissingEnv()` (names only), `isSupabaseConfigured()`, `isDatabaseConfigured()`.
- `src/lib/auth/guards.ts`: `getCurrentUser()`, `requireUser()`, `requireAdmin()`, `assertUser()`, `assertAdmin()`. `admin/layout.tsx` now shows `SetupRequired` when env is missing and otherwise calls `requireAdmin()`.
- `src/lib/action.ts`: `ActionResult<T>`, `ok()`, `fail()`, `parseInput()` with zod field errors.
- `src/config/features.ts`: `hotels`, `transfers`, `experiences` flags (all `false`). Nav links, admin nav, hero search Hotels tab and the three routes respect the flags; route files are kept.
- `src/config/currency.ts`, `src/lib/currency.ts`, `src/lib/format.ts`, `src/components/currency/CurrencyProvider.tsx`, `src/components/currency/Price.tsx`: INR/JPY config, budget bands, `getDisplayCurrency()`, `useCurrency()`, `formatMoney`, `formatDate`, `formatDateRange`, `formatDuration`, `pluralize`. Root layout wraps the app in `CurrencyProvider`.
- `src/lib/supabase/admin.ts`: service-role client (server-only).
- `src/components/feedback/SetupRequired.tsx`: lists missing variable names, links to README.
- `src/app/error.tsx`, `src/app/global-error.tsx`, `src/app/loading.tsx`, `src/app/admin/loading.tsx`.
- `next.config.ts`: Supabase Storage public image pattern derived from `NEXT_PUBLIC_SUPABASE_URL`.
- `src/proxy.ts`: forwards `x-pathname` so guard redirects can include the current path.
- `.env.example` and `README.md`: added `NEXT_PUBLIC_SITE_URL`.

### Files added

- `src/lib/env.ts`
- `src/lib/action.ts`
- `src/lib/format.ts`
- `src/lib/currency.ts`
- `src/lib/auth/guards.ts`
- `src/lib/supabase/admin.ts`
- `src/config/features.ts`
- `src/config/currency.ts`
- `src/components/currency/CurrencyProvider.tsx`
- `src/components/currency/Price.tsx`
- `src/components/feedback/SetupRequired.tsx`
- `src/app/error.tsx`
- `src/app/global-error.tsx`
- `src/app/loading.tsx`
- `src/app/admin/loading.tsx`
- `docs/PROGRESS.md`

### SQL to run

None — no database changes in M0.

### Environment variables

Add `NEXT_PUBLIC_SITE_URL` to `.env.local` (e.g. `http://localhost:3000`). `/admin` shows the Setup screen until all required variables are set.

### Verification

- `npm run lint`, `npm run typecheck`, `npm run build` pass.
- Empty `.env.local`: `/` renders signed-out (200); `/admin` shows "Setup required" listing names only.
- Env configured, unauthenticated: `/admin` redirects to `/login?next=%2Fadmin`.
- Flags off: `/experiences` invokes `notFound()`, nav/search entries hidden. Flags on: nav link, Hotels tab and route return without code changes elsewhere.
- Not verified live: non-admin login → `/admin` → `/` (no non-admin session available here); enforced in `requireAdmin()`.

### Not done

- No DB tables or schema changes (M3).
- Did not modify the local `.env.local` file.

## M1 — Feedback kit

**Status:** done

### What changed

- Added `ToastProvider` / `useToast()` (`success`, `error`, `info`, `loading`; loading handles update/dismiss), stacked max 4, 4s auto-dismiss (errors 7s), hover pause, close button, `role="status"` / `role="alert"` + `aria-live`.
- Added `ActionButton` (pending label + spinner, disables, single-flight click guard), `ConfirmDialog` + `ConfirmProvider` + `useConfirm()` (danger/default tones, focus trap, Esc, focus restore), `FormError`, `FieldError`, `EmptyState`, `InlineStatus`.
- Added `useServerAction` (transition, loading→success/error toast, `fieldErrors` map, `router.refresh()` on success) and `useSignOut` (logout toast + pending).
- Added `src/lib/messages.ts` typed message catalog for all flows in the module table.
- Retrofitted `LoginForm`, `SignupForm`, `SocialAuth`, `AccountMenu`, `AdminShell` and `MobileMenu` sign-out to the kit.
- Extended `Button` with auth/social/menu/danger variants, `iconPosition`, and DOM attribute forwarding; added `Info` icon.
- Root layout mounts `ToastProvider` and `ConfirmProvider` inside `AuthProvider`.

### Files added

- `src/components/feedback/ToastProvider.tsx`
- `src/components/feedback/ActionButton.tsx`
- `src/components/feedback/ConfirmDialog.tsx`
- `src/components/feedback/FormError.tsx`
- `src/components/feedback/FieldError.tsx`
- `src/components/feedback/EmptyState.tsx`
- `src/components/feedback/InlineStatus.tsx`
- `src/lib/hooks/useServerAction.ts`
- `src/lib/hooks/useSignOut.ts`
- `src/lib/messages.ts`

### SQL to run

None — no database changes in M1.

### Verification

- `npm run lint`, `npm run typecheck`, `npm run build` pass.
- Headless Chrome probe (temporary route, removed): 22/22 passed — max 4 toasts, oldest dropped, aria roles/live, close buttons, 4s/7s auto-dismiss, hover pause, ActionButton double-click triggers once and unlocks, ConfirmDialog focus/Esc/trap/confirm/focus restore, sign-out success toast, toast viewport z-40 beneath mobile menu z-50.
- Not verified live: real-credential login success toast and signup email flow (no test account/credentials available); implementation uses the message catalog and auth catch paths.

### Not done

- M2 auth hardening, redirects, reset password and role-aware login.
- Live Supabase auth submissions were not exercised against a real test account.

## M2 — Auth & security fixes

**Status:** done

### What changed

- **Auth hardening SQL** (`supabase/migrations/20261219000000_auth_hardening.sql`, folded into `supabase/schema.sql`): added `profiles.phone` and `profiles.is_active`; revoked table-level UPDATE on `profiles` from `anon`/`authenticated` and granted column UPDATE only on `(full_name, avatar_url, phone)`; added `public.is_admin()`; updated `handle_new_user()` to copy `raw_user_meta_data.phone`.
- Mirrored `phone` / `isActive` in `prisma/schema.prisma` and `types/auth.ts`; `prisma/seed.mjs` sets `isActive: true`.
- Added `src/lib/auth/safeNext.ts` (`safeNext`, `resolvePostLoginDestination`): rejects `//`, backslashes, schemes/colons, control characters, and non-leading-slash values; admins resolve to `/admin` (or an `/admin/*` next), clients to the safe next path.
- Hardened `src/app/auth/callback/route.ts`: safe `next`, `x-forwarded-host` only trusted when it matches `NEXT_PUBLIC_SITE_URL`'s host (otherwise request origin), role-aware destination, disabled accounts signed out and sent to `/login?error=disabled`.
- `src/lib/auth/guards.ts`: `getAccountState()` distinguishes missing vs disabled accounts; `getCurrentUser()` returns `null` for `is_active = false`; functional guards return catalogued disabled/required messages and redirects preserve `next` and `error=disabled`.
- Added server action `resolvePostLoginPath` (`src/server/actions/auth.ts`) with `assertUser` + zod validation.
- `LoginForm`: reads `?next=` / `?error=disabled`, calls `resolvePostLoginPath`, signs out disabled accounts, routes admin/client correctly, removed "Remember me", updated login copy, removed "Only authorized personnel", handles disabled-account message.
- `SignupForm` + `AuthField`: optional phone, password hint + min 8 validation, required Terms/Privacy checkbox, zod schemas (`src/lib/auth/schemas.ts`), friendly duplicate-email detection (`identities.length === 0`), phone passed in `options.data.phone`.
- New `/forgot-password` and `/reset-password` pages/forms (`ForgotPasswordForm`, `ResetPasswordForm`) with Supabase reset/update flows, generic reset-link response, catalogued loading/success/error feedback.
- `proxy.ts`: gates logged-out `/admin*`, `/account*`, `/bookings*`, `*/book` to `/login?next=<path+query>` using the existing `getUser()` result, preserving refreshed cookies on redirect.
- `AccountMenu` + `MobileMenu`: Profile, My bookings, Wishlist; Admin dashboard for admins; `RoleBadge` shows Client / Admin.
- Removed Agent Login from footer and `/agent-login` + `/forgot-password` from `underConstructionPages`; updated `authFeatures` and auth layout copy for travellers.

### Files added

- `supabase/migrations/20261219000000_auth_hardening.sql`
- `src/lib/auth/safeNext.ts`
- `src/lib/auth/schemas.ts`
- `src/server/actions/auth.ts`
- `src/components/auth/ForgotPasswordForm.tsx`
- `src/components/auth/ResetPasswordForm.tsx`
- `src/app/forgot-password/page.tsx`
- `src/app/reset-password/page.tsx`

### SQL to run

Run `supabase/migrations/20261219000000_auth_hardening.sql` in the Supabase SQL editor (or re-run `supabase/schema.sql`, which now contains the same changes):

```sql
alter table public.profiles add column if not exists phone text;
alter table public.profiles add column if not exists is_active boolean not null default true;
revoke update on public.profiles from anon, authenticated;
grant update (full_name, avatar_url, phone) on public.profiles to authenticated;
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and is_active); $$;
-- plus handle_new_user() updated to insert raw_user_meta_data ->> 'phone'
```

### Environment variables

No new variables. `NEXT_PUBLIC_SITE_URL` (added in M0) should be set in `.env.local` for reset redirect links and callback host allow-listing.

### Verification

- `npm run lint`, `npm run typecheck`, `npm run build` pass; `npx prisma validate`/`generate` pass.
- `safeNext` / role-routing unit checks: 18/18 passed (protocol-relative, `@evil.com`, scheme, backslash, control chars rejected; valid paths kept; admin/client destinations correct).
- Production server checks: logged-out `/admin`, `/admin/bookings?range=30`, `/account/bookings`, `/bookings/GC-ABC123`, `/tours/.../book?departure=1` all 307 to `/login?next=<encoded path+query>`; callback with invalid/missing code stays on-site (`/login?error=auth`); `/forgot-password` and `/reset-password` render real pages; login/signup copy, phone field, password hint and terms checkbox verified; home has no Agent Login.
- Not verified live: exploit test on a migrated Supabase project, non-admin authorization redirect, disabled-account login, duplicate-email signup, reset-email end-to-end, and role-aware real login (no live test account/migrated DB in this environment).

### Not done

- M3+ database schema, RLS for new tables, content migration.
- Did not apply SQL to any remote Supabase project.

## M3 — Database, RLS, Realtime, Storage, Seed

**Status:** done

### What changed

- Extended `prisma/schema.prisma` with the full relational model (all enums mapped to Postgres enums, snake_case tables/columns, UUID defaults, timestamps, FK/status/slug/startDate indexes) and added `preferred_currency` to `Profile`/types/guards/AuthProvider.
- Added `supabase/migrations/20261219000001_core_schema.sql` with all tables, check constraints (`departures_seats_check`, `reviews_rating_check`, `payments_amount_check`), triggers (`set_updated_at` on every table, `recompute_trip_rating(trip_id)` + review trigger, `enforce_payment_booking_currency`), RLS on every table (public read, owner read, admin read; no write policies), Realtime publication guards, and the public `site-media` storage bucket (read-only, no client writes).
- Updated `supabase/schema.sql` header to call it the baseline and point new changes to `supabase/migrations/`.
- Added `src/server/queries/_select.ts` shared card/detail select objects and payload types.
- Added idempotent `prisma/seed-content.mjs` + `"db:seed:content"`: India (Kerala, Goa, Rajasthan, Leh Ladakh) and Japan (Tokyo–Kyoto, Cherry Blossom, Hokkaido, Osaka–Hiroshima) trips, both INR/JPY prices, 6 departures per trip, 7 FAQs, 3 OFFERs + 1 DEAL, and `SiteSetting` keys `fx`, `contact`, `hero`, `announcement`, `stats`, `social`. No reviews or ratings seeded.
- Added `docs/DB.md` (ER summary, state machines, exact setup steps, RLS matrix).

### Files added

- `supabase/migrations/20261219000001_core_schema.sql`
- `prisma/seed-content.mjs`
- `src/server/queries/_select.ts`
- `docs/DB.md`

### SQL to run

In the Supabase SQL editor, in order:

1. `supabase/migrations/20261219000000_auth_hardening.sql` (if not already applied in M2)
2. `supabase/migrations/20261219000001_core_schema.sql`

Then `npx prisma generate` → `npm run db:seed` → `npm run db:seed:content`.
No new environment variables.

### Verification

- `npx prisma validate`, `npx prisma generate`, `npm run lint`, `npm run typecheck`, `npm run build` pass.
- Isolated Postgres 17 test with Supabase auth/storage stubs: baseline + auth migration twice + core migration twice all succeeded; **seed run twice produced identical counts** (2 countries, 8 trips, 16 prices, 48 departures, 7 FAQs, 4 offers, 6 settings; 0 reviews; 0 rated trips).
- As `anon`: countries 2, published trips 8, draft trip 0, bookings 0, payments 0, enquiries 0, profiles 0, site_settings 6. As owner `authenticated`: own booking 1 and payment 1 visible.
- `departures` check constraint rejected `seats_booked > seats_total`; payment currency trigger rejected a JPY payment on an INR booking; phone copied from signup metadata; Realtime has 11 public tables; `site-media` bucket is public.
- Not applied to any remote Supabase project.

### Notes / placeholders

- All seeded prices are **placeholder** values (INR rounded to ₹10, JPY to ¥100 at placeholder `fx.jpyPerInr = 1.75`); the owner must set real prices and the real exchange rate.
- Trip/country images are temporary demo assets from `public/tours/*` and `public/images/hero-boat.jpg`; real photos must be uploaded later.
- Leh Ladakh Adventure uses the admin package data from `src/data/admin.ts` (price/duration), since `site.ts` has no package entry for it.
- No reviews/ratings seeded; `stats` setting is empty and must be filled with true numbers.

### Not done

- M4+ pages/queries/admin flows.
- Did not run the SQL against the hosted Supabase project.

## M4 — Scope to India + Japan; Home, Destinations & Trips from the database

**Status:** done

### What changed

- Added `src/server/queries/catalog.ts` (`getActiveCountries`, `getCountryBySlug`, `getFeaturedTrips`, `getTopTrips`, `getTrips`, `getThemesWithCounts`, `getActiveOffers`, `getFaqs`, `getSiteSetting`) with published/active filters, currency-aware price joins, Prisma filters, `hasReviews`, and `pageList` pagination (`12` per page). Shared select objects extended in `_select.ts`.
- Added `src/lib/trips/filters.ts` + `src/lib/trips/searchParams.ts` (`tripSearchSchema`, `parseTripSearchParams`) with safe defaults for bad params.
- Rebuilt `/destinations` as a two-country picker + featured trips (max 6), and added `/destinations/[country]` (valid active slugs only, country hero, theme-driven `CategoryStrip`, `FilterSidebar` + `TourResults` URL-driven via `TripsExplorer` with `router.replace` inside `useTransition`, `"Updating results…"` + dimmed grid, clear filters, rating filter hidden until reviews exist, 12/page pagination, empty state, 404 for unknown slugs).
- Rebuilt `/tours` around the same filters with `All / India / Japan` country filter, working debounced 300 ms `q` search (`ToursSearchBar`, `"Searching…"`), DB-backed hero/cards, and wired `PackageSidebar` form.
- Home now reads `hero` + `stats` settings, DB countries/featured trips/themes/offers/FAQ; `SearchBox`/`DestinationsHero` have Country + Travel Month + traveller stepper popover; offers/deals link to linked trip or `/tours`; empty sections hide; `"Trusted by ..."` claims render only when `stats` is filled.
- Updated `PackageCard` (DB trip branch; price via `<Price>`, discount from selected-currency `original`, `New` chip when no reviews), `DestinationCard` (required `href`, country tagline/count/from price/Explore CTA), `OfferCard`, `DealCard`, `ThemeCard` (link `/tours?theme=…`), `PackageHeroBanner` (DB trip data).
- Added `CurrencySwitcher` (navbar desktop + mobile) + server action `setDisplayCurrency` writing `gc_currency` (1 year, `SameSite=Lax`) + toast; budget bands and price sort follow the selected currency; first visit `Accept-Language: ja` defaults to JPY.
- Scope clean-up: removed deleted foreign static exports/types from `site.ts`/`types/travel.ts`, restricted contact `liveRegions`/`countrySupport` to India/Japan (added JP flag), footer Top Destinations now India/Japan + top DB trips, Popular Tours links to theme URLs, `<a>` → `<Link>` in `ContactSection`, removed static `generateStaticParams` from `/tours/[id]` and `[...slug]`.
- Fixed `getPrisma()` to reuse one client per process in production (prod query loads were exhausting Postgres connections); updated seed placeholder image key to avoid foreign destination filenames; proxy rewrites unknown `/destinations/[slug]` to a real 404 before streaming.

### Files added

- `src/server/queries/catalog.ts`
- `src/lib/trips/filters.ts`
- `src/lib/trips/searchParams.ts`
- `src/lib/site-settings.ts`
- `src/server/actions/currency.ts`
- `src/types/catalog.ts`
- `src/components/navigation/CurrencySwitcher.tsx`
- `src/components/travel/TravelFields.tsx`
- `src/components/travel/ToursSearchBar.tsx`
- `src/components/destinations/CountryHero.tsx`
- `src/components/tours/TripsExplorer.tsx`
- `src/app/destinations/[country]/page.tsx`

### SQL to run

No new schema SQL. Run `npm run db:seed:content` once more if you want the updated placeholder image path in existing seeded rows (idempotent). Database connection uses the M3 migrations.

### Verification

- `npm run lint`, `npm run typecheck` pass; `npx next build` passes (also verified with an invalid `DATABASE_URL` → build needs no DB). `npm run build`'s `prisma generate` step could not run while the user's VS Code `npm run dev` on port 3000 holds the Prisma engine DLL; direct `npx next build` succeeded.
- Isolated seeded Postgres 17 + production Next server: **51/51 checks passed** — home DB sections/no foreign data/no empty stats claims, destinations picker, country pages, theme/duration/month/budget filters, price asc/desc/shortest sorts, `/tours` country + `q` (case-insensitive) + combined filters + reload persistence, INR/JPY cookie + `Accept-Language: ja` pricing and JPY budget band, unknown country 404, draft hidden, archived trip disappears, empty DB sections hidden.
- Headless Chrome: **10/10 passed** — currency toggle writes cookie + shows toast + changes prices + persists on reload; theme filter updates URL/results and survives reload; sort changes URL; search shows `Searching…` during 300 ms debounce then updates URL/results.
- No remaining references to removed static exports; `tsc` clean.

### Not done / notes

- `/tours/[id]` still uses the old static detail data (including Switzerland fallback) until M5, as required to keep the build green.
- `PackageCard` keeps a legacy branch for admin `PackagesBrowser` and `SimilarTours` until those modules replace demo data.
- Pagination UI wasn't exercised with >12 rows (seed has 8 trips); logic uses `pageList()` and slices 12 per page.
- Existing `packageTrustStrip` marketing copy (“Trusted by Millions / 20M+”) remains until M5/M17 per module instructions.

## M5 — Trip detail from the database

**Status:** done

### What changed

- Renamed `/tours/[id]` → `/tours/[slug]`; removed `generateStaticParams`, `resolveTourDetail`, `defaultTourDetail`, `tourDetails`, `switzerlandTourDetail` and the old static `tourPackages`/`superSellerPackages`/`allTourPackages` data. `grep -r Switzerland src` is now empty; admin demo strings were also adjusted.
- Added `getTripBySlug(slug, { currency, includeUnpublished })` returning the trip + country + open departures + approved reviews + similar published trips (same country, max 3), plus the typed `toTourDetail(trip, extras)` mapper (`src/lib/tours/detail.ts`) converting DB JSON/shape into the existing detail view model. Price comes from the visitor's currency; facts derived from data (duration, country, best months, group departures count); breadcrumb Home › Destinations › Country › Trip; flag drawn from country code (IN/JP SVGs).
- Reworked detail UI: real offer countdown keyed to `offerEndsAt` (hidden when absent/past, no reset loop); itinerary accordion with expand/collapse all and no image box for imageless days; gallery + hero lightbox via portal with Esc, ArrowLeft/Right, Tab trap and focus restore; sections hide when empty (gallery/itinerary/FAQ/highlights/exclusions/inclusions), reviews show `No reviews yet — be the first after your trip`; overview paragraphs; similar trips use DB cards with a real `/tours` link; sidebar shows real price (with child price/original/discount and `Switch to ¥/₹` link), read-only real departures with seats left, disabled `Booking opens soon` button, conditional brochure link, and real contact phone/hours from `contact` setting.
- Metadata: title/description + Open Graph image from hero image + canonical using `NEXT_PUBLIC_SITE_URL`.
- Admin draft preview gate: `?preview=1` accepted only for admin, shows yellow `Preview — not visible to the public` bar; proxy rewrites unknown/draft `/tours/[slug]` to a real 404 before streaming (preview requests pass through to the admin check).
- Removed fabricated trust copy `Trusted by Millions / 20M+ happy customers` from `packageTrustStrip`, replaced with factual India & Japan coverage.

### Files added / removed

- Added `src/app/tours/[slug]/page.tsx`, `src/lib/tours/detail.ts`, `src/components/tours/detail/GalleryLightboxModal.tsx`, `GalleryLightboxButton.tsx`, `src/components/currency/SwitchCurrencyLink.tsx`.
- Removed `src/app/tours/[id]/page.tsx` and unused `TourPackage` / `PackageItem` types.

### SQL to run

No new schema SQL. M3 migrations + `db:seed:content` are required.

### Verification

- `npm run lint`, `npm run typecheck`, `npx next build` pass.
- Isolated seeded Postgres 17 + production Next server: **114/114 checks passed** — all 8 trip pages (own title/route/day/FAQ/gallery alts/facts/flag/breadcrumb/price), empty reviews copy, disabled `Booking opens soon`, real departures/seats, INR/JPY pricing + switch link, metadata/og/canonical, unknown slug 404, draft slug 404 (anon preview does not leak content), future countdown shows/past hides, brochure conditional, empty sections hidden.
- Headless Chrome: **14/14 passed** — meaningful image alts, flag/h1/empty reviews, countdown ticks, View Gallery lightbox + arrow/Esc + focus return, itinerary day collapse/expand + collapse-all, `Switch to ¥ JPY` updates prices/cookie and persists reload.
- A11y: manual checks cover image alts, dialog aria-modal/focus trap/focus restore, button labels/aria-expanded; Lighthouse CLI wasn't available in this environment, so the ≥90 score itself was not run.

### Not done / notes

- Admin `?preview=1` for a draft was verified to not leak to anonymous users; the positive admin-preview path requires a real authenticated admin session and was not exercised in the isolated DB test.
- No seeded reviews exist, so the populated review carousel wasn't exercised; empty-state copy is verified.
- M6 will replace the temporary disabled `Booking opens soon` card with the real booking flow.

## M6 — Booking flow (client)

**Status:** done

### What changed

- Added Vitest (`npm test`) + `vitest.config.ts`; pure domain modules: `src/server/domain/pricing.ts` (`priceFor`, `calculateTotal`, `parsePriceOverrides`; currency price lookup, departure override scaling child price by `child/adult`, whole-unit rounding, limits 1–9 adults, 0–8 children, max 9 total), `bookingState.ts` (`allowedNext`, `canTransition` incl. completion on/after departure), `bookingAccess.ts` (owner/admin check) and `src/lib/booking/phone.ts` (IN/JP normalisation).
- Added `idempotency_key` to `Bookings` (`prisma/schema.prisma` + `supabase/migrations/20261219000002_booking_idempotency.sql`).
- Rewrote `TourBookingCard`: future open departure picker (earliest available default, sold out disabled, `Only N seats left` amber ≤ 5, override price), adult/child steppers clamped to seats left and 9 total, live breakdown/total in visitor currency + `Switch to ¥/₹`, auth-aware `Book now` (logged-out toast `Log in to book this trip` then `/login?next=/tours/<slug>/book?departure=…&adults=…&children=…`), `No dates are open right now` state (M8 Notify/Ask hook omitted until M8), removed fake Check Availability.
- Added `/tours/[slug]/book` (server page + `CheckoutForm` client): `requireUser()`, zod search-params validation (invalid → redirect back with notice toast), left contact (name/email read-only/phone), one traveller card per person (full name/age/auto kind/passport optional/nationality default India), visible INR/JPY selector locked on submit, special requests counter (≤500), terms checkbox, sticky summary (image/title/date/travellers/live breakdown/total/`No payment is taken now`), `Request booking` with stable idempotency key and double-submit guard.
- Added `createBookingRequest` service + `createBooking` server action: `assertUser()` → zod → transaction (rate limit 5 PENDING/user/hour, published/active trip + open future departure, server-side price recompute in requested currency, atomic `$executeRaw` seat take with `seats_booked + n <= seats_total` and fresh seats error, `Booking` PENDING/UNPAID snapshot + `Traveller` rows, idempotency key set inside same transaction with collision/retry handling) → `revalidatePath` trip/account/admin pages.
- Added `/bookings/[ref]` confirmation: owner/admin only (else 404; logged-out gated by M2 proxy to login), success header/ref/status chip, 3-step tracker or Cancelled, trip/departure/contact/payment summary, travellers, price summary, `What happens next`, `View my bookings`, print `Download summary`, `Contact us`, print-hidden chrome.
- Added integration tests (opt-in via `TEST_DATABASE_URL`) for concurrency/idempotency/tamper/rate-limit plus unit tests for pricing/state/access/phone.

### Files added

- `vitest.config.ts`, `src/config/booking.ts`, `src/lib/booking/phone.ts`, `src/types/booking.ts`
- `src/server/domain/pricing.ts`, `bookingState.ts`, `bookingAccess.ts`
- `src/server/services/bookings.ts`, `src/server/actions/bookings.ts`, `src/server/queries/bookings.ts`
- `src/components/booking/CheckoutForm.tsx`, `PrintSummaryButton.tsx`
- `src/app/tours/[slug]/book/page.tsx`, `src/app/bookings/[ref]/page.tsx`
- `src/server/domain/__tests__/pricing.test.ts`, `bookingState.test.ts`, `booking.service.integration.test.ts`
- `supabase/migrations/20261219000002_booking_idempotency.sql`

### SQL to run

Run `supabase/migrations/20261219000002_booking_idempotency.sql` in the Supabase SQL editor (adds `idempotency_key` + unique index; re-runnable). Then run `npx prisma generate` so the generated client includes the new field. (Local `prisma generate` was blocked by the user's running dev server holding the engine DLL; the app code uses the idempotency column via raw SQL so `npx next build`/typecheck pass with the current client.)

### Verification

- `npm run lint`, `npm run typecheck`, `npx next build` pass. `npm test`: **18 unit tests pass**; integration suite skipped unless `TEST_DATABASE_URL` is set.
- Isolated seeded Postgres 17 + migration run twice: integration suite **5/5 passed** — two concurrent bookings for the last 2 seats → exactly one succeeds, other gets sold-out message with fresh seats, `seats_booked = 2 <= 2`, 1 booking; tampered extra `totalAmount/pricePerAdult` ignored, JPY/INR totals recomputed and stored in matching currency; repeated + concurrent idempotency key → same ref, one booking, seats taken once; 6th PENDING booking in an hour rejected with rate-limit message; `SELECT count(*) FROM departures WHERE seats_booked > seats_total` = 0.
- Headless Chrome with seeded DB: **10/10 passed** — departure picker default/sold-out, clamp on 1-seat departure, live breakdown (`2 adults × … + 1 child × …`, total `₹68,720`), max 9 travellers, switch departure reclamps, logged-out `Book now` toast + login `next` URL, checkout requires login preserving `next`, no-dates state hides `Book now`, logged-out confirmation redirects to login.
- Not exercised live: authenticated checkout/confirmation rendering, the actual redirect-to-confirmation success path, and a logged-in non-owner hitting `/bookings/[ref]` (needs a real Supabase session; access rule is unit-tested via `canViewBooking` and enforced in the page query). Logged-out `/bookings/[ref]` is redirected to login by the M2 proxy.

### Not done / notes

- `Ask about this trip` and the `Notify me / Ask about dates` hook are left out until M8 as instructed.
- Payments remain unpaid; M14 records the ledger. M7 will replace this temporary confirmation/account surface with the full account area.
- `/book` and `/bookings` remain protected by the existing M2 proxy; the non-owner 404 is enforced inside the confirmation page query.

## M7 — Client account: bookings, wishlist, profile, reviews

**Status:** done

### What changed

- Added `src/app/account/layout.tsx` (`requireUser()`, Header/Footer, left tab nav Profile / My bookings / Wishlist via `AccountNav`) plus skeletons at `/account`, `/account/bookings`, `/account/wishlist`, and `/bookings/[ref]`.
- `/account/bookings`: real DB list grouped into server-driven Upcoming / Completed / Cancelled tabs (links with counts), cards with image/title/date/travellers/reference/total/status chip/payment chip linking to `/bookings/[ref]`, `EmptyState` including exact `No bookings yet — explore India and Japan` + Explore trips button.
- Cancel booking: `CancelBookingDialog` reuses `ConfirmDialog` (now supports children + disabled actions), required reason select (Change of plans / Found a better price / Health / Other + required text), server service `cancelBookingForUser` in a transaction releases seats (`greatest(0, seats_booked - n)`), sets `CANCELLED`, `cancelledReason`, `cancelledAt`, rejects non-owner, already-cancelled, non-cancellable or past departures; confirmation page shows Cancelled banner and `Our team will contact you about your refund.` when payments exist; action revalidates booking/account/admin/trip paths.
- Wishlist: `WishlistProvider` in root layout seeded with current user's saved IDs from a server query, `WishlistHeart` with `useOptimistic`/`useTransition`, logged-out toast `Log in to save trips` with a **Log in** action link (ToastProvider supports optional actions); hearts wired in `PackageCard` trip cards and the trip hero; `/account/wishlist` grid + empty state; `toggleWishlist` server action toggles `wishlist_items` and revalidates.
- Profile `/account`: shows provider photo/initials (`UserAvatar`) + role badge; edit name, phone (normalised IN/JP) and preferred currency (INR/JPY) via `updateProfile` server action (upserts profile, updates display cookie, revalidates layout); read-only email; change password form via Supabase `updateUser` (new + confirm, min 8, no current password needed); sign out of this device via `useSignOut`. Login (`LoginForm`) and OAuth callback now apply `profiles.preferred_currency` as the display currency cookie after sign-in.
- Reviews: on COMPLETED booking detail page, `ReviewForm` (accessible 1–5 star radio input, optional title, 20–1000 char body with counter) submits `submitReview`; one review per booking; status PENDING; page shows `Awaiting approval` and renders the submitted review; owner-only + completed-only enforced in service; approved reviews remain served by M5's review query.
- Integration tests for account services; added messages for account/booking-cancel/review; counter/toast helpers reused.

### Files added

- `src/app/account/layout.tsx`, `page.tsx`, `loading.tsx`, `bookings/page.tsx`, `bookings/loading.tsx`, `wishlist/page.tsx`, `wishlist/loading.tsx`
- `src/app/bookings/[ref]/loading.tsx`
- `src/components/account/AccountNav.tsx`, `AccountSkeleton.tsx`, `WishlistProvider.tsx`, `WishlistHeart.tsx`, `ProfileForm.tsx`, `PasswordForm.tsx`, `SignOutButton.tsx`
- `src/components/booking/CancelBookingDialog.tsx`, `ReviewForm.tsx`
- `src/lib/account/schemas.ts`
- `src/server/services/account.ts`, `src/server/actions/account.ts`, `src/server/queries/account.ts`
- `src/server/domain/__tests__/account.service.integration.test.ts`

### SQL to run

No new schema SQL (wishlist_items, reviews and profiles.preferred_currency came from M3). Run the M6 idempotency migration if not applied yet.

### Verification

- `npm run lint`, `npm run typecheck`, `npx next build` pass; routes `/account`, `/account/bookings`, `/account/wishlist` build.
- Isolated seeded Postgres 17: integration suites **10/10 passed** (M6 5 + M7 5) — cancel releases seats 2→0, second cancel rejected with `This booking is already cancelled`, non-owner cancel rejected, payment-bearing cancel returns `hadPayments` + reason stored, review owner-only/completed-only/one-per-booking enforced and stored PENDING, wishlist toggle persists/removes row, profile update normalises phone and stores preferred currency, invalid phone rejected.
- Headless Chrome logged-out checks: **7/7 passed** — home cards and trip hero render hearts, clicking shows `Log in to save trips` toast with Log in action link pointing back to current page (`/` / trip), `/account`, `/account/bookings`, `/account/wishlist` redirect to login with `next`.
- Not exercised live (needs a real Supabase authenticated session in the isolated DB): populated account pages, wishlist heart across refresh while signed in, cancel dialog UI submit, review form UI submit, profile/password forms, login preferred-currency cookie. These compile and their server services are integration-tested.

### Not done / notes

- Admin bookings UI still uses M9/M13 demo data until those modules migrate it; cancel data is persisted and action revalidates `/admin/bookings` + `/admin` for when M13 lands.
- `WishlistHeart` shows a filled heart for saved trips everywhere because state comes from the root provider; a full page reload re-reads saved IDs server-side in the root layout.
- Cancel refund note appears when payments exist; payment ledger UI is M14.

## M8 — Contact, enquiries, newsletter, Plan-your-trip

**Status:** done

### What changed

- Added `ref` + `ip_hash` columns to `enquiries` and `ip_hash` to `newsletter_subscribers` (Prisma schema + `supabase/migrations/20261219000003_form_spam_and_enquiry_ref.sql`, re-runnable with unique ref + lookup indexes).
- Added `src/lib/enquiry/schemas.ts` (discriminated CONTACT / TRIP / PLAN enquiry schemas, newsletter schema, plan options, length limits) and `src/server/services/enquiries.ts`:
  - hidden honeypot (`website`), minimum 3 s fill time (`startedAt`), zod length limits; all spam/too-fast/rate-limit failures return polite generic messages.
  - rate limit: max 5 submissions per hour counted in DB by lowercase email **or** IP hash for enquiries, and by IP hash for newsletter; IP is never stored — only salted SHA-256 (`FORM_RATE_LIMIT_SALT` env, fallback service key/local salt).
  - enquiry insert stores `source` CONTACT/TRIP/PLAN, optional normalised phone, optional `tripId` (must be published/active for TRIP), optional `userId`, topic prefix for CONTACT, structured country/month/length/budget/travellers/interests block for PLAN, and a unique `ENQ-######` ref (stored + returned).
  - newsletter normalises email, unique-friendly already-subscribed response, stores ip hash, duplicate creates do not duplicate rows.
- Server actions `createEnquiry` / `subscribeNewsletter` (`src/server/actions/enquiries.ts`): optional current user attach, header-derived IP hash, `revalidatePath("/admin/enquiries")`.
- Contact page: added `ContactForm` section `Send us a message` (name, email, phone optional, topic from `helpTopics`, message 10–2000 with counter, inline `Ref ENQ-…` success panel, reset + toast).
- Trip enquiry modal: `AskAboutTripDialog` prefills name/email (and phone when present) from the signed-in session; wired as `Ask about this trip` in the booking card, and `Notify me / Ask about dates` in the no-dates and all-sold-out states; inline ref panel + accessible modal (Esc/close/focus return).
- Plan Your Trip: real `/plan-your-trip` page + `PlanTripForm` (name/email/phone, country India/Japan/Both, approximate month, trip length, currency budget bands from the current display currency, travellers, interest chips, message; source PLAN; inline `Ref ENQ-…`); removed the `/plan-your-trip` under-construction entry.
- Newsletter: `NewsletterForm` with honeypot/min-time/inline status wired into `ContactSection` (replacing the old preventDefault-only form) and added to the Footer; `PackageSidebar` search already routes to `/tours` (verified no remaining preventDefault-only search forms).

### Files added

- `supabase/migrations/20261219000003_form_spam_and_enquiry_ref.sql`
- `src/lib/enquiry/schemas.ts`
- `src/server/services/enquiries.ts`, `src/server/actions/enquiries.ts`
- `src/components/contact/ContactForm.tsx`
- `src/components/tours/detail/AskAboutTripDialog.tsx`
- `src/components/newsletter/NewsletterForm.tsx`
- `src/components/plan/PlanTripForm.tsx`
- `src/app/plan-your-trip/page.tsx`
- `src/server/domain/__tests__/enquiry.service.integration.test.ts`

### SQL to run

Run `supabase/migrations/20261219000003_form_spam_and_enquiry_ref.sql` in the Supabase SQL editor, then `npx prisma generate`. Optional: set `FORM_RATE_LIMIT_SALT` for IP hashing (falls back to `SUPABASE_SERVICE_ROLE_KEY`, then a local constant).

### Verification

- `npm run lint`, `npm run typecheck`, `npx next build` pass; `/plan-your-trip` is a real route.
- Isolated seeded Postgres 17 + migration run twice: **6/6 integration tests passed** — honeypot/too-fast detection; CONTACT row (ref, ip hash, normalised phone, topic prefix); TRIP row linked to published trip + user; PLAN structured message; 6th enquiry in an hour rejected politely with DB count staying 5; newsletter subscribe/duplicate/spam/rate-limit with one row for duplicate and rate limit on 6th distinct email.
- Headless Chrome with seeded DB: **12/12 passed** — contact form submits (>3 s), shows inline `Ref ENQ-…`, resets; Ask about this trip dialog submits and shows ref; no-dates state shows `Notify me / Ask about dates` and opens modal; `/plan-your-trip` renders real page, submits PLAN form with ref/reset; newsletter forms render in ContactSection and footer, both subscribe with inline status. DB check after run: `ENQUIRIES=CONTACT:1 TRIP:1 PLAN:1`, `NEWSLETTER_SUBSCRIBERS=2`.
- Logged-in prefill of `AskAboutTripDialog` was not exercised live (needs a real Supabase session); it reads `useAuth()` on open.

### Not done / notes

- Admin enquiries inbox UI is M15; the action revalidates `/admin/enquiries` ready for that page. No emails are sent (M22).
- Topic/plan fields are composed into the existing `enquiries.message` text because the M3 schema has no extra JSON columns (only `ref`/`ip_hash` were added).
- `PackageSidebar` traveller summary remains display-only (search still works via `q`/`month` as built in M4).

## M9 — Admin foundation

**Status:** done

### What changed

- **AdminShell clean-up:** removed the hardcoded date-range button, fake notification badges (`2`/`9`) and `Super Admin`; shows real name/email/role (`Admin`/`Client`). Bell notifications come from `admin/layout.tsx` (`getAdminShellCounts`) — pending bookings + new enquiries counts with a dropdown of the latest 5 alerts and links; mail icon links to `/admin/enquiries` with the new-enquiry count.
- **Global admin search:** debounced (300 ms) `AdminSearch` input calls `adminSearch(q)` (`assertAdmin` + zod) and shows grouped results (Bookings by ref/name/email, Trips by title/slug, Users by name/email, Enquiries), Enter/click navigates, and an empty state `No results for “{q}”`.
- **Nav:** `adminNav` is now Dashboard · Destinations · Trips · Bookings · Payments · Enquiries · Reviews · Users · Site content (+ Hotels/Transfers only when flags are on). Active state is prefix-aware for nested routes; pending-booking and new-enquiry count badges render from server counts.
- **Admin kit** (`src/components/admin/kit/`, barrel `index.ts`): `PageHeader`, URL-driven `FilterBar`, `DataTable` (URL sort/pagination, actions menu, empty/loading skeletons, sticky header, mobile cards), `Pagination` (uses `pageList`), `StatusChip` (existing booking/payment/enquiry/user/hotel/transfer badges now delegate to it), `Field`/`TextInput`/`Textarea`/`Select`/`Toggle`/`TagInput`/`Repeater`, `FormShell` (sticky save bar, Unsaved/All changes saved, Save/Discard, `beforeunload` warning), `ImageUploader` + `GalleryUploader` (drag-drop, preview, progress, remove, reorder).
- **Image upload actions:** `uploadImage(formData)` and `deleteImage(url)` in `src/server/actions/uploads.ts` — `assertAdmin`, JPG/PNG/WebP only, ≤ 5 MB, magic-byte sniffing (`.exe` renamed `.jpg` rejected), random filename under `site-media/<folder>/`, service-role upload/remove, public URL returned, audited.
- **Audit log:** idempotent migration re-asserts `audit_logs` + admin select policy; `writeAudit()` helper added in `src/server/audit.ts` and used by the new admin mutations (M10+ should pass their Prisma transaction client).
- **Server export:** `ExportButton` accepts `exportHref` for an authenticated streaming CSV route `GET /api/admin/export?dataset=bookings|trips` (whole filtered set, batched 500, formula-injection escaping); existing client-side `header`/`rows` usage unchanged.

### Files added

- `supabase/migrations/20261219000004_admin_foundation.sql`
- `src/server/audit.ts`, `src/server/queries/admin.ts`, `src/server/actions/admin.ts`, `src/server/actions/uploads.ts`
- `src/app/api/admin/export/route.ts`
- `src/lib/admin/image.ts`, `src/lib/admin/csv.ts`
- `src/lib/admin/__tests__/image.test.ts`
- `src/components/admin/AdminSearch.tsx`
- `src/components/admin/kit/*` (`PageHeader`, `FilterBar`, `DataTable`, `Pagination`, `StatusChip`, `Field`, `TextInput`, `Textarea`, `Select`, `Toggle`, `TagInput`, `Repeater`, `FormShell`, `ImageUploader`, `GalleryUploader`, `fieldStyles`, `index`)

### SQL to run

Run `supabase/migrations/20261219000004_admin_foundation.sql` in the Supabase SQL editor (idempotent; `audit_logs` was already created by M3, this re-asserts it, its indexes and admin-only select policy). No new env vars.

### Verification

- `npm run lint`, `npx tsc --noEmit`, `npm run build` all pass (Prisma client generated, build route list includes `/api/admin/export`); `npm test`: **28 passed** (10 new image/storage helper tests, including `.exe` renamed `.jpg` rejection, truncated magic bytes, SVG/HTML rejection, traversal rejection).
- Read-only DB check against `.env.local`: 8 trips, 0 bookings/enquiries, `audit_logs` table reachable; admin trip search for `kerala` matched `Kerala Backwaters Bliss`. Booking-by-ref search returned no live sample because the local DB has 0 bookings (same Prisma query shape as trips/users/enquiries; typechecked).
- Shell greps confirm no `Super Admin`, `12 May, 2025 - 18 May, 2025`, or hardcoded `2`/`9` badges remain in `AdminShell.tsx`.

### Not done / notes

- Live authenticated UI checks (bell dropdown counts, global search dropdown in the browser, real Supabase Storage upload/delete, CSV route with an admin session) were not exercised because no admin session / seeded bookings exist here; unit tests cover magic-byte validation and all server paths guard with `assertAdmin`.
- Nav links for Destinations/Trips/Enquiries/Site content are in place per M9; those pages are built in M10–M17. Existing `/admin/packages` demo page remains on disk (removed from nav) and existing `*View` demo components still use demo data, as instructed.
- Did not apply the migration to any remote Supabase project. `docs/BUILD_PROMPTS.md` had a pre-existing modified state and was not part of this module.

## M10 — Admin Destinations (India / Japan)

**Status:** done

### What changed

- Added `features.addCountries = false`; no Add/Delete destination UI is rendered while it is off (both countries are permanent).
- Added admin destination queries (`getAdminDestinations`, `getAdminDestinationBySlug`) returning both countries with published/draft trip counts.
- Added `src/lib/admin/destinations.ts` zod schemas (`countryUpdateSchema` with fixed slug/name not accepted, copy length limits, image path checks, sort-order handling; `countryActiveSchema`), server service `src/server/services/destinations.ts` (transactional updates + `writeAudit`), and actions `updateCountry` / `setCountryActive` (`assertAdmin`, zod, audit, revalidate `/`, `/destinations`, `/destinations/[slug]`, `/tours`, trip pages and admin destination paths).
- `/admin/destinations`: two destination cards with card image, live/hidden chip, published/draft trip counts, visibility Toggle and Edit button; deactivating shows a confirm dialog with `This hides {country} and its {n} published trips from the site.` and toasts `{Country} is now hidden from the site` / `{Country} is now live`.
- `/admin/destinations/[slug]`: `DestinationForm` built with the M9 kit (`FormShell` sticky save bar, `Field`/`TextInput`/`Textarea`/`Toggle`/`ImageUploader`, `PageHeader`) covering locked name/slug, tagline, description, best time, visa note, hero/card images, sort order and active state (with the same deactivation confirm). Save toasts `Destination saved`; `FormShell` gained an optional `hasChanges` prop so controlled image removal/toggle changes enable Save.
- `proxy.ts` now rewrites `/destinations/<inactive-or-unknown>` to a real 404 before streaming; public picker and trip queries already filtered `isActive`, so hidden countries and their trips disappear.

### Files added

- `src/lib/admin/destinations.ts`
- `src/server/services/destinations.ts`, `src/server/queries/destinations.ts`, `src/server/actions/destinations.ts`
- `src/components/admin/DestinationAdminCard.tsx`, `src/components/admin/DestinationForm.tsx`
- `src/app/admin/destinations/page.tsx`, `src/app/admin/destinations/[slug]/page.tsx`
- `src/lib/admin/__tests__/destinations.test.ts`
- `src/server/domain/__tests__/destinations.service.integration.test.ts`

### SQL to run

None — no schema changes in M10.

### Verification

- `npm run lint`, `npx tsc --noEmit`, `npm run build` pass; `npm test`: **35 passed** (7 new destination schema tests); integration suite against local DB: **3/3 passed** (editable fields only + audit row + name/slug untouched, deactivate/reactivate audit, unknown slug rejected; original values restored in `afterAll`).
- Production server live check **10/10 passed**: Japan tagline edit appears on `/destinations` and `/destinations/japan`; deactivating hides Japan from `/destinations` and `/tours`; `/destinations/japan` returns real 404; logged-out admin destination routes redirect to `/login?next=…`; anonymous export route 401; original tagline restored.
- Not exercised live: authenticated admin UI clicks (toggle confirm, form save, image upload) because no browser admin session was driven; underlying service/audit paths are integration-tested and all actions use `assertAdmin`.

### Not done / notes

- "Add destination" / "Delete" are intentionally absent (the `addCountries` flag is off).
- Did not add a realtime refresh yet (M18).

## M11 — Admin Trips (full CRUD)

**Status:** done

### What changed

- **List `/admin/trips`:** DB stat cards (total, published, drafts, no open departures), URL-driven `FilterBar` (q on title/route/slug, country, status), sortable `DataTable` (thumbnail, title/slug, country, status chip, INR + JPY prices, next departure + seats left, bookings count, featured star, updated date), mobile cards, pagination, row actions menu and bulk selection bar (Publish / Unpublish / Archive with confirmation). Header has **Add new trip** and server **Export CSV** (`/api/admin/export?dataset=trips` with the active filters).
- **Editor `/admin/trips/new` and `/admin/trips/[id]`** (`TripEditor` + `FormShell` + sticky section anchors), using the M9 kit:
  - **Basics:** title, auto-slug while untouched, editable slug with on-blur `checkSlug` ("Slug available" / "Slug is already used"), country, route tag input joined with `•`, 160-char summary counter, about, badge, featured toggle, themes (fixed suggestions + custom), best-month chips.
  - **Pricing & duration:** nights (days auto = nights + 1, editable), INR and JPY price blocks side by side with adult/child/original, child auto-filled at 75% until edited, live `% OFF` preview and original-below-sale error, FX auto-fill buttons both ways (rounded ¥ to 100 / ₹ to 10 using `SiteSetting fx`), optional offer end date/time.
  - **Media:** hero `ImageUploader`, reorderable `GalleryUploader` (max 12), `PdfUploader` brochure (PDF magic-byte check, ≤ 10 MB, new `uploadBrochure` action).
  - **Highlights:** `{icon,label}` repeater with fixed icon allow-list + preview.
  - **Itinerary:** `{day,title,description,overnight,image}` repeater with add/remove/reorder and **Create {days} day cards from duration**.
  - **Inclusions / exclusions:** `TagInput` with suggestions. **FAQs:** repeater.
  - **Departures:** placeholder **Save the trip first** for M12.
  - **Publishing panel:** status chip, live publish-rule checklist (blockers + no-departures warning), Preview (new tab, `?preview=1`), Publish / Unpublish / Restore to drafts / Archive / Duplicate / Delete with confirms; Save disabled-state uses full form dirty comparison (including image removal/toggles).
- **Server layer:** `lib/admin/trips.ts` zod schemas + helpers (`slugify`, `convertPriceBlock`, list params), `lib/trips/publishRules.ts` (rules + lifecycle transitions), `server/queries/admin-trips.ts` (stats, list, edit data, country options, FX), `server/services/trips.ts` (transactional mutations with audit + stale-update rejection + slug uniqueness), `server/actions/trips.ts` (`createTrip`, `updateTrip`, `publishTrip`, `unpublishTrip`, `archiveTrip`, `duplicateTrip`, `deleteTrip` with bookings guard, `bulkSetStatus`, `checkSlug` — all `assertAdmin` + zod + audit + revalidate old/new slug, country, tours, trip pages and admin paths).
- **Cleanup:** removed the old `/admin/packages` demo route, `FeaturedPackage`, `PackagesBrowser`, admin `PackageCard`, and the `adminPackages`/`packageStats`/`packageCategories`/`featuredPackage` demo data + now-unused admin package types.

### Files added

- `src/types/admin-trips.ts`
- `src/lib/admin/trips.ts`, `src/lib/trips/publishRules.ts`
- `src/server/queries/admin-trips.ts`, `src/server/services/trips.ts`, `src/server/actions/trips.ts`
- `src/components/admin/trips/TripEditor.tsx`, `src/components/admin/trips/TripsTable.tsx`
- `src/components/admin/kit/PdfUploader.tsx`
- `src/app/admin/trips/page.tsx`, `src/app/admin/trips/new/page.tsx`, `src/app/admin/trips/[id]/page.tsx`
- `src/lib/admin/__tests__/trips.test.ts`, `src/lib/trips/__tests__/publishRules.test.ts`
- `src/server/domain/__tests__/trips.service.integration.test.ts`

### SQL to run

None — no schema changes in M11. Existing M3 schema already has `trips`, `trip_prices`, `departures`, `bookings`, `audit_logs`.

### Verification

- `npm run lint`, `npx tsc --noEmit`, `npm run build` pass (routes `/admin/trips`, `/admin/trips/new`, `/admin/trips/[id]` built; old `/admin/packages` gone). `npm test`: **48 passed** (new publish-rule/schema/PDF tests).
- Local-DB integration suite **7/7 passed**: list/stats/detail queries; create DRAFT with both prices + audit + slug check; stale `updatedAt` rejected then fresh update including slug rename (old slug gone); publish rules block incomplete trips and lifecycle DRAFT→PUBLISHED→DRAFT→ARCHIVED→DRAFT enforced; duplicate as `<slug>-copy` DRAFT with no departures; bulk publish/unpublish/archive with archived-publish rejection; delete blocked when a booking exists and succeeds otherwise. Cleanup restored DB to 8 seeded trips / 0 bookings / 48 departures / 0 test trips.
- Production-server live check **12/12 passed** on a temporary Japan trip + departure: appears on `/destinations/japan` with price/image; trip page renders price; price edit updates public page; slug rename makes old slug 404 and new slug 200; unpublished/archived trips disappear publicly and 404; logged-out admin trip routes redirect to `/login?next=…`; anonymous export 401; temp trip cleaned up.

### Not done / notes

- Authenticated admin browser interactions (form typing, publish button disabled state, confirm dialogs, unsaved-changes `beforeunload`, image/PDF upload UI) were not driven in a real browser session; server rules/services are integration-tested and all actions call `assertAdmin`.
- Built as one cohesive M11 commit rather than the suggested three commits.
- Departures tab is intentionally the M12 placeholder; realtime update is M18.

## M12 — Admin Departures & seat inventory

**Status:** done

### What changed

- **Departures tab in the trip editor** (`DepartureManager`): upcoming departures table (Date, Seats total, Booked, Left, Price override, Status, Actions) with mobile cards, "Low seats" chip when ≤ 3 left and "Sold out" when 0, `Open/Closed` status chip, and past dates collapsed under a **Past departures** `<details>` list.
- **Add date form** and **Bulk add**: start date, seats, optional INR/JPY price overrides; bulk repeat modes weekly on selected weekdays, every N days, or monthly on the same date; until date (max 12 months); live preview `This will create N departures`; duplicates skipped on save; past dates rejected server-side and filtered out by the scheduler.
- **Edit dialog** (reuses `ConfirmDialog`): seats total cannot go below `seatsBooked` (inline + server `Already {n} booked`), INR/JPY overrides editable, note that changing overrides does not change existing booking snapshots; **Close/Open sales** toggle; **Delete** only when `seatsBooked = 0` and the departure has no bookings (otherwise shows "Close sales instead"); **View bookings** links to `/admin/bookings?departure=<id>`.
- **Server layer:** `lib/admin/departures.ts` date helpers + `generateDepartureDates` + zod schemas; `server/queries/departures.ts` (`getAdminDeparturesForTrip`); `server/services/departures.ts` transactional mutations with audit + seat guards; `server/actions/departures.ts` (`createDeparture`, `bulkCreateDepartures`, `updateDeparture`, `setDepartureStatus`, `deleteDeparture` — all `assertAdmin` + zod + audit + revalidate trip/listing/admin paths). Messages catalog updated.
- New trip mode still shows the **Save the trip first** placeholder; edit page now loads and passes the trip's departures.

### Files added

- `src/lib/admin/departures.ts`
- `src/server/queries/departures.ts`, `src/server/services/departures.ts`, `src/server/actions/departures.ts`
- `src/components/admin/trips/DepartureManager.tsx`
- `src/lib/admin/__tests__/departures.test.ts`
- `src/server/domain/__tests__/departures.service.integration.test.ts`

### SQL to run

None — no schema changes in M12.

### Verification

- `npm run lint`, `npx tsc --noEmit`, `npm run build` pass; `npm test`: **58 passed** (10 new departure scheduler/schema tests).
- Local-DB integration suite **4/4 passed**: create/duplicate rejection/past-date rejection; bulk every-N schedule created 4 then skipped 4 duplicates; past bulk rejected; seats below booked rejected with `Already 2 booked`; override change kept booking snapshot; delete blocked with bookings; close/open sales; delete unused departure; audit rows written and cleaned up.
- Existing M6 booking suite: the **never-oversells concurrency test passed** on the local DB; one rate-limit test hit Vitest's 5s default timeout on the local connection (unrelated to seat logic). Its un-cleaned local test rows were removed afterwards; DB restored to 8 trips / 48 departures / 0 bookings / 2 profiles.
- Production-server live check **8/8 passed** on a temporary published trip + departure: new date appears in the trip date picker with seats left; closing sales removes it and shows "No dates are open right now"; reopen with 4/5 booked shows the low-seat message and price override; increasing seats updates seats left; logged-out admin edit redirects; temp data cleaned up.

### Not done / notes

- Authenticated browser interaction with the Departures tab (clicking Add/Bulk/Edit/Delete, preview text, confirm dialogs) was not driven in a real browser session; the server services are integration-tested and all actions call `assertAdmin`.
- Bulk add rejects ranges longer than 12 months and skips monthly dates that don't exist in a month (e.g. 31 Feb).
- Realtime updates remain M18.

## M13 — Admin Bookings (list, detail, status, notes, phone bookings)

**Status:** done

### What changed

- **Bookings list `/admin/bookings`** now reads from the database: DB stat cards (total, pending, confirmed, cancelled, and confirmed value shown separately in ₹ and ¥ — never summed), URL-driven `FilterBar` (q on ref/name/email/phone, status, payment status, currency, country, trip, travel-date range, created-date range, departure ID), sortable/paginated `DataTable` (12/page, mobile cards) with row actions, and server **Export CSV** using the same full filter builder (`/api/admin/export?dataset=bookings`). Header has **New booking**.
- **Booking detail `/admin/bookings/[id]`**: header with status/payment chips, customer card (profile link), trip & departure card with link to admin trip, travellers table incl. passport numbers, price breakdown/total, payments ledger (net paid, balance, payment rows, **Record payment** link to `/admin/payments?booking=<ref>` for M14), internal notes panel (add note via `booking_notes`, newest first with author/time, admin-only), and activity timeline from `audit_logs`.
- **Status actions** (`BookingStatusActions`): buttons only for `allowedNext` transitions — **Confirm booking**, **Mark completed** (disabled until on/after departure date and enforced server-side via `canTransition`), **Cancel booking** (required reason, releases seats atomically, prompts **Record a refund?** when money was received). Uses `ConfirmDialog` and the `Booking {ref} marked {status}` messages; illegal transitions rejected server-side with `Not allowed: …`.
- **Move departure** (`MoveDepartureForm`): choose another open future departure for the same trip, seat check + atomic swap of both departure seat counters, optional **Re-price** toggle (default keeps snapshot), audit entry `booking.move_departure`.
- **New phone/walk-in booking `/admin/bookings/new`** (`NewBookingForm`): find client by email (`findClientByEmail`), **Create client account** via service-role `auth.admin.createUser({ email_confirm: true })` with a random unseen password (reset via Forgot password) and profile upsert, pick trip → open departure with seats, live server pricing via `calculateTotal`, traveller cards, currency, special requests, optional **Mark as Confirmed**, optional initial payment (amount/method/reference). `createAdminBooking` performs the same atomic seat take and server-side price recomputation, stores travellers/payment, derives paymentStatus, audits, and revalidates booking/trip/listing/admin paths.
- **Cleanup:** removed old demo `BookingsTable.tsx`, `bookingRows`/`bookingTypes`/`bookingStats` data and `BookingRow` type; kept dashboard demo data for M16.
- Added `formatDateTime` helper and date filters to `FilterBar`; added admin booking messages.

### Files added

- `src/types/admin-bookings.ts`, `src/lib/admin/bookings.ts`
- `src/server/queries/admin-bookings.ts`, `src/server/services/admin-bookings.ts`, `src/server/actions/admin-bookings.ts`
- `src/components/admin/bookings/AdminBookingsTable.tsx`, `BookingStatusActions.tsx`, `MoveDepartureForm.tsx`, `BookingNotesPanel.tsx`, `NewBookingForm.tsx`
- `src/app/admin/bookings/new/page.tsx`, `src/app/admin/bookings/[id]/page.tsx`
- `src/lib/admin/__tests__/bookings.test.ts`
- `src/server/domain/__tests__/admin-bookings.service.integration.test.ts`

### SQL to run

None — no schema changes in M13 (uses existing bookings, travellers, payments, booking_notes, audit_logs).

### Verification

- `npm run lint`, `npx tsc --noEmit`, `npm run build` pass (routes `/admin/bookings`, `/admin/bookings/new`, `/admin/bookings/[id]` build). `npm test`: **64 passed**.
- Local-DB integration suite **4/4 passed**: phone booking creation with server pricing/seats/travellers, optional Confirmed + initial payment; status transitions (confirm, complete only after travel date, cancel releases seats, double-cancel/cancelled-confirm rejected, paid-cancel returns `hadPayments`); move departure swaps both seat counters and re-prices only when requested + insufficient-seat rejection; notes newest-first, detail activity/notes, list filters, client view shows `CONFIRMED`, client lookup found/missing. Test rows cleaned up (DB restored to 8 trips / 0 bookings / 48 departures / 2 profiles / 0 payments / 0 notes).
- Production-server live check **5/5 passed**: logged-out `/admin/bookings`, filtered query, `/admin/bookings/new`, `/admin/bookings/[id]` all redirect to `/login?next=…`; anonymous bookings CSV export returns 401.

### Not done / notes

- Live creation of a new Supabase Auth user via `createClientAccount` was not exercised against the hosted Supabase project (would create a real auth user); it uses the service-role Admin API with email confirmation and random password, and the UI/service are wired.
- Authenticated browser clicks (filters, dialogs, status/notes/move forms, new booking form) were not driven; server paths are integration-tested and all actions call `assertAdmin`.
- Payment recording/refund pages are M14; M13 links to `/admin/payments?booking=<ref>` and prompts after cancellation.
- Realtime updates remain M18.

## M14 — Admin Payments

**Status:** done

### What changed

- **Ledger domain** `src/server/domain/payments.ts`: `computeNetPaid` (Σ PAYMENT − Σ REFUND), `derivePaymentStatus` (`UNPAID`/`PARTIAL`/`PAID`/`REFUNDED`), `balanceDue`, `excessOverBalance`; payment status recomputed inside the same transaction as every payment/refund with a `SELECT … FOR UPDATE` lock on the booking row.
- **Record payment:** `RecordPaymentDialog` (from `/admin/payments` or `?booking=<ref>` prefilled): booking search by ref, fixed booking currency (server rejects mismatched currency), amount defaulting to balance due, method, reference, date/time (future rejected), note, amber excess warning `This is {amount} more than the balance due.` (does not block). Service transaction creates the Payment row in the booking currency, derives status, updates booking, audits `payment.record`.
- **Refunds:** `RecordRefundDialog` on booking detail (offered automatically after cancellation via `?refund=1`) and when net paid > 0: amount ≤ net paid, reason list + free-text Other, method, reference; creates opposite ledger entry, derives status, audits `payment.refund`. Payments are immutable — no edit/delete, no paymentStatus editing.
- **Payments page `/admin/payments`** now DB-backed: stat cards per currency (collected this month, refunds, outstanding on confirmed bookings, unpaid confirmed count), monthly collected-vs-refunded chart with ₹/¥ toggle, method-split donut, recent refunds, `FilterBar` (q, method, kind, paid date range), paginated table, and server CSV export (`/api/admin/export?dataset=payments`). Charts use SQL aggregates and never mix currencies.
- **Receipt** `/admin/payments/[id]/receipt` printable page with company details from `SiteSetting 'contact'`, booking/customer/trip/departure, payment details and booking summary.
- **Client view `/bookings/[ref]`:** shows `Paid {amount} · Balance {amount}` in booking currency, read-only payment history, and `How to pay` text from `SiteSetting 'payment_instructions'` (separate INR / JPY texts; accepts `INR/JPY` or `inr/jpy` keys).
- **Cleanup:** removed old demo payments page components/data (`PaymentsView`, `PaymentSummaryCard`, `RecentRefundsCard`, `TopRefundReasonsCard`, `PaymentMethodBadge`, `PaymentStatusBadge`) and their admin demo data/types.

### Files added

- `src/server/domain/payments.ts`, `src/lib/admin/payments.ts`, `src/lib/payments/instructions.ts`
- `src/types/admin-payments.ts`
- `src/server/queries/admin-payments.ts`, `src/server/services/payments.ts`, `src/server/actions/payments.ts`
- `src/components/admin/payments/RecordPaymentDialog.tsx`, `RecordRefundDialog.tsx`, `AdminPaymentsTable.tsx`, `ReceiptPrintButton.tsx`
- `src/app/admin/payments/page.tsx`, `src/app/admin/payments/[id]/receipt/page.tsx`
- tests: `src/server/domain/__tests__/payments.test.ts`, `payments.service.integration.test.ts`, `src/lib/admin/__tests__/payments.test.ts`

### SQL to run

None — no schema changes in M14. `payment_instructions` is an optional `SiteSetting` key (editable in M17); the client “How to pay” block appears once set.

### Verification

- `npm run lint`, `npx tsc --noEmit`, `npm run build` pass (routes `/admin/payments`, `/admin/payments/[id]/receipt` build). `npm test`: **74 passed**.
- Local-DB integration suite **4/4 passed**: INR ₹10,000 of ₹30,000 → PARTIAL, +₹20,000 → PAID, refund ₹30,000 → REFUNDED (audit rows, client view payments + REFUNDED, receipt, lookup); JPY ¥50,000 of ¥150,000 → PARTIAL, +¥100,000 → PAID, refund ¥150,000 → REFUNDED, over-refund rejected, INR payment on JPY booking rejected, future date rejected; two concurrent ₹15,000 payments on a ₹30,000 booking both succeed and final status is PAID with net ₹30,000 (row-lock serialization); list filters and per-currency stats. DB cleaned up (8 trips / 0 bookings / 48 departures / 2 profiles / 0 payments).
- Production-server live check **5/5 passed**: logged-out `/admin/payments`, filtered chartCurrency URL, receipt route and booking `?refund=1` redirect to login; anonymous payments CSV export returns 401.

### Not done / notes

- Authenticated browser interactions (dialogs, charts, receipt print, client payment history/How to pay) were not driven; server paths are integration-tested and all actions call `assertAdmin`.
- `SiteSetting payment_instructions` is not seeded (avoids fabricated bank details); M17 adds the editor.
- Realtime updates remain M18.

## M15 — Admin Users, Enquiries, Reviews

**Status:** done

### What changed

- **Users `/admin/users`** rewritten from DB: real stat cards (total, clients, admins, disabled), `FilterBar` (q on name/email/phone, role Client/Admin, status Active/Disabled), paginated table with avatar, role/status chips, booking count, spend per currency (never summed), last sign-in (Supabase Auth via service role, graceful null) and joined date. Detail drawer (`?user=<id>`) shows profile, spend/bookings, role + access actions, recent bookings and enquiries with links. Demo Agent/Manager roles and Top Roles table removed.
- **User actions** (`UserActions` + `setUserRole`, `setUserActive`): promote/demote between Client and Admin and disable/enable with `ConfirmDialog` spelling out the effect. Server rules: cannot change your own role, cannot demote the last active admin, cannot disable yourself (and blocks disabling the last active admin); disable sets `profiles.is_active = false` and bans the Supabase auth user (unban on enable); every change audited.
- **Enquiries `/admin/enquiries`** (new): Inbox tab with stats (total/new/in progress/resolved), filters (status, source Contact/Trip/Plan, q), paginated table and detail panel showing full message, linked trip/user/latest booking links, `Reply by email` mailto, status select (New → In progress → Resolved) and internal notes stored in `enquiries.admin_notes`; every update audited. Newsletter tab lists subscribers with search, pagination and CSV export (`/api/admin/export?dataset=newsletter`).
- **Reviews `/admin/reviews`** rewritten from DB: real stat cards (total, pending, approved, hidden, average approved rating), filters (status, q), paginated table with rating stars, review text, customer, trip link, booking link, sentiment chip (≥4 Positive, 3 Neutral, ≤2 Negative) and status chip; actions Approve / Hide / Restore; approving/hiding recomputes `trip.ratingAvg`/`reviewCount` from approved reviews inside the same transaction and revalidates trip/listing/home pages; actions audited. Top-rated and most-reviewed trips tables now come from DB.
- **Cleanup:** removed obsolete demo components (`UsersView`, `UserActivityPanel`, `UserRoleBadge`, `UserStatusBadge`, `TopRolesTable`, `RecentReviewsTable`, `RecentEnquiriesTable`, `TopRatedPackagesTable`, `TopEnquiredPackagesTable`, `StarRating`, `ReviewSentimentBadge`) and their demo data blocks.

### Files added

- `src/types/admin-m15.ts`, `src/lib/admin/management.ts`
- `src/server/queries/admin-m15.ts`, `src/server/services/admin-m15.ts`, `src/server/actions/admin-m15.ts`
- `src/components/admin/users/AdminUsersTable.tsx`, `UserActions.tsx`
- `src/components/admin/enquiries/AdminEnquiriesTable.tsx`, `EnquiryControls.tsx`, `NewsletterTable.tsx`
- `src/components/admin/reviews/AdminReviewsTable.tsx`
- `src/app/admin/enquiries/page.tsx`
- tests: `src/lib/admin/__tests__/management.test.ts`, `src/server/domain/__tests__/admin-m15.service.integration.test.ts`

### SQL to run

None — no schema changes in M15.

### Verification

- `npm run lint`, `npx tsc --noEmit`, `npm run build` pass (routes `/admin/users`, `/admin/enquiries`, `/admin/reviews` build). `npm test`: **77 passed**.
- Local-DB integration suite **3/3 passed**: promote/demote temp user with audit rows and self-change/self-disable guards + list/stats; enquiry status/notes update + detail/list/stats and newsletter subscriber query; review approve/hide/restore recomputes trip `ratingAvg`/`reviewCount` (5/1 → 0/0 → pending) with audit and list/stats. Temp profiles/auth users/enquiries/reviews/bookings/subscribers cleaned up; DB restored to 8 trips / 0 bookings / 48 departures / 2 profiles.
- Production-server live check **6/6 passed**: logged-out `/admin/users` (filtered), `/admin/enquiries`, newsletter tab, `/admin/reviews` redirect to login; anonymous newsletter CSV export returns 401.

### Not done / notes

- Live disable/enable against the hosted Supabase Auth API and authenticated browser interactions (detail drawer, dialogs, status/notes forms, review moderation clicks) were not exercised; server paths are integration-tested up to the auth boundary and all actions call `assertAdmin`. Disabled users are rejected by guards on their next request (`isActive` check).
- Enquiry internal notes reuse the existing `enquiries.admin_notes` column rather than a separate notes table.
- Realtime updates remain M18.

## M16 — Admin Dashboard (real, live numbers)

**Status:** done

### What changed

- **Dashboard rewritten** (`/admin/page.tsx`) with DB-backed data via `$queryRaw` aggregates in `src/server/queries/dashboard.ts` (all date bucketing in **Asia/Kolkata**, `date_trunc` day/week, no N+1, loaded with `Promise.all`).
- **Range control** (`?range=7d|30d|90d|year|custom`, custom `from`/`to` dates) and **currency view** (`?currency=INR|JPY`): all money cards/charts/panels show one currency at a time, never mixed; optional approximate combined-in-₹ figure using `SiteSetting fx` (clearly labelled approximate).
- **Stat cards** with change vs the previous equal period and sparklines from daily/weekly buckets: Bookings, Confirmed revenue (net payments), Pending bookings, Outstanding dues, New enquiries, Average booking value. All hardcoded dashboard numbers/copy (“16.8% more bookings this week”, fake “This Week” buttons) removed.
- **Charts:** dynamic dual-axis Bookings + net revenue over time (day buckets for ≤45 days, weekly for longer ranges), Bookings by status donut (Pending/Confirmed/Completed/Cancelled), Bookings by country donut (India vs Japan).
- **Panels:** Recent bookings (5, links to booking detail), Needs attention (pending >24h, departures within 14 days with unpaid balances, trips with no open departures, departures with ≤3 seats left), Enquiries overview (New/In progress/Resolved counts + recent 5), Top trips by bookings, Recent admin activity from `audit_logs`.
- **Empty states:** zero-data ranges show friendly messages/zeros and no `NaN`; charts/stat cards/tables all guard empty arrays.
- **Cleanup:** retired obsolete dashboard demo components (`BookingRevenueChart`, `RankedTable`, `RecentBookings`, `EnquiriesOverview`, `FlagIcon`) and their demo data exports.

### Files added

- `src/lib/admin/dashboard.ts`, `src/types/admin-dashboard.ts`
- `src/server/queries/dashboard.ts`
- `src/components/admin/dashboard/DashboardControls.tsx`, `DashboardStatCard.tsx`, `DashboardTrendChart.tsx`
- `src/lib/admin/__tests__/dashboard.test.ts`
- `src/server/domain/__tests__/dashboard.integration.test.ts`

### SQL to run

None — no schema changes in M16.

### Verification

- `npm run lint`, `npx tsc --noEmit`, `npm run build` pass; `npm test`: **82 passed**.
- Unit tests cover Kolkata date boundary/range resolution (7d/30d/90d/year/custom, previous period, daily/weekly buckets) and invalid params.
- Local-DB integration suite **2/2 passed**: empty range returns zeroed cards with no `NaN`; seeded temporary bookings/payments/enquiry/trip/audit reflect in all 6 stat cards, trend series, status/country slices, recent bookings, top trips, activity, and all four attention groups; JPY view does not include INR amounts; 7d range changes period and buckets. Temp data cleaned up (8 trips / 0 bookings / 48 departures / 2 profiles / 0 payments / 0 enquiries / 0 audit logs).
- Production-server live check **3/3 passed**: logged-out `/admin` and range/currency query variants redirect to `/login?next=…`.

### Not done / notes

- Authenticated browser interactions (range/currency switching, charts, cards) were not driven; dashboard queries are integration-tested and the page is server-rendered per request with existing admin skeletons.
- Old `/admin/hotels` and `/admin/transfers` demo pages remain behind their flags (M23/M19).
- Realtime live refresh remains M18.

## M17 — Admin Site Content (realtime CMS)

**Status:** done

### What changed

- **Typed settings layer:** `getSiteSettings()` loads all settings in one query and returns a fully typed object with defaults/normalizers (`hero`, `stats`, `trustBar`, `contact`, `social`, `announcement`, `fx`, `currency`, `payment_instructions`, `legal`) so missing or malformed settings never crash a page.
- **Admin `/admin/content`** with tabs and per-tab audited actions (`assertAdmin`, zod, audit log, `revalidatePath("/", "layout")`): Homepage (hero lines/script/subtitle/image, trust bar, optional stats with "Only enter numbers that are true" hint), Offers & deals (CRUD, linked trip picker vs fixed ₹/¥ prices, badge, dates, active, reorder), FAQs (CRUD, reorder, active), Currency & exchange rate (rate + last-updated + >30-day reminder, default currency, currency switcher toggle), Contact & company (phone, WhatsApp, emails, address, hours, social links with empty hidden), Announcement banner (text, link, tone, active, expiry), Payment instructions (INR/JPY), Legal pages (About/Terms/Privacy/Cancellation markdown).
- **Public integration:** replaced every `siteConfig`/hardcoded phone use with settings in navbar (phone tooltip + mobile menu), footer (company, contact details, socials, cancellation link), contact page (country support and urgent help), home contact section, tours sidebar help box and trip detail help data. Added `AnnouncementBanner` above the header on public pages (localStorage dismissal in try/catch, hidden on `/admin`), currency switcher toggle/default currency wiring, and typed trust bar/stat claims (empty stats hide claims).
- **Legal & FAQ pages:** real `/about`, `/terms`, `/privacy`, `/cancellation` and `/faq` pages; legal markdown rendered with `react-markdown` (no raw HTML; `<script>` renders as text); removed these from `underConstructionPages`; checkout checkbox now links Terms and Cancellation policy separately.

### Files added

- `src/server/queries/site-settings.ts`, `src/server/queries/site-content.ts`, `src/server/actions/site-content.ts`
- `src/types/admin-content.ts`, `src/components/admin/content/ContentForms.tsx`, `src/app/admin/content/page.tsx`
- `src/components/content/AnnouncementBanner.tsx`, `MarkdownContent.tsx`, `LegalDocument.tsx`
- `src/app/about/page.tsx`, `terms/page.tsx`, `privacy/page.tsx`, `cancellation/page.tsx`, `faq/page.tsx`
- Tests: `src/lib/__tests__/site-settings.test.ts`, `src/components/content/__tests__/MarkdownContent.test.tsx`

### SQL to run

None — uses existing `site_settings` table.

### Verification

- `npm run lint`, `npx tsc --noEmit`, `npm run build` pass; `npm test`: **87 passed**.
- Production-server live check **17/17 passed** with temporary DB settings: changed phone appears on home/navbar/footer, contact page, tours sidebar and trip detail help box; empty stats hide "Trusted by"; announcement banner shows; markdown renders and `<script>` is escaped as text on `/terms`; `/about`, `/privacy`, `/cancellation`, `/faq` return 200. Temporary settings restored.
- Not verified live: authenticated browser interaction with admin content forms (server actions are guarded/validated; page/form rendered in build).

### Not done / notes

- Realtime propagation of content changes remains M18.
- Remaining stub pages (`/blog`, `/visas`, `/careers`, `/sitemap`) remain for M19.

## M18 — Realtime layer

**Status:** done

### What changed

- **Shared Realtime layer:** `src/lib/realtime/useRealtime.ts` exposes `useRealtimeTable({ table, filter?, events, onEvent })` with ref-counted shared channels per table+filter, event filtering, connection state (`connecting | live | offline`), automatic reconnect attempts, and full cleanup on unmount (channel count stays bounded). `LiveRefresh` debounces `router.refresh()` by 400 ms and polls every 30 s while visible if a channel is offline (cleared on reconnect).
- **Public:** Home, `/tours`, `/destinations` and `/destinations/[country]` refresh live on `trips`, `countries`, `offers`, `faqs`, `site_settings`. Trip detail subscribes to the trip row, `departures` (`trip_id=eq.<id>`) and `trip_prices`: seat counts patch in place, unpublished/archived trip shows “This trip is no longer available” and disables Book Now, and other changes refresh. Checkout reacts to `trip_prices` and departure `price_overrides` changes with a “The price was updated” toast and recomputes totals from refreshed server props.
- **Client bookings:** booking detail subscribes to the signed-in user’s `bookings` (`user_id=eq.<id>`) and `payments`, toasts “Your booking {ref} is now {status}” on status changes, and refreshes chips/details. `/account/bookings` subscribes to the user’s bookings and payments, toasts status changes and refreshes. Both fall back to 30 s visible-tab polling when offline.
- **Admin:** `AdminShell` subscribes to `bookings`, `enquiries`, `payments`, `reviews` INSERT/UPDATE events, updates bell/mail badges optimistically and after refresh, toasts new bookings with a **View** action (`New booking {ref} just came in`), new enquiries/payments/reviews, debounces list/dashboard refresh (400 ms), ignores toasts caused by local admin actions (1.5 s local-action guard), adds a Live/Connecting/Offline status pill, and falls back to 30 s polling when channels are offline.
- **Realtime security/migration:** added `20261220000001_realtime_trip_prices.sql` adding `trip_prices` to the `supabase_realtime` publication plus a public read policy limited to prices of `PUBLISHED` trips (applied locally). All publication tables already had RLS enabled; bookings/payments are owner-scoped, enquiries/booking_notes/reviews are admin/approved scoped.

### Files added

- `src/lib/realtime/useRealtime.ts`
- `src/components/realtime/LiveRefresh.tsx`, `src/components/realtime/BookingStatusWatchers.tsx`
- `supabase/migrations/20261220000001_realtime_trip_prices.sql`

### SQL to run

- `supabase/migrations/20261220000001_realtime_trip_prices.sql` (already applied to the local database during verification).

### Verification

- `npm run lint`, `npx tsc --noEmit`, `npm run build` pass; `npm test`: **87 passed**.
- Realtime publication/RLS inspection: all listed publication tables have RLS enabled; anon REST reads return **0 rows** for `bookings`, `payments`, `enquiries`, `booking_notes` while public `site_settings` and published `trip_prices` are readable (**6/6 checks passed**).
- Live anon Realtime smoke test: received `departures` and `trip_prices` filtered UPDATE events; received **0** events on `bookings`, `payments`, `enquiries` (**3/3 checks passed**); temporary seat/price edits restored.
- Not verified with two real browsers/authenticated admin session: in-browser toast/bell/pill timing, in-place seat patch rendering, and checkout price toast were not driven end-to-end; the shared hook, subscriptions, server refresh paths and event delivery/RLS are in place and verified at the backend level.

### Not done / notes

- `/bookings/[ref]` payments subscription is unfiltered by booking id (RLS owner policy restricts events to the signed-in user’s payments; page reflects only the current booking).
- Internal notes remain in admin-only `booking_notes` and are never subscribed to by public/client components.
- Breakage sweep SEO/link/accessibility checks remain M19.

## M19 — Breakage sweep

**Status:** done

### Checklist (all ticked)

- [x] **Dead buttons/inputs:** audited every `preventDefault()` occurrence (all remaining forms submit to real handlers; removed the unused experiences hero dead search form); removed disabled “Coming soon” demo pages/components; remaining disabled controls are conditional/busy states with real behaviour; no `href="#"` dead links.
- [x] **Stub pages:** removed Blog from nav and Visas/Travel Guide/Blog from footer; removed `/sitemap`/`/careers` footer links; deleted `underConstructionPages`, the `[...slug]` catch-all route and `UnderConstruction` component; friendly `/not-found.tsx` returns 404 for `/blog`, `/visas`, `/careers`, `/sitemap`; real pages exist for `/about`, `/terms`, `/privacy`, `/faq`, `/cancellation`, `/contact`.
- [x] **Links:** no internal `<a href="/…">` remain (internal navigation uses `Link`); added `scripts/check-links.mjs` (crawls built sitemap + discovered public links, skips private prefixes, fails on non-200).
- [x] **Leftover demo data:** deleted `src/data/admin.ts`, demo admin `*View.tsx`/hotel/transfer/stat components and `/admin/hotels` + `/admin/transfers` pages; moved sidebar nav to `src/config/admin-nav.ts`; `grep "@/data/admin"` is empty; removed unused `site.ts` exports (`trustPoints`, `helpStats`, `underConstructionPages`) and unused admin/travel types.
- [x] **SEO:** added `src/app/sitemap.ts` (static pages + active countries + published trips) and `src/app/robots.ts` (disallow `/admin`, `/account`, `/bookings`, `/api`, sitemap link); root metadata has `metadataBase`, OpenGraph and Twitter cards; added unique descriptions for legal/FAQ/auth pages; added `noindex` to admin, account, booking/checkout, auth and 404 pages.
- [x] **A11y:** audited form controls (all have labels/aria-labels; honeypots hidden); added global `:focus-visible` outline; retained dialog focus handling and `aria-live`/`role=status` on async feedback and the admin live pill; overlays already cover text on hero images.
- [x] **Responsive:** headless browser checks at 360 / 768 / 1280 px on home, destinations, country, tours, trip, contact, FAQ, about, login and plan-your-trip found **0 horizontal overflow**; touch targets/layout use existing responsive classes; admin tables scroll inside DataTable.
- [x] **Performance:** `next/image` usages use `sizes` or explicit width/height (hero priority); cards use responsive image config; admin tables paginated; data pages use `Promise.all` where parallel; added route `loading.tsx` skeletons for tours, trip/day, destinations, account, bookings, contact, FAQ and plan-your-trip (root/admin loading already existed).
- [x] **Console:** headless browser run on built pages reported **0 page errors and 0 console entries**; no `console.*` remain in `src`; date formatting in admin/content moved to fixed `formatDate` to avoid hydration timezone drift.
- [x] **Content hygiene:** removed fabricated stats (“500+”, “4.8/5”, “Trusted by Millions”, sample traveler count strings), replaced phone placeholders with “Include country code”, removed hotels/experiences wording from auth metadata, and kept contact/CTA copy India/Japan-focused.
- [x] **Security re-check:** added `scripts/check-guards.mjs`; **54/54** server actions pass. It verifies the first await in every exported `"use server"` action is `assertUser`/`assertAdmin`, with an explicit allowlist only for the three intentionally anonymous public actions (`createEnquiry`, `subscribeNewsletter`, `setDisplayCurrency` — spam/rate-limit guarded, no auth).

### Files added

- `src/config/admin-nav.ts`, `src/app/sitemap.ts`, `src/app/robots.ts`, `src/components/feedback/PageLoading.tsx`
- Route `loading.tsx` files for tours, trip detail, checkout, destinations, country, contact, FAQ, plan-your-trip
- `scripts/check-guards.mjs`, `scripts/check-links.mjs`
- `.github/workflows/ci.yml` (lint, typecheck, guard check, tests, build, link checker)

### SQL to run

None — no database changes in M19.

### Verification

- `npm run lint`, `npx tsc --noEmit` pass; `npm test`: **87 passed**; guard checker **54/54**; link checker **23/23 links returned 200**; stub routes `/blog`, `/visas`, `/careers`, `/sitemap` return **404**; robots/sitemap return valid output.
- `npx next build` passes and produces all routes including `/robots.txt` and `/sitemap.xml`. (`npm run build`'s `prisma generate` step hit a Windows EPERM lock on `query_engine-windows.dll.node` because an existing `npm run dev` process is running in the workspace; the Next production build itself passes.)
- Headless browser checks at 360/768/1280 px: **0 overflow issues**, 0 console messages, 0 page errors on the public routes tested.

### Not done / notes

- Authenticated checkout/account/admin responsive pages and keyboard-only end-to-end booking were not driven in a browser in this sweep; they were covered by code/layout audit and existing flows.
- CI workflow uses `npm ci`; production env secrets are not required for build/tests. Vercel/Supabase deployment steps remain M20.

## M22 — Email notifications (optional)

**Status:** done

### What changed

- **Resend + durable outbox:** added `email_outbox` (`id, to, template, payload, status, attempts, last_error, created_at, updated_at`) via Prisma model and `supabase/migrations/20261220000002_email_outbox.sql` (RLS enabled, admin-select policy). Email sends call the Resend REST API with `RESEND_API_KEY` / `EMAIL_FROM`; every attempt updates status, attempt count and `lastError` so failures can be retried. Emails are dispatched from Next.js `after()` so mutations return without waiting for the provider.
- **Branded plain templates:** six escaped HTML + plain-text templates in `src/lib/email/templates.ts`: booking received, booking confirmed, booking cancelled, payment recorded, enquiry received (to admin support email) and review approved. Payloads/selects intentionally exclude travellers and passport data.
- **Event hooks (all via `after()`):** new client booking (`createBooking`), admin-created booking and status changes (`createAdminBooking`, `updateBookingStatus`), client cancellation (`cancelBooking`), payment recorded (`recordPayment`), new enquiry (`createEnquiry`, to support email), and review approval (`setReviewStatus`).
- **Admin controls in `/admin/content`:** new “Email templates” tab with per-template toggles stored in `site_settings.email_templates` (`updateEmailTemplates`, audited); new “Email outbox” tab showing recent rows, provider-configuration status, last errors and a **Resend** button on FAILED rows (`resendOutboxEmail`, audited, dispatched via `after()`).
- **Env:** optional server-only `RESEND_API_KEY` and `EMAIL_FROM` added to env validation and `.env.example`; not required for the site to boot.

### Files added

- `src/lib/email/templates.ts`, `src/types/email.ts`
- `src/server/services/email-outbox.ts`, `src/server/actions/email.ts`
- `src/components/admin/content/EmailForms.tsx`
- `supabase/migrations/20261220000002_email_outbox.sql`
- Tests: `src/lib/email/__tests__/templates.test.ts`, `src/server/services/__tests__/email-outbox.integration.test.ts`

### SQL to run

- `supabase/migrations/20261220000002_email_outbox.sql` (already applied to the local database during verification).

### Environment variables

- `RESEND_API_KEY` (server only) and `EMAIL_FROM` (e.g. `Global Connect <bookings@yourdomain.com>`). Sends attempted without them are recorded as FAILED with a clear error and can be resent after configuration.

### Verification

- `npm run lint`, `npx tsc --noEmit`, `node scripts/check-guards.mjs` (**56/56** actions guarded), `npm test`: **90 passed**; `npx next build` passes.
- Local-DB integration suite **2/2 passed**: a queued booking email with provider env missing is stored as FAILED with `attempts = 1` and a `RESEND_API_KEY` error; `resendFailedOutboxRow` resets it to PENDING with cleared error; invalid recipients are skipped. Temp rows cleaned up.
- Unit tests cover all six templates, HTML escaping and absence of passport data.
- Not verified live: actual Resend delivery (no API key/sender configured in this environment) and authenticated browser interaction with the admin template toggles/outbox tab. Provider failure, retry state and admin resend queueing are verified against the local DB; build passes with the raw-SQL outbox while an existing dev server holds the Prisma schema engine (run `prisma generate`/`npm run build` once no dev server is running to refresh the local generated client).

### Not done / notes

- Automatic background retries (cron) are not included; failed rows are retried manually from the admin outbox tab.
- Refunds do not send an email (template list specifies payment recorded only).
