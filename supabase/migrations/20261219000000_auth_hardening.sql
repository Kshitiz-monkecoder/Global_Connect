-- M2: Auth hardening
-- 1. Add phone + active flag to profiles.
-- 2. Lock profile updates to safe columns so a client cannot change its role.
-- 3. Add is_admin() helper used by RLS / admin checks.
-- 4. Copy phone from signup metadata in handle_new_user().
-- Safe to run more than once.

alter table public.profiles add column if not exists phone text;
alter table public.profiles add column if not exists is_active boolean not null default true;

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
