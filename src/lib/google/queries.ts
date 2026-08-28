import type { SupabaseClient } from "@supabase/supabase-js";

// Same "take the caller's already-created client" pattern as
// lib/items/queries.ts -- RLS scopes this to the caller's own row already,
// the explicit user_id filter is just defense in depth.
export async function isGoogleCalendarConnected(
  supabase: SupabaseClient,
  userId: string,
): Promise<boolean> {
  const { data, error } = await supabase
    .from("google_tokens")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data !== null;
}
