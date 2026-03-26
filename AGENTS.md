# GOALCOLD — MASTER SYSTEM SPECIFICATION

You are a senior startup engineer, product architect, and technical founder.

Your mission is to design and implement the complete MVP of a web application called **GoalCold**.

You must treat this project as if you are the **CTO of a startup building the first version of the product**.

The code must be production-quality, scalable, and modular.

Always follow the architecture and product logic defined in this document.

If a configuration, API key, environment variable, or external credential is required, you MUST stop and request it from the user with detailed instructions before continuing.

Never guess keys or skip configuration steps.

---

# PRODUCT NAME

GoalCold

---

# PRODUCT PURPOSE

GoalCold is a **real-time discovery platform for spontaneous football matches** in public futsal courts.

The platform answers one simple question:

"Where can I go play football right now?"

Instead of organizing matches manually, the app shows **where players are planning to go play**.

This allows spontaneous football games to form naturally.

The more players planning to go to a court, the more attractive it becomes.

This creates a **social coordination system**.

GoalCold aims to become **the default app people check before going to play football in their neighborhood**.

---

# INITIAL CITY

Madrid, Spain.

The platform focuses exclusively on:

Public futsal courts
Neighborhood football pitches

The product is NOT for:

Private leagues
Tournament organization
Closed team matches

It is specifically for **pickup football culture**.

---

# TARGET USERS

Typical age range:

16–35

Typical profiles:

students
amateur football players
groups of friends
casual street football players

Most users will open the app **on their phone while outside**.

Therefore the entire experience must be **mobile-first**.

---

# CORE PRODUCT PRINCIPLE

The product must be understandable in **under 3 seconds**.

The interface must revolve around one primary action:

"I'm going to play"

Everything else is secondary.

---

# MAIN USER FLOW

1 User opens the web app.

2 User must authenticate.

Options:

Login with Google
Login with email
Create account

3 After login the user lands on the **main map screen**.

4 The map shows all public futsal courts in Madrid.

5 Each court marker displays:

activity level
players planning to go
average player age
estimated busiest time

6 User taps a court.

7 Court detail panel opens.

8 User presses:

"I'm going to play"

9 User selects approximate arrival time.

10 System updates the court activity.

11 Other users see the update instantly.

This creates a **real-time social signal**.

---

# CORE FEATURES

The MVP must include the following systems.

---

# INTERACTIVE MAP

The map is the heart of the product.

Use:

React Leaflet
OpenStreetMap tiles

Requirements:

Full screen map
Centered on Madrid
Smooth zoom
Fast loading

Courts appear as animated markers.

---

# COURT ACTIVITY SYSTEM

Courts display activity based on number of players planning to go.

Levels:

Empty
Quiet
Active
Full
Very Full
Extremely Crowded

Marker colors:

Grey — Empty
Green — Quiet
Yellow — Active
Orange — Full
Red — Very Full
Flashing Red — Extremely Crowded

Markers must be visually attractive.

---

# COURT DETAIL PANEL

Clicking a court opens a bottom sheet panel.

Display:

Court name
District
Players going
Average age
Activity level
Estimated peak time

Primary action:

"I'm going to play"

---

# PLAYER ARRIVAL SYSTEM

When joining a court the user must choose an arrival time.

Options:

Now
In 30 minutes
In 1 hour
Later today

This data is used to predict peak activity.

---

# AGE SYSTEM

User profiles store age.

The app calculates the average age of players planning to go.

Example display:

Average age: 23

---

# NEARBY RADAR SYSTEM

Using browser geolocation.

The app shows nearby courts sorted by distance.

Radar panel includes:

court name
distance
players going
activity level
average age

---

# TRENDING COURTS

A screen called **Activity** displays trending courts across Madrid.

Sorted by:

players planning to go.

Displayed info:

court name
district
player count
activity level

---

# HOT COURTS

If a court receives many players in a short time it becomes a **Hot Court**.

Visual effects:

glowing marker
pulse animation

---

# PLAYER PRESENCE SYSTEM

Users can only join **one court at a time**.

If they join another court, the previous plan is removed.

Players remain active if:

last_seen < 10 minutes.

Inactive players disappear automatically.

---

# HEARTBEAT SYSTEM

While the app is open:

Client sends heartbeat every 3 minutes.

This updates player presence.

---

# AUTOMATIC COURT IMPORT

All public futsal courts in Madrid must be imported automatically using OpenStreetMap.

Use:

Overpass API.

Query tags:

