# Global Connect — Build Prompts for Command Code

Tour & travel website · Next.js 16 · Supabase · Prisma · Tailwind v4
Roles: **Client** (`user`) and **Admin** (`admin`) · Countries: **India** and **Japan**

---

## 0. How to use this file

1. Copy this file into your repo as `docs/BUILD_PROMPTS.md` and commit it.
2. Run modules **in order** (M0, M1, M2 …). Each one depends on the ones before it. The dependency column in section 5 shows what can run in parallel.
3. For each module, give Command Code exactly this (it is short on purpose; the full detail is in the file):

   ```
   Read docs/BUILD_PROMPTS.md sections 3 (Workflow), 4 (Shared preamble) and the
   section for MODULE M<n>. Execute that module only. Follow its acceptance
   criteria and run its verification steps before you say you are done.
   ```

4. After every module, run `npm run lint && npx tsc --noEmit` yourself, open the app, and click through the module's "Manual test" list. Only then start the next module.
5. If Command Code gets stuck or drifts, reply with: *"Re-read the module's Acceptance criteria and Do-not list, then list which criteria are still unmet."*

**Before M2 you must have:** a Supabase project, `.env.local` filled from `.env.example`, Google OAuth enabled (optional), and the SQL from `supabase/schema.sql` applied. The service-role key is only used server-side.

---

## 1. Audit — what is wrong today (verified in the code)

I read the whole repo. I ran `eslint` (clean) and `tsc` (clean except the Prisma client, which could not be generated in my sandbox). I could **not** run `next build` (Google Fonts and Prisma engine downloads were blocked), so treat build-time problems as unverified.

### 1.1 Critical

| # | Problem | Where |
|---|---|---|
| C1 | **Any logged-in user can make themselves admin.** The `profiles` update policy allows the owner to update *every column*, including `role`, and nothing revokes column privileges. From the browser: `supabase.from('profiles').update({role:'admin'}).eq('id', myId)`. | `supabase/schema.sql` §3 |
| C2 | **The whole admin area is hardcoded demo data.** `src/data/admin.ts` is 1,784 lines of fake bookings, users, payments, hotels. The database has exactly one table (`profiles`). Nothing the admin does can change anything. | `src/data/admin.ts`, `prisma/schema.prisma` |
| C3 | **There is no booking workflow at all.** No booking/trip/payment/enquiry tables, no checkout, no server actions, no API routes. "Check Availability" and "Download Brochure" are dead buttons. | `TourBookingCard.tsx` |
| C4 | **Every tour except Switzerland shows Switzerland's content.** `tourDetails` has one entry; all other ids fall back to `defaultTourDetail` (Switzerland itinerary, reviews, gallery, FAQs, facts). | `src/data/site.ts` ~L1637, `tours/[id]/page.tsx` |
| C5 | **Site content is out of scope.** Destinations are Europe, Maldives, Dubai, Bali, Thailand, USA, South Africa, Australia… The business is India + Japan only. | `site.ts`, `types/travel.ts` (`DestinationRegion`), `liveRegions`, `countrySupport` |

### 1.2 Workflow breakages

- Homepage destination cards all link to `/tours` (generic list), not to their own destination (`DestinationCard` default `href`).
- `/destinations` is not a destination picker. It is a filtered package grid (9 packages) with 7 foreign regions. `/tours` is a second, different package listing with its own data model (`PackageItem`). Two listings, two models, different ids.
- Footer "Top Destinations" links all go to `/destinations`. "Offers" cards all go to `/tours`.
- Search boxes do nothing: hero `SearchBox`, `DestinationsHero` form, `/tours` search input, `PackageSidebar` form, newsletter form (all `preventDefault()` only or have no handler).
- Category strip links to `#tours-results`, an anchor that does not exist anywhere.
- Login always does `router.push("/")` regardless of role; admin is not sent to `/admin`. No `?next=` support. "Remember me" is rendered but never read.
- Login page copy says *"Login to access your admin dashboard"* and *"Only authorized personnel"* — wrong for clients.
- `/forgot-password`, `/about`, `/blog`, `/visas`, `/terms`, `/privacy`, `/faq`, `/plan-your-trip`, `/careers`, `/sitemap`, `/agent-login` are all "under construction" jokes. Signup links to `/terms` (a joke page). **"Plan Your Trip" in the navbar is a joke page.**
- Admin layout silently redirects to `/login` when env vars are missing (looks like a login bug).
- Admin shell has hardcoded fake data: date range "12 May, 2025 – 18 May, 2025", notification badges "2" and "9", role label "Super Admin" for everyone, global search that does nothing, dashboard "16.8% more bookings this week" is a literal string.
- About a dozen admin buttons are permanently `disabled` ("Add New Package", "New Booking", the add/new button on each admin page, "This Week" on the dashboard).
- Admin roles shown in UI are `Customer / Agent / Manager`, but the DB enum is `user | admin`. They do not match.
- Admin package ids (`PKG-201`) do not match public slugs (`switzerland-delight`).

### 1.3 Security / correctness

- `src/app/auth/callback/route.ts`: the `next` query param is not validated. With `x-forwarded-host` it builds `https://${host}${next}`; a `next` that does not start with `/` can send users off-site (open redirect).
- Admin protection exists **only** in `admin/layout.tsx`. That is fine for pages but there are no server actions yet, so every future action must call its own `requireAdmin()`. (Layout-only checks do not protect actions.)
- `proxy.ts` only refreshes the session; it does not gate anything (acceptable, but `/admin` and `/account` should get an optimistic redirect).
- `next.config.ts` allows images only from Google avatars. Admin-uploaded images (Supabase Storage) would be blocked.
- No `postinstall: prisma generate`. A fresh clone fails type-check until someone runs it.
- Prices are strings like `"1,49,990"` parsed with `replace(/,/g,"")` in three places. Ratings/review counts (`"312 Reviews"`) are hardcoded strings shown as if real.

### 1.4 Data / architecture debt

- At least 8 parallel models for the same thing: `TourPackage`, `PackageItem`, `PackageCardData`, `AdminPackage`, `Experience`, `TravelOffer`, `FeaturedDeal`, `Destination`. All static TypeScript arrays (`site.ts` is 1,641 lines).
- `generateStaticParams` on `/tours/[id]` is built from static data, so a trip an admin creates would never be known to it.
- Demo photography only (6 images, none of Japan).
- `liveRegions` / `countrySupport` (contact page) list 7 regions.
- Internal links in `ContactSection` use `<a href>` instead of `<Link>` (full page reloads).
- Hardcoded marketing claims ("Trusted by 10,000+ Travelers", "Top rated by 10,00,000+ travelers") and a placeholder phone `+1 234 567 890`. These must become editable and the owner must put true numbers in.

### 1.5 What is already good (keep it)

Design system (Tailwind tokens in `globals.css`), all page layouts matching `Design/*.png`, Supabase auth (email + Google), the profiles trigger, the `/admin` gate in layout, admin chart components, CSV export button, pagination helper, responsive nav. **Reuse these. Do not redesign.**

---

## 2. Decisions I made (change them before running M0 if you disagree)

