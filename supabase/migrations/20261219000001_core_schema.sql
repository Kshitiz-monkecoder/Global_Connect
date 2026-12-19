-- Global Connect — M3 core schema
-- Creates the full relational model, RLS policies, triggers, Realtime
-- publication and the public `site-media` storage bucket.
-- Safe to run more than once.

-- 1. Enums -------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_type where typname = 'currency') then
    create type public.currency as enum ('INR', 'JPY');
  end if;
  if not exists (select 1 from pg_type where typname = 'trip_status') then
    create type public.trip_status as enum ('DRAFT', 'PUBLISHED', 'ARCHIVED');
  end if;
  if not exists (select 1 from pg_type where typname = 'departure_status') then
    create type public.departure_status as enum ('OPEN', 'CLOSED');
  end if;
  if not exists (select 1 from pg_type where typname = 'booking_status') then
    create type public.booking_status as enum ('PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED');
  end if;
  if not exists (select 1 from pg_type where typname = 'payment_status') then
    create type public.payment_status as enum ('UNPAID', 'PARTIAL', 'PAID', 'REFUNDED');
  end if;
  if not exists (select 1 from pg_type where typname = 'traveller_kind') then
    create type public.traveller_kind as enum ('ADULT', 'CHILD');
  end if;
  if not exists (select 1 from pg_type where typname = 'payment_kind') then
    create type public.payment_kind as enum ('PAYMENT', 'REFUND');
  end if;
  if not exists (select 1 from pg_type where typname = 'payment_method') then
    create type public.payment_method as enum ('CASH', 'UPI', 'BANK_TRANSFER', 'CARD', 'OTHER');
  end if;
  if not exists (select 1 from pg_type where typname = 'review_status') then
    create type public.review_status as enum ('PENDING', 'APPROVED', 'HIDDEN');
  end if;
  if not exists (select 1 from pg_type where typname = 'enquiry_source') then
    create type public.enquiry_source as enum ('CONTACT', 'TRIP', 'PLAN');
  end if;
  if not exists (select 1 from pg_type where typname = 'enquiry_status') then
    create type public.enquiry_status as enum ('NEW', 'IN_PROGRESS', 'RESOLVED');
  end if;
  if not exists (select 1 from pg_type where typname = 'offer_kind') then
    create type public.offer_kind as enum ('OFFER', 'DEAL');
  end if;
end $$;

alter table public.profiles
  add column if not exists preferred_currency public.currency;

-- 2. Tables ------------------------------------------------------------------
create table if not exists public.countries (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  name        text not null,
  code        text not null,
  tagline     text not null,
  description text not null,
  hero_image  text not null,
  card_image  text not null,
  best_time   text not null,
  visa_note   text not null,
  is_active   boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz(6) not null default now(),
  updated_at  timestamptz(6) not null default now()
);

create table if not exists public.trips (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique,
  country_id   uuid not null references public.countries (id) on delete restrict,
  title        text not null,
  route        text not null,
  summary      text not null,
  about        text not null,
  hero_image   text not null,
  gallery      text[] not null default '{}',
  nights       integer not null,
  days         integer not null,
  badge        text,
  themes       text[] not null default '{}',
  best_months  text[] not null default '{}',
  highlights   jsonb not null default '[]'::jsonb,
  inclusions   text[] not null default '{}',
  exclusions   text[] not null default '{}',
  itinerary    jsonb not null default '[]'::jsonb,
  faqs         jsonb not null default '[]'::jsonb,
  brochure_url text,
  offer_ends_at timestamptz(6),
  status       public.trip_status not null default 'DRAFT',
  featured     boolean not null default false,
  sort_order   integer not null default 0,
  rating_avg   double precision not null default 0,
  review_count integer not null default 0,
  published_at timestamptz(6),
  created_at   timestamptz(6) not null default now(),
  updated_at   timestamptz(6) not null default now()
);

create table if not exists public.trip_prices (
  id         uuid primary key default gen_random_uuid(),
  trip_id    uuid not null references public.trips (id) on delete cascade,
  currency   public.currency not null,
  adult      integer not null,
  child      integer not null,
  original   integer,
  created_at timestamptz(6) not null default now(),
  updated_at timestamptz(6) not null default now(),
  unique (trip_id, currency)
);

