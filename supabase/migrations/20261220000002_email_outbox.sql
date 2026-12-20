-- M22: durable outbox for email notifications (retryable failures).
create table if not exists public.email_outbox (
  id uuid primary key default gen_random_uuid(),
  "to" text not null,
  template text not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'PENDING'
    check (status in ('PENDING', 'SENT', 'FAILED')),
  attempts integer not null default 0,
  last_error text,
  created_at timestamptz(6) not null default now(),
  updated_at timestamptz(6) not null default now()
);

create index if not exists email_outbox_status_created_idx
  on public.email_outbox (status, created_at desc);
create index if not exists email_outbox_created_idx
  on public.email_outbox (created_at desc);

alter table public.email_outbox enable row level security;

drop policy if exists "Admins can view all email_outbox" on public.email_outbox;
create policy "Admins can view all email_outbox"
  on public.email_outbox for select
  to authenticated
  using (public.is_admin());
