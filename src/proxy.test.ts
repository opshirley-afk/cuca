import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { getRedirectUrl } from "next/experimental/testing/server";

let mockUser: { id: string } | null = null;

vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({
    auth: {
      getUser: async () => ({ data: { user: mockUser }, error: null }),
    },
  }),
}));

describe("proxy", () => {
  beforeEach(() => {
    mockUser = null;
  });

  it("redirects an unauthenticated request to the home page to /login", async () => {
    const { proxy } = await import("./proxy");
    const request = new NextRequest("http://localhost:3000/");

    const response = await proxy(request);

    const redirectUrl = getRedirectUrl(response);
    expect(redirectUrl).not.toBeNull();
    expect(new URL(redirectUrl!).pathname).toBe("/login");
  });

  it("lets an authenticated request through to the home page", async () => {
    mockUser = { id: "user-1" };
    const { proxy } = await import("./proxy");
    const request = new NextRequest("http://localhost:3000/");

    const response = await proxy(request);

    expect(getRedirectUrl(response)).toBeNull();
  });
});
