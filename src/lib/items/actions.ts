"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { parseCaptureInput, parseResolveInput } from "@/lib/items/validation";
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

  const triage = await classifyCapture(parsed.text);

  const { error } = await supabase.from("items").insert({
    user_id: user.id,
    title: parsed.text,
    type: triage.type,
    areas: triage.areas,
    triage_state: triage.triage_state,
    confidence: triage.confidence,
    format: "text",
    source: "quick_add",
  });

  if (error) {
    throw error;
  }

  revalidatePath("/");
}

// Resolves a needs_clarification item: the user confirms or overrides the
// model's guessed type/areas (US-05 scenario 3 — the item "leaves the limbo").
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
