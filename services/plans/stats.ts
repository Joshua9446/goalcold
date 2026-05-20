"use client";

import {
  ARRIVAL_UPDATE_COOLDOWN_MS,
  CHECKIN_COOLDOWN_MS,
  HOT_COURT_THRESHOLD,
  HOT_COURT_WINDOW_MINUTES,
  INTENT_LATER_MAX_MIN,
  PLAYER_INACTIVE_AFTER_MS,
} from "@/utils/constants";
import type { CourtStats } from "@/types/stats";
import type { IntentTier } from "@/types/plan";
import { supabaseBrowser } from "@/lib/supabase";
import {
  computeLifecycle,
  countsTowardActivity,
  intentTierToEta,
  validateArrivalTime,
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
 * REAL-TIME INTENT RULES:
 *  - Pull every plan whose heartbeat is fresh enough to potentially count.
 *  - Run the lifecycle classifier on each row.
 *  - Count ONLY rows whose lifecycle is ACTIVE (present or imminent).
 *  - INCOMING-but-distant and EXPIRED plans are excluded from court load.
 *  - HOT status counts only ACTIVE/IMMINENT joins within the hot window.
 *
 * Data-integrity rule: when in doubt, exclude.
 */
export async function getCourtStats(options?: {
  hotWindowMinutes?: number;
  hotThreshold?: number;
}): Promise<Record<string, CourtStats>> {
  const hotWindowMinutes = options?.hotWindowMinutes ?? HOT_COURT_WINDOW_MINUTES;
  const hotThreshold = options?.hotThreshold ?? HOT_COURT_THRESHOLD;

  const supabase = supabaseBrowser();
  const now = Date.now();
  // Pull anything whose heartbeat could still be valid. Lifecycle filter
  // below narrows to true presence.
  const presenceSince = new Date(now - PLAYER_INACTIVE_AFTER_MS).toISOString();
  const hotSince = new Date(now - hotWindowMinutes * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from("plans")
    .select("court_id,arrival_time,created_at,last_seen,users:users(age)")
    .gte("last_seen", presenceSince);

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
      last_seen: r.last_seen,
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

const ARRIVAL_UPDATE_KEY = "goalcall:lastArrivalUpdateAt";

/**
 * Create / refresh the caller's check-in.
 *
 * ANTI-SPAM enforcement (client-side, complementary to DB unique constraint):
 *  - One active check-in per user (DB).
 *  - Cooldown between different-court check-ins (CHECKIN_COOLDOWN_MS).
 *  - Cooldown between arrival-time updates on the same court
 *    (ARRIVAL_UPDATE_COOLDOWN_MS).
 *
 * VALIDATION:
 *  - Arrival time must satisfy validateArrivalTime() — no plans beyond 2h.
 */
export async function createPlan(params: {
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

  const eta = arrivalChoiceToEta(params.choice);
  const validationError = validateArrivalTime(eta);
  if (validationError) throw new Error(validationError);

  // Look up existing plan to enforce cooldowns.
  const { data: existing, error: existingErr } = await supabase
    .from("plans")
    .select("court_id,arrival_time,created_at,last_seen")
    .eq("user_id", user.id)
    .maybeSingle();
  if (existingErr) throw existingErr;

  const now = Date.now();

  if (existing) {
    const createdAt = new Date(existing.created_at).getTime();
    if (existing.court_id !== params.courtId) {
      const age = now - createdAt;
      if (age < CHECKIN_COOLDOWN_MS) {
        const secs = Math.ceil((CHECKIN_COOLDOWN_MS - age) / 1000);
        throw new Error(
          `Espera ${secs}s antes de cambiar de pista.`
        );
      }
    } else {
      const lastArrivalUpdate = readArrivalUpdateMark(user.id);
      if (lastArrivalUpdate && now - lastArrivalUpdate < ARRIVAL_UPDATE_COOLDOWN_MS) {
        const secs = Math.ceil(
          (ARRIVAL_UPDATE_COOLDOWN_MS - (now - lastArrivalUpdate)) / 1000
        );
        throw new Error(
          `Espera ${secs}s antes de cambiar tu hora de llegada.`
        );
      }
    }
  }

  // If switching courts, drop the previous plan so created_at refreshes —
  // otherwise the unique-constraint upsert preserves the old created_at and
  // breaks the cooldown semantics.
  if (existing && existing.court_id !== params.courtId) {
    const { error: deleteErr } = await supabase
      .from("plans")
      .delete()
      .eq("user_id", user.id);
    if (deleteErr) throw deleteErr;
  }

  const etaIso = eta.toISOString();
  const nowIso = new Date(now).toISOString();

  const { data, error } = await supabase
    .from("plans")
    .upsert(
      {
        user_id: user.id,
        court_id: params.courtId,
        arrival_time: etaIso,
        last_seen: nowIso,
      },
      { onConflict: "user_id" }
    )
    .select()
    .single();

  if (error) throw error;

  writeArrivalUpdateMark(user.id, now);

  return data;
}

// Re-export so callers can read the hard ceiling without reaching into utils.
export { INTENT_LATER_MAX_MIN };

function readArrivalUpdateMark(userId: string): number | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(`${ARRIVAL_UPDATE_KEY}:${userId}`);
    if (!raw) return null;
    const n = Number.parseInt(raw, 10);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

function writeArrivalUpdateMark(userId: string, ts: number): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`${ARRIVAL_UPDATE_KEY}:${userId}`, String(ts));
  } catch {
    // ignore quota / privacy-mode failures
  }
}
