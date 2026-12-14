/* eslint-disable @typescript-eslint/no-require-imports */
// Ads: rules (only super admins add ads, readers see only running ones) and the admin Ads page.
// Needs a local Supabase with all supabase/*.sql applied, the users from roles.e2e.cjs, `npm run dev`, and an image at /tmp/s/banner.png.
// Run: node tests/ads.e2e.cjs
const { chromium } = require("playwright");
const { createClient } = require("@supabase/supabase-js");
const assert = require("assert");
const U = "http://127.0.0.1:54321", K = "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH", B = "http://localhost:3000";
const login = async (email) => { const c = createClient(U, K); await c.auth.signInWithPassword({ email, password: "testpass123" }); return c; };
(async () => {
  const anon = createClient(U, K);
  assert((await anon.from("ads").insert({ advertiser: "x", slot: "article", image_path: "x" })).error, "public cannot add ads");
  const w = await login("writer@example.com");
  assert((await w.from("ads").insert({ advertiser: "xx", slot: "article", image_path: "x" })).error, "writer cannot add ads");
  const boss = await login("boss@example.com");
  const ended = await boss.from("ads").insert({ advertiser: "Old shop", slot: "article", image_path: "old.webp", ends_on: "2020-01-01" }).select().single();
  assert(!ended.error, ended.error?.message);
  assert.equal((await anon.from("ads").select("id")).data.length, 0, "ended ad hidden");

  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 900 } });
  await p.goto(`${B}/admin/login`, { timeout: 120000 });
  await p.fill("input[name=email]", "boss@example.com"); await p.fill("input[name=password]", "testpass123");
  await p.click("form button"); await p.waitForURL(/admin\/news/, { timeout: 120000 });
  await p.goto(`${B}/admin/ads`, { timeout: 120000 });
  await p.setInputFiles("input[name=image]", "/tmp/s/banner.png");
  await p.fill("input[name=advertiser]", "Sri Rama Textiles");
  await p.selectOption("select[name=slot]", "home-top");
  await p.fill("input[name=link]", "98480 12345");
  await p.click("text=Add ad");
  await p.waitForSelector("text=Showing", { timeout: 60000 });
  await p.screenshot({ path: "/tmp/s/admin-ads.png", fullPage: true });
  const ads = (await anon.from("ads").select("advertiser, link")).data;
  assert.deepEqual(ads, [{ advertiser: "Sri Rama Textiles", link: "tel:9848012345" }]);
  await p.goto(`${B}/`, { timeout: 120000 });
  await p.waitForSelector(".ad-home-top img", { timeout: 60000 });
  assert(await p.evaluate(() => document.querySelector(".ad-home-top img").naturalWidth > 0), "banner loads");
  await p.screenshot({ path: "/tmp/s/home-ad.png" });
  for (const path of ["/about", "/contact", "/privacy"]) assert((await p.goto(`${B}${path}`, { timeout: 120000 })).ok(), path);
  await p.screenshot({ path: "/tmp/s/privacy.png", fullPage: true });
  // switch off hides it
  await p.goto(`${B}/admin/ads`); await p.click("text=Switch off"); await p.waitForSelector("text=Switch on");
  assert.equal((await anon.from("ads").select("id")).data.length, 0, "switched off hidden");
  const wp = await (await b.newContext()).newPage();
  await wp.goto(`${B}/admin/login`); await wp.fill("input[name=email]", "writer@example.com"); await wp.fill("input[name=password]", "testpass123");
  await wp.click("form button"); await wp.waitForURL(/admin\/news/); await wp.goto(`${B}/admin/ads`);
  assert(await wp.isVisible("text=Only a super admin can manage ads."));
  await b.close(); console.log("ads test: all passed");
})().catch((e) => { console.error(e); process.exit(1); });
