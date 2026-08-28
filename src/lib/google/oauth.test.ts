import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const ENV = {
  GOOGLE_CLIENT_ID: "test-client-id",
  GOOGLE_CLIENT_SECRET: "test-client-secret",
  GOOGLE_REDIRECT_URI: "http://localhost:3000/api/auth/google/callback",
};

describe("buildAuthUrl", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    Object.assign(process.env, ENV);
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("assembles the authorization URL with the expected params", async () => {
    const { buildAuthUrl } = await import("./oauth");
    const url = new URL(buildAuthUrl("csrf-nonce"));

    expect(url.origin + url.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(url.searchParams.get("client_id")).toBe("test-client-id");
    expect(url.searchParams.get("redirect_uri")).toBe(ENV.GOOGLE_REDIRECT_URI);
    expect(url.searchParams.get("response_type")).toBe("code");
    expect(url.searchParams.get("scope")).toBe("https://www.googleapis.com/auth/calendar.events");
    expect(url.searchParams.get("access_type")).toBe("offline");
    expect(url.searchParams.get("prompt")).toBe("consent");
    expect(url.searchParams.get("state")).toBe("csrf-nonce");
  });
});

describe("exchangeCodeForTokens", () => {
  const originalEnv = { ...process.env };
  const originalFetch = global.fetch;

  beforeEach(() => {
    Object.assign(process.env, ENV);
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("returns the refresh token on a well-formed response", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ refresh_token: "a-refresh-token", access_token: "x", expires_in: 3600 }),
    }) as unknown as typeof fetch;

    const { exchangeCodeForTokens } = await import("./oauth");
    const result = await exchangeCodeForTokens("auth-code");

    expect(result).toEqual({ refreshToken: "a-refresh-token" });
  });

  it("returns null when the response has no refresh_token", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ access_token: "x", expires_in: 3600 }),
    }) as unknown as typeof fetch;

    const { exchangeCodeForTokens } = await import("./oauth");
    const result = await exchangeCodeForTokens("auth-code");

    expect(result).toBeNull();
  });

  it("returns null on a network failure instead of throwing", async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error("network error")) as unknown as typeof fetch;

    const { exchangeCodeForTokens } = await import("./oauth");
    const result = await exchangeCodeForTokens("auth-code");

    expect(result).toBeNull();
  });
});

describe("refreshAccessToken", () => {
  const originalEnv = { ...process.env };
  const originalFetch = global.fetch;

  beforeEach(() => {
    Object.assign(process.env, ENV);
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("returns the access token on a well-formed response", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ access_token: "an-access-token", expires_in: 3600 }),
    }) as unknown as typeof fetch;

    const { refreshAccessToken } = await import("./oauth");
    const result = await refreshAccessToken("a-refresh-token");

    expect(result).toBe("an-access-token");
  });

  it("returns null on a non-ok response instead of throwing", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ error: "invalid_grant" }),
    }) as unknown as typeof fetch;

    const { refreshAccessToken } = await import("./oauth");
    const result = await refreshAccessToken("a-refresh-token");

    expect(result).toBeNull();
  });

  it("returns null on a network failure instead of throwing", async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error("network error")) as unknown as typeof fetch;

    const { refreshAccessToken } = await import("./oauth");
    const result = await refreshAccessToken("a-refresh-token");

    expect(result).toBeNull();
  });
});
