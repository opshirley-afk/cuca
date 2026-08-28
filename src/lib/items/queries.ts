import type { SupabaseClient } from "@supabase/supabase-js";
import type { Item } from "@/lib/items/types";

// Takes the caller's already-created client (the same one used for the auth
// check) rather than constructing its own. RLS scopes rows to auth.uid()
// automatically — no explicit user_id filter needed here.
export async function listItems(supabase: SupabaseClient): Promise<Item[]> {
  const { data, error } = await supabase
    .from("items")
    .select("id, title, type, areas, triage_state, due_at, all_day, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return data ?? [];
}
