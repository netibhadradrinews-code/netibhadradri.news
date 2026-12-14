import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ArticleForm from "./article-form";

// /admin/news/new or /admin/news/<id>
export default async function EditArticle({ params }: PageProps<"/admin/news/[id]">) {
  const { id } = await params;
  let article = null;
  const supabase = await createClient();
  const { data: canPublish } = await supabase.rpc("is_super_admin");
  if (id !== "new") {
    if (!/^\d{1,9}$/.test(id)) notFound();
    const { data, error } = await supabase.from("articles").select("*").eq("id", Number(id)).maybeSingle();
    if (error) throw error;
    if (!data) notFound();
    article = data;
  }
  return (
    <main className="mx-auto max-w-7xl p-4 pb-20 sm:p-6">
      <Link href="/admin/news" className="text-sm underline">← News & videos</Link>
      <h1 className="my-4 text-2xl font-semibold">{article ? "Edit article" : "New article"}</h1>
      {article?.published && !canPublish
        ? <p>This story is live or scheduled. Only a super admin can change it.</p>
        : <ArticleForm key={id} article={article} canPublish={!!canPublish} />}
    </main>
  );
}
