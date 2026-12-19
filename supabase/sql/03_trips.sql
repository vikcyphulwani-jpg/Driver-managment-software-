-- Run 3 of 4 in the Supabase SQL Editor.
-- Paste this whole file and click Run.
-- Run 02_drivers.sql first.

create table if not exists public.trips (
  id bigint generated always as identity primary key,
  driver_id bigint not null references public.drivers (id) on delete restrict,
  trip_date date not null,
  guest text not null,
  destination text not null,
  fare numeric(12, 2) not null default 0,
  created_at timestamptz not null default now(),
  constraint trips_guest_present check (length(trim(guest)) > 0),
  constraint trips_destination_present check (length(trim(destination)) > 0),
  constraint trips_fare_nonnegative check (fare >= 0)
);

create index if not exists trips_driver_id_idx on public.trips (driver_id);
create index if not exists trips_trip_date_idx on public.trips (trip_date desc);

revoke all on table public.trips from anon, authenticated;
grant select, insert, update, delete on public.trips to authenticated, service_role;
grant usage, select on sequence public.trips_id_seq to authenticated, service_role;

alter table public.trips enable row level security;

drop policy if exists trips_desk_all on public.trips;
drop policy if exists trips_admin_all on public.trips;
drop policy if exists trips_driver_select on public.trips;
drop policy if exists trips_driver_insert on public.trips;
drop policy if exists trips_driver_update on public.trips;
drop policy if exists trips_driver_delete on public.trips;

create policy trips_admin_all on public.trips
  for all
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy trips_driver_select on public.trips
  for select
  to authenticated
  using (
    driver_id in (
      select id from public.drivers where auth_user_id = (select auth.uid())
    )
  );

create policy trips_driver_insert on public.trips
  for insert
  to authenticated
  with check (
    driver_id in (
      select id from public.drivers where auth_user_id = (select auth.uid())
    )
  );

create policy trips_driver_update on public.trips
  for update
  to authenticated
  using (
    driver_id in (
      select id from public.drivers where auth_user_id = (select auth.uid())
    )
  )
  with check (
    driver_id in (
      select id from public.drivers where auth_user_id = (select auth.uid())
    )
  );

create policy trips_driver_delete on public.trips
  for delete
  to authenticated
  using (
    driver_id in (
      select id from public.drivers where auth_user_id = (select auth.uid())
    )
  );
