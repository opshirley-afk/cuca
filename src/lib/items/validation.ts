// Pure — no Supabase/Next imports — so this is unit-testable without mocks.
export type ParsedCapture =
  | { ok: true; text: string }
  | { ok: false; error: string };

export function parseCaptureInput(formData: FormData): ParsedCapture {
  const raw = formData.get("text");
  const text = typeof raw === "string" ? raw.trim() : "";

  if (!text) {
    return { ok: false, error: "Escreva algo antes de salvar." };
  }

  return { ok: true, text };
}
