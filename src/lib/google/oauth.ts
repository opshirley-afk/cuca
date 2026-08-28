// Google OAuth 2.0, authorization-code flow -- plain fetch against Google's
// REST endpoints (verified against Google's own docs), no SDK. Only enough
// scope to create calendar events, nothing broader.
const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SCOPE = "https://www.googleapis.com/auth/calendar.events";

// Pure given `state` -- reads client id/redirect uri from env, no I/O.
export function buildAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: process.env.GOOGLE_REDIRECT_URI!,
    response_type: "code",
    scope: SCOPE,
    access_type: "offline", // required to receive a refresh_token
    prompt: "consent", // guarantees a refresh_token even on re-connect
    state,
  });

  return `${AUTH_URL}?${params.toString()}`;
}

// Exchanges an authorization code for a refresh token. Never throws -- a
// network blip or a malformed response just means "not connected yet",
// not a crashed request. Returns null on any failure, including a
// response that (unexpectedly) carries no refresh_token.
export async function exchangeCodeForTokens(code: string): Promise<{ refreshToken: string } | null> {
  try {
    const response = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: process.env.GOOGLE_REDIRECT_URI!,
        grant_type: "authorization_code",
      }),
    });

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as { refresh_token?: unknown };
    if (typeof data.refresh_token !== "string" || !data.refresh_token) {
      return null;
    }

    return { refreshToken: data.refresh_token };
  } catch {
    return null;
  }
}

// Exchanges a stored refresh token for a short-lived access token. Same
// never-throw contract as exchangeCodeForTokens -- called on every Calendar
// API call (no caching), so any failure here just means "skip the sync".
export async function refreshAccessToken(refreshToken: string): Promise<string | null> {
  try {
    const response = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        refresh_token: refreshToken,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        grant_type: "refresh_token",
      }),
    });

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as { access_token?: unknown };
    if (typeof data.access_token !== "string" || !data.access_token) {
      return null;
    }

    return data.access_token;
  } catch {
    return null;
  }
}
