-- Let a user delete their own mood rows ("Delete my data").
create policy "year_moods_delete_own"
  on public.year_moods
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

grant delete on table public.year_moods to authenticated;
