# GoalCall

**Where can I go play football right now?**

GoalCall is a real-time discovery platform for spontaneous football matches in public futsal courts in Madrid. Instead of organizing matches, players see where other players are planning to go — and pickup games form naturally.

---

## Stack

- **Next.js 16** (App Router) + React 19 + TypeScript 5
- **Tailwind CSS v4**
- **React Leaflet 5** + `react-leaflet-cluster` over OpenStreetMap
- **Supabase** — PostgreSQL + Realtime + Auth (Google OAuth + email)
- **Vercel** for deployment

## Features

- Full-screen interactive map of Madrid with ~1,300 OSM-imported courts.
- Activity-colored markers (Empty → Quiet → Active → Full → Very Full → Crowded).
- Court detail bottom sheet with a single primary action: **"Voy a jugar"**.
- One-active-plan-per-user, with arrival time (Now / 30 min / 1 hr / Later).
- Realtime court counts via Supabase Realtime.
- Heartbeat-based presence (3 min heartbeat, 10 min timeout).
- Nearby radar (geolocation, 2 km radius).
- Trending activity screen sorted by player count.
- Map filters (activity / district / distance).
- Gamification: daily streaks + rankings leaderboard.
- Friends list, player search, editable profile.
- Toast notification system.

## Setup

### 1. Create a Supabase project
- Run [scripts/supabase.sql](scripts/supabase.sql) in the SQL editor.
- Run [scripts/migration_gamification.sql](scripts/migration_gamification.sql) for streaks/rankings.
- In **Database → Replication**, ensure `public.plans` is in the realtime publication (the SQL tries to add it automatically).

### 2. Configure Auth
- **Google:** Supabase → Authentication → Providers → Google → enable + add OAuth credentials.
- **Email:** enable the Email provider.

Allowed redirect URLs:
- Local dev: `http://localhost:3000/*`
- Vercel: `https://<your-app>.vercel.app/*`

### 3. Environment variables

Create `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...    # only needed for npm run import:madrid
```

### 4. Import Madrid courts

```bash
npm run import:madrid
```

Hits the Overpass API and imports public futsal/football pitches into `public.courts`.

### 5. Run

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

---

## Docs

- [AGENTS.md](AGENTS.md) — system specification and engineering rules
- [ARCHITECTURE.md](ARCHITECTURE.md) — architecture, file map, data flow
- [DESIGN.md](DESIGN.md) — "Stadium Undercurrent" design system
- [SETUP.md](SETUP.md) — detailed setup & deploy
- [GROWTH_ROADMAP.md](GROWTH_ROADMAP.md) / [GROWTH_EXECUTIVE_SUMMARY.md](GROWTH_EXECUTIVE_SUMMARY.md)
- Spanish intro: [README_ES.md](README_ES.md)
