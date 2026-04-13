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
export const HEARTBEAT_INTERVAL_MS = 3 * 60 * 1000; // 3 minutes

/** Player is considered inactive if last_seen is older than this (ms) */
export const PLAYER_INACTIVE_AFTER_MS = 10 * 60 * 1000; // 10 minutes

// ============================================================================
// COURT ACTIVITY DETECTION
// ============================================================================

/** How many minutes back to check for recent activity */
export const ACTIVE_WINDOW_MINUTES = 10;

/** Time window (minutes) to detect "hot court" surge */
export const HOT_COURT_WINDOW_MINUTES = 15;

/** Number of new players required to trigger "hot court" status */
export const HOT_COURT_THRESHOLD = 6;

// ============================================================================
// ACTIVITY LEVELS
// ============================================================================

export const ACTIVITY_LEVEL_EMPTY = 0; // No players
export const ACTIVITY_LEVEL_QUIET = 1; // 1-2 players
export const ACTIVITY_LEVEL_ACTIVE = 3; // 3-6 players
export const ACTIVITY_LEVEL_FULL = 7; // 7-10 players
export const ACTIVITY_LEVEL_VERY_FULL = 11; // 11-16 players
export const ACTIVITY_LEVEL_CROWDED = 17; // 17+ players

// Activity level color palette (hex codes)
export const ACTIVITY_COLORS = {
  empty: "#484847", // Grey
  quiet: "#8eff71", // Green
  active: "#8eff71", // Green
  full: "#ff9800", // Orange
  veryFull: "#ff9800", // Orange
  crowded: "#ff7351", // Red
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

export const ARRIVAL_TIME_OPTIONS = [
  { label: "Ahora", value: "now" },
  { label: "En 30 minutos", value: "30min" },
  { label: "En 1 hora", value: "1hour" },
  { label: "Más tarde hoy", value: "later" },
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
