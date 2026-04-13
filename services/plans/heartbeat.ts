"use client";

import { HEARTBEAT_INTERVAL_MS } from "@/utils/constants";
import { supabaseBrowser } from "@/lib/supabase";

export async function updateHeartbeat() {
  const supabase = supabaseBrowser();
  const {
    data: { user },
    error: userErr,
  } = await supabase.auth.getUser();
  if (userErr) throw userErr;
  if (!user) return;

  const now = new Date().toISOString();

  const { error } = await supabase
    .from("plans")
    .update({ last_seen: now })
    .eq("user_id", user.id);

  if (error) throw error;
}

// Re-export for convenience
export { HEARTBEAT_INTERVAL_MS };
