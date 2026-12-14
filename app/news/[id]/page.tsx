import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { site } from "@/site.config";
import { cardImage, getArticle, inCategory, when } from "@/lib/news";
import Masthead from "@/components/Masthead";
import Footer from "@/components/Footer";
import ArticleCard from "@/components/ArticleCard";
import ShareButtons from "@/components/ShareButtons";
import ArticleView from "@/components/ArticleView";
import AdSpot from "@/components/AdSpot";

export const dynamic = "force-dynamic";
type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const a = await getArticle((await params).id);
  if (!a) return {};
  const img = cardImage(a);
  return {
    title: a.title,
    description: a.summary ?? site.tagline,
    openGraph: { title: a.title, description: a.summary ?? undefined, images: img ? [img] : undefined, type: "article" },
  };
}

export default async function ArticlePage({ params }: { params: Params }) {
  const { id } = await params;
  const a = await getArticle(id);
  if (!a) notFound();
  const related = (await inCategory(a.category, 7)).filter((r) => r.id !== a.id).slice(0, 6);
  const img = cardImage(a);
  const url = `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/news/${a.id}`;

  return (
    <div className="site">
      <Masthead active={`/category/${a.category}`} />
      <main className="wrap story-wrap">
        <ArticleView
          category={a.category} title={a.title} summary={a.summary} reporter={a.reporter} place={a.place}
          time={{ iso: a.publish_at, label: when(a.publish_at) }} youtubeId={a.youtube_id}
          image={a.youtube_id && !a.image_path ? null : img} caption={a.image_caption} body={a.body}
        >
          <ShareButtons url={url} text={a.title} />
          <AdSpot slot="article" />
        </ArticleView>
        {related.length > 0 && (
          <aside className="related">
            <h2>ఇవి కూడా చదవండి</h2>
            {related.map((r) => <ArticleCard key={r.id} a={r} row />)}
          </aside>
        )}
      </main>
      <Footer />
    </div>
  );
}
