/**
 * Activity-level model — computed EXCLUSIVELY from real active presence
 * (ACTIVE + IMMINENT users). INCOMING-but-not-imminent and EXPIRED users
 * never contribute. See @/utils/checkin/lifecycle for the lifecycle rules.
 */

import {
  ACTIVITY_LEVEL_CALM,
  ACTIVITY_LEVEL_CROWDED,
  ACTIVITY_LEVEL_MATCH_FORMING,
  ACTIVITY_LEVEL_VERY_ACTIVE,
  ACTIVITY_LEVEL_WARMING_UP,
} from "@/utils/constants";

export type ActivityLevel =
  | "empty"
  | "calm"
  | "warming_up"
  | "match_forming"
  | "very_active"
  | "crowded";

/**
 * Map an active-player count to an activity level.
 *
 *   0       → empty
 *   1–2     → calm
 *   3–5     → warming up
 *   6–9     → match forming
 *   10–14   → very active
 *   15+     → crowded
 */
export function activityLevel(players: number): ActivityLevel {
  if (players < ACTIVITY_LEVEL_CALM) return "empty";
  if (players < ACTIVITY_LEVEL_WARMING_UP) return "calm";
  if (players < ACTIVITY_LEVEL_MATCH_FORMING) return "warming_up";
  if (players < ACTIVITY_LEVEL_VERY_ACTIVE) return "match_forming";
  if (players < ACTIVITY_LEVEL_CROWDED) return "very_active";
  return "crowded";
}

export function activityLabel(level: ActivityLevel): string {
  switch (level) {
    case "empty":
      return "Vacía";
    case "calm":
      return "Tranquila";
    case "warming_up":
      return "Calentando";
    case "match_forming":
      return "Partido formándose";
    case "very_active":
      return "Muy activa";
    case "crowded":
      return "Cancha llena";
  }
}

export function activityIcon(level: ActivityLevel): string {
  switch (level) {
    case "empty":
      return "○";
    case "calm":
      return "●";
    case "warming_up":
      return "●";
    case "match_forming":
      return "🔥";
    case "very_active":
      return "🔥";
    case "crowded":
      return "🔥🔥";
  }
}

export function activityColor(level: ActivityLevel): string {
  switch (level) {
    case "empty":
      return "#6B7280";
    case "calm":
      return "#B7F34D";
    case "warming_up":
      return "#FFD60A";
    case "match_forming":
      return "#FF7A00";
    case "very_active":
      return "#FF4500";
    case "crowded":
      return "#FF3B30";
  }
}

export function activityBgGradient(level: ActivityLevel): string {
  switch (level) {
    case "empty":
      return "from-[#6B7280] to-[#4B5563]";
    case "calm":
      return "from-[#B7F34D] to-[#A8E63E]";
    case "warming_up":
      return "from-[#FFD60A] to-[#FFC700]";
    case "match_forming":
      return "from-[#FF7A00] to-[#FF6B00]";
    case "very_active":
      return "from-[#FF4500] to-[#E63E00]";
    case "crowded":
      return "from-[#FF3B30] to-[#E63220]";
  }
}
