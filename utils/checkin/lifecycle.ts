/**
 * Real-Time Intent Check-in System — lifecycle primitives.
 *
 * A check-in is never indefinitely visible. Every plan is resolved to one of
 * three lifecycle states (INCOMING / ACTIVE / EXPIRED) based on three signals:
 *
 *   - arrival_time : when the user said they would arrive
 *   - last_seen    : timestamp of last heartbeat (presence)
 *   - now          : current evaluation time
 *
 * Data-integrity rule: when in doubt, EXPIRE. The map must never inflate
 * presence with stale or speculative signals.
 */

import {
  ACTIVE_AFTER_ARRIVAL_MIN,
  IMMINENT_WINDOW_MIN,
  INTENT_LATER_MAX_MIN,
  INTENT_NOW_MAX_MIN,
  INTENT_SOON_MAX_MIN,
  PLAYER_INACTIVE_AFTER_MS,
} from "@/utils/constants";
import type { IntentTier, LifecycleState } from "@/types/plan";

const MIN_MS = 60 * 1000;

/**
 * Convert an intent tier into an absolute arrival_time (ISO) anchored to the
 * START of each tier window. The server should still validate the final ETA
 * against INTENT_LATER_MAX_MIN before persisting.
 */
export function intentTierToEta(tier: IntentTier, base: number = Date.now()): Date {
  switch (tier) {
    case "now":
      return new Date(base); // arriving immediately
    case "soon":
      return new Date(base + 30 * MIN_MS); // mid of 15–60 window
    case "later":
      return new Date(base + 90 * MIN_MS); // mid of 60–120 window
  }
}

/**
 * Classify an arbitrary delta (in minutes, from now to arrival) into a tier.
 * Returns null when the delta is outside the allowed 0–120 min envelope.
 */
export function classifyIntentTier(deltaMin: number): IntentTier | null {
  if (deltaMin < -ACTIVE_AFTER_ARRIVAL_MIN) return null; // arrival already past grace
  if (deltaMin <= INTENT_NOW_MAX_MIN) return "now";
  if (deltaMin <= INTENT_SOON_MAX_MIN) return "soon";
  if (deltaMin <= INTENT_LATER_MAX_MIN) return "later";
  return null; // beyond 2 hours — reject
}

/**
 * Validate that a proposed arrival_time is inside the allowed envelope.
 * Returns null if valid; otherwise an error message explaining the rejection.
 */
export function validateArrivalTime(
  arrival: Date | number,
  now: number = Date.now()
): string | null {
  const arrivalMs = typeof arrival === "number" ? arrival : arrival.getTime();
  const deltaMin = (arrivalMs - now) / MIN_MS;

  if (deltaMin > INTENT_LATER_MAX_MIN) {
    return "Las llegadas a más de 2 horas no se permiten.";
  }
  if (deltaMin < -ACTIVE_AFTER_ARRIVAL_MIN) {
    return "La hora de llegada ya pasó.";
  }
  return null;
}

export type LifecycleInput = {
  arrival_time: string | number | Date;
  last_seen: string | number | Date;
  now?: number;
};

/**
 * Compute the lifecycle state for a single plan. Pure function — safe to
 * call on every realtime update.
 *
 * Rules (in order):
 *  1. Heartbeat older than PLAYER_INACTIVE_AFTER_MS  → EXPIRED
 *  2. Arrival already past + grace window exhausted   → EXPIRED
 *  3. Arrival beyond INTENT_LATER_MAX_MIN             → EXPIRED (defensive;
 *     server rejects, but UI must never trust)
 *  4. |now - arrival| <= IMMINENT_WINDOW_MIN          → ACTIVE
 *     (also ACTIVE for any arrival in the recent past while still in grace)
 *  5. Otherwise                                       → INCOMING
 */
export function computeLifecycle(input: LifecycleInput): LifecycleState {
  const now = input.now ?? Date.now();
  const arrival = toMs(input.arrival_time);
  const lastSeen = toMs(input.last_seen);

  // Rule 1 — presence lost
  if (now - lastSeen > PLAYER_INACTIVE_AFTER_MS) return "expired";

  const deltaMin = (arrival - now) / MIN_MS;

  // Rule 2 — arrival past grace window
  if (deltaMin < -ACTIVE_AFTER_ARRIVAL_MIN) return "expired";

  // Rule 3 — speculative future plan
  if (deltaMin > INTENT_LATER_MAX_MIN) return "expired";

  // Rule 4 — imminent or currently present
  if (deltaMin <= IMMINENT_WINDOW_MIN) return "active";

  // Rule 5 — future intent inside the allowed envelope
  return "incoming";
}

/**
 * Convenience guards used by visibility / count logic. A check-in is only
 * visible on the map if it is ACTIVE or INCOMING. EXPIRED check-ins must
 * be hidden immediately.
 */
export function isVisible(state: LifecycleState): boolean {
  return state === "active" || state === "incoming";
}

/**
 * Activity calculation includes ONLY ACTIVE + IMMINENT users. INCOMING users
 * that are NOT yet in the imminent window do not contribute to court load —
 * they are visible as a signal, but not counted toward "players_going".
 *
 * This is enforced via the lifecycle: by the time a plan reaches the
 * IMMINENT_WINDOW_MIN threshold, it has already been promoted to ACTIVE.
 */
export function countsTowardActivity(state: LifecycleState): boolean {
  return state === "active";
}

function toMs(v: string | number | Date): number {
  if (v instanceof Date) return v.getTime();
  if (typeof v === "number") return v;
  return new Date(v).getTime();
}
