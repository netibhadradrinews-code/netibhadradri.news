"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { toWebp } from "@/lib/webp";
import { AD_SLOTS, ADS_BUCKET } from "@/lib/ads";

const input = "w-full rounded border px-3 py-2";

// New ad: banner photo, advertiser, where it shows, optional link and dates.
export default function AdForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const el = e.currentTarget;
    const f = new FormData(el);
    const str = (k: string) => String(f.get(k) ?? "").trim() || null;
    let link = str("link");
    if (link && /^[\d\s+]{10,}$/.test(link)) link = `tel:${link.replace(/\s/g, "")}`; // a phone number
    else if (link && !/^(https?:|tel:|mailto:)/.test(link)) link = `https://${link}`;
    setBusy(true);
    setError("");
    const supabase = createClient();
    const path = `${crypto.randomUUID()}.webp`;
    try {
      const { error: upErr } = await supabase.storage.from(ADS_BUCKET).upload(path, await toWebp(f.get("image") as File, 1200), { contentType: "image/webp" });
      if (upErr) throw upErr;
      const { error: dbErr } = await supabase.from("ads").insert({
        advertiser: str("advertiser"), slot: str("slot"), image_path: path, link,
        starts_on: str("starts_on"), ends_on: str("ends_on"),
      });
      if (dbErr) {
        await supabase.storage.from(ADS_BUCKET).remove([path]);
        throw dbErr;
      }
      el.reset();
      router.refresh();
    } catch (err) {
      setError((err as { message?: string })?.message ?? String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3 rounded border p-3">
      <h2 className="text-lg font-semibold">Add an ad</h2>
      <label className="flex flex-col gap-1">Banner image
        <input type="file" name="image" accept="image/*" required className={input} />
      </label>
      <label className="flex flex-col gap-1">Advertiser name
        <input name="advertiser" required minLength={2} maxLength={120} placeholder="e.g. Sri Rama Textiles" className={input} />
      </label>
      <label className="flex flex-col gap-1">Where it shows
        <select name="slot" className={input}>
          {Object.entries(AD_SLOTS).map(([v, label]) => <option key={v} value={v}>{label}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1">Link when tapped (optional: website, WhatsApp link or phone number)
        <input name="link" placeholder="https://wa.me/91XXXXXXXXXX" className={input} />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1">Start date (optional)<input type="date" name="starts_on" className={input} /></label>
        <label className="flex flex-col gap-1">End date (optional)<input type="date" name="ends_on" className={input} /></label>
      </div>
      <button disabled={busy} className="rounded bg-black px-3 py-3 text-white disabled:opacity-50">{busy ? "Saving…" : "Add ad"}</button>
      {error && <p role="alert" className="text-red-600">Could not save: {error}</p>}
    </form>
  );
}
