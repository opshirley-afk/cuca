import type { ItemType, TriageState } from "@/lib/items/types";
import type { Area } from "@/lib/triage/constants";

// The module's public contract — what every path through classify.ts and
// validate.ts converges on, whether the model succeeded, guessed with low
// confidence, or the whole call failed.
export type TriageResult = {
  type: ItemType;
  areas: Area[];
  triage_state: TriageState;
  confidence: number | null;
  // Offset-qualified ISO string (see lib/datetime.ts), or null when the
  // capture doesn't imply a date/time.
  due_at: string | null;
  // True when due_at only carries a date (no real hour was implied) -- see
  // lib/datetime.ts resolveDueAt. due_at is local midnight in that case.
  all_day: boolean;
};

// What comes back from the model, before validation — deliberately untrusted
// (the model can return anything: wrong shape, hallucinated labels, missing
// fields). validate.ts is the only place allowed to treat this as real data.
export type RawTriageResponse = {
  type?: unknown;
  areas?: unknown;
  confidence?: unknown;
  due_at_local?: unknown;
};

// The single fallback shape for every failure mode (engine error, malformed
// output). Never lose a capture — worst case it lands here, visibly flagged.
export const SAFE_FALLBACK: TriageResult = {
  type: "note",
  areas: [],
  triage_state: "needs_clarification",
  confidence: null,
  due_at: null,
  all_day: false,
};
