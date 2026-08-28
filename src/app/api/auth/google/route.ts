import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { buildAuthUrl } from "@/lib/google/oauth";

const STATE_COOKIE = "google_oauth_state";

// Initiates the Google Calendar connect flow: GET /api/auth/google.
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // CSRF nonce -- compared against the `state` Google echoes back to the
  // callback route. Short-lived, httpOnly (never read by client JS),
  // sameSite=lax (correct for a top-level GET navigation returning from a
  // cross-site redirect).
  const state = crypto.randomUUID();
  const cookieStore = await cookies();
  cookieStore.set(STATE_COOKIE, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 600,
    path: "/",
  });

  redirect(buildAuthUrl(state));
}
