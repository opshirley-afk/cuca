// Shared, pure date/time utilities. Not triage-specific -- items/validation
// will need the same local<->offset conversion once manual due_at editing
// exists, so this lives outside lib/triage rather than behind its index.ts.

export const TIMEZONE = "America/Sao_Paulo";

// Brazil abolished daylight saving time in 2019, so America/Sao_Paulo has
// used a fixed -03:00 offset since. A hardcoded constant is correct for
// that reality -- if TIMEZONE ever changes to a DST-observing zone, this
// needs to become a real offset calculation instead of a literal.
const TIMEZONE_OFFSET = "-03:00";

const LOCAL_DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const LOCAL_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// Converts a naive "YYYY-MM-DDTHH:mm" wall-clock string (assumed to be in
// TIMEZONE) into an offset-qualified ISO string that a Postgres timestamptz
// column and JS Date both parse unambiguously. Returns null for anything
// that doesn't match the expected shape or isn't a real date/time -- the
// single validation point callers rely on.
export function localToOffsetIso(local: string | null | undefined): string | null {
  if (!local || !LOCAL_DATETIME_RE.test(local)) {
    return null;
  }

  const iso = `${local}:00${TIMEZONE_OFFSET}`;
  return Number.isNaN(Date.parse(iso)) ? null : iso;
}

// Resolves triage's due_at_local into a stored due_at plus whether it's a
// genuine date+time or just a date. A bare "YYYY-MM-DD" (no real hour was
// implied) becomes local midnight with all_day: true, instead of faking a
// clock time -- callers that care whether a time is real (e.g. the
// appointment tie-break rule) key off all_day, not off due_at being non-null.
export function resolveDueAt(local: string | null | undefined): {
  due_at: string | null;
  all_day: boolean;
} {
  if (typeof local === "string" && LOCAL_DATE_RE.test(local)) {
    const iso = `${local}T00:00:00${TIMEZONE_OFFSET}`;
    return Number.isNaN(Date.parse(iso)) ? { due_at: null, all_day: false } : { due_at: iso, all_day: true };
  }

  return { due_at: localToOffsetIso(local), all_day: false };
}

// Formats a stored due_at (offset ISO string) for display, local to
// TIMEZONE -- e.g. "28/08 15:00", or just "28/08" when allDay is true (the
// time component is a midnight placeholder, not real). Returns null for
// anything unparseable.
export function formatDueAt(dueAt: string | null, allDay: boolean): string | null {
  if (!dueAt) {
    return null;
  }

  const date = new Date(dueAt);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const parts = new Intl.DateTimeFormat("pt-BR", {
    timeZone: TIMEZONE,
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";

  return allDay ? `${get("day")}/${get("month")}` : `${get("day")}/${get("month")} ${get("hour")}:${get("minute")}`;
}

// A short "now" line for the triage prompt: today's date, weekday, and
// current time, all local to TIMEZONE -- gives the model a real anchor to
// resolve relative expressions ("sexta-feira", "amanhã") against.
export function describeNow(reference: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("pt-BR", {
    timeZone: TIMEZONE,
    weekday: "long",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(reference);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";

  const weekday = get("weekday");
  const date = `${get("day")}/${get("month")}/${get("year")}`;
  const time = `${get("hour")}:${get("minute")}`;

  return `hoje é ${weekday}, ${date}, agora são ${time} (${TIMEZONE})`;
}
