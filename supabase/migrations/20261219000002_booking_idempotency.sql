alter table public.bookings
  add column if not exists idempotency_key text;

create unique index if not exists bookings_idempotency_key_key
  on public.bookings (idempotency_key);
