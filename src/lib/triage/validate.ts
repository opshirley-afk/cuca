import type { ItemType } from "@/lib/items/types";
import { resolveDueAt } from "@/lib/datetime";
import {
  CONFIDENCE_THRESHOLD,
  CROSS_CUTTING_AREAS,
  VALID_AREAS,
  VALID_TYPES,
  type Area,
} from "@/lib/triage/constants";
import { SAFE_FALLBACK, type RawTriageResponse, type TriageResult } from "@/lib/triage/types";

// Pure — no SDK/network — so every branch is testable with plain objects.
//
// Two failure modes, kept distinct on purpose:
//   - Structurally invalid output (bad type/areas/confidence) -> the full
//     SAFE_FALLBACK. Untrustworthy data isn't partially kept.
//   - Structurally valid but low confidence -> the model's type/areas guess
//     is KEPT (triage_state forced to needs_clarification, real confidence
//     preserved) so the clarification UI has something to show, per the PRD:
//     "needs_clarification" surfaces the most likely guess, not a blank.
export function validateTriageResponse(raw: unknown): TriageResult {
  if (typeof raw !== "object" || raw === null) {
    return SAFE_FALLBACK;
  }

  const { type, areas, confidence, due_at_local } = raw as RawTriageResponse;

  if (typeof type !== "string" || !VALID_TYPES.includes(type as ItemType)) {
    return SAFE_FALLBACK;
  }

  if (!isValidAreas(areas)) {
    return SAFE_FALLBACK;
  }

  if (typeof confidence !== "number" || Number.isNaN(confidence) || confidence < 0 || confidence > 1) {
    return SAFE_FALLBACK;
  }

  // A malformed/missing due_at_local just becomes null -- it doesn't
  // invalidate an otherwise well-formed type/areas/confidence response.
  const { due_at, all_day } = resolveDueAt(typeof due_at_local === "string" ? due_at_local : null);

  // An "appointment" is defined (per the prompt's tie-break rule) as having
  // both a date AND a time. No resolved due_at, or a due_at that only
  // carries a date (all_day), is self-contradictory -- surface it for a
  // human rather than trust the guess.
  const isContradictoryAppointment = type === "appointment" && (due_at === null || all_day);

  return {
    type: type as ItemType,
    areas,
    confidence,
    due_at,
    all_day,
    triage_state:
      confidence >= CONFIDENCE_THRESHOLD && !isContradictoryAppointment
        ? "triaged"
        : "needs_clarification",
  };
}

function isValidAreas(areas: unknown): areas is Area[] {
  if (!Array.isArray(areas) || areas.length < 1 || areas.length > 2) {
    return false;
  }

  if (new Set(areas).size !== areas.length) {
    return false;
  }

  if (!areas.every((area) => typeof area === "string" && (VALID_AREAS as string[]).includes(area))) {
    return false;
  }

  if (areas.length === 1 && (CROSS_CUTTING_AREAS as string[]).includes(areas[0])) {
    return false;
  }

  return true;
}
