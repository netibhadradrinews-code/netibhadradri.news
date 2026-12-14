-- Your own ads (banners that local businesses pay you for). Applied once by the build (scripts/setup-db.mjs) when public.ads is missing.
-- Only super admins add or change ads. Readers see an ad only while it is switched on and inside its dates (Indian date).
create table public.ads (
  id serial primary key,
  advertiser text not null check (length(advertiser) between 2 and 120), -- who paid; also the image's alt text
  slot text not null check (slot in ('home-top', 'home-middle', 'article')),
  image_path text not null,          -- file in the public 'ads' bucket
  link text check (link ~ '^(https?://|tel:|mailto:)'), -- where a tap goes (website, WhatsApp, phone); optional
  starts_on date,                    -- empty = from now
  ends_on date,                      -- empty = until switched off
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.ads enable row level security;
create policy "anyone reads running ads" on public.ads for select using (
  active
  and (starts_on is null or starts_on <= (now() at time zone 'Asia/Kolkata')::date)
  and (ends_on is null or ends_on >= (now() at time zone 'Asia/Kolkata')::date)
);
create policy "super admins manage ads" on public.ads for all to authenticated
  using ((select public.is_super_admin())) with check ((select public.is_super_admin()));

-- Ad banners are public (plain links, cached). WebP only, 2 MB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ads', 'ads', true, 2097152, array['image/webp']);
create policy "super admins manage ad images" on storage.objects for all to authenticated
  using (bucket_id = 'ads' and (select public.is_super_admin()))
  with check (bucket_id = 'ads' and (select public.is_super_admin()));
