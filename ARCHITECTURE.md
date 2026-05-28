# GoalCall Architecture

Live reference for the GoalCall MVP. Keep this file in sync with the actual codebase.

---

## Folder Structure

```
goalcall/
├── app/                              Next.js App Router routes & page structure
│   ├── (auth)/
│   │   └── login/
│   │       └── page.tsx
│   ├── (main)/                       proxy-protected route group (server-side)
│   │   ├── layout.tsx                Shell (TopBar, BottomNav, AuthGate)
│   │   ├── map/page.tsx
│   │   ├── activity/page.tsx
│   │   ├── profile/page.tsx
│   │   ├── profile/edit/page.tsx
│   │   └── friends/page.tsx
│   ├── layout.tsx                    Root layout (Toast provider, metadata)
│   ├── page.tsx                      Root → /map redirect
│   └── globals.css                   Tailwind v4 + design tokens
│
├── proxy.ts                          Server route guard: validates the session
│                                     cookie (@supabase/ssr) and redirects to
│                                     /login before protected pages render
│
├── components/
│   ├── common/                       Reusable UI primitives
│   │   ├── CourtCard.tsx
│   │   ├── ErrorBoundary.tsx
│   │   ├── LoadingState.tsx
│   │   └── SkeletonLoaders.tsx
│   │
│   ├── map/                          Map & court discovery
│   │   ├── MadridMapScreen.tsx       Main interactive map (Leaflet host)
│   │   ├── CourtMarker.tsx           Activity-aware marker
│   │   ├── CourtDetailSheet.tsx      Court bottom sheet + Voy a jugar
│   │   ├── NearbyRadarPanel.tsx      Geolocation-based nearby list
│   │   ├── MapFiltersPanel.tsx       Filter by activity/district/distance
│   │   └── PremiumMapLoader.tsx      Premium loading state
│   │
│   ├── activity/
│   │   └── ActivityScreen.tsx        Trending courts by player count
│   │
│   ├── auth/
│   │   ├── AuthPanel.tsx             Login/signup form
│   │   └── AuthGate.tsx              Profile bootstrap + fallback redirect
│   │                                 (primary gating lives in proxy.ts)
│   │
│   ├── profile/
│   │   ├── ProfileScreen.tsx
│   │   └── EditProfileScreen.tsx
│   │
│   ├── friends/
│   │   └── FriendsListScreen.tsx
│   │
│   ├── search/
│   │   └── SearchPlayersScreen.tsx
│   │
│   ├── gamification/
│   │   ├── RankingsPanel.tsx
│   │   └── StreakCard.tsx
│   │
│   └── shell/
│       ├── TopBar.tsx
│       ├── BottomNav.tsx             Mapa / Actividad / Amigos / Perfil
│       └── ToastContainer.tsx
│
├── contexts/
│   └── ToastContext.tsx              Global toast provider
│
├── hooks/
│   ├── useSession.ts                 Supabase auth session
│   ├── useCourts.ts                  Fetch + cache courts
│   ├── usePlans.ts                   Plans + realtime subscription
│   ├── useGeolocation.ts             Browser geolocation
│   ├── useHeartbeat.ts               3-min heartbeat to keep plan active
│   ├── useMapFilters.ts              Local map filter state
│   ├── useRankings.ts                Gamification leaderboard
│   ├── useStreaks.ts                 Gamification streak data
│   └── useToast.ts                   Toast helpers
│
├── services/                         All Supabase access lives here
│   ├── index.ts
│   ├── auth/                         login.ts, session.ts, index.ts
│   ├── courts/                       getCourts.ts, index.ts
│   ├── plans/                        heartbeat.ts, stats.ts, index.ts
│   ├── users/                        ensureProfile.ts, index.ts
│   └── gamification/                 rankings.ts, streaks.ts, index.ts
│
├── lib/
│   └── supabase.ts                   Supabase browser client
│
├── types/                            TypeScript types
│   ├── court.ts
│   ├── plan.ts
│   ├── user.ts
│   ├── stats.ts
│   └── index.ts
│
├── utils/
│   ├── constants.ts                  All magic numbers + activity thresholds
│   ├── activity/                     level.ts, index.ts
│   └── geo/                          distance.ts (Haversine), index.ts
│
├── scripts/
│   ├── supabase.sql                  Core schema (users, courts, plans + RLS + realtime)
│   ├── migration_gamification.sql    Adds streak/check-in columns + achievements
│   ├── supabase_gamification_fix.sql Patches for the gamification migration
│   └── importCourtsMadrid.ts         Overpass → Supabase import (tsx)
│
├── skills/                           Agent skill prompts
│   ├── map_design.md
│   └── frontend_design.md
│
├── public/                           Static assets (Logo.svg, etc.)
│
├── AGENTS.md                         System specification (master)
├── CLAUDE.md                         → @AGENTS.md (loader)
├── ARCHITECTURE.md                   This file
├── DESIGN.md                         "Stadium Undercurrent" design system
├── GROWTH_ROADMAP.md                 Growth strategy
├── GROWTH_EXECUTIVE_SUMMARY.md       Growth summary
├── README.md / README_ES.md          Project intro
└── SETUP.md                          Setup & deploy
```

