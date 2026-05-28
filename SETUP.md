# GoalCall — Setup & Deploy

## Quick start

```bash
npm install
cp .env.local.example .env.local   # or create .env.local manually (see below)
npm run dev
```

Open `http://localhost:3000`.

---

## 1. Supabase project

1. Create a project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** and run, in order:
   - [scripts/supabase.sql](scripts/supabase.sql) — core schema (`users`, `courts`, `plans`), RLS, the `handle_new_auth_user` trigger, and the `supabase_realtime` publication.
   - [scripts/migration_gamification.sql](scripts/migration_gamification.sql) — adds streak/check-in columns and (optionally) the achievements tables.
   - [scripts/supabase_gamification_fix.sql](scripts/supabase_gamification_fix.sql) — patches for the gamification migration.
   - [scripts/migration_auth_fk_fix.sql](scripts/migration_auth_fk_fix.sql) — ties `public.users` to `auth.users` (FK + cascade) and hardens the signup trigger. Fixes "Database error saving new user" on re-used emails. Already baked into `supabase.sql` for fresh installs; run this on existing projects.
3. Verify in **Database → Replication** that `public.plans` is in the `supabase_realtime` publication (the SQL tries to add it automatically).

## 2. Auth providers

In Supabase → **Authentication → Providers**:

- **Email**: enable.
- **Google**: enable, paste your Google OAuth client ID and secret.

Allowed redirect URLs:

- Local dev: `http://localhost:3000/*`
- Vercel: `https://<your-app>.vercel.app/*`

Get the Google OAuth credentials in the [Google Cloud Console](https://console.cloud.google.com/) → APIs & Services → Credentials → OAuth 2.0 Client IDs.

## 3. Environment variables

Create `.env.local` at the project root:

```
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...        # only for npm run import:madrid
NEXT_PUBLIC_GOOGLE_CLIENT_ID=...        # only if you reference it client-side
```

The service-role key **must never** be exposed to the browser — keep it server-side (Vercel env, or used locally only by the import script).

## 4. Import Madrid courts

```bash
npm run import:madrid
```

This script (`scripts/importCourtsMadrid.ts`, run with `tsx`):

- Queries the Overpass API for `leisure=pitch` + `sport=soccer|futsal` inside Madrid.
- Upserts ~1,300 rows into `public.courts`.
- Takes ~1–2 minutes.

Requires `SUPABASE_SERVICE_ROLE_KEY` and `NEXT_PUBLIC_SUPABASE_URL` in `.env.local`.

## 5. Run locally

```bash
npm run dev
```

Flow:

1. Log in with Google or email/password.
2. You are redirected to `/map`.
3. Tap a court → bottom sheet → **Voy a jugar** → pick arrival time.
4. Your plan appears for every other connected user in real time.

---

## Available scripts

| Command                   | Purpose                                |
|---------------------------|----------------------------------------|
| `npm run dev`             | Next.js dev server on `:3000`          |
| `npm run build`           | Production build                       |
| `npm start`               | Serve the built app                    |
| `npm run lint`            | ESLint                                 |
| `npm run import:madrid`   | Overpass → Supabase court import       |

---

## Deploy to Vercel

```bash
npm run build      # local sanity check
npm i -g vercel
vercel             # link / create project
vercel --prod      # production deploy
```

In the Vercel dashboard → Settings → Environment Variables, add:

```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY        # only if you intend to run the import in CI
NEXT_PUBLIC_GOOGLE_CLIENT_ID     # if used client-side
```

Then update the **Authorized redirect URIs** in Google Cloud and the Supabase Auth provider config with your production Vercel URL.

---

## Troubleshooting

**"Missing OAuth provider"** — confirm Google credentials in Supabase and that the provider is enabled. The Supabase redirect URL in Google Cloud must match the Supabase callback (`https://<project>.supabase.co/auth/v1/callback`).

**No courts on the map** — run `npm run import:madrid` (locally with the service-role key) and check the `courts` row count in Supabase.

**Realtime not updating** — confirm `public.plans` is in the `supabase_realtime` publication. The schema script tries to add it but a custom publication can prevent it.

**Slow geolocation** — normal; the browser asks for permission. In dev, allow "Always" for a faster experience.

---

## What lives where

- **System spec / engineering rules:** [AGENTS.md](AGENTS.md)
- **Architecture, file map & data flow:** [ARCHITECTURE.md](ARCHITECTURE.md)
- **Design system:** [DESIGN.md](DESIGN.md)
- **Growth strategy:** [GROWTH_ROADMAP.md](GROWTH_ROADMAP.md), [GROWTH_EXECUTIVE_SUMMARY.md](GROWTH_EXECUTIVE_SUMMARY.md)
