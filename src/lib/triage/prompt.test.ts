import { describe, expect, it } from "vitest";
import { buildTriagePrompt } from "./prompt";

describe("buildTriagePrompt", () => {
  it("anchors relative dates to the given reference time", () => {
    const { system } = buildTriagePrompt(
      "pagar boleto",
      new Date("2026-08-28T18:00:00Z"), // sexta-feira, 15:00 in America/Sao_Paulo
    );

    expect(system).toContain("sexta-feira");
    expect(system).toContain("28/08/2026");
    expect(system).toContain("15:00");
  });

  it("asks for due_at_local in the expected shape", () => {
    const { system } = buildTriagePrompt("ver isso depois");

    expect(system).toContain("due_at_local");
    expect(system).toContain("YYYY-MM-DDTHH:mm");
  });
});
