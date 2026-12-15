/* eslint-disable @typescript-eslint/no-require-imports */
// Super admin vs admin rules on articles (supabase/admin-roles.sql), checked straight against the database.
// Needs a local Supabase (`npx supabase start`) with all supabase/*.sql applied; uses `docker exec` for SQL.
// Run: SUPABASE_PUBLISHABLE_KEY=... SUPABASE_SECRET_KEY=... node tests/roles.e2e.cjs
const { createClient } = require("@supabase/supabase-js");
const assert = require("node:assert");
const { execSync } = require("node:child_process");
const U = "http://127.0.0.1:54321", ANON = process.env.SUPABASE_PUBLISHABLE_KEY, SVC = process.env.SUPABASE_SECRET_KEY;
const sql = (q) => execSync(`docker exec -i supabase_db_epaper psql -qtA -U postgres`, { input: q }).toString().trim();
const svc = createClient(U, SVC);
const login = async (email) => { const c = createClient(U, ANON); const { error } = await c.auth.signInWithPassword({ email, password: "testpass123" }); assert(!error, error?.message); return c; };
(async () => {
  for (const email of ["boss@example.com", "writer@example.com"]) await svc.auth.admin.createUser({ email, password: "testpass123", email_confirm: true });
  sql("insert into public.admins (user_id, role) select id, 'super' from auth.users where email = 'boss@example.com' on conflict do nothing;");
  sql("insert into public.admins (user_id) select id from auth.users where email = 'writer@example.com' on conflict do nothing;");
  assert.equal(sql("select string_agg(u.email||':'||a.role, ',' order by u.email) from public.admins a join auth.users u on u.id = a.user_id where u.email in ('boss@example.com', 'writer@example.com')"), "boss@example.com:super,writer@example.com:admin");
  const boss = await login("boss@example.com"), w = await login("writer@example.com");
  assert.equal((await boss.rpc("is_super_admin")).data, true);
  assert.equal((await w.rpc("is_super_admin")).data, false);
  assert.equal((await w.rpc("is_admin")).data, true);
  // writer: can't post live, can save a draft and edit it
  assert((await w.from("articles").insert({ title: "live one", category: "crime", published: true })).error, "writer cannot publish");
  const d = await w.from("articles").insert({ title: "draft one", category: "crime", published: false }).select().single();
  assert(!d.error, d.error?.message);
  assert(!(await w.from("articles").update({ title: "draft edited" }).eq("id", d.data.id)).error);
  assert((await w.from("articles").update({ published: true }).eq("id", d.data.id)).error, "writer cannot publish a draft");
  // boss publishes it; writer can now read but not change or delete it
  assert(!(await boss.from("articles").update({ published: true }).eq("id", d.data.id)).error);
  const rows = await w.from("articles").update({ title: "sneaky" }).eq("id", d.data.id).select();
  assert.equal(rows.data.length, 0, "writer cannot edit live story");
  assert.equal((await w.from("articles").delete().eq("id", d.data.id).select()).data.length, 0, "writer cannot delete live story");
  assert.equal((await w.from("articles").select("title").eq("id", d.data.id).single()).data.title, "draft edited");
  // writer sees all, incl. boss's drafts; boss can hide and delete
  const bd = await boss.from("articles").insert({ title: "boss draft", category: "crime", published: false }).select().single();
  assert.equal((await w.from("articles").select("id").eq("id", bd.data.id)).data.length, 1);
  assert(!(await boss.from("articles").update({ published: false }).eq("id", d.data.id)).error);
  assert.equal((await boss.from("articles").delete().in("id", [d.data.id, bd.data.id]).select()).data.length, 2);
  // news photos (supabase/news-photos-roles.sql): writer adds photos and removes only their own
  const png = new Blob([Buffer.from("RIFF0000WEBP")], { type: "image/webp" });
  assert(!(await boss.storage.from("news").upload("t/boss.webp", png)).error);
  assert(!(await w.storage.from("news").upload("t/writer.webp", png)).error, "writer can upload");
  assert.equal((await w.storage.from("news").remove(["t/boss.webp"])).data.length, 0, "writer cannot delete a super admin's photo");
  assert((await w.storage.from("news").upload("t/boss.webp", png, { upsert: true })).error, "writer cannot replace a super admin's photo");
  assert.equal((await w.storage.from("news").remove(["t/writer.webp"])).data.length, 1, "writer removes own photo");
  assert.equal((await boss.storage.from("news").remove(["t/boss.webp"])).data.length, 1);
  console.log("roles test: all passed");
})().catch((e) => { console.error(e); process.exit(1); });
