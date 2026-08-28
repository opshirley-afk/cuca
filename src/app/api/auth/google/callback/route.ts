import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { exchangeCodeForTokens } from "@/lib/google/oauth";

const STATE_COOKIE = "google_oauth_state";

// Completes the Google Calendar connect flow: GET /api/auth/google/callback.
export async function GET(request: NextRequest) {
  const cookieStore = await cookies();
  const expectedState = cookieStore.get(STATE_COOKIE)?.value;
  cookieStore.delete(STATE_COOKIE);

  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");

  // Missing code, or a state mismatch (CSRF / stale-cookie / replay) --
  // no inline error UI yet, same posture as every action this session.
  // Not connected, but nothing left in a bad state either.
  if (!code || !state || state !== expectedState) {
    redirect("/");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const tokens = await exchangeCodeForTokens(code); // never throws

  if (tokens) {
    const { error } = await supabase
      .from("google_tokens")
      .upsert({ user_id: user.id, refresh_token: tokens.refreshToken }, { onConflict: "user_id" });

    if (error) {
      throw error;
    }
  }

  redirect("/");
}
