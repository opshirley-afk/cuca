// Mirrors the check constraints in schema.sql. Do not add a 6th type or a
// new triage state without an explicit decision logged in CLAUDE.md.
export type ItemType = "appointment" | "task" | "note" | "project" | "collection";

export type TriageState = "captured" | "triaged" | "needs_clarification";

// Columns this slice reads. Extend as more of `items` comes into play.
export type Item = {
  id: string;
  title: string;
  type: ItemType;
  triage_state: TriageState;
  created_at: string;
};
