import OpenAI from "openai";
import { MODEL } from "@/lib/triage/constants";
import { buildTriagePrompt } from "@/lib/triage/prompt";
import { RESPONSE_SCHEMA } from "@/lib/triage/response-schema";
import { SAFE_FALLBACK, type TriageResult } from "@/lib/triage/types";
import { validateTriageResponse } from "@/lib/triage/validate";

// The only OpenAI-coupled file in this module (CLAUDE.md: the triage
// provider is isolated in lib/triage so it can be swapped later). The
// capture must never be lost because triage failed, so every error path
// (network, bad key, rate limit, malformed JSON) resolves to the same
// SAFE_FALLBACK instead of throwing — the caller always gets a usable
// TriageResult back.
export async function classifyCapture(text: string): Promise<TriageResult> {
  try {
    // Constructed per call (not at module scope) so it's mockable the same
    // way createClient() is per-request in lib/supabase/server.ts.
    const client = new OpenAI();
    const prompt = buildTriagePrompt(text);

    const response = await client.responses.create({
      model: MODEL,
      instructions: prompt.system,
      input: prompt.user,
      // Classification is a simple, low-stakes task -- don't pay for deep
      // reasoning on it. Cuts latency substantially for gpt-5-mini.
      reasoning: { effort: "minimal" },
      text: {
        format: {
          type: "json_schema",
          name: "triage_result",
          strict: true,
          schema: RESPONSE_SCHEMA,
        },
      },
    });

    const raw = JSON.parse(response.output_text);
    return validateTriageResponse(raw);
  } catch {
    return SAFE_FALLBACK;
  }
}
