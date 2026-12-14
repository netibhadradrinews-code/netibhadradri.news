-- Two admin roles. Applied once by the build (scripts/setup-db.mjs) when admins.role is missing.
-- 'super' = super admin: does everything, and is the only one who can publish, schedule, hide or change live stories.
-- 'admin' = writes and edits drafts (hidden from readers); a super admin publishes them.
-- Admins who already exist become super admins; anyone added later is an 'admin' unless set otherwise.
alter table public.admins add column role text not null default 'super' check (role in ('super', 'admin'));
alter table public.admins alter column role set default 'admin';

create function public.is_super_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admins where user_id = (select auth.uid()) and role = 'super') $$;

-- Policies add up (any one that passes allows the change), so an 'admin' only ever touches drafts.
drop policy "admins manage articles" on public.articles;
create policy "super admins manage articles" on public.articles for all to authenticated
  using ((select public.is_super_admin())) with check ((select public.is_super_admin()));
create policy "admins read all articles" on public.articles for select to authenticated
  using ((select public.is_admin()));
create policy "admins add drafts" on public.articles for insert to authenticated
  with check ((select public.is_admin()) and not published);
create policy "admins edit drafts" on public.articles for update to authenticated
  using ((select public.is_admin()) and not published) with check ((select public.is_admin()) and not published);
create policy "admins delete drafts" on public.articles for delete to authenticated
  using ((select public.is_admin()) and not published);
