"use client";

import { supabaseBrowser } from "@/lib/supabase";

/**
 * Cancel the caller's active plan ("No voy"). The plans table has a
 * unique constraint on user_id, so deleting that row is safe and complete.
 */
export async function cancelPlan() {
  const supabase = supabaseBrowser();
  const { error } = await supabase.rpc("cancel_plan");
  if (error) throw new Error(error.message);
}