create table if not exists public.departures (
  id              uuid primary key default gen_random_uuid(),
  trip_id         uuid not null references public.trips (id) on delete cascade,
  start_date      date not null,
  seats_total     integer not null,
  seats_booked    integer not null default 0,
  price_overrides jsonb,
  status          public.departure_status not null default 'OPEN',
  created_at      timestamptz(6) not null default now(),
  updated_at      timestamptz(6) not null default now(),
  unique (trip_id, start_date),
  constraint departures_seats_check
    check (seats_booked >= 0 and seats_booked <= seats_total)
);

create table if not exists public.bookings (
  id               uuid primary key default gen_random_uuid(),
  ref              text not null unique,
  user_id          uuid not null references public.profiles (id) on delete restrict,
  trip_id          uuid not null references public.trips (id) on delete restrict,
  departure_id     uuid not null references public.departures (id) on delete restrict,
  adults           integer not null,
  children         integer not null default 0,
  currency         public.currency not null,
  price_per_adult  integer not null,
  price_per_child  integer not null,
  total_amount     integer not null,
  status           public.booking_status not null default 'PENDING',
  payment_status   public.payment_status not null default 'UNPAID',
  contact_name     text not null,
  contact_email    text not null,
  contact_phone    text not null,
  special_requests text,
  cancelled_reason text,
  cancelled_at     timestamptz(6),
  created_at       timestamptz(6) not null default now(),
  updated_at       timestamptz(6) not null default now()
);

create table if not exists public.booking_notes (
  id         uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  author_id  uuid not null references public.profiles (id) on delete restrict,
  body       text not null,
  created_at timestamptz(6) not null default now()
);

create table if not exists public.audit_logs (
  id         uuid primary key default gen_random_uuid(),
  actor_id   uuid not null references public.profiles (id) on delete restrict,
  action     text not null,
  entity     text not null,
  entity_id  text not null,
  meta       jsonb not null default '{}'::jsonb,
  created_at timestamptz(6) not null default now()
);

create table if not exists public.travellers (
  id              uuid primary key default gen_random_uuid(),
  booking_id      uuid not null references public.bookings (id) on delete cascade,
  full_name       text not null,
  age             integer not null,
  kind            public.traveller_kind not null,
  passport_number text,
  nationality     text,
  created_at      timestamptz(6) not null default now(),
  updated_at      timestamptz(6) not null default now()
);

create table if not exists public.payments (
  id             uuid primary key default gen_random_uuid(),
  booking_id     uuid not null references public.bookings (id) on delete cascade,
  currency       public.currency not null,
  amount         integer not null,
  kind           public.payment_kind not null,
  method         public.payment_method not null,
  reference      text,
  note           text,
  paid_at        timestamptz(6) not null default now(),
  recorded_by_id uuid not null references public.profiles (id) on delete restrict,
  created_at     timestamptz(6) not null default now(),
  updated_at     timestamptz(6) not null default now(),
  constraint payments_amount_check check (amount > 0)
);

