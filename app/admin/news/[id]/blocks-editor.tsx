"use client";

import { Fragment, useRef, useState } from "react";
import { youtubeId } from "@/lib/youtube";
import type { EditBlock, EditKind } from "@/lib/story";

// One block of the story in the editor; key keeps React's inputs attached to the right block when blocks move.
export type Item = EditBlock & { key: number; busy?: boolean };
let nextKey = 1;
export const item = (b: EditBlock): Item => ({ ...b, key: nextKey++ });

const ADD: { kind: EditKind; label: string }[] = [
  { kind: "p", label: "¶ Text" },
  { kind: "image", label: "🖼 Photo" },
  { kind: "video", label: "▶ Video" },
  { kind: "h2", label: "H Heading" },
  { kind: "quote", label: "❝ Quote" },
  { kind: "list", label: "• List" },
];
const NAME: Record<EditKind, string> = {
  p: "Paragraph", h2: "Subheading", quote: "Quote", list: "List: one item per line", image: "Photo", video: "YouTube video",
};
const chip = "flex min-h-10 cursor-pointer items-center rounded-full border bg-white px-3 text-sm font-medium active:bg-gray-100";
const icon = "flex h-9 w-9 items-center justify-center rounded border bg-white text-base disabled:opacity-30";
const field = "w-full rounded border px-3 py-2 text-base";

