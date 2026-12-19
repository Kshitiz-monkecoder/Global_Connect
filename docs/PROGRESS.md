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
