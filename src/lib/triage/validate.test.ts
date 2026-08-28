import { describe, expect, it } from "vitest";
import { validateTriageResponse } from "./validate";

describe("validateTriageResponse", () => {
  it("accepts a confident, well-formed classification", () => {
    const result = validateTriageResponse({
      type: "task",
      areas: ["Financeiro"],
      confidence: 0.9,
      due_at_local: null,
    });

    expect(result).toEqual({
      type: "task",
      areas: ["Financeiro"],
      triage_state: "triaged",
      confidence: 0.9,
      due_at: null,
    });
  });

  it("converts a well-formed due_at_local into an offset ISO due_at", () => {
    const result = validateTriageResponse({
      type: "task",
      areas: ["Financeiro"],
      confidence: 0.9,
      due_at_local: "2026-08-28T23:59",
    });

    expect(result.due_at).toBe("2026-08-28T23:59:00-03:00");
  });

  it("drops a malformed due_at_local to null without invalidating the rest", () => {
    const result = validateTriageResponse({
      type: "task",
      areas: ["Financeiro"],
      confidence: 0.9,
      due_at_local: "not a date",
    });

    expect(result.due_at).toBeNull();
    expect(result.triage_state).toBe("triaged");
  });

  it("treats the confidence threshold as inclusive", () => {
    const result = validateTriageResponse({
      type: "note",
      areas: ["Cultura & Referências"],
      confidence: 0.7,
      due_at_local: null,
    });

    expect(result.triage_state).toBe("triaged");
  });

  it("accepts Metas & Visão paired with another area", () => {
    const result = validateTriageResponse({
      type: "project",
      areas: ["Carreira", "Metas & Visão"],
      confidence: 0.8,
      due_at_local: null,
    });

    expect(result.triage_state).toBe("triaged");
    expect(result.areas).toEqual(["Carreira", "Metas & Visão"]);
  });

  it("keeps the model's guess but marks needs_clarification when confidence is low", () => {
    const result = validateTriageResponse({
      type: "collection",
      areas: ["Negócios & Projetos"],
      confidence: 0.4,
      due_at_local: null,
    });

    expect(result).toEqual({
      type: "collection",
      areas: ["Negócios & Projetos"],
      triage_state: "needs_clarification",
      confidence: 0.4,
      due_at: null,
    });
  });

  it("forces needs_clarification for an appointment with no resolved due_at", () => {
    const result = validateTriageResponse({
      type: "appointment",
      areas: ["Carreira"],
      confidence: 0.95,
      due_at_local: null, // contradicts the appointment tie-break rule
    });

    expect(result.type).toBe("appointment");
    expect(result.due_at).toBeNull();
    expect(result.triage_state).toBe("needs_clarification");
  });

  it("accepts a confident appointment with a resolved due_at", () => {
    const result = validateTriageResponse({
      type: "appointment",
      areas: ["Carreira"],
      confidence: 0.95,
      due_at_local: "2026-08-28T14:00",
    });

    expect(result.triage_state).toBe("triaged");
    expect(result.due_at).toBe("2026-08-28T14:00:00-03:00");
  });

  it("falls back to the safe default on structurally invalid output", () => {
    const fallback = {
      type: "note",
      areas: [],
      triage_state: "needs_clarification",
      confidence: null,
      due_at: null,
    };

    expect(validateTriageResponse(null)).toEqual(fallback);
    expect(
      validateTriageResponse({
        type: "hobby",
        areas: ["Financeiro"],
        confidence: 0.9,
        due_at_local: null,
      }),
    ).toEqual(fallback);
    expect(
      validateTriageResponse({ type: "task", areas: [], confidence: 0.9, due_at_local: null }),
    ).toEqual(fallback);
    expect(
      validateTriageResponse({
        type: "task",
        areas: ["Financeiro", "Saúde Física", "Carreira"],
        confidence: 0.9,
        due_at_local: null,
      }),
    ).toEqual(fallback);
    expect(
      validateTriageResponse({
        type: "task",
        areas: ["Não Existe"],
        confidence: 0.9,
        due_at_local: null,
      }),
    ).toEqual(fallback);
    expect(
      validateTriageResponse({
        type: "task",
        areas: ["Financeiro", "Financeiro"],
        confidence: 0.9,
        due_at_local: null,
      }),
    ).toEqual(fallback);
    expect(
      validateTriageResponse({
        type: "task",
        areas: ["Metas & Visão"],
        confidence: 0.9,
        due_at_local: null,
      }),
    ).toEqual(fallback);
    expect(
      validateTriageResponse({
        type: "task",
        areas: ["Financeiro"],
        confidence: "high",
        due_at_local: null,
      }),
    ).toEqual(fallback);
    expect(
      validateTriageResponse({
        type: "task",
        areas: ["Financeiro"],
        confidence: 1.5,
        due_at_local: null,
      }),
    ).toEqual(fallback);
  });
});
