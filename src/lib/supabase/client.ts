import { createBrowserClient } from "@supabase/ssr";

// Browser client — used from Client Components. Must only ever read the
// NEXT_PUBLIC_* (publishable/anon) key. Never import SUPABASE_SERVICE_ROLE_KEY
// here, or anything that imports it — that key must never reach the browser.
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
