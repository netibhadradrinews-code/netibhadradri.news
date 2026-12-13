import { redirect } from "next/navigation";

// The admin panel is news and videos only; the e-paper section was removed.
export default function AdminHome() {
  redirect("/admin/news");
}