---

## Routing

Next.js App Router with two **route groups**:

- `(auth)/` — public. Currently only `/login`.
- `(main)/` — wrapped in `AuthGate`. Owns the persistent shell (`TopBar`, `BottomNav`). Routes:
  - `/map` — interactive map (default landing)
  - `/activity` — trending courts
  - `/profile` and `/profile/edit`
  - `/friends`

Root `/` redirects to `/map`.

---

## Data Flow

```
User action (UI)
    │
    ▼
Hook (hooks/use*.ts)  ← React state, loading/error, side effects
    │
    ▼
Service (services/<feature>/) ← Supabase queries/mutations only
    │
    ▼
Supabase (Postgres + Realtime + Auth)
```

- **Components** never call Supabase directly — they consume hooks.
- **Hooks** call **services**.
- **Services** are the only place that knows about Supabase schema.

Realtime is layered on top: `usePlans` subscribes to `public.plans` changes and updates the local store so every connected client sees court counts shift in real time.

---

## Configuration

Magic numbers — heartbeat interval, activity thresholds, color palette, map center/zoom, nearby radius, toast duration, hot-court threshold — all live in [utils/constants.ts](utils/constants.ts). When in doubt, add a constant there rather than hardcoding.

---

## Database

Source of truth: [scripts/supabase.sql](scripts/supabase.sql) + [scripts/migration_gamification.sql](scripts/migration_gamification.sql).

### Tables

**`users`** (synced from `auth.users` via `handle_new_auth_user` trigger)
```
id uuid pk (= auth.users.id)
name text
email text unique
age int
created_at timestamptz
-- gamification columns (migration):
total_check_ins int
current_streak int
longest_streak int
last_check_in_date date
```

**`courts`**
```
id text pk (OSM id)
name text
latitude double precision
longitude double precision
district text
created_at timestamptz
```

**`plans`** — one active plan per user (`unique (user_id)`)
```
id uuid pk
user_id uuid fk users
court_id text fk courts
arrival_time timestamptz
created_at timestamptz
last_seen timestamptz
```

Indexes: `plans (last_seen desc)`, `plans (court_id)`.

### Realtime

`alter publication supabase_realtime add table public.plans;`

### RLS (summary)

- `courts` — anyone can read.
- `users` — authenticated read; only owner can insert/update their row.
- `plans` — authenticated read all (needed for live counts); only owner can write their row.

---

## Authentication

- Supabase Auth (Google OAuth + email/password) via **`@supabase/ssr`** — the session lives in **cookies**, so the server can read it.
- **`proxy.ts`** (Next.js proxy, formerly "middleware") is the **primary route guard**: it validates the session cookie on every request and redirects unauthenticated users to `/login` *before* any protected page renders.
- **`app/(auth)/auth/callback/route.ts`** is a server Route Handler that exchanges the OAuth/email PKCE `?code` for a session and writes the cookies, then redirects to `next`. All auth bridges (Google, email confirmation, password recovery) funnel through it.
- `AuthGate` (in the `(main)` layout) is now a thin client layer: it backfills the profile via `ensureUserProfile` (insert-only) and keeps a fallback redirect. The real gate is the proxy; the real data guard is **RLS**.
- On signup, the `handle_new_auth_user` trigger inserts a row into `public.users`. `public.users.id` is a FK to `auth.users(id)` `ON DELETE CASCADE`, and the trigger is resilient (a profile-sync error never blocks signup).
- Clients use `lib/supabase.ts` (browser) and `lib/supabaseServer.ts` (server, Route Handlers/Server Components); `useSession` exposes the current user.

---

## Real-time Presence Model

- A user has at most one row in `plans` (enforced by `unique (user_id)`).
- `useHeartbeat` updates `last_seen` every 3 min (`HEARTBEAT_INTERVAL_MS`).
- A plan is "active" while `last_seen > now() - 10 min` (`PLAYER_INACTIVE_AFTER_MS`).
- Activity counts and avg age are computed against active plans only.
- "Hot court" = ≥ `HOT_COURT_THRESHOLD` (6) new plans in the last `HOT_COURT_WINDOW_MINUTES` (15).

---

## Design System

See [DESIGN.md](DESIGN.md) for the full "Stadium Undercurrent" system:

- Dark base `#0e0e0e` (`surface`)
- Tonal layering — no 1 px borders for sectioning
- Pitch Green `#8eff71` primary accent
- Warm-Up Orange accents
- 0px corner radius — rigid brutalism
- Space Grotesk (display) / Inter (body) / Lexend (technical)
- Glassmorphism for bottom sheets and floating overlays

---

## Build & Deploy

- **Dev:** `npm run dev` (Next dev server on `:3000`)
- **Build:** `npm run build`
- **Import courts:** `npm run import:madrid` (requires `SUPABASE_SERVICE_ROLE_KEY`)
- **Lint:** `npm run lint`
- **Deploy:** Vercel — see [SETUP.md](SETUP.md).