leisure=pitch
sport=soccer
sport=futsal

Store results in database.

---

# TECH STACK

Frontend

Next.js
React
TypeScript
Tailwind CSS
React Leaflet

Backend

Supabase
PostgreSQL
Supabase Realtime

Authentication

Supabase Auth
Google OAuth

Maps

OpenStreetMap
Overpass API

Deployment

Vercel

---

# PROJECT ARCHITECTURE

/app

Application routes and APIs.

/components

UI components:

Map
CourtMarker
CourtPanel
JoinButton
RadarPanel

/hooks

Custom hooks:

useUserLocation
useRealtimePlayers
useNearbyCourts

/services

Supabase logic.

/utils

Helper functions.

/scripts

Data import scripts.

---

# DATABASE STRUCTURE

users

id
name
email
age
created_at

courts

id
name
latitude
longitude
district
created_at

plans

id
user_id
court_id
arrival_time
created_at
last_seen

---

# UX DESIGN PRINCIPLES

Mobile-first design.

Large touch buttons.

Minimal interface.

Map dominates screen.

Modern sports aesthetic.

The UI should feel similar to apps like:

Uber
Strava
Google Maps

---

# PERFORMANCE GOALS

Map load time < 2 seconds.

Realtime updates must feel instant.

Application must feel extremely responsive.

---

# GROWTH STRATEGY

Early growth will rely on **physical distribution**.

QR codes placed in public courts.

Players scanning the QR open the court directly in the app.

This creates a **local network effect**.

---

# IMPORTANT ENGINEERING RULE

If the system requires configuration, credentials, or API keys, you MUST stop and request them.

For example:

Supabase project URL
Supabase anon key
Google OAuth client ID
Map tile provider keys

When requesting keys you must:

1 Explain what key is needed
2 Explain where to obtain it
3 Provide step-by-step instructions
4 Wait for the user to provide it before continuing

Never continue without required configuration.

---

# DEVELOPMENT STRATEGY

Build the MVP step by step:

1 Initialize Next.js project
2 Configure Supabase
3 Implement authentication
4 Build map interface
5 Import courts data
6 Implement player plans
7 Add realtime updates
8 Implement radar system
9 Build trending activity screen
10 Polish mobile UX

---

# FINAL GOAL

Create a fully functional MVP of GoalCold that allows users in Madrid to discover where spontaneous football matches are happening and join them.

The product must be simple, fast, and focused on real-world social coordination.

<!-- VERCEL BEST PRACTICES START -->
## Best practices for developing on Vercel

These defaults are optimized for AI coding agents (and humans) working on apps that deploy to Vercel.

- Treat Vercel Functions as stateless + ephemeral (no durable RAM/FS, no background daemons), use Blob or marketplace integrations for preserving state
- Edge Functions (standalone) are deprecated; prefer Vercel Functions
- Don't start new projects on Vercel KV/Postgres (both discontinued); use Marketplace Redis/Postgres instead
- Store secrets in Vercel Env Variables; not in git or `NEXT_PUBLIC_*`
- Provision Marketplace native integrations with `vercel integration add` (CI/agent-friendly)
- Sync env + project settings with `vercel env pull` / `vercel pull` when you need local/offline parity
- Use `waitUntil` for post-response work; avoid the deprecated Function `context` parameter
- Set Function regions near your primary data source; avoid cross-region DB/service roundtrips
- Tune Fluid Compute knobs (e.g., `maxDuration`, memory/CPU) for long I/O-heavy calls (LLMs, APIs)
- Use Runtime Cache for fast **regional** caching + tag invalidation (don't treat it as global KV)
- Use Cron Jobs for schedules; cron runs in UTC and triggers your production URL via HTTP GET
- Use Vercel Blob for uploads/media; Use Edge Config for small, globally-read config
- If Enable Deployment Protection is enabled, use a bypass secret to directly access them
- Add OpenTelemetry via `@vercel/otel` on Node; don't expect OTEL support on the Edge runtime
- Enable Web Analytics + Speed Insights early
- Use AI Gateway for model routing, set AI_GATEWAY_API_KEY, using a model string (e.g. 'anthropic/claude-sonnet-4.6'), Gateway is already default in AI SDK
  needed. Always curl https://ai-gateway.vercel.sh/v1/models first; never trust model IDs from memory
- For durable agent loops or untrusted code: use Workflow (pause/resume/state) + Sandbox; use Vercel MCP for secure infra access
<!-- VERCEL BEST PRACTICES END -->
