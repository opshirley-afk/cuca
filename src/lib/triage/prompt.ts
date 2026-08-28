import { AREA_CATALOG, TYPE_CATALOG } from "@/lib/triage/constants";
import { TIMEZONE, describeNow } from "@/lib/datetime";

// Pure — builds the text sent to the model. Kept separate from the request
// shape (response-schema.ts) and the SDK call (classify.ts) so the prompt
// itself is easy to read and tweak. `reference` defaults to the real clock
// but is overridable so the "now" line is testable.
export function buildTriagePrompt(
  text: string,
  reference: Date = new Date(),
): { system: string; user: string } {
  const typeLines = TYPE_CATALOG.map((t) => `- ${t.code} (${t.label}): ${t.definition}`).join("\n");
  const areaLines = AREA_CATALOG.map((a) => `- ${a.label}: ${a.hint}`).join("\n");

  const system = `You triage captures for a personal "second brain" app. The user throws in \
short, terse notes on the go — infer from context and judgment, don't demand well-formed input.

Context: ${describeNow(reference)}.

Classify the capture into exactly one TYPE and 1-2 AREAS (theme), extract a due date/time if one
is implied, and report your confidence.

TYPES:
${typeLines}

Tie-break rules:
- Appointment vs task: it's an appointment ONLY if it has a date AND a time (it happens at a
  moment). A capture with only a deadline (no specific hour) stays a task.
- Task vs note: is there an action to perform -> task. Only to keep/consult -> note. Content to
  read/watch/listen defaults to note.
- Project vs collection: members would be tasks-to-do -> project. Members would be ideas to
  decide -> collection.
- Note vs collection: a single standalone reference -> note. A theme that accumulates fragments
  over time to mature -> collection.

AREAS (pick 1-2 that best fit the theme):
${areaLines}

DUE DATE/TIME:
Resolve relative expressions ("sexta-feira", "amanhã", "daqui a 2 horas") against the context
above, local to ${TIMEZONE}. Return due_at_local as "YYYY-MM-DDTHH:mm" (24h) when a specific
hour is implied, or "YYYY-MM-DD" when only a date is implied with no specific hour -- never
invent a time that wasn't implied. Return null if the capture doesn't imply any date/time.

Return a confidence between 0 and 1 reflecting how sure you are of BOTH the type and the area(s).
When genuinely unsure, still return your best guess — never omit type or areas — but reflect the
uncertainty in a lower confidence score.`;

  return { system, user: text };
}
