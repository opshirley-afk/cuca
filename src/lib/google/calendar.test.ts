import { afterEach, describe, expect, it, vi } from "vitest";
import { createCalendarEvent, deleteCalendarEvent } from "./calendar";

describe("createCalendarEvent", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("returns the event id on a well-formed response", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: "an-event-id" }),
    }) as unknown as typeof fetch;

    const result = await createCalendarEvent("an-access-token", {
      summary: "Dentist",
      startIso: "2026-08-29T15:00:00-03:00",
    });

    expect(result).toBe("an-event-id");
  });

  it("returns null on a non-ok response instead of throwing", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ error: "invalid_token" }),
    }) as unknown as typeof fetch;

    const result = await createCalendarEvent("an-access-token", {
      summary: "Dentist",
      startIso: "2026-08-29T15:00:00-03:00",
    });

    expect(result).toBeNull();
  });

  it("returns null on a network failure instead of throwing", async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error("network error")) as unknown as typeof fetch;

    const result = await createCalendarEvent("an-access-token", {
      summary: "Dentist",
      startIso: "2026-08-29T15:00:00-03:00",
    });

    expect(result).toBeNull();
  });
});

describe("deleteCalendarEvent", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("resolves cleanly on a successful delete", async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: true }) as unknown as typeof fetch;

    await expect(deleteCalendarEvent("an-access-token", "an-event-id")).resolves.toBeUndefined();
  });

  it("resolves cleanly on a network failure instead of throwing", async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error("network error")) as unknown as typeof fetch;

    await expect(deleteCalendarEvent("an-access-token", "an-event-id")).resolves.toBeUndefined();
  });
});
