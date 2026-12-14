"use client";

import { useDeferredValue, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { categoryLabel, site } from "@/site.config";
import { youtubeId } from "@/lib/youtube";
import ArticleView from "@/components/ArticleView";
import { fromEditBlocks, storyPhotos, toEditBlocks } from "@/lib/story";
import BlocksEditor, { item, type Item } from "./blocks-editor";
import PlacePicker, { type Slot } from "./place-picker";

const BUCKET = "news"; // lib/news.ts NEWS_BUCKET; not imported because that file pulls in the server-side client
const MAX_WIDTH = 1600;

type Article = {
  id: number; title: string; summary: string | null; body: string | null; category: string;
  image_path: string | null; image_caption: string | null; youtube_id: string | null; reporter: string | null; place: string | null;
  slot: Slot; breaking: boolean; published: boolean; publish_at: string;
};
type When = "now" | "later" | "draft";

// Phone photos are often 5+ MB: shrink to 1600px WebP in the browser before uploading.
async function toWebp(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_WIDTH / bmp.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not read this photo"))), "image/webp", 0.82),
  );
}

// "YYYY-MM-DDTHH:mm" in the admin's own time zone, for <input type="datetime-local">.
const localInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

export default function ArticleForm({ article, canPublish }: { article: Article | null; canPublish: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [link, setLink] = useState(article?.youtube_id ? `https://youtu.be/${article.youtube_id}` : "");
  const [removeImage, setRemoveImage] = useState(false);
  const [newImage, setNewImage] = useState<string | null>(null);
  const [title, setTitle] = useState(article?.title ?? "");
  const [summary, setSummary] = useState(article?.summary ?? "");
  const [items, setItems] = useState<Item[]>(() => toEditBlocks(article?.body ?? "").map(item));
  // shortcut: a photo uploaded into the story is left in storage if the admin leaves without saving; clean the bucket by hand if it grows.
  const storyUploads = useRef<string[]>([]);
  const [caption, setCaption] = useState(article?.image_caption ?? "");
  const [reporter, setReporter] = useState(article?.reporter ?? "");
  const [place, setPlace] = useState(article?.place ?? "");
  const [category, setCategory] = useState(article?.category ?? site.categories[0].slug);
  const body = fromEditBlocks(items);
  const shown = useDeferredValue({ title, summary, body, reporter, place, category, caption }); // keeps typing smooth on slow phones
  const scheduled = article && new Date(article.publish_at) > new Date();
  const [when, setWhen] = useState<When>(!canPublish ? "draft" : !article ? "now" : !article.published ? "draft" : scheduled ? "later" : "now");
  const [at, setAt] = useState(localInput(scheduled ? new Date(article.publish_at) : new Date(Date.now() + 3600e3)));
  const vid = link.trim() ? youtubeId(link) : null;
  const supabase = createClient();
  const currentImage = newImage ?? (article?.image_path && !removeImage
    ? supabase.storage.from(BUCKET).getPublicUrl(article.image_path).data.publicUrl : null);

  async function uploadPhoto(file: File): Promise<string> {
    const path = `${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.webp`;
    const { error } = await supabase.storage.from(BUCKET).upload(path, await toWebp(file), { contentType: "image/webp" });
    if (error) throw error;
    storyUploads.current.push(path);
    return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (link.trim() && !vid) return setError("That YouTube link doesn't look right. Copy it again from the YouTube app (Share → Copy link).");
    if (when === "later" && !(new Date(at) > new Date())) return setError("Pick a time in the future for a scheduled story.");
    const file = form.get("image") as File;
    setBusy(true);
    setError("");
    let uploaded: string | null = null;
    try {
      if (file?.size) {
        uploaded = `${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.webp`;
        const { error } = await supabase.storage.from(BUCKET).upload(uploaded, await toWebp(file), { contentType: "image/webp" });
        if (error) throw error;
      }
      const oldImage = article?.image_path ?? null;
      const image_path = uploaded ?? (removeImage ? null : oldImage);
      const clean = (v: string) => v.trim() || null;
      // "Publish now" keeps an already-live story's time, so editing it doesn't move it to the top again.
      const keepTime = article?.published && !scheduled;
      const row = {
        title: title.trim(),
        summary: clean(summary),
        body: clean(body),
        category,
        image_path,
        image_caption: image_path ? clean(caption) : null,
        reporter: clean(reporter),
        place: clean(place),
        youtube_id: vid,
        slot: String(form.get("slot")) as Slot,
        breaking: form.get("breaking") === "on",
        published: when !== "draft",
        publish_at: when === "later" ? new Date(at).toISOString() : keepTime ? article.publish_at : new Date().toISOString(),
      };
      const { error } = article
        ? await supabase.from("articles").update({ ...row, updated_at: new Date().toISOString() }).eq("id", article.id)
        : await supabase.from("articles").insert(row);
      if (error) throw error;
      // Photos that are no longer in the story (or never made it in) go too.
      const kept = new Set([image_path, ...storyPhotos(row.body, BUCKET)]);
      const gone = [oldImage, ...storyPhotos(article?.body ?? null, BUCKET), ...storyUploads.current].filter((f): f is string => !!f && !kept.has(f));
      if (gone.length) await supabase.storage.from(BUCKET).remove([...new Set(gone)]);
      router.push("/admin/news");
      router.refresh();
    } catch (err) {
      if (uploaded) await supabase.storage.from(BUCKET).remove([uploaded]);
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  }

  const input = "rounded border px-3 py-2 text-base";
  const choice = (value: When, label: string) => (
    <label className={`flex cursor-pointer items-center gap-2 rounded border px-3 py-2 ${when === value ? "border-black bg-gray-100 font-medium" : ""}`}>
      <input type="radio" name="when" value={value} checked={when === value} onChange={() => setWhen(value)} className="h-4 w-4" />
      {label}
    </label>
  );

  // On a phone the preview sits below the form; the floating button jumps to it and hides while it is on screen.
  const [previewOnScreen, setPreviewOnScreen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setPreviewOnScreen(e.isIntersecting), { threshold: 0.15 });
    io.observe(document.getElementById("live-preview")!);
    return () => io.disconnect();
  }, []);
  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div className="editor-split">
    <form onSubmit={onSubmit} className="flex min-w-0 flex-col gap-4">
      <PlacePicker
        slot={article?.slot ?? "section"}
        breaking={article?.breaking ?? false}
        title={title}
        section={categoryLabel(category)}
        hasVideo={!!vid}
      />

      <label className="flex flex-col gap-1">
        Headline *
        <input name="title" required minLength={3} maxLength={300} value={title} onChange={(e) => setTitle(e.target.value)} className={input} />
      </label>
      <label className="flex flex-col gap-1">
        Section *
        <select name="category" required value={category} onChange={(e) => setCategory(e.target.value)} className={input}>
          {site.categories.map((c) => <option key={c.slug} value={c.slug}>{c.label}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        Short summary (one or two lines, optional)
        <textarea name="summary" rows={2} value={summary} onChange={(e) => setSummary(e.target.value)} className={input} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex min-w-0 flex-col gap-1">
          Reporter (optional)
          <input name="reporter" value={reporter} onChange={(e) => setReporter(e.target.value)} className={input} />
        </label>
        <label className="flex min-w-0 flex-col gap-1">
          Place (optional)
          <input name="place" value={place} onChange={(e) => setPlace(e.target.value)} placeholder="భద్రాచలం" className={input} />
        </label>
      </div>

      <fieldset className="flex min-w-0 flex-col gap-2">
        <legend className="mb-1">Story</legend>
        <BlocksEditor items={items} setItems={setItems} upload={uploadPhoto} />
        <p className="text-xs text-gray-500">Tap “+ add here” between blocks to put a photo, video or text anywhere. To make words bold, select them and tap B.</p>
      </fieldset>

      <fieldset className="flex min-w-0 flex-col gap-2 rounded border p-3">
        <legend className="px-1">Main photo (top of the story and on the home page, optional)</legend>
        {currentImage && (
          <div className="flex items-center gap-3">
            <img src={currentImage} alt="" className="h-20 rounded" />
            {!newImage && <button type="button" onClick={() => setRemoveImage(true)} className="rounded border px-2 py-1 text-sm">Remove photo</button>}
          </div>
        )}
        <input name="image" type="file" accept="image/*" className={`${input} w-full min-w-0`}
          onChange={(e) => { const f = e.target.files?.[0]; setNewImage(f ? URL.createObjectURL(f) : null); }} />
        {currentImage && (
          <input name="image_caption" value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Photo caption (optional)" className={input} />
        )}
      </fieldset>

      <fieldset className="flex min-w-0 flex-col gap-2 rounded border p-3">
        <legend className="px-1">Main YouTube video (optional)</legend>
        <input
          name="youtube"
          value={link}
          onChange={(e) => setLink(e.target.value)}
          placeholder="Paste the YouTube link here"
          inputMode="url"
          className={input}
        />
        {link.trim() && !vid && <p className="text-sm text-red-600">Not a YouTube link yet.</p>}
        {vid && (
          <div className="relative aspect-video overflow-hidden rounded bg-black">
            <iframe src={`https://www.youtube-nocookie.com/embed/${vid}`} title="Video preview" allowFullScreen className="absolute inset-0 h-full w-full" />
          </div>
        )}
        <p className="text-sm text-gray-500">The video plays at the top of the article and shows in the Videos section.</p>
      </fieldset>

      {!canPublish ? <p className="text-sm text-gray-600">Saved as a draft. A super admin will publish it.</p> : (
      <fieldset className="flex min-w-0 flex-col gap-2 rounded border p-3">
        <legend className="px-1">When should it go live?</legend>
        {choice("now", article?.published && !scheduled ? "Live on the site" : "Publish now")}
        {choice("later", "Schedule for later")}
        {when === "later" && (
          <input type="datetime-local" name="publish_at" value={at} onChange={(e) => setAt(e.target.value)} required className={input} />
        )}
        {choice("draft", "Save as draft (hidden from readers)")}
      </fieldset>
      )}

      <button disabled={busy} className="rounded bg-black px-3 py-3 text-white disabled:opacity-50">
        {busy ? "Saving…" : when === "draft" ? "Save draft" : when === "later" ? "Schedule" : article ? "Save changes" : "Post article"}
      </button>
      {error && <p role="alert" className="text-red-600">Could not save: {error}</p>}
    </form>

    {/* Live preview: beside the form on a computer, below it on a phone. Links are inert so a tap can't leave the editor. */}
    <section id="live-preview" aria-label="Live preview" className="min-w-0 scroll-mt-2 overflow-hidden rounded-lg border lg:sticky lg:top-2 lg:max-h-[calc(100vh-1rem)] lg:overflow-y-auto">
      <div className="sticky top-0 z-10 flex items-center justify-between gap-2 bg-black px-3 py-2 text-sm text-white">
        <span>Live preview: how readers will see it</span>
        <button type="button" onClick={() => jump("story-blocks")} className="rounded border border-white px-2 py-1 lg:hidden">✎ Back to editing</button>
      </div>
      <div className="site bg-[#f3f2ef] p-2" onClickCapture={(e) => { if ((e.target as Element).closest("a")) e.preventDefault(); }}>
        <ArticleView
          category={shown.category} title={shown.title.trim() || "Headline"} summary={shown.summary} reporter={shown.reporter} place={shown.place}
          time={{ iso: "", label: when === "later" ? new Date(at).toLocaleString("te-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "ఇప్పుడే" }}
          youtubeId={vid} image={currentImage} caption={shown.caption} body={shown.body}
        />
      </div>
    </section>

    {!previewOnScreen && <button type="button" onClick={() => jump("live-preview")}
      className="fixed bottom-4 right-4 z-20 rounded-full bg-[#c8102e] px-4 py-3 text-white shadow-lg lg:hidden">👁 Preview</button>}
    </div>
  );
}
