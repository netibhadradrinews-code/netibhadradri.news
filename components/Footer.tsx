import Link from "next/link";
import { menu, site } from "@/site.config";

export default function Footer() {
  return (
    <footer className="site-foot">
      <div className="wrap">
        <img src="/logo.webp" alt={site.name} width={1440} height={653} />
        <nav aria-label="ఫుటర్ మెనూ">
          {menu.map((m) => <Link key={m.href} href={m.href}>{m.label}</Link>)}
        </nav>
        <nav aria-label="సైట్ వివరాలు">
          <Link href="/about">మా గురించి</Link>
          <Link href="/contact">సంప్రదించండి</Link>
          <Link href="/privacy">గోప్యతా విధానం</Link>
        </nav>
        <p className="promo">
          ప్రకటనలు &amp; ప్రమోషన్ల కోసం సంప్రదించండి: <a href={`mailto:${site.promoEmail}`}>{site.promoEmail}</a>
        </p>
        <p>© {new Date().getFullYear()} {site.name}. {site.tagline}</p>
      </div>
    </footer>
  );
}
