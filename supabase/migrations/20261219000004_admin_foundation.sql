-- M9 — Admin foundation.
-- audit_logs was first created in 20261219000001_core_schema.sql; this migration
-- re-asserts it (idempotently) so admin audit logging works even if the core
-- migration is re-run or applied selectively later.

create table if not exists public.audit_logs (
  id         uuid primary key default gen_random_uuid(),
  actor_id   uuid not null references public.profiles (id) on delete restrict,
  action     text not null,
  entity     text not null,
  entity_id  text not null,
  meta       jsonb not null default '{}'::jsonb,
  created_at timestamptz(6) not null default now()
);

create index if not exists idx_audit_logs_actor_id on public.audit_logs (actor_id);
create index if not exists idx_audit_logs_entity on public.audit_logs (entity, entity_id);
create index if not exists idx_audit_logs_created_at on public.audit_logs (created_at desc);

alter table public.audit_logs enable row level security;

drop policy if exists "Admins can view all audit_logs" on public.audit_logs;
create policy "Admins can view all audit_logs"
  on public.audit_logs for select
  to authenticated
  using (public.is_admin());
