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
