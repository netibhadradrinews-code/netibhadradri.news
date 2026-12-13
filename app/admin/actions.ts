"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { NEWS_BUCKET } from "@/lib/news";
import { storyPhotos } from "@/lib/story";

// Returns the error and the typed email, so the form can keep it after React resets it.
export async function login(_: unknown, form: FormData) {
  const email = String(form.get("email"));
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password: String(form.get("password")) });
  if (error) return { error: error.message, email };
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) {
    await supabase.auth.signOut();
    return { error: "This account is not an admin.", email };
  }
  redirect("/admin/news");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

// Row level security only lets admins change articles, so no extra check is needed here.
export async function setArticlePublished(id: number, published: boolean) {
  const supabase = await createClient();
  const { error } = await supabase.from("articles").update({ published }).eq("id", id);
  if (error) throw error;
  revalidatePath("/admin/news");
}

export async function deleteArticle(id: number) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("articles").delete().eq("id", id).select("image_path, body").single();
  if (error) throw error;
  const files = [...(data.image_path ? [data.image_path] : []), ...storyPhotos(data.body, NEWS_BUCKET)];
  if (files.length) await supabase.storage.from(NEWS_BUCKET).remove(files);
  revalidatePath("/admin/news");
}
