-- News photos follow the admin roles. Applied once by the build (scripts/setup-db.mjs) when this policy is missing.
-- Before this, any 'admin' could delete or swap the photo of a live story straight through the storage API.
-- Now: super admins do everything; an 'admin' uploads new photos and removes only the ones they uploaded.
drop policy "admins manage news photos" on storage.objects;
create policy "super admins manage news photos" on storage.objects for all to authenticated
  using (bucket_id = 'news' and (select public.is_super_admin()))
  with check (bucket_id = 'news' and (select public.is_super_admin()));
create policy "admins add news photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'news' and (select public.is_admin()));
create policy "admins remove own news photos" on storage.objects for delete to authenticated
  using (bucket_id = 'news' and (select public.is_admin()) and owner_id = (select auth.uid())::text);
