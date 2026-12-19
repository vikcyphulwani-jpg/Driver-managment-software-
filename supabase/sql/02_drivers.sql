-- Run 2 of 4 in the Supabase SQL Editor.
-- Paste this whole file and click Run.
-- Run 01_is_admin.sql first.

create table if not exists public.drivers (
  id bigint generated always as identity primary key,
  auth_user_id uuid unique,
  name text not null,
  contact_number text not null,
  login text not null unique,
  created_at timestamptz not null default now(),
  constraint drivers_name_present check (length(trim(name)) > 0),
  constraint drivers_contact_present check (length(trim(contact_number)) > 0),
  constraint drivers_login_present check (length(trim(login)) > 0)
);

revoke all on table public.drivers from anon, authenticated;
grant select, insert, update, delete on public.drivers to authenticated, service_role;
grant usage, select on sequence public.drivers_id_seq to authenticated, service_role;

alter table public.drivers enable row level security;

drop policy if exists drivers_desk_all on public.drivers;
drop policy if exists drivers_admin_all on public.drivers;
drop policy if exists drivers_self_select on public.drivers;

create policy drivers_admin_all on public.drivers
  for all
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy drivers_self_select on public.drivers
  for select
  to authenticated
  using (auth_user_id = (select auth.uid()));
