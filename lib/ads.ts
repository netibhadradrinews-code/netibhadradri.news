import { anon } from "@/lib/supabase/anon";

export const ADS_BUCKET = "ads";
// Where ads can show. Each place shows one running ad, picked at random when there are several.
export const AD_SLOTS = {
  "home-top": "Home page, under the menu (wide banner)",
  "home-middle": "Home page, between the news sections",
  article: "Article pages, under the story",
} as const;
export type AdSlot = keyof typeof AD_SLOTS;

export type Ad = { id: number; advertiser: string; image_path: string; link: string | null };

export async function adFor(slot: AdSlot): Promise<(Ad & { image: string }) | null> {
  const { data } = await anon().from("ads").select("id, advertiser, image_path, link").eq("slot", slot);
  if (!data?.length) return null;
  const ad = data[Math.floor(Math.random() * data.length)];
  return { ...ad, image: anon().storage.from(ADS_BUCKET).getPublicUrl(ad.image_path).data.publicUrl };
}
