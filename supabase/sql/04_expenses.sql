-- Run 4 of 4 in the Supabase SQL Editor.
-- Paste this whole file and click Run.
-- Run 03_trips.sql first.

create table if not exists public.expenses (
  id bigint generated always as identity primary key,
  trip_id bigint not null references public.trips (id) on delete cascade,
  category text not null,
  amount numeric(12, 2) not null,
  remarks text not null default '',
  created_at timestamptz not null default now(),
  constraint expenses_category_allowed check (
    category in ('CNG', 'Petrol', 'Diesel', 'Toll plaza', 'Parking', 'Other')
  ),
  constraint expenses_amount_nonnegative check (amount >= 0)
);

create index if not exists expenses_trip_id_idx on public.expenses (trip_id);

revoke all on table public.expenses from anon, authenticated;
grant select, insert, update, delete on public.expenses to authenticated, service_role;
grant usage, select on sequence public.expenses_id_seq to authenticated, service_role;

alter table public.expenses enable row level security;

drop policy if exists expenses_desk_all on public.expenses;
drop policy if exists expenses_admin_all on public.expenses;
drop policy if exists expenses_driver_all on public.expenses;

create policy expenses_admin_all on public.expenses
  for all
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy expenses_driver_all on public.expenses
  for all
  to authenticated
  using (
    trip_id in (
      select trips.id
      from public.trips
      join public.drivers on drivers.id = trips.driver_id
      where drivers.auth_user_id = (select auth.uid())
    )
  )
  with check (
    trip_id in (
      select trips.id
      from public.trips
      join public.drivers on drivers.id = trips.driver_id
      where drivers.auth_user_id = (select auth.uid())
    )
  );
