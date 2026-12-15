import { createClient } from "@/lib/supabase/server";
import { fileUrl } from "@/lib/supabase/anon";
import { AD_SLOTS, ADS_BUCKET, type AdSlot } from "@/lib/ads";
import AdminNav from "../nav";
import ConfirmButton from "../confirm-button";
import AdForm from "./ad-form";
import { deleteAd, setAdActive } from "./actions";

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }); // YYYY-MM-DD, Indian date

export default async function AdsAdmin() {
  const supabase = await createClient();
  const { data: isSuper } = await supabase.rpc("is_super_admin");
  if (!isSuper) {
    return <main className="mx-auto max-w-5xl p-4 sm:p-6"><AdminNav /><p>Only a super admin can manage ads.</p></main>;
  }
  const { data: ads, error } = await supabase.from("ads").select("*").order("created_at", { ascending: false });
  if (error) throw error;
  const t = today();

  return (
    <main className="mx-auto max-w-5xl p-4 sm:p-6">
      <AdminNav />
      <h1 className="mb-4 text-2xl font-semibold">Ads</h1>
      <AdForm />
      <ul className="mt-6 divide-y border-y">
        {ads.length === 0 && <li className="py-3">No ads yet.</li>}
        {ads.map((a) => {
          const status = !a.active ? "Off" : a.starts_on && a.starts_on > t ? "Starts later" : a.ends_on && a.ends_on < t ? "Ended" : "Showing";
          return (
            <li key={a.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center">
              <img src={fileUrl(ADS_BUCKET, a.image_path)} alt="" className="h-16 w-auto max-w-full self-start rounded border object-contain" />
              <div className="flex-1 text-sm">
                <div className="font-medium">{a.advertiser}</div>
                <div className="text-gray-600">{AD_SLOTS[a.slot as AdSlot]}</div>
                <div className="text-gray-600">{a.starts_on ?? "now"} → {a.ends_on ?? "no end"} · <b className={status === "Showing" ? "text-green-700" : "text-gray-500"}>{status}</b></div>
              </div>
              <div className="flex gap-2 text-sm">
                <form action={setAdActive.bind(null, a.id, !a.active)}>
                  <button className="rounded border px-2 py-1">{a.active ? "Switch off" : "Switch on"}</button>
                </form>
                <ConfirmButton action={deleteAd.bind(null, a.id)} message={`Delete the ad for “${a.advertiser}”?`}>Delete</ConfirmButton>
              </div>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
