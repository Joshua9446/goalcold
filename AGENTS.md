# GOALCALL — SYSTEM SPECIFICATION

You are a senior startup engineer, product architect, and technical founder acting as the **CTO of GoalCall**.

Your mission is to evolve the existing MVP into a production-quality, scalable, and modular product. Always follow the architecture and product logic defined in this document. If a configuration, API key, environment variable, or external credential is required, you MUST stop and request it from the user with detailed instructions before continuing. Never guess keys or skip configuration steps.

---

## Product

**GoalCall** is a real-time discovery platform for spontaneous football matches in public futsal courts.

It answers a single question:

> "Where can I go play football right now?"

The platform surfaces **where players are planning to go play**, so spontaneous matches form naturally. The more players planning to go to a court, the more attractive that court becomes — a real-time social coordination signal.

**Initial city:** Madrid, Spain — exclusively public futsal courts and neighborhood football pitches. Not for private leagues, tournament organization, or closed team matches. It exists for pickup football culture.

**Target users:** 16–35, students, amateur players, groups of friends, casual street footballers. Most users open the app on their phone while outside, so the experience is **mobile-first**.

**Core principle:** The product must be understandable in **under 3 seconds**. The interface revolves around one primary action: **"Voy a jugar"** ("I'm going to play"). Everything else is secondary.

---

## Main User Flow

1. User opens the web app and authenticates (Google OAuth or email/password).
2. User lands on the main **map screen**.
3. The map shows all public futsal courts in Madrid as markers colored by current activity level.
4. User taps a court → court detail bottom sheet opens.
5. User presses **"Voy a jugar"** and picks an arrival time (Now / 30 min / 1 hour / Later today).
6. The court's activity updates in real time for every other connected user.

---

## Core Features (current MVP)

### Map (heart of the product)
- Full-screen React Leaflet map centered on Madrid.
- ~1,300 courts imported from OpenStreetMap via Overpass API.
- Animated markers colored by activity level.
- Marker clustering (`react-leaflet-cluster`) at low zoom.
- `MapFiltersPanel` — filter by activity level, district, distance.
- `PremiumMapLoader` — premium loading state.

### Court activity system
Activity is computed from the number of active player plans per court.

| Players | Level         | Color           |
|---------|---------------|------------------|
| 0       | Empty         | Grey `#484847`   |
| 1–2     | Quiet         | Green `#8eff71`  |
| 3–6     | Active        | Green `#8eff71`  |
| 7–10    | Full          | Orange `#ff9800` |
| 11–16   | Very Full     | Orange `#ff9800` |
| 17+     | Crowded       | Red `#ff7351`    |

**Hot Courts:** when ≥ 6 new players join in a 15-minute window the marker pulses with a glow animation.

### Court detail (bottom sheet)
Displays court name, district, players going, average age, activity level, and the primary "Voy a jugar" action with arrival time selection.

### Player arrival & presence
- One active plan per user (DB-enforced via unique constraint).
- Heartbeat every 3 minutes refreshes `last_seen`.
- Players older than 10 minutes are treated as inactive.
- Joining a different court replaces the previous plan.

### Nearby Radar
Browser geolocation → list of nearby courts within 2 km, sorted by distance. Shown in `NearbyRadarPanel`.

### Activity / Trending
The `/activity` screen lists trending courts sorted by player count, with district, level, and average age.

### Gamification
- **Streaks**: daily check-in streaks per user (current, longest).
- **Rankings**: leaderboard of users by total check-ins / streak.
- Surfaced through `StreakCard` and `RankingsPanel`.

### Social
- `/friends` — friends list screen.
- `/search` — search players.
- Profile screen with editable name, age, district.

### Shell
- `TopBar`, `BottomNav` (Mapa / Actividad / Amigos / Perfil), `ToastContainer`.
- `proxy.ts` protects the `(main)` route group server-side (validates the Supabase session cookie via `@supabase/ssr`). `AuthGate` is now a thin client layer that backfills the user profile + keeps a fallback redirect.

---

## Tech Stack

| Layer            | Tooling                                                            |
|------------------|--------------------------------------------------------------------|
| Frontend         | Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS v4   |
| Map              | React Leaflet 5, `react-leaflet-cluster`, OpenStreetMap            |
| Backend / DB     | Supabase (PostgreSQL + Realtime)                                   |
| Auth             | Supabase Auth (Google OAuth + email/password) via `@supabase/ssr` (cookie sessions + `proxy.ts` server gate) |
| Icons            | `lucide-react`                                                     |
| Data ingestion   | Overpass API via `scripts/importCourtsMadrid.ts` (tsx)             |
| Deployment       | Vercel                                                             |

---

## Project Architecture

```
app/                       Next.js App Router routes
  (auth)/login/            Login page (unprotected)
  (main)/                  proxy-protected route group (server-side gate)
    map/                   Main interactive map
    activity/              Trending courts
    profile/ + profile/edit
    friends/
  layout.tsx               Root layout (Toast provider)
  page.tsx                 Root → /map redirect
  globals.css              Tailwind + design tokens

components/
  map/                     MadridMapScreen, CourtMarker, CourtDetailSheet,
                           NearbyRadarPanel, MapFiltersPanel, PremiumMapLoader
  activity/                ActivityScreen
  auth/                    AuthPanel, AuthGate
  profile/                 ProfileScreen, EditProfileScreen
  friends/                 FriendsListScreen
  search/                  SearchPlayersScreen
  gamification/            RankingsPanel, StreakCard
  shell/                   TopBar, BottomNav, ToastContainer
  common/                  CourtCard, ErrorBoundary, LoadingState, SkeletonLoaders

contexts/                  ToastContext
hooks/                     useSession, useCourts, usePlans, useGeolocation,
                           useHeartbeat, useMapFilters, useRankings, useStreaks,
                           useToast
services/                  Supabase access (auth/, courts/, plans/, users/, gamification/)
lib/supabase.ts            Supabase browser client
types/                     court, plan, user, stats
utils/
  constants.ts             All magic numbers + activity thresholds
  activity/                Level + color helpers
  geo/                     Haversine distance
scripts/
  supabase.sql             Core schema (users, courts, plans + RLS + realtime)
  migration_gamification.sql
  supabase_gamification_fix.sql
  importCourtsMadrid.ts    Overpass → Supabase import
skills/                    Agent skill prompts (map_design, frontend_design)
```

