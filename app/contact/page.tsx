import InfoPage from "@/components/InfoPage";
import { site } from "@/site.config";

export const dynamic = "force-dynamic";
export const metadata = { title: "సంప్రదించండి" };

export default function Contact() {
  const mail = <a href={`mailto:${site.promoEmail}`}>{site.promoEmail}</a>;
  return (
    <InfoPage title="సంప్రదించండి">
      <p>{site.name} బృందాన్ని ఈమెయిల్ ద్వారా సంప్రదించవచ్చు: {mail}</p>
      <h2>ప్రకటనలు &amp; ప్రమోషన్లు</h2>
      <p>
        మీ వ్యాపారం లేదా కార్యక్రమం గురించి మా వెబ్‌సైట్‌లో ప్రకటన ఇవ్వాలనుకుంటే {mail} కు మెయిల్ చేయండి.
        ప్రకటన చిత్రం, మీ ఫోన్ నంబర్ మరియు ఎన్ని రోజులు చూపించాలో తెలియజేయండి.
      </p>
      <h2>వార్తలు &amp; సూచనలు</h2>
      <p>మీ ప్రాంతంలో జరిగిన వార్త, ఫోటో లేదా వీడియో పంపాలనుకుంటే, లేదా ఏదైనా వార్తలో పొరపాటు కనిపిస్తే అదే మెయిల్‌కు తెలియజేయండి.</p>
    </InfoPage>
  );
}
