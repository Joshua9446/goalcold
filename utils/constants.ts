/**
 * GoalCall – Global Constants and Configuration
 * 
 * This file centralizes all magic numbers, configuration values,
 * and hardcoded settings used throughout the application.
 */

// ============================================================================
// HEARTBEAT & PRESENCE
// ============================================================================
//
// Heartbeat is no longer required to keep a plan "alive". The lifecycle is now
// purely time-based (see TIER START DELAYS + PLAN_VALIDITY_MIN below). The
// constants stay exported because some code still references them for soft
// "user is engaged" signals.

/** Interval (ms) between client heartbeats — kept for future presence features. */
export const HEARTBEAT_INTERVAL_MS = 90 * 1000;

/** Legacy presence ceiling — no longer used by lifecycle. Kept for safety nets. */
export const PLAYER_INACTIVE_AFTER_MS = 5 * 60 * 1000;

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

/** Legacy grace period — no longer used by lifecycle. Kept for back-compat. */
export const ACTIVE_AFTER_ARRIVAL_MIN = 30;

// ============================================================================
// TIME-BASED LIFECYCLE (trust the user — no heartbeat gating)
// ============================================================================
//
// A plan goes through two phases anchored to created_at:
//   1. WAITING  → counter NOT counted on the court yet (0 → start delay)
//   2. ACTIVE   → counter counted (start delay → start delay + PLAN_VALIDITY_MIN)
//   3. EXPIRED  → auto-removed (past the validity window)
//
// Each tier has its own start-delay relative to created_at:

/** "Ahora" — user is at the court right now. Counts immediately. */
export const INTENT_NOW_START_DELAY_MIN = 0;

/** "Pronto" — counter starts 15 minutes after creation. */
export const INTENT_SOON_START_DELAY_MIN = 15;

/** "Luego" — counter starts 60 minutes after creation. */
export const INTENT_LATER_START_DELAY_MIN = 60;

/** Once a plan enters its ACTIVE phase, it counts on the court for this long. */
export const PLAN_VALIDITY_MIN = 120; // 2 hours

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

/**
 * Districts covered by the app — all 21 distritos oficiales of Madrid
 * municipio plus the 14 municipios of Comunidad de Madrid that contain
 * courts in our dataset. Used for the signup district picker and any
 * profile/filtering UI. `region` lets the picker group them.
 */
export const MADRID_DISTRICTS = [
  // Madrid municipio · 21 distritos oficiales
  { code: "01", name: "Centro", region: "madrid" },
  { code: "02", name: "Arganzuela", region: "madrid" },
  { code: "03", name: "Retiro", region: "madrid" },
  { code: "04", name: "Salamanca", region: "madrid" },
  { code: "05", name: "Chamartín", region: "madrid" },
  { code: "06", name: "Tetuán", region: "madrid" },
  { code: "07", name: "Chamberí", region: "madrid" },
  { code: "08", name: "Fuencarral-El Pardo", region: "madrid" },
  { code: "09", name: "Moncloa-Aravaca", region: "madrid" },
  { code: "10", name: "Latina", region: "madrid" },
  { code: "11", name: "Carabanchel", region: "madrid" },
  { code: "12", name: "Usera", region: "madrid" },
  { code: "13", name: "Puente de Vallecas", region: "madrid" },
  { code: "14", name: "Moratalaz", region: "madrid" },
  { code: "15", name: "Ciudad Lineal", region: "madrid" },
  { code: "16", name: "Hortaleza", region: "madrid" },
  { code: "17", name: "Villaverde", region: "madrid" },
  { code: "18", name: "Villa de Vallecas", region: "madrid" },
  { code: "19", name: "Vicálvaro", region: "madrid" },
  { code: "20", name: "San Blas-Canillejas", region: "madrid" },
  { code: "21", name: "Barajas", region: "madrid" },
  // Comunidad de Madrid · municipios con pistas en el dataset
  { code: "m-alcobendas", name: "Alcobendas", region: "comunidad" },
  { code: "m-alcorcon", name: "Alcorcón", region: "comunidad" },
  { code: "m-boadilla", name: "Boadilla del Monte", region: "comunidad" },
  { code: "m-coslada", name: "Coslada", region: "comunidad" },
  { code: "m-getafe", name: "Getafe", region: "comunidad" },
  { code: "m-leganes", name: "Leganés", region: "comunidad" },
  { code: "m-majadahonda", name: "Majadahonda", region: "comunidad" },
  { code: "m-mostoles", name: "Móstoles", region: "comunidad" },
  { code: "m-paracuellos", name: "Paracuellos de Jarama", region: "comunidad" },
  { code: "m-pozuelo", name: "Pozuelo de Alarcón", region: "comunidad" },
  { code: "m-rivas", name: "Rivas-Vaciamadrid", region: "comunidad" },
  { code: "m-rozas", name: "Las Rozas de Madrid", region: "comunidad" },
  { code: "m-sanfernando", name: "San Fernando de Henares", region: "comunidad" },
  { code: "m-sansebastian", name: "San Sebastián de los Reyes", region: "comunidad" },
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
// AUTH PROVIDERS
// ============================================================================
//
// Identity provider strings as reported by Supabase in
// `user.identities[].provider`. Used to gate auth flows by how an account
// signs in — e.g. blocking the password-reset flow for OAuth-only accounts
// that never set (and must not be given) a password.

/** Email + password identity. */
export const AUTH_PROVIDER_EMAIL = "email";

/** Google OAuth identity. */
export const AUTH_PROVIDER_GOOGLE = "google";

/**
 * localStorage key set on an explicit sign-out. When present, the next Google
 * login forces the account chooser (`prompt=select_account`) so the user can
 * switch accounts. When absent, login stays frictionless and Google
 * auto-selects the active account.
 */
export const FORCE_ACCOUNT_CHOOSER_KEY = "goalcall:force-account-chooser";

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
