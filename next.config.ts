import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Stops other sites from showing the admin login inside a frame (clickjacking) and from sniffing file types.
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    }];
  },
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