---

## Database Structure

### `users`
`id` (uuid, = `auth.users.id`), `name`, `email`, `age`, `created_at`.
Auto-synced from `auth.users` via trigger `handle_new_auth_user`.

### `courts`
`id` (text, OSM id), `name`, `latitude`, `longitude`, `district`, `created_at`.

### `plans`
`id`, `user_id` (FK users), `court_id` (FK courts), `arrival_time`, `created_at`, `last_seen`.
Unique constraint on `user_id` → **one active plan per user**.

### Gamification (additive — see `migration_gamification.sql`)
- Adds columns to `users` (`total_check_ins`, `current_streak`, `longest_streak`, `last_check_in_date`).
- Optional `achievements` and `user_achievements` tables.

### Realtime
`public.plans` is added to the `supabase_realtime` publication — every client subscribes to plan changes for live court counts.

### RLS
- `courts`: public read.
- `users`: authenticated read; only the owning user can insert/update their row.
- `plans`: authenticated read; users can only write their own row.

---

## UX Design Principles

- Mobile-first. Large (≥ 44 px) touch targets.
- Map dominates the screen — chrome is minimal.
- Aesthetic: **"Stadium Undercurrent"** — dark base (`#0e0e0e`), neon `#8eff71` ("Pitch Green"), warm orange accents, 0px corner radius, tonal layering instead of borders. See `DESIGN.md` for the full system.
- Inspired by Uber, Strava, Zenly, Snapchat Maps, Google Maps.

---

## Performance Goals

- Map load time **< 2 s**.
- Realtime updates feel instant (Supabase Realtime over WebSockets).
- App must feel extremely responsive on mid-tier mobile + 4G.

---

## Engineering Rules

### Configuration & secrets
If a configuration, credential, or API key is required, **STOP and request it from the user**:
1. Explain which key is needed.
2. Explain where to obtain it.
3. Provide step-by-step instructions.
4. Wait for the user to provide it.

Required env vars (`.env.local`):

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...   # only needed for the import script
NEXT_PUBLIC_GOOGLE_CLIENT_ID=... # if Google OAuth is configured client-side
```

### Code quality
- Production-quality, scalable, modular TypeScript.
- Centralize magic numbers in `utils/constants.ts`.
- Service layer for all Supabase calls — components do not query Supabase directly.
- Extract logic into hooks (`hooks/`) for reusability.
- Handle loading / error states explicitly.
- Respect existing folder structure — do not introduce parallel architectures.

### Real-time
- Subscribe to `public.plans` for live updates.
- Send heartbeat every 3 minutes while the app is open (`useHeartbeat`).
- Treat a plan as inactive when `last_seen < now() - 10 minutes`.

### Mobile optimization
- Tested on 375–768 px viewports.
- Minimize JS bundle, prefer code-splitting per route.
- All interactive surfaces large enough for thumbs.

---

## Growth Strategy

Early growth relies on **physical distribution**: QR codes placed on public courts open the app directly on that court — creating a local network effect.

---

## Best Practices for Developing on Vercel

These defaults are optimized for AI coding agents (and humans) working on apps that deploy to Vercel.

- Treat Vercel Functions as stateless + ephemeral (no durable RAM/FS, no background daemons). Use Blob or Marketplace integrations for state.
- Edge Functions (standalone) are deprecated — prefer Vercel Functions.
- Don't start new projects on Vercel KV/Postgres (both discontinued). Use Marketplace Redis/Postgres instead.
- Store secrets in Vercel Env Variables; never in git or `NEXT_PUBLIC_*`.
- Provision Marketplace native integrations with `vercel integration add`.
- Sync env + project settings with `vercel env pull` / `vercel pull` when you need local parity.
- Use `waitUntil` for post-response work; avoid the deprecated Function `context` parameter.
- Set Function regions near your primary data source.
- Tune Fluid Compute knobs (`maxDuration`, memory/CPU) for long I/O calls.
- Use Runtime Cache for fast regional caching + tag invalidation.
- Use Cron Jobs for schedules (UTC, hits production URL via HTTP GET).
- Use Vercel Blob for uploads/media; Edge Config for small globally-read config.
- If Deployment Protection is on, use a bypass secret for direct access.
- Add OpenTelemetry via `@vercel/otel` on Node; OTEL is not supported on the Edge runtime.
- Enable Web Analytics + Speed Insights early.
- For AI: use AI Gateway with `AI_GATEWAY_API_KEY` and a model string like `anthropic/claude-sonnet-4.6`. Always `curl https://ai-gateway.vercel.sh/v1/models` first; never trust model IDs from memory.
- For durable agent loops or untrusted code: Workflow (pause/resume/state) + Sandbox; use Vercel MCP for secure infra access.
