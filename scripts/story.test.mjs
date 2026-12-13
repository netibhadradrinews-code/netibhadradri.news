import test from "node:test";
import assert from "node:assert/strict";
import { parseStory } from "../lib/story.ts";

test("parseStory reads the toolbar marks", () => {
  const body = "First **big** news.\nSecond line.\n\n## Sub\n\n> said this\n> and that\n\n- one\n- two\n\nhttps://youtu.be/dQw4w9WgXcQ\n\n<script>x</script>";
  assert.deepEqual(parseStory(body), [
    { kind: "p", text: [{ bold: false, text: "First " }, { bold: true, text: "big" }, { bold: false, text: " news.\nSecond line." }] },
    { kind: "h2", text: [{ bold: false, text: "Sub" }] },
    { kind: "quote", text: [{ bold: false, text: "said this\nand that" }] },
    { kind: "list", items: [[{ bold: false, text: "one" }], [{ bold: false, text: "two" }]] },
    { kind: "video", id: "dQw4w9WgXcQ" },
    { kind: "p", text: [{ bold: false, text: "<script>x</script>" }] }, // stays text: React escapes it
  ]);
  assert.deepEqual(parseStory("  \n\n "), []);
  assert.deepEqual(parseStory("dQw4w9WgXcQ"), [{ kind: "p", text: [{ bold: false, text: "dQw4w9WgXcQ" }] }]); // a bare id is just text
});

test("photos sit between paragraphs, and the block editor round-trips a story", async () => {
  const { toEditBlocks, fromEditBlocks } = await import("../lib/story.ts");
  const src = "https://x.supabase.co/storage/v1/object/public/news/2026-12/a.webp";
  assert.deepEqual(parseStory(`Before.\n\n![గుడి ఫోటో](${src})\n\nAfter.`)[1], { kind: "image", src, caption: "గుడి ఫోటో" });
  assert.equal(parseStory("![x](javascript:alert(1))")[0].kind, "p"); // only web links become photos
  const body = `First **big** news.\nSecond line.\n\n## Sub\n\n> said this\n> and that\n\n- one\n- two\n\nhttps://youtu.be/dQw4w9WgXcQ\n\n![cap](${src})`;
  assert.equal(fromEditBlocks(toEditBlocks(body)), body);
  assert.equal(fromEditBlocks([
    { kind: "p", text: "a\n\n\nb" }, { kind: "video", text: "https://youtube.com/shorts/dQw4w9WgXcQ?x=1" },
    { kind: "video", text: "not a link" }, { kind: "image", text: "" }, { kind: "h2", text: "  " },
  ]), "a\nb\n\nhttps://youtu.be/dQw4w9WgXcQ");
});

test("storyPhotos finds the bucket's photos in a story", async () => {
  const { storyPhotos } = await import("../lib/story.ts");
  const body = "a\n\n![x](https://p.supabase.co/storage/v1/object/public/news/2026-12/a.webp)\n\n![y](https://elsewhere.com/b.jpg)";
  assert.deepEqual(storyPhotos(body, "news"), ["2026-12/a.webp"]);
  assert.deepEqual(storyPhotos(null, "news"), []);
});
