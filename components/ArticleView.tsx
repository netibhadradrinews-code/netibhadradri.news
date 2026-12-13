import Link from "next/link";
import { categoryLabel } from "@/site.config";
import StoryBody from "./StoryBody";

// The article as readers see it. The news page and the admin's live preview both use this, so they always match.
export default function ArticleView(a: {
  category: string; title: string; summary?: string | null; reporter?: string | null; place?: string | null;
  time?: { iso: string; label: string }; youtubeId?: string | null; image?: string | null; caption?: string | null; body?: string | null;
  children?: React.ReactNode;
}) {
  const photo = a.image && (
    <figure><img className="hero" src={a.image} alt={a.caption ?? ""} />{a.caption && <figcaption>{a.caption}</figcaption>}</figure>
  );
  return (
    <article className="story">
      <Link href={`/category/${a.category}`} className="cat">{categoryLabel(a.category)}</Link>
      <h1>{a.title}</h1>
      {a.summary && <p className="dek">{a.summary}</p>}
      <p className="byline">
        {a.reporter && <span>✍ {a.reporter}</span>}
        {a.place && <span>📍 {a.place}</span>}
        {a.time && <time dateTime={a.time.iso}>{a.time.label}</time>}
      </p>
      {a.youtubeId ? (
        <div className="yt">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${a.youtubeId}?rel=0`}
            title={a.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
      ) : photo}
      {a.body && <StoryBody body={a.body} />}
      {a.youtubeId && photo}
      {a.children}
    </article>
  );
}
