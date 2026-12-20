-- M18: include trip_prices in Realtime so checkout can react to price edits.
-- Prices are public data, but only for published trips.
drop policy if exists "Public can view prices for published trips" on public.trip_prices;
create policy "Public can view prices for published trips"
  on public.trip_prices for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.trips t
      where t.id = trip_prices.trip_id
        and t.status = 'PUBLISHED'
    )
  );

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'trip_prices'
  ) then
    alter publication supabase_realtime add table public.trip_prices;
  end if;
end $$;
