import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Tailwind is used by the admin pages only (app/admin/admin.css).
  // The browser reaches Supabase through this site, since some Indian networks block supabase.co.
  async rewrites() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    return url ? [{ source: "/supabase/:path*", destination: `${new URL(url).origin}/:path*` }] : [];
  },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
