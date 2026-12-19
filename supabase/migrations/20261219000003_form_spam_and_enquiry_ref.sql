alter table public.enquiries
  add column if not exists ref text;
alter table public.enquiries
  add column if not exists ip_hash text;
alter table public.newsletter_subscribers
  add column if not exists ip_hash text;

create unique index if not exists enquiries_ref_key
  on public.enquiries (ref);
create index if not exists enquiries_email_created_idx
  on public.enquiries (lower(email), created_at);
create index if not exists enquiries_ip_hash_created_idx
  on public.enquiries (ip_hash, created_at);
create index if not exists newsletter_subscribers_ip_hash_created_idx
  on public.newsletter_subscribers (ip_hash, created_at);
