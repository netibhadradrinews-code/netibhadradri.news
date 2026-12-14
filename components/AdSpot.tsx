import { adFor, type AdSlot } from "@/lib/ads";

// One ad space. Shows a running ad from the admin's Ads page, or nothing at all.
// shortcut: Google AdSense isn't wired in yet; once approved, render its <ins class="adsbygoogle"> here when there is no own ad.
export default async function AdSpot({ slot }: { slot: AdSlot }) {
  const ad = await adFor(slot).catch(() => null); // an ad must never take the page down
  if (!ad) return null;
  const img = <img src={ad.image} alt={ad.advertiser} loading="lazy" />;
  return (
    <aside className={`ad ad-${slot}`} aria-label="ప్రకటన">
      <small>ప్రకటన</small>
      {ad.link ? <a href={ad.link} target="_blank" rel="sponsored noopener">{img}</a> : img}
    </aside>
  );
}
