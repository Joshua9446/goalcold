/**
 * Real-Time Intent Check-in System — lifecycle primitives.
 *
 * Trust-the-user model (no heartbeat gating). Each plan flows through three
 * phases anchored to `created_at`:
 *
 *   WAITING   → plan exists but does not count on the court yet.
 *   ACTIVE    → plan counts on the court (visible in players_going).
 *   EXPIRED   → past validity window, must be ignored / auto-deleted.
 *
 * The transition boundary depends on the tier the user selected:
 *
 *   tier   | counter starts at | expires at
 *   -------|-------------------|----------------------------
 *   now    | created_at        | created_at + 2h
 *   soon   | created_at + 15m  | created_at + 15m + 2h
 *   later  | created_at + 60m  | created_at + 60m + 2h
 *
 * Tier is derived from the (arrival_time − created_at) delta written by
 * `intentTierToEta` at check-in time.
 */

import {
  INTENT_LATER_MAX_MIN,
  INTENT_LATER_START_DELAY_MIN,
  INTENT_NOW_MAX_MIN,
  INTENT_NOW_START_DELAY_MIN,
  INTENT_SOON_MAX_MIN,
  INTENT_SOON_START_DELAY_MIN,
  PLAN_VALIDITY_MIN,
} from "@/utils/constants";
import type { IntentTier, LifecycleState } from "@/types/plan";

const MIN_MS = 60 * 1000;

/**
 * Convert an intent tier into an absolute arrival_time (ISO) anchored to the
 * START of each tier window. The server still validates the final ETA against
 * INTENT_LATER_MAX_MIN before persisting.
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
  if (deltaMin < 0) return null;
  if (deltaMin <= INTENT_NOW_MAX_MIN) return "now";
  if (deltaMin <= INTENT_SOON_MAX_MIN) return "soon";
  if (deltaMin <= INTENT_LATER_MAX_MIN) return "later";
  return null;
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
  if (deltaMin < 0) {
    return "La hora de llegada ya pasó.";
  }
  return null;
}

/**
 * Re-derive the tier a user originally picked from the persisted
 * (arrival_time − created_at) gap. Uses the same buckets as `intentTierToEta`.
 */
export function tierFromArrivalDelta(
  createdAtMs: number,
  arrivalMs: number
): IntentTier {
  const deltaMin = (arrivalMs - createdAtMs) / MIN_MS;
  if (deltaMin <= INTENT_NOW_MAX_MIN) return "now";
  if (deltaMin <= INTENT_SOON_MAX_MIN) return "soon";
  return "later";
}

function startDelayMinFor(tier: IntentTier): number {
  switch (tier) {
    case "now":
      return INTENT_NOW_START_DELAY_MIN;
    case "soon":
      return INTENT_SOON_START_DELAY_MIN;
    case "later":
      return INTENT_LATER_START_DELAY_MIN;
  }
}

export type LifecycleInput = {
  arrival_time: string | number | Date;
  /** Anchor for the lifecycle clock. Required. */
  created_at: string | number | Date;
  /**
   * Legacy field — accepted for back-compat with old call sites but ignored
   * by the lifecycle math. Counts are no longer gated by heartbeat.
   */
  last_seen?: string | number | Date;
  now?: number;
};

/**
 * Compute the lifecycle state for a single plan.
 *
 * Pure function — safe to call on every realtime update.
 */
export function computeLifecycle(input: LifecycleInput): LifecycleState {
  const now = input.now ?? Date.now();
  const createdAt = toMs(input.created_at);
  const arrival = toMs(input.arrival_time);

  const tier = tierFromArrivalDelta(createdAt, arrival);
  const startDelayMs = startDelayMinFor(tier) * MIN_MS;
  const validityMs = PLAN_VALIDITY_MIN * MIN_MS;

  const elapsed = now - createdAt;

  if (elapsed < 0) return "incoming"; // defensive — clock skew
  if (elapsed < startDelayMs) return "incoming";
  if (elapsed < startDelayMs + validityMs) return "active";
  return "expired";
}

/**
 * Visible-on-map guard. A plan is visible as long as it has not expired.
 */
export function isVisible(state: LifecycleState): boolean {
  return state === "active" || state === "incoming";
}

/**
 * Activity calculation includes ONLY ACTIVE plans (counter window started,
 * not yet expired). INCOMING plans show as a future signal but do not
 * contribute to court load.
 */
export function countsTowardActivity(state: LifecycleState): boolean {
  return state === "active";
}

function toMs(v: string | number | Date): number {
  if (v instanceof Date) return v.getTime();
  if (typeof v === "number") return v;
  return new Date(v).getTime();
}
