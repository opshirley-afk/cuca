import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// Server client — used from Server Components, Server Actions and Route
// Handlers. Reads the same publishable/anon key as the browser client; RLS
// (auth.uid()) is what scopes access, not the key.
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Called from a Server Component, which can't write cookies.
            // Harmless as long as the proxy also refreshes the session
            // (see src/lib/supabase/proxy.ts) — it always does here.
          }
        },
      },
    },
  );
}
