"use client";

import type { CourtStats } from "@/services/db/types";
import { supabaseBrowser } from "@/services/supabase/browser";

export type ArrivalChoice = "now" | "in_30" | "in_60" | "later";

export function arrivalChoiceToEta(choice: ArrivalChoice): Date {
  const base = Date.now();
  if (choice === "now") return new Date(base);
  if (choice === "in_30") return new Date(base + 30 * 60 * 1000);
  if (choice === "in_60") return new Date(base + 60 * 60 * 1000);
  return new Date(base + 3 * 60 * 60 * 1000);
}

export async function fetchCourtStats(options?: {
  activeMinutes?: number;
  hotWindowMinutes?: number;
  hotThreshold?: number;
}): Promise<Record<string, CourtStats>> {
  const activeMinutes = options?.activeMinutes ?? 10;
  const hotWindowMinutes = options?.hotWindowMinutes ?? 15;
  const hotThreshold = options?.hotThreshold ?? 6;

  const supabase = supabaseBrowser();
  const activeSince = new Date(Date.now() - activeMinutes * 60 * 1000).toISOString();
  const hotSince = new Date(Date.now() - hotWindowMinutes * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from("plans")
    .select("court_id,arrival_time,created_at,users:users(age)")
    .gte("last_seen", activeSince);

  if (error) throw error;

  const rows =
    (data as unknown as {
      court_id: string;
      arrival_time: string;
      created_at: string;
      users: { age: number | null } | null;
    }[]) ?? [];

  const byCourt = new Map<
    string,
    {
      count: number;
      ageSum: number;
      ageCount: number;
      arrivals: number[];
      recentJoins: number;
    }
  >();

  for (const r of rows) {
    const cur =
      byCourt.get(r.court_id) ??
      {
        count: 0,
        ageSum: 0,
        ageCount: 0,
        arrivals: [],
        recentJoins: 0,
      };

    cur.count += 1;
    const age = r.users?.age ?? null;
    if (typeof age === "number") {
      cur.ageSum += age;
      cur.ageCount += 1;
    }
    cur.arrivals.push(new Date(r.arrival_time).getTime());

    if (r.created_at >= hotSince) cur.recentJoins += 1;

    byCourt.set(r.court_id, cur);
  }

  const out: Record<string, CourtStats> = {};
  for (const [court_id, v] of byCourt.entries()) {
    const avg_age = v.ageCount ? Math.round(v.ageSum / v.ageCount) : null;
    const peak_eta =
      v.arrivals.length > 0
        ? new Date(v.arrivals.sort((a, b) => a - b)[Math.floor(v.arrivals.length / 2)]).toISOString()
        : null;

    out[court_id] = {
      court_id,
      players_going: v.count,
      avg_age,
      peak_eta,
      hot: v.recentJoins >= hotThreshold,
    };
  }

  return out;
}

export async function upsertMyPlan(params: {
  courtId: string;
  choice: ArrivalChoice;
}) {
  const supabase = supabaseBrowser();
  const {
    data: { user },
    error: userErr,
  } = await supabase.auth.getUser();
  if (userErr) throw userErr;
  if (!user) throw new Error("Not authenticated");

  const eta = arrivalChoiceToEta(params.choice).toISOString();
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from("plans")
    .upsert(
      {
        user_id: user.id,
        court_id: params.courtId,
        arrival_time: eta,
        last_seen: now,
      },
      { onConflict: "user_id" }
    )
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function heartbeatMyPlan() {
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

