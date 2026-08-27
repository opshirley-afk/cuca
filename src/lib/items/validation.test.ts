import { describe, expect, it } from "vitest";
import { parseCaptureInput } from "./validation";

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
