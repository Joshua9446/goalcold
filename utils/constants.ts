/**
 * GoalCall – Global Constants and Configuration
 * 
 * This file centralizes all magic numbers, configuration values,
 * and hardcoded settings used throughout the application.
 */

// ============================================================================
// HEARTBEAT & PRESENCE
// ============================================================================

/** Interval (ms) between client heartbeats to track player presence */
export const HEARTBEAT_INTERVAL_MS = 90 * 1000; // 90 seconds — stricter real-time signal

/** Player is considered inactive if last_seen is older than this (ms) */
export const PLAYER_INACTIVE_AFTER_MS = 5 * 60 * 1000; // 5 minutes (was 10)

// ============================================================================
// REAL-TIME INTENT TIERS (NOW / SOON / LATER)
// ============================================================================

/** NOW tier — user arriving within this window (minutes) */
export const INTENT_NOW_MAX_MIN = 15;

/** SOON tier — user arriving in 15–60 minutes */
export const INTENT_SOON_MAX_MIN = 60;

/** LATER tier — user arriving in 1–2 hours (HARD ceiling: anything beyond is rejected) */
export const INTENT_LATER_MAX_MIN = 120;

/** Window before arrival_time at which an INCOMING plan becomes IMMINENT/ACTIVE (minutes) */
export const IMMINENT_WINDOW_MIN = 15;

/** Grace period after arrival_time during which the user is still considered present (minutes) */
export const ACTIVE_AFTER_ARRIVAL_MIN = 30;

// ============================================================================
// COURT ACTIVITY DETECTION
// ============================================================================

/** Time window (minutes) to detect "hot court" surge */
export const HOT_COURT_WINDOW_MINUTES = 15;

/** Number of new ACTIVE/IMMINENT joins required to trigger "hot court" status */
export const HOT_COURT_THRESHOLD = 6;

// ============================================================================
// ANTI-SPAM RULES
// ============================================================================

/** Minimum cooldown (ms) between a user's check-ins on different courts */
export const CHECKIN_COOLDOWN_MS = 2 * 60 * 1000; // 2 minutes

/** Minimum cooldown (ms) between arrival-time updates on the same plan */
export const ARRIVAL_UPDATE_COOLDOWN_MS = 30 * 1000; // 30 seconds

// ============================================================================
// ACTIVITY LEVELS — computed only from ACTIVE + IMMINENT users
// ============================================================================

export const ACTIVITY_LEVEL_EMPTY = 0; // No active presence
export const ACTIVITY_LEVEL_CALM = 1; // 1-2 players ("calm")
export const ACTIVITY_LEVEL_WARMING_UP = 3; // 3-5 players ("warming up")
export const ACTIVITY_LEVEL_MATCH_FORMING = 6; // 6-9 players ("match forming")
export const ACTIVITY_LEVEL_VERY_ACTIVE = 10; // 10-14 players ("very active")
export const ACTIVITY_LEVEL_CROWDED = 15; // 15+ players ("crowded")

// Activity level color palette (hex codes)
export const ACTIVITY_COLORS = {
  empty: "#6B7280", // Grey
  calm: "#B7F34D", // Pitch green
  warming_up: "#FFD60A", // Yellow
  match_forming: "#FF7A00", // Orange
  very_active: "#FF4500", // Deep orange
  crowded: "#FF3B30", // Red
} as const;

// ============================================================================
// ACTIVITY SCREEN
// ============================================================================

/** Initial number of courts displayed in Activity trending view */
export const ACTIVITY_DISPLAY_COUNT_INITIAL = 9;

/** Maximum courts to show in Activity trending (pagination limit) */
export const ACTIVITY_DISPLAY_COUNT_MAX = 100;

// ============================================================================
// USER PROFILE
// ============================================================================

/** Minimum user age allowed in the system */
export const USER_AGE_MIN = 10;

/** Maximum user age allowed in the system */
export const USER_AGE_MAX = 80;

/** Madrid districts - used for user profile and court filtering */
export const MADRID_DISTRICTS = [
  { code: "01", name: "Centro" },
  { code: "02", name: "Arganzuela" },
  { code: "03", name: "Retiro" },
  { code: "04", name: "Salamanca" },
  { code: "05", name: "Chamartín" },
  { code: "06", name: "Tetuán" },
] as const;

// ============================================================================
// MAP & GEOLOCATION
// ============================================================================

/** Default map center coordinates (Madrid, Spain) */
export const DEFAULT_MAP_CENTER = {
  lat: 40.4168,
  lng: -3.7038,
} as const;

/** Default map zoom level on load */
export const DEFAULT_MAP_ZOOM = 12;

/** Haversine search radius (km) for nearby courts */
export const NEARBY_COURTS_RADIUS_KM = 2;

/** Maximum number of nearby courts to display in radar */
export const NEARBY_COURTS_MAX_DISPLAY = 6;

// ============================================================================
// TIME WINDOWS FOR USER ACTIONS
// ============================================================================

/**
 * Real-time intent tiers. Only three options are allowed; anything beyond
 * INTENT_LATER_MAX_MIN (2 hours) must be rejected.
 */
export const ARRIVAL_TIME_OPTIONS = [
  { label: "Ahora", value: "now", description: "0–15 min" },
  { label: "Pronto", value: "soon", description: "15–60 min" },
  { label: "Luego", value: "later", description: "1–2 h" },
] as const;

// ============================================================================
// PERFORMANCE & CACHING
// ============================================================================

/** How long (ms) to cache court data in memory */
export const COURT_CACHE_TTL_MS = 60 * 1000; // 60 seconds

/** Maximum number of courts to query at once (pagination) */
export const COURTS_QUERY_PAGE_SIZE = 500;

// ============================================================================
// UI/UX CONSTANTS
// ============================================================================

/** Delay before showing loading state (ms) - prevents flashing for quick loads */
export const LOADING_STATE_DELAY_MS = 300;

/** Default notification toast duration (ms) */
export const TOAST_DURATION_MS = 3000;

// ============================================================================
// ANIMATION DURATIONS
// ============================================================================

/** Hot court pulse animation duration (ms) */
export const HOT_COURT_PULSE_DURATION_MS = 600;

/** Map marker click interaction duration (ms) */
export const MARKER_INTERACTION_DURATION_MS = 200;

// ============================================================================
// FEATURE FLAGS
// ============================================================================

/** Enable debug logging in development */
export const DEBUG_LOGGING = process.env.NODE_ENV === "development";

/** Enable mock/demo data for testing */
export const ENABLE_MOCK_DATA = false;

/** Enable experimental features */
export const ENABLE_EXPERIMENTAL_FEATURES = false;

// ============================================================================
// NAVIGATION & UI LABELS
// ============================================================================

/** Bottom navigation labels by route */
export const NAV_LABELS = {
  map: "Mapa",
  activity: "Actividad",
  friends: "Amigos",
  profile: "Perfil",
} as const;

/** Bottom navigation icons by route (lucide-react icon names) */
export const NAV_ICONS = {
  map: "map-pin",
  activity: "activity-square",
  friends: "users",
  profile: "user",
} as const;
