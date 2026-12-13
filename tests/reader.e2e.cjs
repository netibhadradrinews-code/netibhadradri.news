/* eslint-disable @typescript-eslint/no-require-imports */
// Reader flow against local Supabase with the app on :3000 (same setup as admin.e2e.cjs, start from no issues).
// Seeds issues straight into the database (the admin panel no longer uploads e-papers):
// main 2026-12-09 and 2026-12-08 published, khammam 2026-12-09 left as a draft.
// Usage: SUPABASE_SECRET_KEY=... node tests/reader.e2e.cjs <published.pdf> <draft.pdf> [screenshot dir]
const { chromium, devices } = require("playwright");
const { createClient } = require("@supabase/supabase-js");
const sharp = require("sharp");
const fs = require("fs");
const assert = require("assert");
const svc = createClient("http://127.0.0.1:54321", process.env.SUPABASE_SECRET_KEY);
const [pdfA, pdfB, shots] = process.argv.slice(2);
const B = "http://localhost:3000";
const shot = (p, name) => shots && p.screenshot({ path: `${shots}/${name}.png` });

// The files and rows the old upload form made: full.pdf, 2000px pN.webp, 200px pN-thumb.webp per page.
async function upload(edition, date, pdf, publish, pages = 2) {
  const { data: ed } = await svc.from("editions").select("id").eq("slug", edition).single();
  const folder = `${edition}/${date}/${Date.now()}`;
  const put = async (name, body, contentType) => {
    const { error } = await svc.storage.from("epaper").upload(`${folder}/${name}`, body, { contentType });
    if (error) throw error;
  };
  await put("full.pdf", fs.readFileSync(pdf), "application/pdf");
  for (let n = 1; n <= pages; n++) {
    const page = sharp({ create: { width: 2000, height: 2800, channels: 3, background: n % 2 ? "#fff" : "#eef" } })
      .composite([{ input: Buffer.from(`<svg width="2000" height="400"><text x="100" y="300" font-size="200">Page ${n}</text></svg>`), top: 200, left: 0 }]);
    const full = await page.webp().toBuffer();
    await put(`p${n}.webp`, full, "image/webp");
    await put(`p${n}-thumb.webp`, await sharp(full).resize(200).webp().toBuffer(), "image/webp");
  }
  const { data: is, error } = await svc.from("issues").insert({
    edition_id: ed.id, issue_date: date, folder, pdf_path: `${folder}/full.pdf`, page_count: pages, published: publish,
  }).select("id").single();
  if (error) throw error;
  await svc.from("pages").insert(Array.from({ length: pages }, (_, i) => ({
    issue_id: is.id, page_no: i + 1, image_path: `${folder}/p${i + 1}.webp`, thumb_path: `${folder}/p${i + 1}-thumb.webp`, width: 2000, height: 2800,
  })));
}

(async () => {
  const browser = await chromium.launch();
  const errs = [];
  await upload("main", "2026-12-09", pdfA, true);
  await upload("main", "2026-12-08", pdfA, true);
  await upload("khammam", "2026-12-09", pdfB, false);
  console.log("ok: issues uploaded");

  const d = await browser.newPage({ viewport: { width: 1366, height: 860 }, deviceScaleFactor: shots ? 2 : 1 });
  d.on("pageerror", (e) => errs.push(e.message));
  await d.goto(B + "/epaper"); await d.waitForURL(/\/main\/\d{4}-\d{2}-\d{2}\/1$/); await d.waitForLoadState("networkidle");
  assert.equal(await d.locator(".page img").evaluate((i) => i.naturalWidth), 2000); console.log("ok: /epaper opens latest paper, signed image loads");
  await shot(d, "1-desktop-today");
  await d.keyboard.press("ArrowRight"); await d.waitForURL(/\/2$/); console.log("ok: arrow key turns page");

  const pdf = await d.request.get(d.url().replace(/\/(main)\/([\d-]+)\/\d+$/, "/api/pdf/$1/$2"), { maxRedirects: 0 });
  assert.equal(pdf.status(), 302); assert.match(pdf.headers().location, /token=/); console.log("ok: PDF redirects to a signed link");

  await d.getByRole("button", { name: "క్లిప్", exact: true }).click();
  const img = d.locator(".ReactCrop img"); await img.waitFor(); const bb = await img.boundingBox();
  await d.mouse.move(bb.x + bb.width * 0.05, bb.y + bb.height * 0.12); await d.mouse.down();
  await d.mouse.move(bb.x + bb.width * 0.36, bb.y + bb.height * 0.45, { steps: 10 }); await d.mouse.up();
  await d.getByRole("button", { name: "క్లిప్ చేయండి" }).click();
  await d.locator(".card img").waitFor(); await d.waitForFunction(() => document.querySelector(".card img").naturalWidth > 0);
  await shot(d, "4-desktop-clip-share");
  const clip = await d.locator(".card input").inputValue();
  await d.goto(clip); assert.match(await d.content(), /og:image/); await shot(d, "5-clip-page"); console.log("ok: clip page with preview", clip);

  // Drafts stay hidden from readers.
  await d.goto(B + "/khammam/2026-12-09/1"); await d.getByText("అందుబాటులో లేదు").waitFor(); await shot(d, "6-not-available");
  assert.equal((await d.request.get(B + "/api/pdf/khammam/2026-12-09", { maxRedirects: 0 })).status(), 404);
  assert.equal((await d.request.get(B + "/api/clip/khammam/2026-12-09/1/0,0,300,300")).status(), 404);
  console.log("ok: draft hidden from reader, PDF and clips");

  const m = await browser.newPage({ ...devices["iPhone 13"] });
  m.on("pageerror", (e) => errs.push(e.message));
  await m.goto(B + "/main/2026-12-09/1"); await m.waitForLoadState("networkidle"); await shot(m, "7-phone-reader");
  assert.deepEqual(errs, []); console.log("ok: no page errors");
  await browser.close();
})().catch((e) => { console.error("FAIL", e); process.exit(1); });
