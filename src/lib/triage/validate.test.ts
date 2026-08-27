import { describe, expect, it } from "vitest";
import { validateTriageResponse } from "./validate";

describe("validateTriageResponse", () => {
  it("accepts a confident, well-formed classification", () => {
    const result = validateTriageResponse({
      type: "task",
      areas: ["Financeiro"],
      confidence: 0.9,
    });

    expect(result).toEqual({
      type: "task",
      areas: ["Financeiro"],
      triage_state: "triaged",
      confidence: 0.9,
    });
  });

  it("treats the confidence threshold as inclusive", () => {
    const result = validateTriageResponse({
      type: "note",
      areas: ["Cultura & Referências"],
      confidence: 0.7,
    });

    expect(result.triage_state).toBe("triaged");
  });

  it("accepts Metas & Visão paired with another area", () => {
    const result = validateTriageResponse({
      type: "project",
      areas: ["Carreira", "Metas & Visão"],
      confidence: 0.8,
    });

    expect(result.triage_state).toBe("triaged");
    expect(result.areas).toEqual(["Carreira", "Metas & Visão"]);
  });

  it("keeps the model's guess but marks needs_clarification when confidence is low", () => {
    const result = validateTriageResponse({
      type: "collection",
      areas: ["Negócios & Projetos"],
      confidence: 0.4,
    });

    expect(result).toEqual({
      type: "collection",
      areas: ["Negócios & Projetos"],
      triage_state: "needs_clarification",
      confidence: 0.4,
    });
  });

  it("falls back to the safe default on structurally invalid output", () => {
    const fallback = {
      type: "note",
      areas: [],
      triage_state: "needs_clarification",
      confidence: null,
    };

    expect(validateTriageResponse(null)).toEqual(fallback);
    expect(validateTriageResponse({ type: "hobby", areas: ["Financeiro"], confidence: 0.9 })).toEqual(
      fallback,
    );
    expect(validateTriageResponse({ type: "task", areas: [], confidence: 0.9 })).toEqual(fallback);
    expect(
      validateTriageResponse({
        type: "task",
        areas: ["Financeiro", "Saúde Física", "Carreira"],
        confidence: 0.9,
      }),
    ).toEqual(fallback);
    expect(
      validateTriageResponse({ type: "task", areas: ["Não Existe"], confidence: 0.9 }),
    ).toEqual(fallback);
    expect(
      validateTriageResponse({ type: "task", areas: ["Financeiro", "Financeiro"], confidence: 0.9 }),
    ).toEqual(fallback);
    expect(
      validateTriageResponse({ type: "task", areas: ["Metas & Visão"], confidence: 0.9 }),
    ).toEqual(fallback);
    expect(
      validateTriageResponse({ type: "task", areas: ["Financeiro"], confidence: "high" }),
    ).toEqual(fallback);
    expect(
      validateTriageResponse({ type: "task", areas: ["Financeiro"], confidence: 1.5 }),
    ).toEqual(fallback);
  });
});
