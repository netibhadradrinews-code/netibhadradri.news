// Pure helper, no "@/" imports, so node --test can load it.
import { youtubeId } from "./youtube.ts";

// The admin's story text, in a few simple marks the editor writes:
//   ## Subheading      > quote      - list item      **bold**      a YouTube link on its own line
//   ![caption](https://… photo link) on its own line
// Blocks are separated by an empty line.
export type Inline = { bold: boolean; text: string };
export type Block =
  | { kind: "p" | "h2" | "quote"; text: Inline[] }
  | { kind: "list"; items: Inline[][] }
  | { kind: "video"; id: string }
  | { kind: "image"; src: string; caption: string };

const IMAGE = /^!\[([^\n]*)\]\((https?:\/\/[^\s)]+)\)$/;

export function inline(s: string): Inline[] {
  return s.split(/\*\*(.+?)\*\*/s).map((text, i) => ({ bold: i % 2 === 1, text })).filter((x) => x.text);
}

const chunks = (body: string) => body.replace(/\r\n/g, "\n").split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);

export function parseStory(body: string): Block[] {
  return chunks(body).map((b): Block => {
    const lines = b.split("\n");
    const id = lines.length === 1 ? youtubeId(b) : null;
    if (id && /youtu/.test(b)) return { kind: "video", id };
    const img = b.match(IMAGE);
    if (img) return { kind: "image", src: img[2], caption: img[1] };
    if (b.startsWith("## ")) return { kind: "h2", text: inline(b.slice(3)) };
    if (lines.every((l) => l.startsWith(">"))) return { kind: "quote", text: inline(lines.map((l) => l.replace(/^>\s?/, "")).join("\n")) };
    if (lines.every((l) => /^[-•*]\s/.test(l))) return { kind: "list", items: lines.map((l) => inline(l.replace(/^[-•*]\s+/, ""))) };
    return { kind: "p", text: inline(b) };
  });
}

// The block editor's view of a story: each block keeps its raw text (with **bold** marks) so it round-trips.
// text holds: the words (p, h2, quote), one item per line (list), the link (video, image).
export type EditKind = "p" | "h2" | "quote" | "list" | "image" | "video";
export type EditBlock = { kind: EditKind; text: string; caption?: string };

export function toEditBlocks(body: string): EditBlock[] {
  return chunks(body).map((b): EditBlock => {
    const lines = b.split("\n");
    if (lines.length === 1 && youtubeId(b) && /youtu/.test(b)) return { kind: "video", text: b };
    const img = b.match(IMAGE);
    if (img) return { kind: "image", text: img[2], caption: img[1] };
    if (b.startsWith("## ")) return { kind: "h2", text: b.slice(3) };
    if (lines.every((l) => l.startsWith(">"))) return { kind: "quote", text: lines.map((l) => l.replace(/^>\s?/, "")).join("\n") };
    if (lines.every((l) => /^[-•*]\s/.test(l))) return { kind: "list", text: lines.map((l) => l.replace(/^[-•*]\s+/, "")).join("\n") };
    return { kind: "p", text: b };
  });
}

export function fromEditBlocks(blocks: EditBlock[]): string {
  return blocks
    .map(({ kind, text, caption }) => {
      // An empty line would split a block in two, so blocks that hold lines drop the empty ones.
      const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
      if (!lines.length) return "";
      switch (kind) {
        case "h2": return "## " + lines.join(" ");
        case "quote": return lines.map((l) => "> " + l).join("\n");
        case "list": return lines.map((l) => "- " + l).join("\n");
        case "video": { const id = youtubeId(lines[0]); return id ? `https://youtu.be/${id}` : ""; }
        case "image": return /^https?:\/\//.test(lines[0]) ? `![${(caption ?? "").replace(/\s+/g, " ").trim()}](${lines[0]})` : "";
        default: return lines.join("\n");
      }
    })
    .filter(Boolean)
    .join("\n\n");
}

/** Storage paths of the photos inside a story that live in the given public bucket, so they can be deleted with it. */
export function storyPhotos(body: string | null, bucket: string): string[] {
  const mark = `/storage/v1/object/public/${bucket}/`;
  return parseStory(body ?? "").flatMap((b) => (b.kind === "image" && b.src.includes(mark) ? [decodeURIComponent(b.src.split(mark)[1])] : []));
}