create table if not exists public.reviews (
  id         uuid primary key default gen_random_uuid(),
  trip_id    uuid not null references public.trips (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete restrict,
  booking_id uuid not null unique references public.bookings (id) on delete cascade,
  rating     integer not null,
  title      text,
  body       text not null,
  status     public.review_status not null default 'PENDING',
  created_at timestamptz(6) not null default now(),
  updated_at timestamptz(6) not null default now(),
  constraint reviews_rating_check check (rating between 1 and 5)
);

create table if not exists public.enquiries (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  email       text not null,
  phone       text,
  message     text not null,
  trip_id     uuid references public.trips (id) on delete set null,
  user_id     uuid references public.profiles (id) on delete set null,
  source      public.enquiry_source not null,
  status      public.enquiry_status not null default 'NEW',
  admin_notes text,
  created_at  timestamptz(6) not null default now(),
  updated_at  timestamptz(6) not null default now()
);

create table if not exists public.wishlist_items (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  trip_id    uuid not null references public.trips (id) on delete cascade,
  created_at timestamptz(6) not null default now(),
  primary key (user_id, trip_id)
);

create table if not exists public.faqs (
  id         uuid primary key default gen_random_uuid(),
  question   text not null,
  answer     text not null,
  sort_order integer not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz(6) not null default now(),
  updated_at timestamptz(6) not null default now()
);

create table if not exists public.offers (
  id         uuid primary key default gen_random_uuid(),
  kind       public.offer_kind not null,
  title      text not null,
  subtitle   text,
  image      text not null,
  trip_id    uuid references public.trips (id) on delete set null,
  price_inr  integer,
  price_jpy  integer,
  badge      text,
  starts_at  timestamptz(6),
  ends_at    timestamptz(6),
  is_active  boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz(6) not null default now(),
  updated_at timestamptz(6) not null default now()
);

create table if not exists public.site_settings (
  key           text primary key,
  value         jsonb not null,
  updated_at    timestamptz(6) not null default now(),
  updated_by_id uuid references public.profiles (id) on delete set null
);

create table if not exists public.newsletter_subscribers (
  id         uuid primary key default gen_random_uuid(),
  email      text not null unique,
  created_at timestamptz(6) not null default now()
);

-- 3. Indexes -----------------------------------------------------------------
create index if not exists idx_trips_country_id on public.trips (country_id);
create index if not exists idx_trips_status on public.trips (status);

create index if not exists idx_trip_prices_trip_id on public.trip_prices (trip_id);

create index if not exists idx_departures_trip_id on public.departures (trip_id);
create index if not exists idx_departures_start_date on public.departures (start_date);
create index if not exists idx_departures_status on public.departures (status);

create index if not exists idx_bookings_user_id on public.bookings (user_id);
create index if not exists idx_bookings_trip_id on public.bookings (trip_id);
create index if not exists idx_bookings_departure_id on public.bookings (departure_id);
create index if not exists idx_bookings_status on public.bookings (status);

create index if not exists idx_booking_notes_booking_id on public.booking_notes (booking_id);
create index if not exists idx_booking_notes_author_id on public.booking_notes (author_id);

create index if not exists idx_audit_logs_actor_id on public.audit_logs (actor_id);
create index if not exists idx_audit_logs_entity on public.audit_logs (entity, entity_id);

create index if not exists idx_travellers_booking_id on public.travellers (booking_id);

create index if not exists idx_payments_booking_id on public.payments (booking_id);
create index if not exists idx_payments_recorded_by_id on public.payments (recorded_by_id);

create index if not exists idx_reviews_trip_id on public.reviews (trip_id);
create index if not exists idx_reviews_user_id on public.reviews (user_id);
create index if not exists idx_reviews_status on public.reviews (status);

create index if not exists idx_enquiries_trip_id on public.enquiries (trip_id);
create index if not exists idx_enquiries_user_id on public.enquiries (user_id);
create index if not exists idx_enquiries_status on public.enquiries (status);

create index if not exists idx_wishlist_items_trip_id on public.wishlist_items (trip_id);

create index if not exists idx_offers_trip_id on public.offers (trip_id);
create index if not exists idx_offers_kind on public.offers (kind);
create index if not exists idx_offers_is_active on public.offers (is_active);

create index if not exists idx_site_settings_updated_by_id on public.site_settings (updated_by_id);

-- 4. Triggers ----------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'countries', 'trips', 'trip_prices', 'departures', 'bookings', 'travellers',
    'payments', 'reviews', 'enquiries', 'faqs', 'offers', 'site_settings'
  ] loop
    execute format(
      'drop trigger if exists set_%1$s_updated_at on public.%1$I',
      t
    );
    execute format(
      'create trigger set_%1$s_updated_at before update on public.%1$I for each row execute function public.set_updated_at()',
      t
    );
  end loop;
end $$;

create or replace function public.recompute_trip_rating(p_trip_id uuid)
returns void
language sql
as $$
  update public.trips
  set rating_avg = coalesce(
        (select round(avg(r.rating::numeric), 1)::double precision
         from public.reviews r
         where r.trip_id = p_trip_id and r.status = 'APPROVED'),
        0
      ),
      review_count = (
        select count(*)::integer
        from public.reviews r
        where r.trip_id = p_trip_id and r.status = 'APPROVED'
      )
  where id = p_trip_id;
$$;

create or replace function public.reviews_recompute_trip_rating()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'DELETE' then
    perform public.recompute_trip_rating(old.trip_id);
    return old;
  end if;

  perform public.recompute_trip_rating(new.trip_id);
  if tg_op = 'UPDATE' and old.trip_id is distinct from new.trip_id then
    perform public.recompute_trip_rating(old.trip_id);
  end if;
  return new;
end;
$$;

drop trigger if exists recompute_trip_rating_on_review on public.reviews;
create trigger recompute_trip_rating_on_review
  after insert or update or delete on public.reviews
  for each row execute function public.reviews_recompute_trip_rating();

