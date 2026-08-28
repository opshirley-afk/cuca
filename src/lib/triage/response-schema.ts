import { VALID_AREAS, VALID_TYPES } from "@/lib/triage/constants";

// The JSON-schema handed to the OpenAI Responses API for structured output.
// Best-effort only — strict-mode keyword support (e.g. array length bounds)
// shifts across model/SDK versions, so validate.ts is the real guard
// regardless of what the API does or doesn't enforce here.
export const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    type: { type: "string", enum: VALID_TYPES },
    areas: {
      type: "array",
      items: { type: "string", enum: VALID_AREAS },
      minItems: 1,
      maxItems: 2,
    },
    confidence: { type: "number", minimum: 0, maximum: 1 },
    // Optionality is expressed via the null union, not by omitting from
    // `required` -- strict mode requires every property listed either way.
    due_at_local: { type: ["string", "null"] },
  },
  required: ["type", "areas", "confidence", "due_at_local"],
  additionalProperties: false,
} as const;
