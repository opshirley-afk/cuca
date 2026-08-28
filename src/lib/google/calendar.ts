// Thin wrapper around the Calendar API -- plain fetch, no SDK, same posture
// as lib/google/oauth.ts. Pure functions (access token in, no Supabase),
// deliberately kept separate from lib/google/sync.ts so this stays testable
// with mocked fetch alone.
const EVENTS_URL = "https://www.googleapis.com/calendar/v3/calendars/primary/events";
const EVENT_DURATION_MS = 60 * 60 * 1000; // no separate duration field in the
// schema (due_at is a single point in time) -- default every event to 1h.

// Creates an event on the connected account's primary calendar. Returns the
// new event's id, or null on any failure (bad token, network error,
// malformed response) -- never throws, since this must not block item
// creation/editing.
export async function createCalendarEvent(
  accessToken: string,
  { summary, startIso }: { summary: string; startIso: string },
): Promise<string | null> {
  try {
    const endIso = new Date(new Date(startIso).getTime() + EVENT_DURATION_MS).toISOString();

    const response = await fetch(EVENTS_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        summary,
        start: { dateTime: startIso },
        end: { dateTime: endIso },
      }),
    });

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as { id?: unknown };
    if (typeof data.id !== "string" || !data.id) {
      return null;
    }

    return data.id;
  } catch {
    return null;
  }
}

// Best-effort delete -- swallows every failure, including "already gone"
// (404), since none of those are worth surfacing to the caller.
export async function deleteCalendarEvent(accessToken: string, eventId: string): Promise<void> {
  try {
    await fetch(`${EVENTS_URL}/${encodeURIComponent(eventId)}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  } catch {
    // best-effort -- nothing to recover, item is already gone from the app
  }
}
