import { VALID_TYPES, VALID_AREAS, CROSS_CUTTING_AREAS } from "@/lib/triage";
import type { Area } from "@/lib/triage";
import type { ItemType } from "@/lib/items/types";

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

// Resolves a needs_clarification item: the user confirms or overrides the
// model's guessed type/areas. Same pure, form-data-in/result-out shape as
// parseCaptureInput.
export type ParsedResolve =
  | { ok: true; id: string; type: ItemType; areas: Area[] }
  | { ok: false; error: string };

export function parseResolveInput(formData: FormData): ParsedResolve {
  const id = String(formData.get("id") ?? "").trim();
  if (!id) {
    return { ok: false, error: "Item inválido." };
  }

  const type = String(formData.get("type") ?? "");
  if (!VALID_TYPES.includes(type as ItemType)) {
    return { ok: false, error: "Tipo inválido." };
  }

  const areas = formData.getAll("areas").map(String);
  const unique = new Set(areas);
  if (areas.length === 0 || areas.length > 2 || unique.size !== areas.length) {
    return { ok: false, error: "Selecione 1 ou 2 áreas." };
  }
  if (!areas.every((a) => VALID_AREAS.includes(a as Area))) {
    return { ok: false, error: "Área inválida." };
  }
  if (areas.length === 1 && CROSS_CUTTING_AREAS.includes(areas[0] as Area)) {
    return { ok: false, error: "Metas & Visão precisa vir acompanhada de outra área." };
  }

  return { ok: true, id, type: type as ItemType, areas: areas as Area[] };
}

// Deletes an item. Same pure, form-data-in/result-out shape as the other
// parse*Input functions -- just needs a valid id.
export type ParsedDelete = { ok: true; id: string } | { ok: false; error: string };

export function parseDeleteInput(formData: FormData): ParsedDelete {
  const id = String(formData.get("id") ?? "").trim();
  if (!id) {
    return { ok: false, error: "Item inválido." };
  }

  return { ok: true, id };
}
