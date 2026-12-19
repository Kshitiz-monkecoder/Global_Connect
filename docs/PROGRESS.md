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
