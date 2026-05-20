/**
 * Real-time intent tier the user selects when checking in.
 *
 * NOW    → 0–15 minutes from arrival
 * SOON   → 15–60 minutes from arrival
 * LATER  → 1–2 hours from arrival (hard ceiling — anything beyond is rejected)
 */
export type IntentTier = "now" | "soon" | "later";

/**
 * Lifecycle state of a check-in, derived from arrival_time + last_seen + now.
 *
 * INCOMING → user plans to arrive in the future, outside the imminent window.
 * ACTIVE   → user is currently present OR within the imminent window of arrival.
 * EXPIRED  → user is no longer a valid presence signal (heartbeat gone, time
 *            window past, or otherwise stale). Must never appear on the map.
 */
export type LifecycleState = "incoming" | "active" | "expired";

export type Plan = {
  id: string;
  user_id: string;
  court_id: string;
  arrival_time: string; // timestamptz
  created_at: string;
  last_seen: string;
};
