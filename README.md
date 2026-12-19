# Global Connect — Tour & Travel Website

Production-ready homepage for **Global Connect**, built with Next.js 16 (App
Router), TypeScript, and Tailwind CSS v4, implemented from the provided
hero/homepage design screenshots.

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000. Requires internet access on first `dev`/`build`
run so `next/font` can fetch **Plus Jakarta Sans**, **Dancing Script**, and
**Poppins** from Google Fonts (they're then cached locally by Next.js).

```bash
npm run build
npm start
```

## Stack

- **Next.js 16** (App Router, Turbopack)
- **TypeScript** (strict)
- **Tailwind CSS v4** (token-based theme in `src/app/globals.css`)
- **lucide-react** for iconography
- **ESLint** (`eslint-config-next`)
- **Supabase Auth** for email/password + Google sign-in

## Authentication (Supabase)

Login and signup use [Supabase Auth](https://supabase.com/docs/guides/auth).
The pages offer two options: email + password, or "continue with Google".

1. Copy `.env.example` to `.env.local` and fill in the two values from your
   Supabase project (Project Settings → API):

   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```

2. In the Supabase dashboard, **Authentication → Providers**, enable **Google**
   (paste a Google Cloud OAuth client ID/secret) and set the callback URL
   `http://localhost:3000/auth/callback` in **Authentication → URL
   Configuration** (add your production URL there too).

3. Email/password sign-up is enabled by default. Supabase emails a confirmation
   link; the app routes OAuth and confirmation redirects through
   `src/app/auth/callback/route.ts`.

Without these env values the auth forms still render but report a friendly
"missing config" error when submitted.

## Profiles & roles

Each user's display data (name, avatar, provider) and their role live in a
`profiles` table keyed to `auth.users`. Run `supabase/schema.sql` once in the
Supabase **SQL Editor** — it creates the table, the `user_role` enum
(`user` | `admin`), row-level security, and a trigger that fills the profile
automatically on every signup (Google or email/password).

Promote an admin — the Supabase dashboard has no role field, so run this in
the SQL editor:

```sql
insert into public.profiles (id, email, role)
select id, email, 'admin' from auth.users where email = 'you@example.com'
on conflict (id) do update set role = 'admin';
```

Or seed a fresh admin (password hashed by Supabase Auth via the Admin API):

```bash
# .env.local: SUPABASE_SERVICE_ROLE_KEY, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD
npm run db:seed
```

The seed creates the account if it doesn't exist and promotes it either way;
the password is never stored in plaintext or written to `profiles`.

The navbar shows the signed-in user's avatar (from their Google photo) and role,
plus a Sign out action; signed-out visitors see the Log In button.

Admins (`role = 'admin'`) get an **`/admin` dashboard**. The account menu shows
an "Admin dashboard" link for them, and `/admin` is gated in
`src/app/admin/layout.tsx` — non-admins are redirected to the homepage.

## Database (Prisma)

Typed server-side queries go through [Prisma](https://www.prisma.io/) against the
same Supabase Postgres database:

1. Add the connection string to `.env.local` — dashboard → Project Settings →
   Database → **Connection string → URI** (pooler), with `?pgbouncer=true`:

   ```bash
   DATABASE_URL="postgresql://postgres.<ref>:<password>@<region>.pooler.supabase.com:6543/postgres?pgbouncer=true"
   ```

2. Generate the client after any schema change:

   ```bash
   npm run db:generate
   ```

`prisma/schema.prisma` **mirrors** the tables created by `supabase/schema.sql`
(which you paste into the SQL editor — it also holds the RLS policies and the
`auth.users` trigger that Prisma can't express). Keep the two in sync.

Use `getPrisma()` from `src/lib/prisma.ts` in Server Components and Route
Handlers. The browser still talks to Supabase Auth directly (RLS-protected);
Prisma is server-only.

## Project structure

```
src/
  app/
    layout.tsx        Root layout, fonts, metadata
    page.tsx           Homepage — composes all sections
    globals.css         Design tokens (colors, fonts) + Tailwind import
    auth/callback/      Supabase OAuth + email-confirm redirect handler
    admin/              Role-gated admin area: dashboard, bookings, packages,
                         hotels, transfers, payments, users
  components/
    layout/            Header, Footer, Container
    navigation/        Navbar, MobileMenu, AccountMenu (client component)
    ui/                 Button, SectionTitle — small reusable primitives
    auth/              AuthProvider, AuthLayout, forms, SocialAuth
    admin/             AdminShell, StatCard, BookingsTable, SVG charts, lists
    travel/             Domain components: SearchBox, CategoryPill,
                         DestinationCard, DealCard, OfferCard
    sections/           Page sections: Hero, TrustBar, PopularDestinations,
                         TravelOffers, ContactSection
  data/
    site.ts             ALL homepage content lives here (nav links, trust
                         points, categories, destinations, deal, offers,
                         footer columns, socials, payment methods)
  types/
    travel.ts            Shared TypeScript types for the data above
  lib/
    icons.tsx            Name → icon component lookup (lucide-react +
                          hand-built social icons, since lucide dropped
                          branded glyphs)
    supabase/            Browser + server Supabase clients
  proxy.ts               Next.js 16 proxy — refreshes the Supabase session
public/
  images/
    hero-boat.jpg              Real hero background photo (provided asset)
    placeholders/*.svg         Demo destination/offer images — swap freely
```

## Design tokens

Defined as CSS variables in `globals.css` and exposed to Tailwind via
`@theme inline`, so they're usable as `bg-brand-dark`, `text-brand-gold`,
etc. anywhere in the app:

| Token | Value | Use |
|---|---|---|
| `--color-brand-dark` | `#123322` | Header/footer bg, primary text on light |
| `--color-brand-gold` | `#e8a63c` | Primary accent, CTAs |
| `--color-cream` | `#f8f6f1` | Section backgrounds |
| `--color-ink` | `#16241c` | Headings |
| `--color-body` | `#5c685f` | Body copy |

Fonts: **Plus Jakarta Sans** (`font-display`, headings),
**Dancing Script** (`font-script`, the "Discover." accent word),
**Poppins** (`font-sans`, body copy/nav/buttons).

## Replacing demo content

- **Text/data**: edit `src/data/site.ts` — every piece of copy on the page
  (nav links, trust points, destinations, prices, footer links) is defined
  there as typed data, not hardcoded in JSX.
- **Images**: destination/offer thumbnails currently point at generated SVG
  placeholders in `public/images/placeholders/`. Drop real photos into
  `public/images/` and update the `image` field for each entry in
  `src/data/site.ts` — no component code needs to change.
- **Hero photo**: `public/images/hero-boat.jpg` — replace the file (keep the
  same filename, or update the `src` in `src/components/sections/Hero.tsx`).

## What's implemented (homepage)

- Transparent header over full-bleed hero image + booking search bar
  (destination / check-in / check-out / travelers)
- Trust badges bar (4 items)
- "Explore by theme" horizontal scroll of category pills
- Popular destinations grid + sticky featured-deal promo card
- Travel offers grid
- "Get in touch" contact section with newsletter signup
- Footer with link columns, payment method badges, social links, bottom bar
- Fully responsive (mobile nav drawer, stacked grids, fluid typography)
  from ~375px up through desktop

## Notes / assumptions

- Where exact copy wasn't legible in the low-res full-page screenshot,
  reasonable demo copy was written (clearly isolated in `data/site.ts` for
  easy editing).
- Payment marks in the footer ("We Accept") are rendered as plain text
  badges rather than real card-network logos, to avoid using trademarked
  assets without permission — swap in real SVG logos if you have licensed
  ones.
- The next page/screenshot you provide should be added as new files that
  reuse this same component system (extend `Button` / `SectionTitle` /
  etc. via props rather than duplicating) — don't rebuild the project.
