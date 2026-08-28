"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { parseCaptureInput, parseResolveInput, parseDeleteInput } from "@/lib/items/validation";
import { classifyCapture } from "@/lib/triage";

export async function createItem(formData: FormData) {
  const parsed = parseCaptureInput(formData);
  if (!parsed.ok) {
    // The form's `required` attribute is the primary guard for this first
    // slice; no inline error UI yet.
    return;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Capture must never wait on the model -- insert instantly with a neutral
  // placeholder (same shape as triage's SAFE_FALLBACK) and classify in the
  // background below. The id is generated here, not left to the DB default,
  // so the after() closure can address this row without a round-trip select.
  const id = crypto.randomUUID();
  const { error } = await supabase.from("items").insert({
    id,
    user_id: user.id,
    title: parsed.text,
    type: "note",
    areas: [],
    triage_state: "captured",
    confidence: null,
    due_at: null,
    format: "text",
    source: "quick_add",
  });

  if (error) {
    throw error;
  }

  revalidatePath("/");

  // Runs after the response is sent -- the user isn't waiting on this.
  // `supabase` is safe to reuse by closure: it already awaited cookies()
  // above and doesn't need to touch them again to issue a query.
  after(async () => {
    const triage = await classifyCapture(parsed.text); // never throws

    const { error: updateError } = await supabase
      .from("items")
      .update({
        type: triage.type,
        areas: triage.areas,
        triage_state: triage.triage_state,
        confidence: triage.confidence,
        due_at: triage.due_at,
      })
      .eq("id", id)
      .eq("user_id", user.id)
      // Race guard: if the user already resolved/edited this item manually
      // (resolveItem always sets triage_state to 'triaged'), this late write
      // becomes a no-op instead of clobbering their choice. validateTriageResponse
      // never itself produces 'captured', so this cleanly means "untouched".
      .eq("triage_state", "captured");

    if (updateError) {
      console.error("background classification update failed", updateError);
    }
  });
}

// Sets an item's final type/areas -- used both to resolve a needs_clarification
// item (US-05 scenario 3 — the item "leaves the limbo") and as the general
// inline edit for any item, from any triage_state.
export async function resolveItem(formData: FormData) {
  const parsed = parseResolveInput(formData);
  if (!parsed.ok) {
    // Same posture as createItem: no inline error UI yet.
    return;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { error } = await supabase
    .from("items")
    .update({
      type: parsed.type,
      areas: parsed.areas,
      triage_state: "triaged",
    })
    .eq("id", parsed.id)
    .eq("user_id", user.id);

  if (error) {
    throw error;
  }

  revalidatePath("/");
}

// Hard delete -- no archive/trash for now (only projects/collections get a
// soft-retire path, via archived_at, per CLAUDE.md; that's a separate story).
export async function deleteItem(formData: FormData) {
  const parsed = parseDeleteInput(formData);
  if (!parsed.ok) {
    // Same posture as the other actions: no inline error UI yet.
    return;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { error } = await supabase
    .from("items")
    .delete()
    .eq("id", parsed.id)
    .eq("user_id", user.id);

  if (error) {
    throw error;
  }

  revalidatePath("/");
}
