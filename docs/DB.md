# Database guide (Global Connect)

Supabase Postgres is the database; `prisma/schema.prisma` mirrors it for typed
server-side queries. Supabase is the source of truth for RLS policies, triggers
and Realtime.

## Setup steps (exact order)

1. **Run the migration SQL** in the Supabase dashboard → SQL Editor:
   - `supabase/migrations/20261219000000_auth_hardening.sql`
   - `supabase/migrations/20261219000001_core_schema.sql`
   (If you never ran the original baseline, run `supabase/schema.sql` first; it
   is the profiles/auth baseline and already includes the auth-hardening
   columns and column-level update grants.)
2. **Generate the Prisma client:** `npx prisma generate`
3. **Seed the first admin account:** `npm run db:seed`
   (needs `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_ADMIN_NAME` in `.env.local`)
4. **Seed India + Japan content:** `npm run db:seed:content`

> `npm run db:seed:content` is idempotent: content is upserted by slug/fixed id,
> departures are inserted only if the trip/date pair does not exist, and site
> settings are upserted by key.

## Entity summary (ER)

```
Country 1───* Trip 1───* TripPrice (unique: trip_id + currency INR|JPY)
                 ├───* Departure (unique: trip_id + start_date; seats_booked <= seats_total)
                 │        └───* Booking (RESTRICT from Trip and Departure)
                 │                 ├───* Traveller
                 │                 ├───* Payment
                 │                 ├───* BookingNote (admin only)
                 │                 └───1 Review (unique booking_id)
                 ├───* Review (rating 1–5; approved reviews roll into rating_avg/review_count)
                 ├───* Enquiry (optional trip/user)
                 ├───* WishlistItem (composite PK user_id + trip_id)
                 └───* Offer (optional linked trip; otherwise price_inr/price_jpy)

Profile 1───* Booking
Profile 1───* BookingNote / Payment (recorded_by) / AuditLog (actor)
Profile 1───* Review / Enquiry / WishlistItem
Profile 1───? SiteSetting (updated_by)

Standalone content: Faq, NewsletterSubscriber (email unique), SiteSetting (key PK JSONB)
```

Tables: `countries`, `trips`, `trip_prices`, `departures`, `bookings`,
`booking_notes`, `audit_logs`, `travellers`, `payments`, `reviews`,
`enquiries`, `wishlist_items`, `faqs`, `offers`, `site_settings`,
`newsletter_subscribers` (plus the existing `profiles`).

Enums: `user_role`, `currency` (`INR|JPY`), `trip_status`, `departure_status`,
`booking_status`, `payment_status`, `traveller_kind`, `payment_kind`,
`payment_method`, `review_status`, `enquiry_source`, `enquiry_status`,
`offer_kind`.

Money is always a whole-unit `Int` paired with its `currency` (or explicit
`price_inr` / `price_jpy` on `offers`). No floats and no string prices.

## State machines

### Booking.status
```
PENDING ──► CONFIRMED ──► COMPLETED
PENDING ──► CANCELLED
CONFIRMED ─► CANCELLED
```
No other transitions. `COMPLETED` is allowed only on/after the departure date.

### Booking.paymentStatus (derived from `payments`, never typed by hand)
- `UNPAID`: no payments (net ≤ 0, no payment rows)
- `PARTIAL`: `0 < net < total`
- `PAID`: `net ≥ total`
- `REFUNDED`: `net ≤ 0` and at least one refund exists
`net = Σ PAYMENT − Σ REFUND` in the booking's currency. The DB trigger
`enforce_payment_booking_currency` rejects a payment whose currency does not
match its booking.

### Trip.status
```
DRAFT ──► PUBLISHED ──► ARCHIVED
DRAFT ◄── PUBLISHED ◄── ARCHIVED
```
Only `PUBLISHED` trips are visible to `anon` / `authenticated` (RLS) and are
eligible for public pages. A trip needs prices in **both** INR and JPY to be
published.

### Seats
A booking holds seats while `PENDING` or `CONFIRMED`; cancelling releases them.
`departures_seats_check` enforces `0 <= seats_booked <= seats_total`; the
booking action must take seats atomically (`UPDATE ... WHERE seats_booked + n
<= seats_total`).

### Enquiry.status
`NEW ──► IN_PROGRESS ──► RESOLVED`

### Review.status
`PENDING ──► APPROVED | HIDDEN` (restorable back to `APPROVED` / `HIDDEN`).
A DB trigger calls `recompute_trip_rating(trip_id)` on review inserts, updates
and deletes; only `APPROVED` reviews count towards `trips.rating_avg` and
`trips.review_count`.

## RLS summary

RLS is enabled on every table. Web roles (`anon`, `authenticated`) have
**read-only** access — there are no insert/update/delete policies anywhere in
the core migration; all writes go through server actions using Prisma.

| Scope | Tables / rules |
|---|---|
| Public `select` | `countries` (`is_active`), `trips` (`status = 'PUBLISHED'`), `departures` (`status = 'OPEN'` + published trip), `reviews` (`status = 'APPROVED'`), `faqs` (`is_active`), `offers` (`is_active`), all `site_settings` |
| Owner `select` | own `bookings`, `travellers` and `payments` via own booking, own `wishlist_items` |
| Admin `select` | every table via `public.is_admin()` |
| No owner policy | `booking_notes`, `audit_logs`, `enquiries`, `newsletter_subscribers` (admin only) |
| Deny by default | `trip_prices` has no public/owner policy (server-side Prisma reads only) |

Quick manual test in the SQL editor:

```sql
set role anon;
select * from public.bookings;      -- 0 rows / denied
select * from public.trips;         -- published trips only (drafts hidden)
reset role;
```

## Realtime & storage

- Realtime publication `supabase_realtime` includes: `countries`, `trips`,
  `departures`, `bookings`, `payments`, `enquiries`, `reviews`, `faqs`,
  `offers`, `site_settings`, `booking_notes` (guarded so re-running is safe).
- Storage bucket `site-media` is public-read. There are **no** client write
  policies; uploads use the service-role key from the server.

## Seed data notes

- All seeded trips are `PUBLISHED` with **placeholder prices** in both ₹ and ¥
  (`jpyPerInr = 1.75` in `site_settings.fx`) and **zero reviews/ratings**.
- Seed images point at temporary demo assets in `public/tours` and
  `public/images/hero-boat.jpg`; real photography must be uploaded later.
- `site_settings` keys seeded: `fx`, `contact`, `hero`, `announcement` (null),
  `stats` (empty `{}` — owner fills true numbers), `social`.
