import InfoPage from "@/components/InfoPage";
import { site } from "@/site.config";

export const dynamic = "force-dynamic";
export const metadata = { title: "గోప్యతా విధానం" };

// shortcut: once Google AdSense is approved, keep the Google ads section below; it is what AdSense's policy requires.
export default function Privacy() {
  return (
    <InfoPage title="గోప్యతా విధానం (Privacy Policy)">
      <p>{site.name} ({process.env.NEXT_PUBLIC_SITE_URL ?? "ఈ వెబ్‌సైట్"}) సందర్శకుల గోప్యతను గౌరవిస్తుంది. ఈ పేజీ మేము ఏ సమాచారం సేకరిస్తామో, దాన్ని ఎలా వాడుతామో వివరిస్తుంది.</p>
      <h2>మేము సేకరించే సమాచారం</h2>
      <p>
        వార్తలు చదవడానికి మీరు ఖాతా తెరవాల్సిన అవసరం లేదు, మేము మీ పేరు లేదా ఫోన్ నంబర్ వంటి వ్యక్తిగత వివరాలు అడగము.
        సైట్ సరిగా పనిచేయడానికి, భద్రత కోసం మా హోస్టింగ్ సర్వర్లు IP చిరునామా, బ్రౌజర్ రకం, సందర్శించిన పేజీ వంటి సాధారణ లాగ్ వివరాలను నమోదు చేయవచ్చు.
      </p>
      <h2>కుకీలు మరియు ప్రకటనలు</h2>
      <p>
        ఈ సైట్‌లో ప్రకటనలు చూపిస్తాము. Google సహా మూడవ పక్ష ప్రకటన సంస్థలు మీరు ఈ సైట్ మరియు ఇతర సైట్‌లను సందర్శించిన వివరాల ఆధారంగా
        ప్రకటనలు చూపించడానికి కుకీలను వాడవచ్చు. Google యొక్క ప్రకటన కుకీల వల్ల Google మరియు దాని భాగస్వాములు మీకు తగిన ప్రకటనలు చూపగలుగుతారు.
        మీరు <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener">Google ప్రకటన సెట్టింగ్‌లు</a> లో వ్యక్తిగతీకరించిన ప్రకటనలను ఆపివేయవచ్చు,
        లేదా <a href="https://www.aboutads.info" target="_blank" rel="noopener">www.aboutads.info</a> ద్వారా ఇతర సంస్థల కుకీలను ఆపవచ్చు.
      </p>
      <h2>బయటి లింకులు</h2>
      <p>వార్తల్లోని YouTube వీడియోలు, ప్రకటనల లింకులు ఇతర సైట్‌లకు తీసుకెళ్తాయి. ఆ సైట్‌ల గోప్యతా విధానాలకు మేము బాధ్యులం కాదు.</p>
      <h2>పిల్లలు</h2>
      <p>మేము 13 ఏళ్లలోపు పిల్లల నుంచి తెలిసి ఎలాంటి వ్యక్తిగత సమాచారం సేకరించము.</p>
      <h2>మార్పులు మరియు సంప్రదింపు</h2>
      <p>ఈ విధానాన్ని అవసరమైనప్పుడు ఈ పేజీలో మారుస్తాము. ప్రశ్నలు ఉంటే <a href={`mailto:${site.promoEmail}`}>{site.promoEmail}</a> కు మెయిల్ చేయండి.</p>
    </InfoPage>
  );
}
