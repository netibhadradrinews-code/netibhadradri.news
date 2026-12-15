-- Run by every build (scripts/setup-db.mjs). New Supabase projects don't let the API roles use
-- tables, sequences or functions created later (like is_super_admin() or the ads table) until granted.
-- Safe to re-run: row level security on every table still decides who sees and changes which rows.
grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
grant insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
grant execute on all functions in schema public to anon, authenticated;
