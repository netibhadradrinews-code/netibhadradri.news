# నేటి భద్రాద్రి news site

A Telugu news portal for నేటి భద్రాద్రి (Neti Bhadradri): home page with top stories, latest news, videos and a block per section;
section pages (`/category/<slug>`), `/latest`, `/videos` and article pages (`/news/<id>`) where YouTube videos play.
Admins post articles at `/admin/news`. The form starts with a picture of the home page: tap where the story goes
(main headline, top stories, or only its section) and whether it scrolls in the breaking-news ticker. Then: headline, section,
reporter, place, and the story as blocks: paragraph, subheading, quote, list, photo or YouTube video, added anywhere with
the "+" buttons and moved up or down. A live preview beside the form (below it on a phone) shows the article exactly as
readers will see it. Then a main photo with caption (shrunk in the browser), a YouTube link, and
"publish now / schedule for later / save as draft".

The old e-paper (reader, clips, PDF download) was removed from the site; its tables and files stay in Supabase.

Next.js 16 + Supabase (database, login, private file storage). UI is in Telugu.

## Set up (one time)

1. **Supabase**: create a free project at https://supabase.com.
   - Authentication → Sign In / Providers: turn **off** "Allow new users to sign up".
   - SQL editor: paste and run `supabase/schema.sql` (tables, security rules, the private `epaper` bucket, editions),
     then `supabase/news.sql` (articles and the public `news` photo bucket), `supabase/news-v2.sql` (home page places, byline, scheduling), `supabase/admin-roles.sql` (super admin and admin) and `supabase/ads.sql` (your own ads).
     If `POSTGRES_URL_NON_POOLING` is set (Supabase → Connect → Session pooler), the build does this for you: each file runs once, the first time its table is missing (`scripts/setup-db.mjs`).
   - Authentication → Users → Add user (your admin email + password), then in the SQL editor:
     ```sql
     insert into public.admins (user_id, role) select id, 'super' from auth.users where email = 'you@example.com';
     ```
   - Two roles: a **super admin** (`'super'`) does everything and is the only one who can publish, schedule, hide or edit live stories.
     An **admin** (`'admin'`, the default) writes and saves drafts; a super admin publishes them. The database enforces this.
     Add an admin: `insert into public.admins (user_id) select id from auth.users where email = 'writer@example.com';`
     Change a role: `update public.admins set role = 'super' where user_id = (select id from auth.users where email = 'writer@example.com');`
2. **Settings**: copy `.env.example` to `.env.local` and fill in the URL and publishable key
   (Supabase → Project Settings → API Keys).
3. **Run**: `npm install`, then `npm run dev` and open http://localhost:3000. Post news at http://localhost:3000/admin.

## Host on Render

`render.yaml` is a Render Blueprint: Render → New → Blueprint → pick this repo. It makes one web service
(Starter plan, Virginia, next to the Supabase project in us-east-1) and asks for the env vars from `.env.example`,
plus optional `POSTGRES_URL_NON_POOLING` (use the **Session pooler** string: Render can't reach Supabase's IPv6-only direct connection).
After the first deploy, set `NEXT_PUBLIC_SITE_URL` to the site's address and redeploy, and add that address
in Supabase → Authentication → URL Configuration.

## Change things

| What | Where |
|------|-------|
| Paper name, tagline, news sections (menu), fallback ticker lines | `site.config.ts` |
| Logo | `public/logo.webp` (tab icon: `app/icon.png`) |
| Editions | `editions` table in Supabase (Table editor) |
| Colours | top of `app/globals.css` |


## How it works

- Drafts are private: database and storage rules (row level security) only let the public see published issues.

## Tests

- `npm test`: small unit tests (story formatting, YouTube link reading).
- `tests/admin.e2e.cjs`, `tests/news.e2e.cjs`, `tests/roles.e2e.cjs` and `tests/ads.e2e.cjs`: full browser tests against a local Supabase
  (`npx supabase start`, apply `supabase/schema.sql`, `news.sql`, `news-v2.sql`, `admin-roles.sql` and `ads.sql`, create `admin@example.com` (admin, role `'super'`) and `reader@example.com`, password `testpass123`).
  See the comments at the top of each file.
