// Public entry point — callers outside this module should only import from
// here, never reach into the module's internals directly.
export { classifyCapture } from "@/lib/triage/classify";
export type { Area } from "@/lib/triage/constants";
export type { TriageResult } from "@/lib/triage/types";
export {
  TYPE_CATALOG,
  AREA_CATALOG,
  VALID_TYPES,
  VALID_AREAS,
  CROSS_CUTTING_AREAS,
} from "@/lib/triage/constants";
