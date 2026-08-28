// Orchestrates lib/google/oauth.ts + lib/google/calendar.ts against Supabase.
// Kept separate from those two (which stay pure/fetch-only) because this
// layer needs a Supabase client -- mirrors why actions.ts itself isn't unit
// tested: the wiring here is Supabase-shaped, not pure logic.
import type { SupabaseClient } from "@supabase/supabase-js";
import { refreshAccessToken } from "@/lib/google/oauth";
import { getRefreshToken } from "@/lib/google/queries";
import { createCalendarEvent, deleteCalendarEvent } from "@/lib/google/calendar";

// Creates a Calendar event for an appointment item and stores the returned
// google_event_id back on the row. Every step logs and returns on failure
// instead of throwing -- this runs from background/best-effort call sites
// (createItem's after(), resolveItem) and must never break the item
// create/edit flow it's attached to.
export async function syncAppointmentToCalendar(
  supabase: SupabaseClient,
  userId: string,
  item: { id: string; title: string; due_at: string | null; all_day: boolean },
): Promise<void> {
  // An appointment needs a genuine date+time. all_day means due_at is a
  // midnight placeholder, not a real moment -- validate.ts's contradiction
  // check should already keep this from reaching here as type='appointment',
  // but guard it here too rather than trust that invariant blindly.
  if (!item.due_at || item.all_day) {
    return;
  }

  const refreshToken = await getRefreshToken(supabase, userId);
  if (!refreshToken) {
    return; // not connected -- nothing to sync
  }

  const accessToken = await refreshAccessToken(refreshToken);
  if (!accessToken) {
    console.error("calendar sync: failed to refresh access token", { itemId: item.id });
    return;
  }

  const eventId = await createCalendarEvent(accessToken, {
    summary: item.title,
    startIso: item.due_at,
  });
  if (!eventId) {
    console.error("calendar sync: failed to create event", { itemId: item.id });
    return;
  }

  const { error } = await supabase
    .from("items")
    .update({ google_event_id: eventId })
    .eq("id", item.id)
    .eq("user_id", userId);

  if (error) {
    console.error("calendar sync: failed to store google_event_id", { itemId: item.id, error });
  }
}

// Deletes the Calendar event backing a (now-deleted) item. Best-effort, same
// swallow-and-log posture -- the item is already gone from the app either way.
export async function deleteCalendarEventForItem(
  supabase: SupabaseClient,
  userId: string,
  googleEventId: string,
): Promise<void> {
  const refreshToken = await getRefreshToken(supabase, userId);
  if (!refreshToken) {
    return;
  }

  const accessToken = await refreshAccessToken(refreshToken);
  if (!accessToken) {
    console.error("calendar sync: failed to refresh access token for delete", { googleEventId });
    return;
  }

  await deleteCalendarEvent(accessToken, googleEventId);
}
