import { describe, expect, it } from "vitest";
import { localToOffsetIso, resolveDueAt, describeNow, formatDueAt } from "./datetime";

describe("localToOffsetIso", () => {
  it("converts a well-formed local datetime to an offset ISO string", () => {
    const result = localToOffsetIso("2026-08-28T15:00");

    expect(result).toBe("2026-08-28T15:00:00-03:00");
    expect(Number.isNaN(Date.parse(result!))).toBe(false);
  });

  it("returns null for malformed or missing input", () => {
    expect(localToOffsetIso("28/08/2026 15:00")).toBeNull();
    expect(localToOffsetIso("")).toBeNull();
    expect(localToOffsetIso(null)).toBeNull();
    expect(localToOffsetIso(undefined)).toBeNull();
  });
});

describe("resolveDueAt", () => {
  it("resolves a full local datetime to an offset ISO due_at, all_day false", () => {
    expect(resolveDueAt("2026-08-28T15:00")).toEqual({
      due_at: "2026-08-28T15:00:00-03:00",
      all_day: false,
    });
  });

  it("resolves a bare date to local midnight, all_day true", () => {
    const result = resolveDueAt("2026-08-28");

    expect(result).toEqual({ due_at: "2026-08-28T00:00:00-03:00", all_day: true });
    expect(Number.isNaN(Date.parse(result.due_at!))).toBe(false);
  });

  it("resolves null/malformed input to due_at null, all_day false", () => {
    expect(resolveDueAt(null)).toEqual({ due_at: null, all_day: false });
    expect(resolveDueAt(undefined)).toEqual({ due_at: null, all_day: false });
    expect(resolveDueAt("not a date")).toEqual({ due_at: null, all_day: false });
    expect(resolveDueAt("2026-13-40")).toEqual({ due_at: null, all_day: false });
  });
});

describe("formatDueAt", () => {
  it("formats a stored due_at with a time for display", () => {
    expect(formatDueAt("2026-08-28T15:00:00-03:00", false)).toBe("28/08 15:00");
  });

  it("formats an all-day due_at without a time", () => {
    expect(formatDueAt("2026-08-28T00:00:00-03:00", true)).toBe("28/08");
  });

  it("returns null for null or unparseable input", () => {
    expect(formatDueAt(null, false)).toBeNull();
    expect(formatDueAt("not a date", false)).toBeNull();
  });
});

describe("describeNow", () => {
  it("formats a fixed reference date into a pt-BR now line", () => {
    // 2026-08-28T15:00:00-03:00 is a Friday.
    const result = describeNow(new Date("2026-08-28T18:00:00Z"));

    expect(result).toContain("sexta-feira");
    expect(result).toContain("28/08/2026");
    expect(result).toContain("15:00");
    expect(result).toContain("America/Sao_Paulo");
  });
});
