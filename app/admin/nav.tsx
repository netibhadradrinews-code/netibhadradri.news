import { logout } from "./actions";

// Bar at the top of the admin pages.
export default function AdminNav() {
  return (
    <nav className="mb-6 flex flex-wrap items-center gap-2">
      <a href="/admin/news" className="rounded border px-3 py-2">News</a>
      <a href="/admin/ads" className="rounded border px-3 py-2">Ads</a>
      <a href="/" target="_blank" className="px-2 py-2 text-sm underline">View site</a>
      <form action={logout} className="ml-auto"><button className="rounded border px-3 py-2">Sign out</button></form>
    </nav>
  );
}
