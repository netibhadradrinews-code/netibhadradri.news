import { createBrowserClient } from "@supabase/ssr";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;

// The browser talks to Supabase through this site (/supabase, see next.config.ts): some Indian
// networks block *.supabase.co, which showed up as "Failed to fetch" when saving.
// The cookie keeps Supabase's own name so the server still finds the login.
export const createClient = () =>
  createBrowserClient(
    typeof window === "undefined" ? url : `${location.origin}/supabase`,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { cookieOptions: { name: `sb-${new URL(url).hostname.split(".")[0]}-auth-token` } },
  );
