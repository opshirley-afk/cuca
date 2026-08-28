import { beforeEach, describe, expect, it, vi } from "vitest";

let mockCreate = vi.fn();

vi.mock("openai", () => ({
  default: class {
    responses = { create: (...args: unknown[]) => mockCreate(...args) };
  },
}));

describe("classifyCapture", () => {
  beforeEach(() => {
    mockCreate = vi.fn();
  });

  it("returns the validated result on a well-formed response", async () => {
    mockCreate.mockResolvedValue({
      output_text: JSON.stringify({
        type: "task",
        areas: ["Financeiro"],
        confidence: 0.9,
        due_at_local: "2026-08-28T23:59",
      }),
    });

    const { classifyCapture } = await import("./classify");
    const result = await classifyCapture("pagar boleto até sexta");

    expect(result).toEqual({
      type: "task",
      areas: ["Financeiro"],
      triage_state: "triaged",
      confidence: 0.9,
      due_at: "2026-08-28T23:59:00-03:00",
      all_day: false,
    });
  });

  it("constrains reasoning effort so classification stays fast", async () => {
    mockCreate.mockResolvedValue({
      output_text: JSON.stringify({
        type: "task",
        areas: ["Financeiro"],
        confidence: 0.9,
        due_at_local: null,
      }),
    });

    const { classifyCapture } = await import("./classify");
    await classifyCapture("pagar boleto até sexta");

    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({ reasoning: { effort: "minimal" } }),
    );
  });

  it("falls back to the safe default when the SDK call fails", async () => {
    mockCreate.mockRejectedValue(new Error("network error"));

    const { classifyCapture } = await import("./classify");
    const result = await classifyCapture("ver isso");

    expect(result).toEqual({
      type: "note",
      areas: [],
      triage_state: "needs_clarification",
      confidence: null,
      due_at: null,
      all_day: false,
    });
  });

  it("falls back to the safe default when the response isn't valid JSON", async () => {
    mockCreate.mockResolvedValue({ output_text: "not json" });

    const { classifyCapture } = await import("./classify");
    const result = await classifyCapture("ver isso");

    expect(result).toEqual({
      type: "note",
      areas: [],
      triage_state: "needs_clarification",
      confidence: null,
      due_at: null,
      all_day: false,
    });
  });
});
