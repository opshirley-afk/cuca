"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { parseCaptureInput } from "@/lib/items/validation";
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