create or replace function public.enforce_payment_booking_currency()
returns trigger
language plpgsql
as $$
declare
  booking_currency public.currency;
begin
  select b.currency into booking_currency
  from public.bookings b
  where b.id = new.booking_id;

  if booking_currency is null or new.currency <> booking_currency then
    raise exception 'Payment currency must match the booking currency';
  end if;

  return new;
end;
$$;

drop trigger if exists enforce_payment_booking_currency on public.payments;
create trigger enforce_payment_booking_currency
  before insert or update on public.payments
  for each row execute function public.enforce_payment_booking_currency();

-- 5. Row Level Security ------------------------------------------------------
alter table public.countries enable row level security;
alter table public.trips enable row level security;
alter table public.trip_prices enable row level security;
alter table public.departures enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_notes enable row level security;
alter table public.audit_logs enable row level security;
alter table public.travellers enable row level security;
alter table public.payments enable row level security;
alter table public.reviews enable row level security;
alter table public.enquiries enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.faqs enable row level security;
alter table public.offers enable row level security;
alter table public.site_settings enable row level security;
alter table public.newsletter_subscribers enable row level security;

-- Public read-only policies.
drop policy if exists "Public can view active countries" on public.countries;
create policy "Public can view active countries"
  on public.countries for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists "Public can view published trips" on public.trips;
create policy "Public can view published trips"
  on public.trips for select
  to anon, authenticated
  using (status = 'PUBLISHED');

drop policy if exists "Public can view open departures" on public.departures;
create policy "Public can view open departures"
  on public.departures for select
  to anon, authenticated
  using (
    status = 'OPEN'
    and exists (
      select 1
      from public.trips t
      where t.id = departures.trip_id
        and t.status = 'PUBLISHED'
    )
  );

drop policy if exists "Public can view approved reviews" on public.reviews;
create policy "Public can view approved reviews"
  on public.reviews for select
  to anon, authenticated
  using (status = 'APPROVED');

drop policy if exists "Public can view active faqs" on public.faqs;
create policy "Public can view active faqs"
  on public.faqs for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists "Public can view active offers" on public.offers;
create policy "Public can view active offers"
  on public.offers for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists "Public can view site settings" on public.site_settings;
create policy "Public can view site settings"
  on public.site_settings for select
  to anon, authenticated
  using (true);

-- Owner read-only policies.
drop policy if exists "Owners can view their bookings" on public.bookings;
create policy "Owners can view their bookings"
  on public.bookings for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "Owners can view travellers for their bookings" on public.travellers;
create policy "Owners can view travellers for their bookings"
  on public.travellers for select
  to authenticated
  using (
    exists (
      select 1
      from public.bookings b
      where b.id = travellers.booking_id
        and b.user_id = auth.uid()
    )
  );

drop policy if exists "Owners can view payments for their bookings" on public.payments;
create policy "Owners can view payments for their bookings"
  on public.payments for select
  to authenticated
  using (
    exists (
      select 1
      from public.bookings b
      where b.id = payments.booking_id
        and b.user_id = auth.uid()
    )
  );

drop policy if exists "Owners can view their wishlist" on public.wishlist_items;
create policy "Owners can view their wishlist"
  on public.wishlist_items for select
  to authenticated
  using (user_id = auth.uid());

-- Admin read-only policies on every table.
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'countries', 'trips', 'trip_prices', 'departures', 'bookings',
    'booking_notes', 'audit_logs', 'travellers', 'payments', 'reviews',
    'enquiries', 'wishlist_items', 'faqs', 'offers', 'site_settings',
    'newsletter_subscribers'
  ] loop
    execute format(
      'drop policy if exists "Admins can view all %1$s" on public.%1$I',
      t
    );
    execute format(
      'create policy "Admins can view all %1$s" on public.%1$I for select to authenticated using (public.is_admin())',
      t
    );
  end loop;
end $$;

-- 6. Realtime publication ----------------------------------------------------
do $$
declare
  t text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;

  foreach t in array array[
    'countries', 'trips', 'departures', 'bookings', 'payments', 'enquiries',
    'reviews', 'faqs', 'offers', 'site_settings', 'booking_notes'
  ] loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- 7. Storage -----------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('site-media', 'site-media', true)
on conflict (id) do update
  set name = excluded.name,
      public = true;

drop policy if exists "Public can read site-media" on storage.objects;
create policy "Public can read site-media"
  on storage.objects for select
  to public
  using (bucket_id = 'site-media');
