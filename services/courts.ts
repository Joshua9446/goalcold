"use client";

import type { Court } from "@/services/db/types";
import { supabaseBrowser } from "@/services/supabase/browser";

let _cache: { at: number; courts: Court[] } | null = null;

export async function fetchCourtsMadrid(): Promise<Court[]> {
  const now = Date.now();
  if (_cache && now - _cache.at < 60_000) return _cache.courts;

  const supabase = supabaseBrowser();
  const { data, error } = await supabase
    .from("courts")
    .select("id,name,latitude,longitude,district,created_at")
    .order("name", { ascending: true });

  if (error) throw error;
  const courts = (data ?? []) as Court[];
  _cache = { at: now, courts };
  return courts;
}

