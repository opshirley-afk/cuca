"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { parseCaptureInput, parseResolveInput, parseDeleteInput } from "@/lib/items/validation";
import { classifyCapture } from "@/lib/triage";
import { syncAppointmentToCalendar, deleteCalendarEventForItem } from "@/lib/google/sync";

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
    all_day: false,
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

    const { data: updated, error: updateError } = await supabase
      .from("items")
      .update({
        type: triage.type,
        areas: triage.areas,
        triage_state: triage.triage_state,
        confidence: triage.confidence,
        due_at: triage.due_at,
        all_day: triage.all_day,
      })
      .eq("id", id)
      .eq("user_id", user.id)
      // Race guard: if the user already resolved/edited this item manually
      // (resolveItem always sets triage_state to 'triaged'), this late write
      // becomes a no-op instead of clobbering their choice. validateTriageResponse
      // never itself produces 'captured', so this cleanly means "untouched".
      .eq("triage_state", "captured")
      // .select() so we can tell whether the race guard above actually let
      // this write through -- only sync to Calendar if it did.
      .select("id")
      .maybeSingle();

    if (updateError) {
      console.error("background classification update failed", updateError);
      return;
    }

    if (updated && triage.type === "appointment") {
      await syncAppointmentToCalendar(supabase, user.id, {
        id,
        title: parsed.text,
        due_at: triage.due_at,
        all_day: triage.all_day,
      });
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

  const { data: updated, error } = await supabase
    .from("items")
    .update({
      type: parsed.type,
      areas: parsed.areas,
      triage_state: "triaged",
    })
    .eq("id", parsed.id)
    .eq("user_id", user.id)
    // due_at/all_day/google_event_id aren't part of this form (only
    // type/areas are editable here) -- select them back so we know whether
    // this edit just turned the item into a syncable appointment.
    .select("title, due_at, all_day, google_event_id")
    .single();

  if (error) {
    throw error;
  }

  // syncAppointmentToCalendar's own guard (due_at/all_day) decides whether
  // this is actually a genuine appointment -- this call site only needs to
  // gate on "did the edit produce an appointment" and idempotency.
  if (parsed.type === "appointment" && !updated.google_event_id) {
    await syncAppointmentToCalendar(supabase, user.id, {
      id: parsed.id,
      title: updated.title,
      due_at: updated.due_at,
      all_day: updated.all_day,
    });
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

  // Look up the event id before deleting -- once the row is gone there's
  // nowhere left to read it from.
  const { data: existing } = await supabase
    .from("items")
    .select("google_event_id")
    .eq("id", parsed.id)
    .eq("user_id", user.id)
    .maybeSingle();

  const { error } = await supabase
    .from("items")
    .delete()
    .eq("id", parsed.id)
    .eq("user_id", user.id);

  if (error) {
    throw error;
  }

  if (existing?.google_event_id) {
    // Best-effort -- the item is already gone from the app either way.
    await deleteCalendarEventForItem(supabase, user.id, existing.google_event_id);
  }

  revalidatePath("/");
}
