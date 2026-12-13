/* eslint-disable @typescript-eslint/no-require-imports */
const { chromium } = require("playwright");
const assert = require("assert");
// Needs: local Supabase (npx supabase start) with schema.sql applied, the app on :3000,
// admin@example.com (an admin) and reader@example.com (not an admin), both with password testpass123.
const B = "http://localhost:3000";

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  page.on("dialog", d => d.accept());
  page.on("pageerror", e => console.log("PAGEERROR", e.message));

  // non-admin is refused
  await page.goto(B + "/admin");
  assert.match(page.url(), /\/admin\/login/);
  await page.fill("input[name=email]", "reader@example.com"); await page.fill("input[name=password]", "testpass123");
  await page.click("button"); await page.locator("p[role=alert]").waitFor();
  assert.ok(await page.getByText("This account is not an admin.").isVisible()); console.log("ok: non-admin refused");
  await page.context().clearCookies();

  // wrong password
  await page.goto(B + "/admin/login");
  await page.fill("input[name=email]", "admin@example.com"); await page.fill("input[name=password]", "nope");
  await page.click("button"); await page.locator("p[role=alert]").waitFor(); console.log("ok: bad password ->", await page.locator("p[role=alert]").innerText());

  // admin login
  await page.fill("input[name=password]", "testpass123"); await page.click("button");
  await page.waitForURL(B + "/admin/news", { waitUntil: "commit" }); console.log("ok: admin logged in");

  // sign out protects admin again
  await page.click("text=Sign out"); await page.waitForURL(/login/); await page.goto(B + "/admin/news"); assert.match(page.url(), /login/); console.log("ok: sign out");
  await browser.close();
})().catch(e => { console.error("FAIL", e); process.exit(1); });
