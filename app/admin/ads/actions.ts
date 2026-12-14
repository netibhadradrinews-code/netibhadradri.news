"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { ADS_BUCKET } from "@/lib/ads";

// Row level security only lets super admins change ads, so no extra check is needed here.
export async function setAdActive(id: number, active: boolean) {
  const supabase = await createClient();
  const { error } = await supabase.from("ads").update({ active }).eq("id", id);
  if (error) throw error;
  revalidatePath("/admin/ads");
}

export async function deleteAd(id: number) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("ads").delete().eq("id", id).select("image_path").single();
  if (error) throw error;
  await supabase.storage.from(ADS_BUCKET).remove([data.image_path]);
  revalidatePath("/admin/ads");
}