| Decision | Default | Why |
|---|---|---|
| Currency | **INR (₹) and JPY (¥)**. Whole-unit `Int` in both (JPY has no decimals). Trips carry an explicit price in **each** currency; a booking is made in **one** currency and keeps it for life | Indian and Japanese audiences; no float bugs; no silent conversion at checkout |
| Payments (MVP) | **"Request to book" + offline/manual payment**; admin records payments. Razorpay (INR only) is optional module M21; JPY bookings stay offline/bank-transfer unless you add a gateway that supports yen | No gateway keys/compliance needed to launch |
| Emails | In-app status only for MVP; email notifications optional module M22 | Needs a provider |
| Hotels, Transfers, Experiences | **Hidden behind feature flags**, files kept | Not in your workflow; avoids half-working pages |
| Admin Users roles | `Client` and `Admin` only | Matches the DB enum |
| Data layer | Prisma on the server for all reads/writes; Supabase JS only for auth, storage and Realtime | Already how the repo is set up |
| Cache strategy | Price-bearing public pages render **per request** (the visitor's currency comes from a cookie, so ISR would show the wrong currency) + `revalidatePath` on every admin save + Supabase Realtime in the browser. Keep queries indexed and light | Works without enabling `cacheComponents`; correct currency on first paint |
| Language | English only for now. A Japanese-language UI is the optional module M24 | You asked for yen, not (yet) translation |
| Reviews | None are seeded. Ratings show "New" until real approved reviews exist | No fabricated reviews |

---

## 3. Target workflow (the source of truth)

### 3.1 Client

```
Home ─► Destinations (2 cards: India, Japan)
          └─► /destinations/india | /destinations/japan  (trips in that country, filters + sort)
                └─► /tours/[slug]   (trip detail: itinerary, inclusions, dates + seats, reviews, FAQs)
                      └─► pick date + travellers ─► "Book Now"
                            └─► (not logged in? ─► /login?next=… ─► back here)
                            └─► /tours/[slug]/book   (traveller + contact details, price summary)
                                  └─► "Request booking" ─► /bookings/[ref]   (confirmation, status = Pending)
                                        └─► /account/bookings  (list, cancel, status updates live)
                                              └─► review a trip after it is Completed
```

Other client actions: wishlist (heart), contact/enquiry form, "Ask about this trip" enquiry, profile edit, forgot/reset password.

### 3.2 Admin

```
/login (admin) ─► /admin  Dashboard (real numbers, live)
   ├─ Destinations  (edit India / Japan: hero, text, active)
   ├─ Trips         (create / edit / publish / duplicate / archive; images; itinerary; FAQs)
   │    └─ Departures (dates, seats, price override, close sales) — tab inside a trip
   ├─ Bookings      (search/filter, view, confirm / cancel / complete, notes, create phone booking)
   ├─ Payments      (record payment / partial / refund per booking)
   ├─ Enquiries     (inbox: New → In progress → Resolved)
   ├─ Reviews       (approve / hide)
   ├─ Users         (list, promote/demote, deactivate)
   └─ Site content  (homepage text, offers, FAQs, contact info, announcement)
```

Everything the admin saves must show up for clients **without a redeploy**, and open pages must update **in real time**.

### 3.3 State machines

- **Booking.status:** `PENDING → CONFIRMED → COMPLETED`; `PENDING|CONFIRMED → CANCELLED`. No other moves. `COMPLETED` only on/after the departure date.
- **Booking.paymentStatus** (derived from payments, never typed by hand): `UNPAID`, `PARTIAL`, `PAID`, `REFUNDED`.
- **Trip.status:** `DRAFT → PUBLISHED → ARCHIVED` (and back to `DRAFT`). Only `PUBLISHED` trips are public.
- **Seats:** a booking holds seats while `PENDING` or `CONFIRMED`; cancelling releases them. Overbooking is impossible (atomic check).
- **Enquiry.status:** `NEW → IN_PROGRESS → RESOLVED`.
- **Review.status:** `PENDING → APPROVED | HIDDEN`.

### 3.4 URL map

Public: `/`, `/destinations`, `/destinations/[country]`, `/tours`, `/tours/[slug]`, `/tours/[slug]/book`, `/bookings/[ref]`, `/account`, `/account/bookings`, `/account/wishlist`, `/contact`, `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/about`, `/terms`, `/privacy`, `/faq`.
Admin: `/admin`, `/admin/destinations`, `/admin/trips`, `/admin/trips/new`, `/admin/trips/[id]`, `/admin/bookings`, `/admin/bookings/[id]`, `/admin/payments`, `/admin/enquiries`, `/admin/reviews`, `/admin/users`, `/admin/content`.

---

## 4. Shared preamble (Command Code must read this before every module)

> **You are a senior full-stack engineer finishing the "Global Connect" tour & travel site. Work in small, verified steps. Do not redesign — reuse the existing design system and components.**

### 4.1 Stack facts and hard rules

1. **Next.js 16.3.2, React 19.2.** `AGENTS.md` says this is *not* the Next.js you know. **Before using any Next API, read the matching page in `node_modules/next/dist/docs/`.** Known differences you must respect:
   - `params` and `searchParams` are **Promises** (`await params`).
   - The old `middleware` is now **`src/proxy.ts`** (already exists).
   - `revalidateTag(tag, "max")` needs a **second argument**; `updateTag(tag)` is Server-Action-only. This project uses **`revalidatePath`** after mutations (do not enable `cacheComponents`).
2. **Styling:** Tailwind v4 tokens already in `src/app/globals.css` (`brand-dark`, `brand-gold`, `cream`, `ink`, `body`, `line`, `tours-purple`, `auth-*`). Admin uses `slate-*`. Match the screenshots in `Design/`. Never add new colours or fonts.
3. **Icons:** only through `getIcon("Name")` in `src/lib/icons.tsx`. If an icon is missing, add it to that file's import list and map.
4. **Existing components to reuse:** `Button`, `SectionTitle`, `Spinner`, `Skeleton`, `Container`, `PackageCard`, `DestinationCard`, `AdminShell`, `StatCard`, charts in `components/admin/charts/*`, `ExportButton`, `pageList()`.
5. **Language/typing:** TypeScript strict, no `any`, no `// @ts-ignore`. Validate **all** external input (forms, search params, action args) with **zod** (add it in M0).
6. **Server Actions are the only write path** (`"use server"` files under `src/server/actions/`). Every action: (a) calls `requireUser()` or `requireAdmin()` first, (b) validates with zod, (c) returns `ActionResult<T>` (`{ok:true,data}` | `{ok:false,error,fieldErrors?}`), never throws to the client, (d) calls `revalidatePath` for every page it affects. **Never rely on the admin layout alone for security.**
7. **Reads** live in `src/server/queries/*.ts` (server-only, Prisma). Pages never import from `src/data/*` for content after the module that migrates them.
8. **Money & currency (INR + JPY):** amounts are whole-unit `Int` (₹ whole rupees, ¥ whole yen) — never floats, never parsed from strings. **Every money value travels with its currency** (`{amount, currency}`), and a DB row that holds money has a `currency` column. Never add or compare amounts of different currencies; aggregates `GROUP BY currency`. Format only with `formatMoney(amount, currency)` (`₹1,49,990` via `en-IN`; `¥150,000` via `en-US` so the half-width yen sign is used). Prices are stored explicitly per currency by the admin — **no hidden live conversion at checkout**. The visitor's *display* currency comes from the `gc_currency` cookie (`INR`|`JPY`).
9. **No fabricated content:** no fake reviews, counts, ratings, "booked X times" strings. Show nothing (or "New") when there is no data.
10. **Every operation gives feedback** (see M1): a pending state on the button, a toast on success/failure, field-level errors on forms, empty states, and loading skeletons. Use the message catalog in `src/lib/messages.ts`; do not hand-write toast strings in components.
11. **Accessibility basics:** labelled inputs, `aria-live` for toasts, focus returns after dialogs close, keyboard-usable menus.
12. **Do not** delete `Design/`, do not rename existing public routes `/tours` or `/destinations`, do not edit `node_modules`, do not commit `.env*`.
13. **Git:** one commit per module with message `feat(M<n>): <summary>`. If you change the DB, update **both** `prisma/schema.prisma` and `supabase/migrations/<timestamp>_<name>.sql` (plain SQL, re-runnable with `if not exists` / `drop policy if exists`) and tell me exactly what SQL to run in the Supabase SQL editor.

### 4.2 Standard definition of done (every module)

- `npm run lint` and `npx tsc --noEmit` pass with **zero** errors/warnings you introduced.
- `npm run build` passes (if the sandbox blocks fonts/Prisma binaries, say so explicitly and do not claim it passed).
- No new `console.log`, no unused exports, no dead buttons left in files you touched.
- Every user-visible operation in the module has loading + success + error feedback.
- You append a short "Module report" to `docs/PROGRESS.md`: what changed, files added, SQL to run, env vars added, what you did **not** do.
- Final message to me: ≤10 lines — what works, how to test it, anything blocked.

### 4.3 Repo conventions you must create in M0 and then follow

```
src/
  config/features.ts          feature flags (hotels, transfers, experiences = false)
  lib/env.ts                  zod-validated env (server + public)
  config/currency.ts          CURRENCIES = {INR, JPY}, symbols, locales, default, budget bands per currency
  lib/format.ts               formatMoney, formatDate, formatDateRange, pluralize
  lib/messages.ts             toast / inline message catalog
  lib/auth/guards.ts          getCurrentUser, requireUser, requireAdmin
  lib/action.ts               ActionResult<T>, ok(), fail(), parse(schema, data)
  lib/supabase/admin.ts       service-role client (server-only)
  server/queries/*.ts         read functions
  server/actions/*.ts         write functions ("use server")
  components/feedback/*       Toast, ConfirmDialog, ActionButton, EmptyState, FormError
docs/PROGRESS.md              running log
supabase/migrations/*.sql     one file per DB change
```

---

## 5. Module list (everything that is left)

Legend — **Today:** ❌ missing · 🟡 UI only (demo data) · ✅ works

| ID | Module | Today | Depends on | Size |
|---|---|---|---|---|
| M0 | Foundation: env, guards, helpers, feature flags, scripts | ❌ | — | S |
| M1 | Feedback kit: toasts, pending buttons, confirm dialog, empty/loading states, message catalog | ❌ | M0 | S |
| M2 | Auth & security fixes (admin-escalation hole, redirects, reset password, role redirect) | 🟡 | M0, M1 | M |
| M3 | Database schema, RLS, realtime publication, storage, seed (India + Japan) | ❌ | M0 | L |
| M4 | Scope the site to India + Japan; Home + Destinations + Trips listing from DB | 🟡 | M3 | L |
| M5 | Trip detail page from DB (kills the Switzerland fallback) | 🟡 | M4 | M |
| M6 | Booking flow: availability, checkout, server-side pricing, no-overbook, confirmation | ❌ | M2, M5 | L |
| M7 | Client account: bookings list/cancel, wishlist, profile, reviews | ❌ | M6 | M |
| M8 | Contact, trip enquiry, newsletter, Plan-your-trip | ❌ | M3, M1 | S |
| M9 | Admin foundation: real shell, nav, DataTable, image upload, shared form kit | 🟡 | M2, M3 | M |
| M10 | Admin Destinations (India / Japan) | ❌ | M9 | S |
| M11 | Admin Trips CRUD (the big form) | ❌ | M9, M10 | XL |
| M12 | Admin Departures & seat inventory | ❌ | M11 | M |
| M13 | Admin Bookings (list, detail, status, notes, create booking) | 🟡 | M6, M9 | L |
| M14 | Admin Payments (record, partial, refund, summary) | 🟡 | M13 | M |
| M15 | Admin Users, Enquiries, Reviews | 🟡 | M9, M7, M8 | M |
| M16 | Admin Dashboard with real, live numbers | 🟡 | M13, M14 | M |
| M17 | Admin Site Content (realtime CMS): hero, offers, FAQs, contact info, banner | ❌ | M9 | L |
| M18 | Realtime layer (public + client + admin) | ❌ | M11–M17 | M |
| M19 | Breakage sweep: dead buttons, stub pages, links, SEO, a11y | 🟡 | all above | M |
| M20 | QA, test matrix, deployment, README | ❌ | all | M |
| M21 | *(Optional)* Razorpay online payment | ❌ | M14 | M |
| M22 | *(Optional)* Email notifications (Resend) | ❌ | M6, M13 | S |
| M23 | *(Phase 2)* Hotels, Transfers, Experiences re-enabled on real data | 🟡 | M20 | XL |
| M24 | *(Optional)* Japanese-language UI (i18n) | ❌ | M20 | L |

**Suggested parallel tracks after M3:** client track (M4→M5→M6→M7→M8) and admin track (M9→M10→M11→M12→M13→M14→M15→M16→M17). Do **not** run two modules that touch `prisma/schema.prisma` at the same time.

---
## 6. Module prompts

> Each module below is self-contained *after* you have read sections 3 and 4. Module template: **Goal → Read first → Do → Microcopy → Acceptance criteria → Manual test → Do not.**

---

### MODULE M0 — Foundation

**Goal:** make the repo safe and predictable to build on: validated env, guards, shared helpers, feature flags, friendly setup errors, error boundaries.

**Read first:** `package.json`, `src/lib/supabase/*`, `src/lib/prisma.ts`, `src/app/admin/layout.tsx`, `next.config.ts`, `.env.example`, `node_modules/next/dist/docs/01-app` pages for *error handling*, *loading UI*, *images*.

**Do:**
1. `npm i zod server-only`. In `package.json` add `"postinstall": "prisma generate"`, change `"build"` to `"prisma generate && next build"`, add `"typecheck": "tsc --noEmit"`.
2. Create `src/lib/env.ts`: zod schemas for **public** (`NEXT_PUBLIC_SUPABASE_URL`, publishable/anon key, `NEXT_PUBLIC_SITE_URL`) and **server** (`DATABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`). Export `getMissingEnv(): string[]` (names only, never values). Keep `isSupabaseConfigured()` / `isDatabaseConfigured()` working.
3. Replace the silent `redirect("/login")` in `admin/layout.tsx` when env is missing with a **"Setup required"** screen listing the missing variable names and pointing to `README`. Same screen component reusable elsewhere (`components/feedback/SetupRequired.tsx`).
4. `src/config/features.ts`: `export const features = { hotels:false, transfers:false, experiences:false }`. Remove "Experiences" from `navLinks` when its flag is false; hide Hotels/Transfers from `adminNav` and the hero search "Hotels" tab; make the routes `/experiences`, `/admin/hotels`, `/admin/transfers` call `notFound()` when flagged off. **Do not delete their files.**
5. `src/config/currency.ts` + `src/lib/currency.ts`: `type Currency = "INR" | "JPY"`; `getDisplayCurrency()` (server: reads the `gc_currency` cookie; if absent, `JPY` when `Accept-Language` starts with `ja`, else `INR`); `CurrencyProvider` + `useCurrency()` (client; initial value passed from the root layout so there is no flash) and `<Price amount currency />`. Add the provider to `layout.tsx`. (Because the root layout reads the cookie, pages are rendered per request — that is intended.)
   `src/lib/format.ts`: `formatMoney(n, currency)` → `₹1,49,990` / `¥150,000`, `formatDate(d)` → `15 Jun 2026`, `formatDateRange`, `formatDuration(nights, days)` → `8 Nights / 9 Days`, `pluralize`.
6. `src/lib/action.ts`: `type ActionResult<T> = {ok:true;data:T}|{ok:false;error:string;fieldErrors?:Record<string,string>}`, helpers `ok()`, `fail()`, `parseInput(schema, raw)` (turns zod errors into `fieldErrors`).
7. `src/lib/auth/guards.ts` (server-only): `getCurrentUser()` (Supabase user + Prisma profile or `null`), `requireUser()` (redirects to `/login?next=<current path>` for pages; returns failure for actions — provide both `requireUser()` for pages and `assertUser()` for actions), `requireAdmin()` / `assertAdmin()` (role must be `admin`). Refactor `admin/layout.tsx` to use `requireAdmin()`.
8. `src/lib/supabase/admin.ts`: service-role client, `import "server-only"`, never imported from a client component.
9. `next.config.ts`: add Supabase Storage to `images.remotePatterns` (`*.supabase.co`, path `/storage/v1/object/public/**`), derived from `NEXT_PUBLIC_SUPABASE_URL` so it doesn't break when the env is missing.
10. Add `src/app/error.tsx`, `src/app/global-error.tsx`, `src/app/loading.tsx`, `src/app/admin/loading.tsx` (use `Skeleton`/`Spinner`). Error UI: friendly text + "Try again" button (`reset()`), no stack traces.
11. Create `docs/PROGRESS.md` (empty log with a header) and add `NEXT_PUBLIC_SITE_URL` to `.env.example`.

**Microcopy:** error boundary title "Something went wrong", body "We couldn't load this page. Please try again.", button "Try again". Setup screen: "Setup required — add the missing environment variables, then restart the server."

**Acceptance criteria:**
- With an empty `.env.local`, `/` still renders (signed-out) and `/admin` shows the Setup screen listing names only.
- `getCurrentUser/requireAdmin` unit-callable; a non-admin hitting `/admin` is redirected to `/`.
- `npm run build` script generates Prisma first.
- Turning a flag on/off hides/shows the nav entries and routes without code changes elsewhere.

**Manual test:** rename `.env.local`, load `/admin`; restore it; log in as non-admin and open `/admin`.

**Do not:** touch page designs; add any DB tables yet; log env values anywhere.

---

### MODULE M1 — Feedback kit (the "small update text" for every operation)

**Goal:** one consistent way to tell the user what is happening: pending → success/failure. Every later module must use it.

**Read first:** `src/components/ui/Button.tsx`, `Spinner.tsx`, `Skeleton.tsx`, `src/app/layout.tsx`, `AuthProvider.tsx`.

**Do:**
1. `components/feedback/ToastProvider.tsx` + `useToast()` (client). API: `toast.success(msg)`, `toast.error(msg)`, `toast.info(msg)`, `toast.loading(msg)` returning `{update, dismiss}`. Bottom-right (top on mobile), stacked, 4 s auto-dismiss (errors 7 s), `role="status"`/`aria-live="polite"` (`assertive` for errors), close button, pause on hover. Mount in `layout.tsx` inside `AuthProvider`.
2. `components/feedback/ActionButton.tsx`: wraps `Button` styles; props `pending`, `pendingLabel` ("Saving…"), disables itself and shows `Spinner` while pending, prevents double submit.
3. `lib/hooks/useServerAction.ts`: `const {run, pending} = useServerAction(action, { loading:"Saving trip…", success:"Trip saved", onSuccess })`. It calls the action inside `useTransition`, shows a loading toast → updates it to success/error from `ActionResult`, maps `fieldErrors` to a returned `errors` object, calls `router.refresh()` on success.
4. `components/feedback/ConfirmDialog.tsx` + `useConfirm()` returning a Promise<boolean>. Props: title, description, confirmLabel, tone (`danger`|`default`). Focus trap, `Esc` closes, focus returns to trigger.
5. `components/feedback/FormError.tsx` (form-level banner, `role="alert"`), `FieldError.tsx`, `EmptyState.tsx` (icon, title, body, optional action), `InlineStatus.tsx` ("Saved just now" text that fades).
6. `src/lib/messages.ts` — a typed catalog (functions so entity names are reused). It MUST contain at least:

| Area | Loading | Success | Failure |
|---|---|---|---|
| Login | Logging you in… | Welcome back, {firstName} | Incorrect email or password |
| Signup | Creating your account… | Account created — check your email to confirm | We couldn't create your account |
| Logout | Signing out… | You've been signed out | — |
| Forgot pw | Sending reset link… | Reset link sent to {email} | We couldn't send the link |
| Reset pw | Updating password… | Password updated — you're logged in | This reset link has expired |
| Wishlist | — | Saved to wishlist / Removed from wishlist | Log in to save trips |
| Availability | Checking availability… | {n} seats left on {date} | Sold out — pick another date |
| Booking | Sending your booking request… | Booking request sent — ref {ref} | Seats just sold out, please pick another date |
| Cancel booking | Cancelling… | Booking {ref} cancelled | Couldn't cancel this booking |
| Review | Submitting review… | Thanks! Your review is awaiting approval | Couldn't submit review |
| Enquiry | Sending your message… | Message sent — we'll reply within one working day | Couldn't send your message |
| Newsletter | Subscribing… | You're subscribed | Couldn't subscribe |
| Admin generic | Saving {entity}… | {Entity} saved / created / deleted / published / moved to drafts | Couldn't save {entity}: {reason} |
| Admin booking | Updating booking… | Booking {ref} marked {status} | Not allowed: {reason} |
| Admin payment | Recording payment… | Payment of {amount} recorded | Couldn't record payment |
| Upload | Uploading image… | Image uploaded | Image must be JPG/PNG/WebP under 5 MB |
| Realtime | — | `New booking {ref} just came in` / `Your booking {ref} is now {status}` | — |
| Network | — | — | You appear to be offline |

7. Retrofit **LoginForm, SignupForm, SocialAuth, AccountMenu sign-out, AdminShell sign-out** to the kit (toast + `ActionButton` + `FormError`). Keep their look.

**Acceptance criteria:**
- Toasts are announced by a screen reader, never overlap the mobile menu, never stack more than 4.
- Double-clicking any `ActionButton` triggers exactly one request.
- No component outside `messages.ts` contains a hand-written success/failure sentence for the operations in the table.

**Manual test:** wrong password → inline error + error toast; right password → success toast; sign out → toast.

**Do not:** add a third-party toast library; show raw error objects or stack traces to users.

---

### MODULE M2 — Auth & security fixes

**Goal:** close the admin-escalation hole, make login role-aware, finish the auth journey (reset password), and gate private routes.

**Read first:** `supabase/schema.sql`, `src/app/auth/callback/route.ts`, `src/components/auth/*`, `src/proxy.ts`, `src/components/navigation/AccountMenu.tsx`, `MobileMenu.tsx`, `data/site.ts` (`authFeatures`), `components/layout/Footer.tsx`.

**Do:**
1. **SQL migration `supabase/migrations/<ts>_auth_hardening.sql`** (also fold into `supabase/schema.sql`):
   ```sql
   alter table public.profiles add column if not exists phone text;
   alter table public.profiles add column if not exists is_active boolean not null default true;

   revoke update on public.profiles from anon, authenticated;
   grant update (full_name, avatar_url, phone) on public.profiles to authenticated;

   create or replace function public.is_admin()
   returns boolean language sql stable security definer set search_path = public as $$
     select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and is_active);
   $$;
   ```
   Mirror `phone`, `isActive` in `prisma/schema.prisma`. Update `types/auth.ts`.
2. **Open redirect:** create `src/lib/auth/safeNext.ts` `safeNext(value, fallback="/")` that only allows a single leading `/` (reject `//`, `\`, `:` before the first `/`, and control characters). Use it in the callback route and everywhere `next` is read. Behind `x-forwarded-host`, only build the host URL from an allow-list derived from `NEXT_PUBLIC_SITE_URL`; otherwise use `origin`.
3. **Role-aware login:** LoginForm reads `?next=`. After `signInWithPassword` succeeds call server action `resolvePostLoginPath(next)`: admin → `/admin` (or a `next` starting with `/admin`), client → `safeNext(next)`. Update `getCurrentUser()` in `guards.ts` to return `null` for `isActive=false` accounts. Disabled accounts are signed out immediately with message "Your account is disabled. Contact support." The OAuth path uses the same logic via the callback route.
4. Remove the **Remember me** checkbox (Supabase sessions already persist). Fix copy: heading "Welcome back!", sub "Log in to manage your trips and bookings", remove "Secure access. Only authorized personnel." Rewrite `authFeatures` copy for travellers (e.g. "Track your bookings", "Save favourite trips", "Plan with confidence") — keep titles short, keep icons.
5. **Forgot / reset password:** real pages `/forgot-password` (email → `resetPasswordForEmail` with `redirectTo = ${siteUrl}/auth/callback?next=/reset-password`) and `/reset-password` (new + confirm password → `updateUser`). Show a generic message regardless of whether the email exists. Remove both from `underConstructionPages`.
6. **Signup:** add optional phone, min-8-characters password with inline hint, required "I agree to the Terms and Privacy Policy" checkbox, friendly duplicate-email detection (Supabase returns a user with empty `identities` for an existing address → show "An account with this email already exists. Log in instead."). Save phone into `profiles` after confirmation via the trigger metadata (`options.data.phone`) and update `handle_new_user()` to copy it.
7. **Route gating in `proxy.ts`:** reuse the `getUser()` result — if no user and path starts with `/admin`, `/account`, `/bookings` or ends with `/book`, redirect to `/login?next=<path+query>`. Authorization (role) still lives in guards.
8. **AccountMenu + MobileMenu:** add "My bookings" (`/account/bookings`), "Wishlist" (`/account/wishlist`), "Profile" (`/account`); admins also get "Admin dashboard". `RoleBadge` shows **Client** / **Admin**.
9. Remove "Agent Login" from the footer and `/agent-login` from `underConstructionPages`.
10. Fix the existing `scripts/seed` (`prisma/seed.mjs`) to also set `isActive: true`.

**Microcopy:** see the Login/Signup/Forgot/Reset rows of the M1 catalog plus: "Your account is disabled. Contact support.", "An account with this email already exists. Log in instead.", "Passwords don't match", "Use at least 8 characters".

**Acceptance criteria:**
- **Exploit test:** in the browser console of a logged-in client, `supabase.from('profiles').update({ role:'admin' }).eq('id', myId)` must **fail** (permission denied). Updating `full_name` must still succeed.
- `/auth/callback?code=…&next=//evil.com` and `next=@evil.com` both land on `/`.
- Admin logs in → `/admin`; client logs in → `/` (or the `next` they came from, e.g. back on a trip's checkout page).
- Logged-out visit to `/admin`, `/account/bookings` → `/login?next=…`.
- Reset-password flow works end-to-end.

**Manual test:** run the exploit snippet; try `?next=https://evil.com`; sign up with an existing email; run the reset flow; deactivate a profile in SQL and try to log in.

**Do not:** store roles in JWT metadata the user can edit; remove the profiles trigger; change auth providers.

---

### MODULE M3 — Database, RLS, Realtime, Storage, Seed

**Goal:** a complete relational model for the workflow, locked down by RLS, ready for Realtime, seeded with India + Japan sample content.

**Read first:** `prisma/schema.prisma`, `supabase/schema.sql`, `src/types/travel.ts`, `src/data/site.ts` (the 9 `tourPackages`, `generalFaqs`, `travelOffers`, `featuredDeals`) and `src/data/admin.ts` types, so the new model covers everything the UI shows.

**Do:**
1. Extend `prisma/schema.prisma` (snake_case tables via `@@map`, `@db.Uuid` ids with `@default(dbgenerated("gen_random_uuid()"))`, `createdAt/updatedAt`, indexes on every FK and on `slug`, `status`, `startDate`):
   - `Country` — `slug @unique`, `name`, `code` (`IN`/`JP`), `tagline`, `description`, `heroImage`, `cardImage`, `bestTime`, `visaNote`, `isActive`, `sortOrder`.
   - `Trip` — `slug @unique`, `countryId`, `title`, `route` (cities, e.g. "Tokyo • Kyoto • Osaka"), `summary`, `about`, `heroImage`, `gallery String[]`, `nights Int`, `days Int`, `badge String?`, `themes String[]`, `bestMonths String[]` (`Jan`…`Dec`), `highlights Json`, `inclusions String[]`, `exclusions String[]`, `itinerary Json` (array of `{day,title,description,overnight?,image?}`), `faqs Json` (`{question,answer}[]`), `brochureUrl String?`, `offerEndsAt DateTime?`, `status TripStatus @default(DRAFT)`, `featured Boolean`, `sortOrder`, `ratingAvg Float @default(0)`, `reviewCount Int @default(0)`, `publishedAt DateTime?`.
   - `TripPrice` — `tripId`, `currency` (`INR|JPY`), `adult Int`, `child Int`, `original Int?`, `@@unique([tripId, currency])`. A trip needs **both** currencies to be published (admin can auto-fill one from the other using the exchange-rate setting, then adjust).
   - `Departure` — `tripId`, `startDate @db.Date`, `seatsTotal`, `seatsBooked @default(0)`, `priceOverrides Json?` (`{INR?: number, JPY?: number}` adult-price overrides), `status DepartureStatus` (`OPEN|CLOSED`), `@@unique([tripId,startDate])`, check `seatsBooked <= seatsTotal` (SQL `check` constraint in the migration).
   - `Booking` — `ref @unique` (`GC-` + 6 chars from an unambiguous alphabet), `userId → Profile`, `tripId`, `departureId`, `adults`, `children`, `currency` (`INR|JPY`), **price snapshot** (`pricePerAdult`, `pricePerChild` in that currency), `totalAmount` (in that currency), `status BookingStatus`, `paymentStatus PaymentStatus`, `contactName/Email/Phone`, `specialRequests`, `cancelledReason`, `cancelledAt`. **No admin notes column here** (RLS is row-level, so a client who can read their own booking row would also read any internal note) — internal notes live in the separate admin-only `BookingNote` table.
   - `BookingNote` — `bookingId`, `authorId`, `body`, `createdAt`. **Admin-only** (no owner policy).
   - `AuditLog` — `actorId`, `action`, `entity`, `entityId`, `meta Json`, `createdAt` (admin-only select).
   - `Traveller` — `bookingId`, `fullName`, `age`, `kind` (`ADULT|CHILD`), `passportNumber?`, `nationality?` (Japan needs passport details).
   - `Payment` — `bookingId`, `currency` (must equal the booking's — enforce in the action **and** with a DB trigger), `amount`, `kind` (`PAYMENT|REFUND`), `method` (`CASH|UPI|BANK_TRANSFER|CARD|OTHER`), `reference?`, `note?`, `paidAt`, `recordedById`.
   - `Review` — `tripId`, `userId`, `bookingId @unique`, `rating 1–5`, `title?`, `body`, `status ReviewStatus @default(PENDING)`.
   - `Enquiry` — `name,email,phone?,message`, `tripId?`, `userId?`, `source` (`CONTACT|TRIP|PLAN`), `status EnquiryStatus @default(NEW)`, `adminNotes?` (safe: enquiries are admin-select only).
   - `WishlistItem` — `@@id([userId, tripId])`.
   - `Faq` — `question, answer, sortOrder, isActive`.
   - `Offer` — `kind (OFFER|DEAL)`, `title`, `subtitle?`, `image`, `tripId?`, `priceInr Int?`, `priceJpy Int?` (used only when no trip is linked; otherwise the linked trip's price is shown), `badge?`, `startsAt?`, `endsAt?`, `isActive`, `sortOrder` (replaces `travelOffers` + `featuredDeals`).
   - `Profile` gets `preferredCurrency` (`INR|JPY`, nullable).
   - `SiteSetting` — `key @id`, `value Json`, `updatedAt`, `updatedById?`.
   - `NewsletterSubscriber` — `email @unique`.
   - All enums mapped to Postgres enums.
2. Write `supabase/migrations/<ts>_core_schema.sql` that creates the same objects in SQL (the source of truth for Supabase) **plus**:
   - `enable row level security` on **every** new table.
   - Policies (read-only for the web roles; **no insert/update/delete policy for `anon`/`authenticated` anywhere** — all writes go through server actions using Prisma):
     - public `select`: `countries where is_active`, `trips where status='PUBLISHED'`, `departures where status='OPEN' and exists published trip`, `reviews where status='APPROVED'`, `faqs where is_active`, `offers where is_active`, `site_settings` (all).
     - owner `select`: `bookings`, `travellers` (via booking), `payments` (via booking), `wishlist_items` where `user_id = auth.uid()`. Never add an owner policy to `booking_notes`, `audit_logs`, `enquiries`, `newsletter_subscribers`.
     - admin `select` on **all** tables using `public.is_admin()`.
   - Realtime: `alter publication supabase_realtime add table countries, trips, departures, bookings, payments, enquiries, reviews, faqs, offers, site_settings, booking_notes;` (guard each with `do $$ … if not exists` so it is re-runnable).
   - Storage: create public bucket `site-media` (read public; **no** client write policies — uploads go through the server with the service role).
   - Trigger functions: `recompute_trip_rating(trip_id)` called when a review's status changes; `set_updated_at` on all tables.
3. Update `supabase/schema.sql` to say it is the baseline and that new changes live in `supabase/migrations/`.
4. Prisma client helper types: `src/server/queries/_select.ts` with shared `select` objects (card fields vs full detail) so queries don't over-fetch.
5. **Seed:** `prisma/seed-content.mjs` + script `"db:seed:content"`. Idempotent (`upsert` by slug). Content:
   - Countries: India, Japan (use `public/images/hero-boat.jpg`/`public/tours/*` as temporary images — note in PROGRESS that real photos must be uploaded later).
   - India (4 trips): Kerala Backwaters Bliss, Rajasthan Royal Circuit, Goa Beach Escape, Leh Ladakh Adventure — reuse title/route/price/duration from `site.ts`.
   - Japan (4 trips): Tokyo–Kyoto Classic, Cherry Blossom Special (Mar–Apr), Hokkaido Winter Wonderland, Osaka–Hiroshima Heritage. Write realistic day-by-day itineraries (5–8 days), inclusions/exclusions, 4–5 FAQs each (visa, JR Pass, best season).
   - Departures: 6 per trip across the next 6 months, 12–20 seats each.
   - Give every trip a price in **both** ₹ and ¥ (placeholder values; JPY rounded to the nearest ¥100, INR to the nearest ₹10). Mark all prices as **placeholder** in `docs/PROGRESS.md`. **No reviews, no ratings.**
   - Also seed `Faq` (from `generalFaqs`), 3 `Offer`s, 1 `DEAL`, and `SiteSetting` keys: `fx` (`{ jpyPerInr: 1.75, updatedAt }` — a **placeholder**; the owner must set the real rate), `contact` (phone, email, supportEmail, address, hours from `siteConfig`), `hero` (headline lines, subtitle, image), `announcement` (null), `stats` (empty — owner fills in true numbers), `social`.
6. Provide `docs/DB.md`: ER summary, the state machines from section 3.3, and the exact steps: "run migration SQL → `npx prisma generate` → `npm run db:seed` → `npm run db:seed:content`".

**Acceptance criteria:**
- `npx prisma validate` and `npx prisma generate` pass; migration SQL runs twice without error.
- With the anon key only: published trips/countries are readable; drafts, bookings, payments, enquiries, profiles are **not**.
- Seed twice → no duplicates.
- Seats check constraint rejects `seats_booked > seats_total`.

**Manual test:** in the SQL editor `set role anon; select * from bookings;` returns 0 rows/denied; a draft trip is invisible to anon.

**Do not:** store prices as strings/floats; add `ON DELETE CASCADE` from `trips` to `bookings` (use `RESTRICT`, trips with bookings are archived, not deleted); give web roles any write policy.

---

### MODULE M4 — Scope to India + Japan; Home, Destinations and Trips listing from the database

**Goal:** the client's first half of the workflow: Home → Destinations (India/Japan) → trips in that country, all from DB, filters work, links are correct.

**Read first:** `src/app/page.tsx`, `destinations/page.tsx`, `tours/page.tsx`, `components/sections/*`, `components/tours/*`, `components/destinations/DestinationsHero.tsx`, `components/travel/{SearchBox,DestinationCard,PackageCard,OfferCard,DealCard}.tsx`, `components/layout/Footer.tsx`, `contact/*`, `data/site.ts`.

**Do:**
1. **Queries** (`src/server/queries/`): `getActiveCountries()`, `getCountryBySlug()`, `getFeaturedTrips(limit)`, `getTrips({country?, q?, duration?, budget?, theme?, month?, rating?, sort, page})` (`currency` is a required argument; joins `TripPrice` for that currency; filters in Prisma `where`; `startingPrice` = that currency's adult price; trip counts per country/theme via `groupBy`), `getThemesWithCounts()`, `getActiveOffers(kind)`, `getFaqs()`, `getSiteSetting(key)`. Published only.
2. **Search params:** a zod schema `tripSearchSchema` parses `searchParams` (bad values fall back to defaults). Filters live in the URL so results are shareable and back-button safe.
3. **`/destinations`** → rebuild as a destination picker: hero (keep `DestinationsHero` look), then **two large country cards** (India, Japan) with image, tagline, "N trips · from {price in the visitor's currency}", button "Explore {Country}". Below: featured trips (max 6). No filters here.
4. **`/destinations/[country]`** (new): valid slugs only (`notFound()` otherwise). Hero with country name/tagline, `CategoryStrip` driven by themes present in that country (links set `?theme=`), `FilterSidebar` + `TourResults` refactored to be **URL-driven** (`router.replace` inside `useTransition`; show "Updating results…" and dim the grid while pending; keep "Clear all filters"). Filters: budget bands, duration bands, theme, best month, min rating (hide the rating filter until at least one trip has reviews), sort (Recommended, Price ↑, Price ↓, Highest rated, Shortest). Remove the scope/region/offers filters. Pagination (12 per page) using `pageList()`. Empty state: "No trips match these filters" + "Clear filters".
5. **`/tours`** → all trips with a **country filter** (All / India / Japan) and the same filter components; the search input in its top bar becomes a working `q` search (debounced 300 ms, "Searching…").
6. **Home:**
   - `Hero` text/image from `SiteSetting 'hero'`.
   - `SearchBox`: remove the Hotels tab (feature flag), replace "Where to? / Check-in / Check-out" with **Country (Any/India/Japan) · Travel month · Travellers (stepper popover)**; submit → `/tours?country=…&month=…&travellers=…`. Same inputs in `DestinationsHero` (submit → `/destinations/[country]` or `/tours`).
   - `PopularDestinations`: replace the 8 foreign tiles with the **two country cards** + a "Featured trips" grid; `ExploreThemes` from `getThemesWithCounts()` linking to `/tours?theme=`.
   - `DealCard` ← `Offer` kind `DEAL`; `TravelOffers` ← `Offer` kind `OFFER`; "View details" goes to the linked trip (`/tours/[slug]`), or `/tours` if none. Hide a section when it has no rows.
   - `FaqSection` ← `Faq` table.
   - `TrustBar` stays static. Move marketing claims ("Trusted by 10,000+ Travelers", "10,00,000+") into `SiteSetting 'stats'`; render them **only if the owner has filled them in**.
7. **Cards:** `PackageCard` takes a DB trip (`/tours/${slug}`), shows price via `<Price>` in the visitor's currency, discount computed from that currency's `original`, rating only when `reviewCount>0` (otherwise a "New" chip). `DestinationCard` takes an `href` always (country card → `/destinations/[slug]`).
8. **Scope clean-up:** delete the foreign-region data and types from `site.ts` / `types/travel.ts` — **but keep what `/tours/[id]/page.tsx` still imports (`allTourPackages` and its dependencies, `tourDetails`, `defaultTourDetail`, `packageTrustStrip`) until M5 deletes them, so the build stays green between modules** (`DestinationRegion`, 7-region `liveRegions`, `popularDestinations`, `tourThemes`, `tourPackages`, `superSeller*`, `allTourPackages`, `tourPackageFacets`, `tourFilterGroups`, `experiences` only if flag is off *and unused*—otherwise keep for M23). Contact page `liveRegions`/`countrySupport` → India and Japan only. Footer "Top Destinations" → India, Japan + top trips from DB; "Popular Tours" links go to `/tours?theme=Honeymoon` etc.
9. Fix `CategoryStrip` `#tours-results` (give the results wrapper `id="tours-results"`), replace `<a href>` with `<Link>` in `ContactSection` and footer.
10. Remove `generateStaticParams` anywhere it reads static data. DB pages render per request (currency cookie) — do **not** add `revalidate`; make sure `npm run build` does **not** need a DB (no static params).
11. **Currency switcher:** a compact **₹ INR | ¥ JPY** toggle in the navbar (desktop and mobile menu). Writes the `gc_currency` cookie (1 year, `SameSite=Lax`) through a server action, then `router.refresh()`; toast "Prices now shown in Japanese yen (¥)". Budget filter bands come from `config/currency.ts` per currency (e.g. ₹: <25k, 25–50k, 50k–1L, >1L; ¥: <50k, 50–100k, 100–200k, >200k — adjust to your pricing). Sorting by price uses the selected currency. A trip missing a price in the selected currency never appears (the publish rule prevents this).

**Microcopy:** "Updating results…", "{n} trips found", "No trips match these filters", "Showing {a}–{b} of {n}", country card: "{n} trips · from {price}".

**Acceptance criteria:**
- Click India → only India trips; Japan → only Japan; no foreign destinations appear anywhere on the site.
- Every filter and sort works, survives reload, and the URL changes.
- Home sections that have no data are hidden, not broken.
- Switching ₹/¥ changes every price on the page (cards, filters, sort, offers) and persists across reloads; a first-time visitor with a Japanese browser language sees ¥.
- A draft trip never appears. Archiving a trip removes it on next refresh.
- No page imports removed static data; `tsc` clean.

**Manual test:** apply 3 filters → reload → same results; hit `/destinations/france` → 404; search "kerala" on `/tours`.

**Do not:** change visual layouts; fetch inside client components with `useEffect` (do it on the server); show prices/ratings that aren't in the DB.

---

### MODULE M5 — Trip detail from the database

**Goal:** `/tours/[slug]` shows exactly that trip's data; nothing falls back to Switzerland.

**Read first:** `src/app/tours/[id]/page.tsx`, all of `components/tours/detail/*`, `types/travel.ts` (`TourDetail`).

**Do:**
1. Rename the route folder to `src/app/tours/[slug]/` (keep the public URL shape `/tours/<slug>`). Remove `generateStaticParams`, `resolveTourDetail`, `defaultTourDetail`, `tourDetails`, `switzerlandTourDetail`.
2. `getTripBySlug(slug)` returns the trip + country + open departures + approved reviews + similar trips (same country, max 3). Unpublished → `notFound()`. **Admins** may preview drafts with `?preview=1` (show a yellow "Preview — not visible to the public" bar).
3. Build a typed mapper `toTourDetail(trip)` so the existing detail components keep working with minimal edits. Sections hide when empty: reviews ("No reviews yet — be the first after your trip"), gallery, FAQs, highlights, exclusions. Remove the hardcoded `bookedLabel`, fake `facts`; derive facts from data: duration, country, best months, group departures count.
4. **Breadcrumb:** Home › Destinations › {Country} › {Trip}. Hero flag from country code.
5. **Offer countdown:** show only when `offerEndsAt` is in the future, counting down to that real timestamp (no fake reset loop). Otherwise hide the offer banner.
6. **View Gallery** opens a keyboard-accessible lightbox (arrows, Esc). **Download Brochure** renders only if `brochureUrl` is set.
7. **Itinerary** from `itinerary` JSON with expand/collapse; a day without an image doesn't render an empty box.
8. `generateMetadata`: title, description (`summary`), Open Graph image (`heroImage`). Add canonical URL using `NEXT_PUBLIC_SITE_URL`.
9. The sidebar booking card is replaced in M6; in this module render it with **real price, real departure list (read-only)** and a disabled "Book Now" labelled "Booking opens soon" **only until M6 lands**. (M6 replaces it.)
10. The page renders per request (currency). Make sure `revalidatePath('/tours/[slug]','page')` still works from M11 later. Show prices in the visitor's currency, with a small "Switch to ¥/₹" link under the price.

**Acceptance criteria:**
- Each of the 8 seeded trips shows its own itinerary/gallery/FAQs. `grep -r "Switzerland" src` returns nothing outside seed/docs.
- Unknown slug → 404; draft slug → 404 (admin `?preview=1` works).
- Lighthouse a11y ≥ 90 on the page; images have meaningful `alt`.

**Manual test:** open every seeded trip; open a draft as anon and as admin.

**Do not:** keep any hardcoded review/rating/"people booked" text; invent data for missing fields.

---
### MODULE M6 — Booking flow (client)

**Goal:** a signed-in client can pick a departure, enter travellers, and submit a booking request that can never oversell seats and whose price cannot be tampered with.

**Read first:** `components/tours/detail/TourBookingCard.tsx`, `TourSidebar.tsx`, section 3.3 state machines, `prisma/schema.prisma` (`Departure`, `Booking`, `Traveller`).

**Do:**
1. **Tooling:** `npm i -D vitest`; add `"test": "vitest run"`. Put pure logic in `src/server/domain/`:
   - `pricing.ts` → `priceFor(trip, departure, currency)` and `calculateTotal({adults, children, trip, departure, currency})`. Uses that currency's `TripPrice`; a departure `priceOverrides[currency]` replaces the adult price and the child price is then scaled by `child / adult` of that currency. Round to whole units (JPY: no decimals). Throws if the trip has no price in that currency.
   - `bookingState.ts` → `canTransition(from, to)` and `allowedNext(status)` (section 3.3).
   - Unit tests for both (edge cases: 0 children, override, max travellers, invalid transition).
2. **`TourBookingCard` (rewrite, same look):**
   - Departure picker listing open future departures: date, "N seats left" (`Only N left` in amber when ≤ 5, "Sold out" disabled), price if overridden. Defaults to the earliest available.
   - Travellers stepper: adults 1–9, children 0–8, total ≤ 9; clamps to seats left; shows live price breakdown ("2 adults × {price} + 1 child × {price}" in the chosen currency) and **Total**.
   - Primary button **Book Now**. Logged-out → toast "Log in to book this trip" and navigate to `/login?next=/tours/<slug>/book?departure=<id>&adults=2&children=1`.
   - Secondary **Ask about this trip** (enquiry modal is built in M8 — for now render it only if the M8 component exists; otherwise leave it out).
   - If the trip has no open departures: replace the form with "No dates are open right now" + **Notify me / Ask about dates** (M8 hook) and hide Book Now.
   - Remove the fake "Check Availability" button (availability is shown live).
3. **Checkout page `/tours/[slug]/book`** (server component + client form). `requireUser()`. Reads `departure`, `adults`, `children` from search params (zod; invalid → redirect back to the trip with a toast). Layout: left = forms, right = sticky summary (trip image, title, date, travellers, price breakdown, total, "No payment is taken now").
   - **Contact:** name (prefilled from profile), email (prefilled, read-only), phone (required, India/Japan formats, normalised).
   - **Travellers:** one card per person: full name (as on passport), age, kind (auto), passport number (optional, hint "You can add this later"), nationality (default India).
   - **Currency:** a clearly visible "You will be charged in ₹ INR / ¥ JPY" selector (defaults to the visitor's display currency; switching recalculates the summary). It is **locked on submit** and stored on the booking.
   - Special requests (≤ 500 chars, counter).
   - Checkbox "I agree to the Terms and Cancellation policy" (required).
   - Button **Request booking**.
4. **Server action `createBooking`** (`src/server/actions/bookings.ts`): `assertUser()` → zod → inside `prisma.$transaction`:
   1. load trip (must be `PUBLISHED`) and departure (must be `OPEN`, future date, belongs to trip);
   2. recompute the total **on the server in the requested currency** (never trust a client price or total) and store `currency` on the booking;
   3. atomically take seats: `UPDATE departures SET seats_booked = seats_booked + $n WHERE id = $id AND status='OPEN' AND start_date > current_date AND seats_booked + $n <= seats_total` via `$executeRaw` — if 0 rows affected → fail with the "seats just sold out" message and return the fresh seats-left;
   4. create `Booking` (`PENDING`, `UNPAID`, price snapshot, unique `ref` with retry on collision) + `Traveller` rows;
   5. support an `idempotencyKey` (add `idempotency_key text unique` to `bookings` via a migration) so a double-click/retry returns the same booking.
   After commit: `revalidatePath` for the trip page, `/account/bookings`, `/admin/bookings`, `/admin`.
   Rate-limit: max 5 PENDING bookings per user per hour.
5. **Confirmation page `/bookings/[ref]`**: owner or admin only (else 404). Big success header "Booking request received", ref, status chip, summary, travellers, total, a 3-step tracker (Requested → Confirmed → Completed; or Cancelled), and a "What happens next" box ("Our team will confirm availability and share payment details within 24 hours"). Buttons: "View my bookings", "Download summary" (print stylesheet / `window.print()`), "Contact us".
6. On success redirect to `/bookings/[ref]` and toast "Booking request sent — ref GC-XXXXXX".

**Microcopy:** per the M1 Booking/Availability rows; also "Only {n} seats left", "Sold out", "{n} seats left on {date}", "You can book up to 9 travellers at once."

**Acceptance criteria:**
- Two browsers booking the last 2 seats at once → exactly one succeeds; the other gets the sold-out message; `seats_booked` never exceeds `seats_total` (add a test script or a documented SQL check).
- Changing the price or currency-amount in dev-tools/request payload has no effect on the stored total; a JPY booking stores JPY amounts, an INR booking INR amounts.
- Refreshing/double-clicking the submit creates one booking.
- A non-owner opening `/bookings/<someone else's ref>` gets 404.
- `npm test` passes.

**Manual test:** book as client (2 adults + 1 child) → confirmation → check `bookings`, `travellers`, `departures.seats_booked`; book again with more seats than left; log out and open the confirmation URL.

**Do not:** take payment; accept `totalAmount` from the client; decrement seats in a separate step from the booking insert.

---

### MODULE M7 — Client account: bookings, wishlist, profile, reviews

**Goal:** everything a client does after booking.

**Read first:** `AccountMenu.tsx`, `PackageCard.tsx` (heart button), `/bookings/[ref]` from M6.

**Do:**
1. Shared layout `src/app/account/layout.tsx` with a left tab list (Profile, My bookings, Wishlist) — `requireUser()`.
2. **`/account/bookings`**: tabs Upcoming / Completed / Cancelled, cards (trip image, title, date, travellers, total, status chip, payment chip), empty state "No bookings yet — explore India and Japan" with button. Each links to `/bookings/[ref]`.
3. **Cancel booking** (on the detail page): allowed for `PENDING`/`CONFIRMED` while the departure date is in the future. `ConfirmDialog` + required reason (select: Change of plans, Found a better price, Health, Other + text). Server action cancels in a transaction, **releases seats atomically** (`seats_booked - n`), stores `cancelledReason/At`. If payments were recorded, show "Our team will contact you about your refund."
4. **Wishlist:** `toggleWishlist(tripId)` action (optimistic UI via `useOptimistic`). Wire the heart in `PackageCard` and the trip hero. Logged-out click → toast "Log in to save trips" with a Login action link. `/account/wishlist` grid with remove button and empty state.
5. **Profile `/account`:** edit name, phone and **preferred currency** (INR/JPY — becomes the default display currency after login) (server action, updates `profiles`), read-only email, change password (current not needed with Supabase session; require new+confirm, min 8), sign out of this device. Avatar is the provider photo or initials (no upload).
6. **Reviews:** on a `COMPLETED` booking detail page show "Rate your trip": 1–5 star input, optional title, body (20–1000 chars). One review per booking (unique). Status `PENDING`; show "Awaiting approval". Approved reviews appear on the trip page (M5 already reads them).
7. All pages use skeletons (`loading.tsx`) and `EmptyState`.

**Acceptance criteria:**
- Cancel releases seats (verify `seats_booked` decreases) and the booking shows Cancelled in both client and admin views; cancelling twice is rejected.
- A client cannot review a booking that isn't theirs or isn't completed, and cannot review twice.
- Wishlist state survives refresh and shows the same heart everywhere.

**Do not:** let a client change a booking's status other than to `CANCELLED`; expose other users' data.

---

### MODULE M8 — Contact, enquiries, newsletter, Plan-your-trip

**Goal:** every "talk to us" surface actually stores a lead the admin can see.

**Read first:** `app/contact/page.tsx`, `components/contact/*`, `sections/ContactSection.tsx`, `sections/PackageSidebar.tsx`, `Footer.tsx`.

**Do:**
1. **Contact page:** add a "Send us a message" form section in the existing visual style (name, email, phone optional, topic from `HelpTopics`, message 10–2000 chars). Action `createEnquiry({source:"CONTACT"})`.
2. **Trip enquiry modal** (`AskAboutTripDialog`) used from the trip page and the "No dates open" state: prefilled name/email if logged in, trip attached (`tripId`). `source:"TRIP"`.
3. **`/plan-your-trip`** (real page, remove from under-construction): short custom-trip form — country (India/Japan/Both), approximate month, trip length, budget band (bands for the selected currency), travellers, interests (chips), message. `source:"PLAN"`. The navbar's gold "Plan Your Trip" button keeps pointing here.
4. **Newsletter** (`ContactSection`, footer): `subscribeNewsletter(email)` → unique email, friendly "You're already subscribed" case.
5. **Spam protection (all forms):** hidden honeypot field, min-time-to-submit (≥ 3 s), zod length limits, rate limit by IP hash + email (max 5 per hour, count rows in DB; store a salted hash of IP, not the IP).
6. After success: form resets, toast + an inline success panel with the reference number ("Ref ENQ-1042") so the user can quote it. Uses the M1 messages.
7. The `PackageSidebar` "Find Your Perfect Package" and other search forms were handled in M4 — make sure none still use `preventDefault()` only.

**Acceptance criteria:** each form creates exactly one row with the right `source`; spam attempts (filled honeypot, 6th submission in an hour) fail with a generic polite message; the inbox (M15) later shows these.

**Do not:** send emails (M22); expose any stored contact data publicly.

---

### MODULE M9 — Admin foundation

**Goal:** a real admin shell and a reusable kit so M10–M17 are quick and consistent.

**Read first:** `AdminShell.tsx`, `data/admin.ts` (`adminNav`), `BookingsTable.tsx`, `PackagesBrowser.tsx` (to reuse their look), `ExportButton.tsx`, `lib/admin/pagination.ts`.

**Do:**
1. **AdminShell clean-up:** show the real name/email/role ("Admin"); delete the hardcoded date-range button, fake badges "2"/"9" and "Super Admin". Bell = pending bookings + new enquiries counts (server-computed in `admin/layout.tsx`, passed as props; live in M18) with a dropdown listing the latest 5 and links. Mail icon → `/admin/enquiries` with new-enquiry count.
2. **Global admin search:** debounced input calling `adminSearch(q)` (assertAdmin) → grouped results (Bookings by ref/name/email, Trips by title, Users by email/name, Enquiries) in a dropdown; Enter/click navigates; "No results for “{q}”".
3. **Nav (`adminNav`)** becomes: Dashboard · Destinations · Trips · Bookings · Payments · Enquiries · Reviews · Users · Site content. Hotels/Transfers appear only when their flags are on. Active state works for nested routes (`/admin/trips/123` highlights Trips); count badges on Bookings (pending) and Enquiries (new).
4. **Kit** in `components/admin/kit/`: `PageHeader` (title, subtitle, actions), `FilterBar` (URL-driven filters: writes search params, "Clear"), `DataTable` (server-side pagination/sort via URL, row actions menu, empty state, loading skeleton, sticky header, mobile card fallback), `Pagination` (uses `pageList`), `StatusChip` (one component replacing the many `*StatusBadge`s where possible), `Field`/`TextInput`/`Textarea`/`Select`/`Toggle`/`TagInput`/`Repeater` (add/remove/reorder rows), `FormShell` with a **sticky save bar** ("Unsaved changes" / "All changes saved" + Save/Discard; warns on navigation via `beforeunload`), `ImageUploader` + `GalleryUploader` (drag-drop, preview, progress, remove, reorder).
5. **Image upload action** `uploadImage(formData)` (`assertAdmin`): JPG/PNG/WebP only, ≤ 5 MB, verify magic bytes (not just the extension), random filename under `site-media/<folder>/`, service-role upload, returns the public URL. `deleteImage(url)` removes it. Messages from M1.
6. **Audit log:** migration adds `audit_logs (id, actor_id, action, entity, entity_id, meta jsonb, created_at)`; `writeAudit()` helper used by **every** admin mutation from now on (who changed what).
7. Convert `ExportButton` to support a **server export** option (link to an authenticated route handler that streams CSV for the *whole filtered set*, not just the visible page).

**Acceptance criteria:** no fake numbers remain in the shell; search finds a seeded trip and a booking by ref; uploading a `.exe` renamed `.jpg` is rejected; the kit components are used by M10+ without copy-pasting.

**Do not:** build pages for M10+ here; leave the old `*View` components importing demo data (they are replaced module by module, not deleted all at once).

---

### MODULE M10 — Admin: Destinations (India, Japan)

**Goal:** admin manages the two country pages.

**Do:**
1. `/admin/destinations`: two cards (India, Japan) with image, trip counts (published/draft), active toggle, "Edit".
2. `/admin/destinations/[slug]` (or a drawer): name (locked), tagline, description, best time to visit, visa note, hero image, card image, sort order, active. Save → `updateCountry` (assertAdmin, zod, audit, `revalidatePath` for `/`, `/destinations`, `/destinations/[slug]`).
3. Deactivating a country shows a confirm: "This hides {country} and its {n} published trips from the site." Public pages must handle an inactive country (hidden from picker, `/destinations/[slug]` → 404).
4. There is **no** "Add country"/"Delete" button while `features.addCountries` is false (add that flag).

**Microcopy:** "Destination saved", "India is now hidden from the site", "India is now live".

**Acceptance criteria:** edit Japan's tagline → public `/destinations` shows it after refresh (and live in M18). Both countries cannot be deleted.

---

### MODULE M11 — Admin: Trips (full CRUD)

**Goal:** admin can create, edit, publish and retire trips without touching code. This is the biggest module — build it in three commits: (a) list + basics/pricing, (b) media/itinerary/inclusions/FAQs, (c) publish rules/duplicate/bulk/delete.

**Read first:** `admin/packages/page.tsx`, `PackagesBrowser.tsx`, `PackageCard.tsx`, `FeaturedPackage.tsx` (their layouts are the model for list/grid), `types/travel.ts` `TourDetail`, `prisma` `Trip`.

**Do:**
1. **List `/admin/trips`:** stat cards from DB (total, published, drafts, no-departures-open), table/grid with thumbnail, title, country, status chip, price (in both currencies), next departure + seats left, bookings count, featured star. Filters: country, status, q (title/route), sort. Bulk select → Publish / Unpublish / Archive with confirm. Buttons: **Add new trip** (replaces the disabled one), Export CSV (server export).
2. **Editor `/admin/trips/new` and `/admin/trips/[id]`** using `FormShell` with tabs/anchored sections:
   - **Basics:** title, slug (auto from title, editable, uniqueness checked on blur with "Slug available / already used"), country, route/cities (tag input → joined with " • "), short summary (≤ 160 chars, counter), about (multi-paragraph textarea), badge (None/Bestseller/Popular/New/Value Deal), featured toggle, themes (multi-select: Honeymoon, Family, Adventure, Culture, Beach, Luxury, Wildlife, Pilgrimage, Snow + custom), best months (chips).
   - **Pricing & duration:** nights (days auto = nights+1, editable), **a price block for each currency** — ₹ INR and ¥ JPY side by side: price per adult, price per child (prefill 75% of adult, editable), original price (shows live "17% OFF" preview, error if original < price). A button **"Fill ¥ from ₹ using the exchange rate"** (and the reverse) uses `SiteSetting fx` and rounds sensibly (JPY to nearest ¥100, INR to nearest ₹10); it only pre-fills, the admin can edit. Offer end date/time (optional).
   - **Media:** hero image (required to publish), gallery (reorderable, max 12), brochure PDF (optional, ≤ 10 MB).
   - **Highlights:** repeater of `{icon, label}` (icon from a fixed allow-list, preview).
   - **Itinerary builder:** days list (add/remove/reorder), each: title, description, overnight city, optional image; button "Create {days} day cards from duration".
   - **Inclusions / Exclusions:** tag-list repeaters with sensible suggestions.
   - **FAQs:** repeater.
   - **Departures:** a tab that is filled in by M12 (render a placeholder "Save the trip first" until then).
3. **Actions** (`src/server/actions/trips.ts`, all `assertAdmin` + zod + audit + revalidate): `createTrip` (starts `DRAFT`), `updateTrip`, `publishTrip`, `unpublishTrip`, `archiveTrip`, `duplicateTrip` (new slug `<slug>-copy`, status DRAFT, no departures), `deleteTrip` (only if it has **zero bookings**; otherwise the UI offers Archive), `bulkSetStatus`, `checkSlug`.
4. **Publish rules** (server-enforced, listed in the UI as a checklist before the button enables): title, slug, country, summary, about, hero image, a price > 0 in **both** INR and JPY, nights ≥ 1, ≥ 1 itinerary day, ≥ 1 inclusion. Warning (not blocker): no open departures.
5. **Revalidation:** after any change revalidate `/`, `/destinations`, `/destinations/[country]`, `/tours`, `/tours/[slug]` (old **and** new slug when the slug changes) and `/admin/trips`.
6. **Preview:** "Preview" button opens `/tours/[slug]?preview=1` in a new tab (works for drafts).
7. Replace the old `adminPackages` data + `FeaturedPackage` demo usage; delete dead demo components only once nothing imports them.

**Microcopy:** "Saving trip…", "Trip saved", "Trip published — it's live on the site", "Moved to drafts", "Trip duplicated as draft", "This trip has bookings, so it can't be deleted. Archive it instead.", "Slug is already used".

**Acceptance criteria:**
- Create a Japan trip, publish it, open `/destinations/japan` → it appears with correct price and image; unpublish → disappears.
- Editing the price updates the public page (and the booking card) after refresh; changing the slug keeps the old URL from returning stale content (old slug → 404).
- Cannot publish with missing required fields (button disabled + server rejects).
- Deleting a trip with bookings is impossible; archiving hides it publicly but admin bookings still show its title.
- Unsaved-changes warning works.

**Do not:** let two admins silently overwrite each other — include `updatedAt` in the form and reject stale saves ("This trip was changed by someone else. Reload to continue."); store images as base64.

---

### MODULE M12 — Admin: Departures & seat inventory

**Goal:** admin controls dates and seats per trip.

**Do:**
1. Departures tab in the trip editor: table (Date, Seats total, Booked, Left, Price override, Status, Actions). Past dates collapsed under "Past departures".
2. **Add date** form and **Bulk add**: start date, repeat (weekly on chosen weekdays / every N days / monthly same date), until date (max 12 months), seats, optional price override **per currency** (₹ and/or ¥). Preview "This will create 12 departures" before saving; skip duplicates; never create past dates.
3. Edit seats (cannot go below `seatsBooked` — message "Already {n} booked"), price overrides (₹/¥), Close/Open sales toggle.
4. Delete only when `seatsBooked = 0` and the departure has no bookings (else suggest Close sales).
5. Row link "View bookings" → `/admin/bookings?departure=<id>`. Chip "Low seats" when ≤ 3 left, "Sold out" when 0.
6. Actions: `createDeparture`, `bulkCreateDepartures`, `updateDeparture`, `setDepartureStatus`, `deleteDeparture` — assertAdmin, zod, audit, revalidate the trip page.
7. Changing a departure's price override does **not** change existing bookings (they keep the snapshot) — show that note.

**Acceptance criteria:** after bulk-adding, the trip page's date picker shows the new dates; closing a departure removes it from booking; reducing seats below booked is rejected; concurrency with M6 holds (seat counter stays consistent).

---

### MODULE M13 — Admin: Bookings

**Goal:** real bookings list, detail, status control, notes, phone bookings.

**Read first:** `admin/bookings/page.tsx`, `BookingsTable.tsx`, `RecentBookings.tsx`, `StatusBadge.tsx`, the M6 domain files.

**Do:**
1. **List `/admin/bookings`** from DB: stat cards (total, pending, confirmed, cancelled, confirmed value **shown separately in ₹ and ¥ — never summed**), a **currency column and filter**, `FilterBar` (status, payment status, country, trip, travel-date range, created range, `departure` id, q on ref/name/email/phone), sort, pagination (12/page). Replace demo data; keep the existing table look. **Export CSV** exports the whole filtered set via a server route.
2. **Detail `/admin/bookings/[id]`:** header (ref, status chip, payment chip), customer card (contact + profile link), trip & departure card (with link to trip), travellers table (incl. passport numbers), price breakdown + total, payments ledger (+ "Record payment" → M14), internal notes (add a note; listed newest first with author and time; stored in `booking_notes`, never visible to the client), activity timeline from `audit_logs`.
3. **Status actions** — buttons render only for allowed transitions (`allowedNext`): **Confirm**, **Mark completed** (only on/after travel date), **Cancel** (reason required; releases seats atomically; if money was received, prompts "Record a refund?" → M14). Each uses `ConfirmDialog` and the M1 messages ("Booking GC-… marked Confirmed").
4. **Move to another departure** (same trip): checks seats on the target, swaps seat counts atomically, recomputes price only if the admin ticks "Re-price" (default: keep snapshot), writes audit entry.
5. **New booking (phone/walk-in):** a form: find client by email (or **Create client account** via service-role `auth.admin.createUser({email_confirm:true})` with a random unseen password — they log in with *Forgot password*), choose trip → departure → travellers, optionally mark status Confirmed and record an initial payment. Reuses `createBooking` domain logic (same seat check, same pricing).
6. All actions `assertAdmin`, zod, audit, `revalidatePath` for `/admin`, `/admin/bookings`, the booking page, `/bookings/[ref]`, `/account/bookings`, and the trip page (seats).

**Acceptance criteria:**
- Confirming a booking makes the client see "Confirmed" on `/bookings/[ref]` (live after M18).
- Illegal transitions (e.g. Cancelled → Confirmed) are rejected server-side even if the UI is bypassed.
- Cancelling returns seats; moving departures keeps both counters correct; CSV matches the filters.
- Pagination, filters and search all work together and survive reload.

**Do not:** let admins edit `totalAmount` directly (use payments / re-price); delete bookings (cancel instead).

---
### MODULE M14 — Admin: Payments

**Goal:** record what customers pay (offline for now), keep each booking's payment status correct automatically, and show real money numbers.

**Read first:** `admin/payments/page.tsx`, `PaymentsView.tsx`, `PaymentSummaryCard.tsx`, `RecentRefundsCard.tsx`, `TopRefundReasonsCard.tsx`, `charts/DonutChart.tsx`, `MultiLineChart.tsx`.

**Do:**
1. **Ledger rules** (`src/server/domain/payments.ts`, unit-tested): `net = Σ PAYMENT − Σ REFUND`. `paymentStatus`: `net ≤ 0` and no payments → `UNPAID`; `net ≤ 0` and a refund exists → `REFUNDED`; `0 < net < total` → `PARTIAL`; `net ≥ total` → `PAID`. Recomputed **inside the same transaction** as every payment write.
2. **Record payment** (from the booking detail and from `/admin/payments` → "Record payment"): booking (search by ref), currency (fixed to the booking's, read-only), amount (default = balance due), method (Cash, UPI, Bank transfer, Card, Other), reference (UTR/receipt no.), date/time (default now, not in the future), note. Warn (don't block) if it exceeds the balance: "This is {amount} more than the balance due." Payments in a currency different from the booking's are rejected.
3. **Refund:** amount ≤ net paid, reason required (list + free text). Offered after a cancellation.
4. Payments are **immutable** (no edit/delete). Mistakes are corrected with an opposite entry + note. Every write is audited.
5. **Payments page:** stat cards from DB, **one set per currency** (collected this month, outstanding dues on confirmed bookings, refunds, count of unpaid confirmed bookings), table with filters (method, kind, date range, q on booking ref/customer/reference), pagination, **export**, method-split donut and monthly collected-vs-refunded line chart from SQL aggregates, recent refunds card.
6. **Client view:** on `/bookings/[ref]` show "Paid {amount} · Balance {amount}" in the booking's currency and the payment history (read-only), plus "How to pay" text from `SiteSetting 'payment_instructions'` (editable in M17: bank/UPI details for ₹ payments **and** an international bank-transfer block for ¥ payments — two separate texts).
7. **Receipt:** printable `/admin/payments/[id]/receipt` (company details from settings).

**Microcopy:** "Recording payment…", "Payment of {amount} recorded" (formatted with the booking's currency), "Booking {ref} is now fully paid", "Refund of {amount} recorded".

**Acceptance criteria:** record ₹10,000 of ₹30,000 → `PARTIAL`; add ₹20,000 → `PAID`; refund ₹30,000 → `REFUNDED` (repeat with a ¥ booking, e.g. ¥50,000 of ¥150,000); a ¥ payment on a ₹ booking is rejected; the booking chips update everywhere; concurrent writes never produce a wrong status (transaction + row lock on the booking).

**Do not:** let anyone set `paymentStatus` manually; store card numbers or any card data.

---

### MODULE M15 — Admin: Users, Enquiries, Reviews

**Read first:** `admin/users/page.tsx`, `UsersView.tsx`, `UserActivityPanel.tsx`, `admin/reviews/page.tsx`, `RecentReviewsTable.tsx`, `RecentEnquiriesTable.tsx`, `EnquiriesOverview.tsx`.

**Do:**
1. **Users `/admin/users`:** DB list from `profiles` (+ auth `last_sign_in_at` via service role) with booking count and total spend (per currency); filters role (Client/Admin), status (Active/Disabled), q; stat cards real; **drop the Agent/Manager roles** and the topRoles demo table (replace with "Clients vs Admins"). Detail drawer: profile, bookings, enquiries.
2. **Promote / demote:** `setUserRole` (assertAdmin). Rules: you cannot change **your own** role; the **last active admin cannot be demoted**; both enforced server-side; `ConfirmDialog` spells out the effect; audit logged.
3. **Disable / enable account:** sets `profiles.is_active` and bans/unbans the auth user through the service-role API; disabled users are logged out at their next request (guards check `isActive`). Cannot disable yourself.
4. **Enquiries `/admin/enquiries`** (new page): inbox list (New first) with filters (status, source Contact/Trip/Plan, q), detail panel showing message, linked trip/user, internal notes, status select (New → In progress → Resolved), "Reply by email" (`mailto:` with subject prefilled), "Open linked booking/user". A second tab **Newsletter** lists subscribers with export.
5. **Reviews `/admin/reviews`:** pending first; **Approve**, **Hide**, **Restore**; shows rating, text, trip, customer, linked booking; sentiment chip derived from rating (≥4 Positive, 3 Neutral, ≤2 Negative). Approving/hiding recomputes the trip's `ratingAvg/reviewCount` (DB trigger from M3 or an explicit transaction) and revalidates the trip, listing and home pages. Replace demo stats/charts with real aggregates; top-rated / most-reviewed tables from DB.

**Acceptance criteria:** the second-to-last admin can be demoted but the last one cannot; a disabled user cannot log in or act (even with an existing session); approving a review changes the public rating after refresh; a contact-form submission from M8 appears in Enquiries.

---

### MODULE M16 — Admin: Dashboard (real, live numbers)

**Read first:** `admin/page.tsx`, `StatCard.tsx`, `BookingRevenueChart.tsx`, `DonutChart.tsx`, `RankedTable.tsx`, `RecentBookings.tsx`, `EnquiriesOverview.tsx`.

**Do:**
1. **Date range** control (Last 7 days / 30 days / 90 days / This year / Custom) stored in `?range=`; the topbar's old fake range is gone. Timezone **Asia/Kolkata**.
2. **Currency view:** a ₹ / ¥ toggle on the dashboard (`?currency=`) — all money cards, charts and tables show one currency at a time (never mixed). Optionally show "≈ combined in ₹" using `SiteSetting fx`, clearly labelled approximate.
2. **Stat cards** with change vs the previous equal period: bookings, confirmed revenue (net payments), pending bookings (needs action), outstanding dues, new enquiries, average booking value. Sparklines from daily aggregates. Remove every hardcoded string like "16.8% more bookings this week" (compute it).
3. **Charts:** bookings & revenue over time (day/week buckets by range), bookings by status donut, **bookings by country (India vs Japan)**.
4. **Panels:** recent bookings (5, link to detail), "Needs attention" (pending > 24 h, departures in the next 14 days with unpaid balances, trips with no open departures, departures with ≤ 3 seats), enquiries overview from DB, top trips by bookings, recent admin activity (from `audit_logs`).
5. Use `$queryRaw` aggregates (`date_trunc` in `Asia/Kolkata`) in `src/server/queries/dashboard.ts`; no N+1; page loads with `Promise.all`; skeleton while loading.
6. Empty states for a brand-new database (zeros, friendly "No bookings yet" cards).

**Acceptance criteria:** creating a booking in another tab and refreshing changes the right cards; with an empty DB nothing crashes or shows `NaN`; range switching updates URL and numbers.

---

### MODULE M17 — Admin: Site content (the realtime CMS)

**Goal:** admin edits public copy/images/FAQs/offers/contact info without code, and the site reflects it live.

**Read first:** `data/site.ts` leftovers (`siteConfig`, `footerColumns`, `socialLinks`, `underConstructionPages`), `Hero.tsx`, `Footer.tsx`, `ContactSection.tsx`, `contact/*`, `FaqSection.tsx`.

**Do:** page `/admin/content` with tabs, each saved by its own action (`assertAdmin`, zod, audit, `revalidatePath("/", "layout")`):
1. **Homepage:** hero headline lines, script word ("Discover."), subtitle, hero image, trust-bar texts, optional stats (numbers + labels; **if empty the claims are hidden** — add a hint: "Only enter numbers that are true").
2. **Offers & deals:** CRUD for `Offer` (kind Offer/Deal), image, title, subtitle, linked trip picker (price comes from the trip) or, if unlinked, optional ₹ and ¥ prices, badge, start/end dates, active, drag-sort.
3. **FAQs:** CRUD + reorder + active toggle (used on Home and `/faq`).
3b. **Currency & exchange rate:** `fx.jpyPerInr` (shown with "last updated" date and a reminder if older than 30 days), default currency, toggle "show currency switcher". Changing the rate does **not** reprice existing trips or bookings — it only feeds the admin "auto-fill" button and the approximate dashboard total.
4. **Contact & company:** phone, WhatsApp, email, support email, address, working hours, social links (hide empty ones), shown in navbar tooltip/phone link, footer, contact page, trip sidebar "Need help" box. Replace every use of `siteConfig` and the hardcoded `+1 234 567 890`/`tel:` values with these.
5. **Announcement banner:** text, optional link, tone, active, optional expiry; shows above the header on all public pages, dismissible per visitor (localStorage in `try/catch`).
6. **Payment instructions:** text shown on booking pages (M14).
7. **Legal & info pages:** About, Terms, Privacy, Cancellation policy — a textarea with simple markdown, rendered on `/about`, `/terms`, `/privacy`, `/cancellation` through a **safe** renderer (`react-markdown`, no raw HTML). Remove these from `underConstructionPages`; add Cancellation link to the footer and the checkout checkbox.
8. Settings access is typed: `getSiteSettings()` returns a fully typed object with defaults so a missing key never crashes a page.

**Acceptance criteria:** change the phone number → navbar, footer, contact page and trip help box all show it after refresh (and live after M18); empty stats hide the "Trusted by…" strings; markdown `<script>` renders as text.

**Do not:** allow raw HTML injection anywhere; leave any hardcoded phone/email in components.

---

### MODULE M18 — Realtime layer

**Goal:** admin changes appear on open client pages without refresh; bookings and enquiries appear on admin screens the moment they happen; clients see status changes live.

**Read first:** Supabase Realtime *Postgres Changes* docs, `src/lib/supabase/client.ts`, `AuthProvider.tsx`, the M3 publication SQL.

**Do:**
1. `src/lib/realtime/useRealtime.ts`: `useRealtimeTable({ table, filter?, events, onEvent })` using one shared channel per table+filter, cleaned up on unmount; reconnect handling; exposes connection state. `src/components/realtime/LiveRefresh.tsx`: `<LiveRefresh tables={[{table:'trips', filter:'id=eq.<id>'}]} />` → debounced (400 ms) `router.refresh()`.
2. **Public:**
   - Trip page: subscribe to its `trips` row and its `departures` (`trip_id=eq.<id>`). Seats-left update **in place** (patch local state from the payload) and the rest refreshes. If the trip becomes unpublished/archived → banner "This trip is no longer available" and Book Now disables. If the price changes while the user is on the checkout page → toast "The price was updated" and totals recompute.
   - Listings (`/destinations/*`, `/tours`) and Home: subscribe to `trips`, `countries`, `offers`, `faqs`, `site_settings` → refresh.
3. **Client:** on `/bookings/[ref]` and `/account/bookings` subscribe to `bookings` for the signed-in user (`user_id=eq.<id>`) and `payments`; toast "Your booking {ref} is now {status}"; chips update.
4. **Admin:** in `AdminShell` subscribe to `bookings` INSERT/UPDATE, `enquiries` INSERT, `payments` INSERT, `reviews` INSERT → update badge counts, show toast "New booking {ref} just came in" with a **View** action, and refresh the visible list/dashboard (debounced). A small **Live** pill in the header shows Connecting / Live / Offline.
5. **Fallback:** if the channel is down, poll via `router.refresh()` every 30 s while the tab is visible; clear the poll on reconnect.
6. **Security check (mandatory):** confirm that an anonymous or non-owner client receives **no** events for bookings/payments/enquiries (RLS), and that no column visible through Realtime contains internal data (internal notes are in `booking_notes`, admin-only).
7. Debounce/ignore events caused by the current admin's own action to avoid double toasts.

**Acceptance criteria (test with two browsers):**
- Admin edits a trip price → the open trip page updates within ~2 s.
- Admin confirms a booking → the client's open page flips to Confirmed with a toast.
- A client books → the admin sees the toast, bell badge and table row without refreshing.
- Another client's booking events never reach a different client.

**Do not:** subscribe in server components; leave channels open after navigation (check with a leak test: navigate 10 times, channels stay ≤ expected).

---

### MODULE M19 — Breakage sweep

**Goal:** remove everything that looks broken. Work through this checklist and tick each item in `docs/PROGRESS.md`.

1. **Dead buttons/inputs:** `grep -rn "preventDefault()" src` and `grep -rn "disabled$" src`; every remaining form submits to a real action; every `disabled title="Coming soon"` is either wired or removed.
2. **Stub pages:** remove links to `/blog`, `/visas`, `/careers`, `/sitemap` from nav/footer (or build real pages) and delete them from `underConstructionPages`; delete `UnderConstruction`'s joke copy from public routes that now exist. Keep a friendly 404. Real pages exist for `/about`, `/terms`, `/privacy`, `/faq`, `/cancellation`, `/contact`.
3. **Links:** replace internal `<a href>` with `<Link>`; every footer/nav/CTA link resolves (write a script `scripts/check-links.mjs` that crawls the built sitemap and fails on non-200).
4. **Leftover demo data:** delete `src/data/admin.ts` (demo), unused `src/data/site.ts` exports, unused components under `components/admin/*View.tsx`, and unused types. `grep -rn "@/data/admin"` must return nothing.
5. **SEO:** `app/sitemap.ts` (static pages + published trips + countries), `app/robots.ts` (disallow `/admin`, `/account`, `/bookings`, `/api`), unique `<title>`/description per page, Open Graph tags, `noindex` on private pages.
6. **A11y:** every input has a label, buttons have names, focus rings visible, colour contrast ≥ AA for text on images (use overlays), keyboard-only booking works end to end, `aria-live` on async results.
7. **Responsive:** test 360 / 768 / 1280 px for: home, country page, trip detail, checkout, account, every admin page. No horizontal scroll, tap targets ≥ 40 px.
8. **Performance:** `next/image` with `sizes`, hero `priority`, no CLS on cards, admin tables paginated, no request waterfalls (`Promise.all`), `loading.tsx` on all data routes.
9. **Console:** zero errors/warnings on all pages (hydration warnings from date formatting → use `formatDate` with a fixed timezone/locale).
10. **Content hygiene:** no placeholder claims remain hardcoded ("10,000+ travelers", "10,00,000+", fake phone, "Switzerland"); copy says India/Japan only.
11. **Security re-check:** every server action calls `assertUser/assertAdmin` first (write a script that greps `"use server"` files and fails on any exported function missing a guard call).

**Acceptance criteria:** the checklist in `PROGRESS.md` is fully ticked; the link-checker, guard-checker and `npm test` all pass in CI (add `.github/workflows/ci.yml` running lint, typecheck, test, build).

---

### MODULE M20 — QA, documentation, deployment

**Do:**
1. **Test matrix** — write `docs/TEST_MATRIX.md` and execute it, recording pass/fail:
   - *Client:* signup → confirm → login → India → trip → book → confirmation → cancel; same for Japan; wishlist; review after completed; forgot password; contact/enquiry; filters; mobile.
   - *Admin:* create trip → add departures → publish → appears on site → client books → admin sees live → confirm → record partial + full payment → complete → client reviews → admin approves → rating shows.
   - *Security:* role escalation attempt, direct URL access to `/admin` as client, another user's `/bookings/<ref>`, oversized/incorrect image upload, replaying a server action as anon, open-redirect `next`, price tampering, double submit, oversell race.
   - *Realtime:* the four scenarios in M18.
   - *Currency:* switch ₹↔¥ on every page type; book one trip in ₹ and one in ¥; record payments in each; confirm dashboards never mix currencies; tamper with currency/amount in the request; trip missing a price cannot publish.
   - *Edge:* last seat, sold-out, trip unpublished mid-checkout, past departure, 0 trips in a country, empty database.
2. **Automated smoke tests** (Playwright, optional but preferred): home → country → trip → login → book; admin login → trips list. Run in CI against a seeded test database.
3. **Docs:** rewrite `README.md` (setup, env table, scripts, folders, flow diagram), `docs/ADMIN_GUIDE.md` (non-technical, with the 8 common tasks: add a trip, add dates, publish, confirm a booking, record a payment, cancel/refund, approve a review, edit homepage), `docs/RUNBOOK.md` (promote first admin SQL, backups, resetting demo data, rotating keys).
4. **Deployment (Vercel + Supabase):** env table (see Appendix A), Supabase Auth → URL configuration (Site URL + redirect URLs `…/auth/callback` for localhost, preview and production), Google OAuth redirect, `DATABASE_URL` using the pooler (`?pgbouncer=true`) and `DIRECT_URL` for migrations (add `directUrl` to the Prisma datasource), run migrations, seed first admin, seed content, smoke-test production. Confirm the service-role key never appears in the client bundle (`grep -r "SERVICE_ROLE" .next/static` must be empty).
5. Security headers in `next.config.ts` (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`/`frame-ancestors`, a conservative CSP that still allows Supabase, Google avatars and Next images).
6. Final sign-off checklist in `docs/PROGRESS.md` with a "Known limitations" section (honest list).

---

### MODULE M21 — *(Optional)* Online payments with Razorpay

**Goal:** let a client pay a confirmed **INR** booking (full or deposit) online, recorded automatically in the same ledger as M14. Razorpay is used for ₹ only; JPY bookings keep the manual bank-transfer flow (a yen-capable gateway such as Stripe would be a separate module).

**Do:** env `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` (server only; test keys first). Route `POST /api/payments/razorpay/order` (`assertUser`, booking must be the caller's and `CONFIRMED`; **amount computed server-side** from the balance or the configured deposit %) → Razorpay order. Client uses Razorpay Checkout; **never** trust the browser callback — the source of truth is the **webhook** `POST /api/webhooks/razorpay` (verify the HMAC signature on the raw body, idempotent on `payment_id`, writes a `Payment` row with method Card/UPI and the gateway reference, recomputes status in the M14 transaction). "Pay now" button + balance on `/bookings/[ref]`; admin refunds call the Razorpay refund API then record the refund. Settings: deposit % and on/off in M17.

**Acceptance:** replayed webhooks do nothing; tampered signature → 400; paying twice is blocked once balance is 0.

---

### MODULE M22 — *(Optional)* Email notifications

**Do:** Resend (or SMTP) with an `email_outbox` table (`to, template, payload, status, attempts, lastError`) so failures can be retried; send from `after()` so the request isn't slowed. Templates (plain, branded): booking received, booking confirmed, booking cancelled, payment recorded, enquiry received (to admin), review approved. Admin toggle per template in M17; "Resend" button on failed rows in a small `/admin/content` outbox tab. Never include passport data in emails.

---

### MODULE M23 — *(Phase 2)* Hotels, Transfers, Experiences

Out of scope for launch. When you are ready: flip the flags, create real models (`Hotel`, `TransferRoute`, `Experience`), replace the demo `HotelsView`/`TransfersView`/`experiences` data using the same patterns (queries → actions → admin CRUD → realtime), and link them as add-ons in the booking flow. Write a fresh prompt for it with the same template once M20 is signed off.

---

### MODULE M24 — *(Optional)* Japanese-language UI

**Goal:** the site (and trip content) readable in English and Japanese. Not needed for ¥ pricing; do it only if you want Japanese visitors to read Japanese.

**Do:** read `node_modules/next/dist/docs/01-app` on internationalization and choose a routing strategy compatible with Next 16 (`/ja/...` prefix recommended, `proxy.ts` for locale detection; keep `gc_currency` independent of locale). Move all UI strings to message files (`en.json`, `ja.json`) — use the M1 `messages.ts` catalog as the first file to translate. Add `titleJa`, `summaryJa`, `aboutJa`, `itineraryJa`, `faqsJa` (or a `TripTranslation` table) so admins can write Japanese trip content in M11's editor with an EN/JA tab; fall back to English when a translation is missing and show a small "English only" note. Translate emails (M22) and legal pages (M17). Provide `hreflang` tags and a language switcher beside the currency switcher. Have the Japanese copy reviewed by a native speaker before launch.

**Acceptance:** `/ja` renders fully translated pages, switching language keeps the current page and currency, missing translations fall back gracefully.

---

## Appendix A — Environment variables

| Variable | Where | Needed from |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | browser + server | M0 |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `…_ANON_KEY`) | browser + server | M0 |
| `NEXT_PUBLIC_SITE_URL` (e.g. `http://localhost:3000`) | browser + server | M0 |
| `DATABASE_URL` (pooler, `?pgbouncer=true`) | server | M0 |
| `DIRECT_URL` (direct connection, migrations only) | server | M20 |
| `SUPABASE_SERVICE_ROLE_KEY` | **server only** | M0 |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_ADMIN_NAME` | local only | existing |
| `RAZORPAY_*` | server only | M21 |
| `RESEND_API_KEY`, `EMAIL_FROM` | server only | M22 |

## Appendix B — Follow-up prompts to paste when needed

**Self-review (after any module):**
> Review your own work on MODULE M<n> as a skeptical senior reviewer. Re-read the module's Acceptance criteria and Do-not list. For each criterion, state PASS/FAIL with the file and line that proves it. Then list any server action missing `assertUser/assertAdmin`, any place the client can influence a price/status/role, any missing loading/success/error feedback, and any file still importing removed demo data. Fix everything you find, then re-run lint, typecheck, tests and build.

**Bug fix:**
> Bug: <what I did> → <what happened> → <what I expected>. Reproduce it first by reading the code path (page → component → action → query). Explain the root cause in two sentences, fix it at the root (not with a workaround), add or update a test if the logic is pure, and tell me which acceptance criteria this touches.

**Security pass (run after M6, M13, M18 and before launch):**
> Do a security review of the whole repo: RLS policies vs every table and every Realtime-published table, every server action and route handler (auth, authorization, input validation, rate limiting), file uploads, redirects, secrets in client bundles, and data returned to the browser. Output a table (issue, severity, file, fix). Fix all high/medium issues.

**Build won't pass:**
> Run `npm run lint`, `npx tsc --noEmit` and `npm run build`. Fix the errors in the order they appear, root causes only. If a failure is caused by the sandbox (no network for fonts/Prisma engines), say so explicitly instead of working around it.

**Context reset (new session, same module):**
> Read docs/BUILD_PROMPTS.md sections 3 and 4, docs/PROGRESS.md, and MODULE M<n>. Check `git status`/`git log` to see what is already done for this module, list what's left against the acceptance criteria, then continue — don't redo finished work.