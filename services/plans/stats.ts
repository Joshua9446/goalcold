"use client";

import {
  HOT_COURT_THRESHOLD,
  HOT_COURT_WINDOW_MINUTES,
  INTENT_LATER_MAX_MIN,
  INTENT_LATER_START_DELAY_MIN,
  PLAN_VALIDITY_MIN,
} from "@/utils/constants";
import type { CourtStats } from "@/types/stats";
import type { IntentTier } from "@/types/plan";
import { supabaseBrowser } from "@/lib/supabase";
import {
  computeLifecycle,
  countsTowardActivity,
  intentTierToEta,
} from "@/utils/checkin";

/**
 * Public API: callers select one of three intent tiers.
 * Anything beyond INTENT_LATER_MAX_MIN must be rejected on the way in.
 */
export type ArrivalChoice = IntentTier;

export function arrivalChoiceToEta(choice: ArrivalChoice): Date {
  return intentTierToEta(choice);
}

/**
 * Compute court stats from the plans table.
 *
 * TRUST-THE-USER LIFECYCLE (see utils/checkin/lifecycle.ts):
 *  - Pull every plan still inside its potential lifecycle window
 *    (`created_at >= now − (later_delay + validity)`).
 *  - Run the time-based lifecycle classifier on each row.
 *  - Count ONLY rows whose lifecycle is ACTIVE
 *    (their start-delay has elapsed and the 2-hour validity window is open).
 *  - WAITING (incoming) and EXPIRED plans are excluded from court load.
 *  - HOT status counts ACTIVE joins inside the hot window.
 */
export async function getCourtStats(options?: {
  hotWindowMinutes?: number;
  hotThreshold?: number;
}): Promise<Record<string, CourtStats>> {
  const hotWindowMinutes = options?.hotWindowMinutes ?? HOT_COURT_WINDOW_MINUTES;
  const hotThreshold = options?.hotThreshold ?? HOT_COURT_THRESHOLD;

  const supabase = supabaseBrowser();
  const now = Date.now();
  // Pull every plan still inside its potential lifecycle window. The widest
  // tier ("later") starts counting 60 min after creation and stays active for
  // PLAN_VALIDITY_MIN, so anything older than that ceiling is guaranteed expired.
  const maxLifetimeMs =
    (INTENT_LATER_START_DELAY_MIN + PLAN_VALIDITY_MIN) * 60 * 1000;
  const createdSince = new Date(now - maxLifetimeMs).toISOString();
  const hotSince = new Date(now - hotWindowMinutes * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from("plans")
    .select("court_id,arrival_time,created_at,last_seen,users:users(age)")
    .gte("created_at", createdSince);

  if (error) throw error;

  const rows =
    (data as unknown as {
      court_id: string;
      arrival_time: string;
      created_at: string;
      last_seen: string;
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
    const lifecycle = computeLifecycle({
      arrival_time: r.arrival_time,
      created_at: r.created_at,
      now,
    });

    // Court activity must ONLY include ACTIVE/IMMINENT users.
    if (!countsTowardActivity(lifecycle)) continue;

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

    // Hot status: rapid cluster of ACTIVE/IMMINENT joins inside the hot window.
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

/**
 * Create / refresh the caller's check-in.
 *
 * All validation + anti-spam runs in the `create_or_refresh_plan` Postgres
 * function (see scripts/migration_realtime_checkins.sql). The client just
 * forwards the chosen tier and surfaces any error message back to the user.
 *
 * Enforced server-side:
 *  - Authentication
 *  - Arrival time inside [-30 min .. +120 min] envelope
 *  - 2-min cooldown between different-court check-ins
 *  - 30-s cooldown between arrival-time updates on the same court
 *  - One active plan per user (DB unique constraint)
 */
export async function createPlan(params: {
  courtId: string;
  choice: ArrivalChoice;
}) {
  const supabase = supabaseBrowser();

  const eta = arrivalChoiceToEta(params.choice).toISOString();

  const { data, error } = await supabase.rpc("create_or_refresh_plan", {
    p_court_id: params.courtId,
    p_arrival_time: eta,
  });

  if (error) throw new Error(error.message);
  return data;
}

// Re-export so callers can read the hard ceiling without reaching into utils.
export { INTENT_LATER_MAX_MIN };
