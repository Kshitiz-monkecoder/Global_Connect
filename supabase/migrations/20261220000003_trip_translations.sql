-- M24: localized trip content (Japanese).
create table if not exists public.trip_translations (
  trip_id uuid not null references public.trips(id) on delete cascade,
  locale text not null check (locale in ('ja', 'en')),
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz(6) not null default now(),
  updated_by_id uuid references public.profiles(id) on delete set null,
  primary key (trip_id, locale)
);

alter table public.trip_translations enable row level security;

drop policy if exists "Public can view translations for published trips" on public.trip_translations;
create policy "Public can view translations for published trips"
  on public.trip_translations for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.trips t
      where t.id = trip_translations.trip_id and t.status = 'PUBLISHED'
    )
  );

drop policy if exists "Admins can view all trip_translations" on public.trip_translations;
create policy "Admins can view all trip_translations"
  on public.trip_translations for select
  to authenticated
  using (public.is_admin());
