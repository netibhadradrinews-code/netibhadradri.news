-- Newer Supabase projects no longer give the API roles access to new tables by default.
-- Safe to re-run: every table here has row level security, which still decides which rows each role sees.
grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
grant insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
grant execute on all functions in schema public to anon, authenticated;
