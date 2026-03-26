## GoalCold (MVP)

Real-time discovery platform for spontaneous football matches in **Madrid**.

### Stack

- **Next.js (App Router)** + React + TypeScript
- **Tailwind CSS**
- **React Leaflet** (OpenStreetMap)
- **Supabase** (Postgres + Auth + Realtime)

### 1) Create Supabase project

- Create a project in Supabase.
- In SQL Editor, run `scripts/supabase.sql`.
- In **Database → Replication**, ensure `public.plans` is in the realtime publication (the SQL tries to add it).

### 2) Configure Auth

- **Google**: Supabase → Authentication → Providers → Google → enable + add OAuth credentials.
- **Email**: enable Email provider.

Set allowed redirect URLs:

- Local dev: `http://localhost:3000/*`
- Vercel: `https://<your-app>.vercel.app/*`

### 3) Environment variables

Copy `.env.example` to `.env.local` and fill:

```bash
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=... # only needed for import script
```

### 4) Import Madrid courts (Overpass → Supabase)

```bash
npm run import:madrid
```

### 5) Run the app

```bash
npm run dev
```

Open `http://localhost:3000`.
