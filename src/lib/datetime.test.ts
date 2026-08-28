import { describe, expect, it } from "vitest";
import { localToOffsetIso, describeNow, formatDueAt } from "./datetime";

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

describe("formatDueAt", () => {
  it("formats a stored due_at for display", () => {
    expect(formatDueAt("2026-08-28T15:00:00-03:00")).toBe("28/08 15:00");
  });

  it("returns null for null or unparseable input", () => {
    expect(formatDueAt(null)).toBeNull();
    expect(formatDueAt("not a date")).toBeNull();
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