// Gutenberg-style story editor: a list of blocks, with "+" between them to add text, a photo or a video anywhere.
export default function BlocksEditor({ items, setItems, upload }: {
  items: Item[];
  setItems: React.Dispatch<React.SetStateAction<Item[]>>;
  upload: (file: File) => Promise<string>;
}) {
  const [open, setOpen] = useState<number | null>(null); // where a "+" menu is open (block index)
  const [error, setError] = useState("");
  const inputs = useRef(new Map<number, HTMLTextAreaElement | HTMLInputElement>());
  const focusKey = useRef<number | null>(null);

  const patch = (key: number, p: Partial<Item>) => setItems((l) => l.map((b) => (b.key === key ? { ...b, ...p } : b)));
  const insert = (at: number, b: Item) => {
    setItems((l) => [...l.slice(0, at), b, ...l.slice(at)]);
    setOpen(null);
  };
  const move = (i: number, by: -1 | 1) => setItems((l) => {
    const c = [...l];
    [c[i], c[i + by]] = [c[i + by], c[i]];
    return c;
  });
  const remove = (b: Item) => {
    if ((b.text.trim() || b.caption?.trim()) && !confirm(`Remove this ${NAME[b.kind].split(":")[0].toLowerCase()}?`)) return;
    setItems((l) => l.filter((x) => x.key !== b.key));
  };

  async function photo(file: File | undefined, at: number, key?: number) {
    if (!file) return;
    let k = key;
    if (k === undefined) {
      const b = item({ kind: "image", text: "", caption: "" });
      k = b.key;
      insert(at, { ...b, busy: true });
    } else patch(k, { busy: true });
    setError("");
    try {
      patch(k, { text: await upload(file), busy: false });
    } catch (e) {
      patch(k, { busy: false });
      setError(`Photo upload failed: ${e instanceof Error ? e.message : e}`);
    }
  }

  // Wraps the selected words of a text block in **bold** marks.
  function bold(b: Item) {
    const el = inputs.current.get(b.key);
    if (!el) return;
    const [s, e] = [el.selectionStart ?? b.text.length, el.selectionEnd ?? b.text.length];
    const word = b.text.slice(s, e) || "text";
    patch(b.key, { text: b.text.slice(0, s) + "**" + word + "**" + b.text.slice(e) });
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(s + 2, s + 2 + word.length); });
  }

  const remember = (key: number) => (el: HTMLTextAreaElement | HTMLInputElement | null) => {
    if (!el) return void inputs.current.delete(key);
    inputs.current.set(key, el);
    if (focusKey.current === key) { focusKey.current = null; el.focus(); }
  };

  const menu = (at: number) => (
    <div className="flex flex-wrap gap-2 rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 p-2">
      {ADD.map((a) => a.kind === "image" ? (
        <label key={a.kind} className={chip}>
          {a.label}
          <input type="file" accept="image/*" className="sr-only" aria-label="Add a photo"
            onChange={(e) => { photo(e.target.files?.[0], at); e.target.value = ""; }} />
        </label>
      ) : (
        <button key={a.kind} type="button" className={chip}
          onClick={() => { const b = item({ kind: a.kind, text: "" }); focusKey.current = b.key; insert(at, b); }}>
          {a.label}
        </button>
      ))}
      {open === at && <button type="button" onClick={() => setOpen(null)} className="ml-auto px-2 text-sm text-gray-500">Close</button>}
    </div>
  );

  function body(b: Item) {
    const id = b.kind === "video" && b.text.trim() ? youtubeId(b.text) : null;
    switch (b.kind) {
      case "h2":
        return <input ref={remember(b.key)} value={b.text} onChange={(e) => patch(b.key, { text: e.target.value })}
          placeholder="Subheading" aria-label="Subheading" className={`${field} font-semibold`} />;
      case "video":
        return (
          <div className="flex flex-col gap-2">
            <input ref={remember(b.key)} value={b.text} onChange={(e) => patch(b.key, { text: e.target.value })} inputMode="url"
              placeholder="Paste the YouTube link here" aria-label="YouTube link" className={field} />
            {b.text.trim() && !id && <p className="text-sm text-red-600">Not a YouTube link yet. In the YouTube app tap Share → Copy link.</p>}
            {id && <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="Video thumbnail" className="w-40 rounded" />}
          </div>
        );
      case "image":
        return (
          <div className="flex flex-col gap-2">
            {b.busy ? <p className="py-6 text-center text-gray-600">Uploading photo…</p>
              : b.text ? <img src={b.text} alt="" className="max-h-56 w-full rounded object-contain" />
              : <p className="text-sm text-gray-600">No photo yet.</p>}
            <label className={`${chip} self-start`}>
              {b.text ? "Change photo" : "Choose photo"}
              <input type="file" accept="image/*" className="sr-only"
                onChange={(e) => { photo(e.target.files?.[0], 0, b.key); e.target.value = ""; }} />
            </label>
            <input value={b.caption ?? ""} onChange={(e) => patch(b.key, { caption: e.target.value })}
              placeholder="Photo caption (optional)" aria-label="Photo caption" className={field} />
          </div>
        );
      default:
        return <textarea ref={remember(b.key)} value={b.text} onChange={(e) => patch(b.key, { text: e.target.value })} rows={3}
          aria-label={NAME[b.kind]} placeholder={b.kind === "list" ? "First point\nSecond point" : b.kind === "quote" ? "What they said" : "Type the paragraph…"}
          className={`${field} min-h-24 [field-sizing:content] ${b.kind === "quote" ? "border-l-4 border-l-red-700" : ""}`} />;
    }
  }

  return (
    <div className="flex flex-col gap-2" id="story-blocks">
      {items.map((b, i) => (
        <Fragment key={b.key}>
          {i > 0 && (open === i ? menu(i) : (
            <button type="button" onClick={() => setOpen(i)} aria-label="Add a block here"
              className="-my-1 self-center rounded-full border bg-white px-3 py-0.5 text-sm text-gray-500">+ add here</button>
          ))}
          <div className="rounded-lg border bg-white" data-block={b.kind}>
            <div className="flex items-center gap-1 border-b bg-gray-50 px-2 py-1">
              <span className="mr-auto text-sm font-medium text-gray-600">{NAME[b.kind]}</span>
              {(b.kind === "p" || b.kind === "quote" || b.kind === "list") && (
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => bold(b)} className={`${icon} font-bold`} title="Bold" aria-label="Bold">B</button>
              )}
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className={icon} title="Move up" aria-label="Move up">↑</button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} className={icon} title="Move down" aria-label="Move down">↓</button>
              <button type="button" onClick={() => remove(b)} className={`${icon} text-red-700`} title="Remove" aria-label="Remove">✕</button>
            </div>
            <div className="p-2">{body(b)}</div>
          </div>
        </Fragment>
      ))}
      <p className="mt-1 text-sm text-gray-600">{items.length ? "Add more:" : "Start the story: add a paragraph, a photo or a video."}</p>
      {menu(items.length)}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
