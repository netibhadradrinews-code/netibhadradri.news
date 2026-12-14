import Link from "next/link";
import InfoPage from "@/components/InfoPage";
import { site } from "@/site.config";

export const dynamic = "force-dynamic";
export const metadata = { title: "మా గురించి" };

export default function About() {
  return (
    <InfoPage title="మా గురించి">
      <p>
        <b>{site.name}</b> భద్రాద్రి కొత్తగూడెం జిల్లా, భద్రాచలం మరియు గోదావరి పరివాహక ప్రాంత ప్రజల కోసం తెలుగులో వార్తలు అందించే
        స్థానిక వార్తా వెబ్‌సైట్. &ldquo;{site.tagline}&rdquo; అనేదే మా లక్ష్యం.
      </p>
      <p>
        స్థానిక సంఘటనలు, రాజకీయాలు, క్రైమ్, సినిమా, తెలంగాణ మరియు ఆంధ్రప్రదేశ్ ముఖ్య వార్తలు, వీడియోలను మా విలేకరులు
        నేరుగా సేకరించి ప్రచురిస్తారు. ప్రతి వార్తను ప్రచురించే ముందు మా సంపాదక బృందం పరిశీలిస్తుంది.
      </p>
      <p>వార్తలు, సూచనలు లేదా ప్రకటనల కోసం <Link href="/contact">మమ్మల్ని సంప్రదించండి</Link>.</p>
    </InfoPage>
  );
}
