import { describe, expect, it } from "vitest";
import { parseCaptureInput, parseResolveInput, parseDeleteInput } from "./validation";

function formDataWithText(text: string | null) {
  const formData = new FormData();
  if (text !== null) formData.set("text", text);
  return formData;
}

describe("parseCaptureInput", () => {
  it("trims surrounding whitespace and accepts the text", () => {
    const result = parseCaptureInput(formDataWithText("  ler artigo do Substack  "));

    expect(result).toEqual({ ok: true, text: "ler artigo do Substack" });
  });

  it("rejects empty or whitespace-only input", () => {
    const empty = parseCaptureInput(formDataWithText("   "));
    const missing = parseCaptureInput(formDataWithText(null));

    expect(empty.ok).toBe(false);
    expect(missing.ok).toBe(false);
  });
});

function formDataForResolve(fields: { id?: string; type?: string; areas?: string[] }) {
  const formData = new FormData();
  if (fields.id !== undefined) formData.set("id", fields.id);
  if (fields.type !== undefined) formData.set("type", fields.type);
  for (const area of fields.areas ?? []) formData.append("areas", area);
  return formData;
}

describe("parseResolveInput", () => {
  it("accepts a valid id, type, and 1 area", () => {
    const result = parseResolveInput(
      formDataForResolve({ id: "abc-123", type: "task", areas: ["Financeiro"] }),
    );

    expect(result).toEqual({
      ok: true,
      id: "abc-123",
      type: "task",
      areas: ["Financeiro"],
    });
  });

  it("rejects a type outside the fixed catalog", () => {
    const result = parseResolveInput(
      formDataForResolve({ id: "abc-123", type: "habit", areas: ["Financeiro"] }),
    );

    expect(result.ok).toBe(false);
  });
});

function formDataWithId(id: string | null) {
  const formData = new FormData();
  if (id !== null) formData.set("id", id);
  return formData;
}

describe("parseDeleteInput", () => {
  it("accepts a valid id", () => {
    const result = parseDeleteInput(formDataWithId("abc-123"));

    expect(result).toEqual({ ok: true, id: "abc-123" });
  });

  it("rejects a missing id", () => {
    const result = parseDeleteInput(formDataWithId(null));

    expect(result.ok).toBe(false);
  });
});
