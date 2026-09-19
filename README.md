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

## Project structure

```
src/
  app/
    layout.tsx        Root layout, fonts, metadata
    page.tsx           Homepage — composes all sections
    globals.css         Design tokens (colors, fonts) + Tailwind import
  components/
    layout/            Header, Footer, Container
    navigation/        Navbar, MobileMenu (client component)
    ui/                 Button, SectionTitle — small reusable primitives
    travel/             Domain components: SearchBox, CategoryPill,
                         DestinationCard, DealCard, OfferCard, PromoBanner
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
- Travel offers grid + flight promo banner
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
