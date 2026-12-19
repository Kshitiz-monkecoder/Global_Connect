-- Global Connect — Supabase auth schema (BASELINE)
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.
--
-- This file is the original baseline (profiles + auth trigger). All newer
-- database changes live in `supabase/migrations/` — run those in timestamp
-- order (auth hardening, then core schema).
--
-- Prisma (prisma/schema.prisma) mirrors the public tables for typed queries.
-- Keep the two in sync when you change a table.

-- 1. Roles -------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_type where typname = 'user_role') then
    create type public.user_role as enum ('user', 'admin');
  end if;
end $$;

-- 2. Profiles -----------------------------------------------------------------
-- App-level user data keyed to auth.users. Populated automatically on signup
-- (Google or email/password) by the trigger in section 5.
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text,
  full_name   text,
  avatar_url  text,
  phone       text,
  provider    text,
  role        public.user_role not null default 'user',
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.profiles add column if not exists phone text;
alter table public.profiles add column if not exists is_active boolean not null default true;

-- 3. Row Level Security -------------------------------------------------------
alter table public.profiles enable row level security;

drop policy if exists "Profiles are viewable by their owner" on public.profiles;
create policy "Profiles are viewable by their owner"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Profiles are editable by their owner" on public.profiles;
create policy "Profiles are editable by their owner"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Lock profile updates to safe columns: users must not be able to change their
-- own role or active flag.
revoke update on public.profiles from anon, authenticated;
grant update (full_name, avatar_url, phone) on public.profiles to authenticated;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
      and is_active
  );
$$;

-- 4. Keep updated_at fresh ----------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- 5. Auto-create a profile for every new signup -------------------------------
-- Pulls the Google name/avatar (or the email/password full_name) straight from
-- the new auth user's metadata.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url, provider, phone)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url',
    new.raw_app_meta_data ->> 'provider',
    new.raw_user_meta_data ->> 'phone'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 6. Backfill profiles for accounts created before this schema ---------------
insert into public.profiles (id, email, full_name, avatar_url, provider, phone)
select
  u.id,
  u.email,
  coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name'),
  u.raw_user_meta_data ->> 'avatar_url',
  u.raw_app_meta_data ->> 'provider',
  u.raw_user_meta_data ->> 'phone'
from auth.users u
on conflict (id) do nothing;

-- 7. Promote an admin ---------------------------------------------------------
-- Edit the email and run to give that account the admin role:
-- update public.profiles set role = 'admin' where email = 'you@example.com';
