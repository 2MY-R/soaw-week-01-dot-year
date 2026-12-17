-- One mood grid per signed-in user per calendar year.
create table public.year_moods (
  user_id uuid not null references auth.users (id) on delete cascade,
  year int not null,
  moods jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, year),
  constraint year_moods_year_positive check (year >= 1970)
);

alter table public.year_moods enable row level security;

create policy "year_moods_select_own"
  on public.year_moods
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "year_moods_insert_own"
  on public.year_moods
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "year_moods_update_own"
  on public.year_moods
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert, update on table public.year_moods to authenticated;
