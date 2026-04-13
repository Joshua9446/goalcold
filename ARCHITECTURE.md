/**
* GoalCall - Refactored Architecture Guide
 * 
* This document describes the clean, scalable architecture of the GoalCall MVP.
 */

# 📐 GoalCall Architecture

## Folder Structure

```
goalcall/
├── app/                           # Next.js routes & page structure
│   ├── (auth)/
│   │   └── login/
│   ├── (main)/
│   │   ├── map/
│   │   ├── activity/
│   │   ├── profile/
│   │   └── friends/
│   ├── layout.tsx                 # Root layout
│   └── page.tsx                   # Root redirect
│
├── components/                    # React UI components (organized by feature)
│   ├── common/                    # 🔄 Reusable UI components (NEW)
│   │   ├── CourtCard.tsx          # Reusable court display card
│   │   ├── ErrorBoundary.tsx      # Error catching boundary
│   │   └── LoadingState.tsx       # Loading & empty states
│   │
│   ├── map/                       # Map & court discovery
│   │   ├── MadridMapScreen.tsx    # Main interactive map
│   │   ├── CourtMarker.tsx        # Leaflet marker component
│   │   ├── CourtDetailSheet.tsx   # Court detail bottom panel
│   │   ├── VoyAJugarButton.tsx    # "I'm going to play" button
│   │   └── NearbyRadarPanel.tsx   # Nearby courts overlay
│   │
│   ├── activity/                  # Trending & activity view
│   │   └── ActivityScreen.tsx     # Trending courts by players
│   │
│   ├── auth/                      # Authentication
│   │   ├── AuthPanel.tsx          # Login/register form
│   │   └── AuthGate.tsx           # Auth state wrapper
│   │
│   ├── profile/                   # User profile
│   │   ├── ProfileScreen.tsx      # View user stats
│   │   └── EditProfileScreen.tsx  # Edit profile info
│   │
│   ├── friends/                   # Social features
│   │   └── FriendsListScreen.tsx  # Friend list view
│   │
│   └── shell/                     # App chrome
│       ├── BottomNav.tsx          # Tab navigation
│       └── TopBar.tsx             # Header bar
│
├── services/                      # 📡 Business logic & API calls
│   ├── auth.ts                    # Auth service (login, signup)
│   ├── courts.ts                  # Court data service
│   ├── plans.ts                   # Player plans & check-ins
│   ├── users.ts                   # User profile service
│   ├── db/
│   │   └── types.ts               # TypeScript types for entities
│   └── supabase/
│       └── browser.ts             # Supabase client singleton
│
├── hooks/                         # 🪝 Custom React hooks
│   ├── useSession.ts              # Auth session state
│   ├── useGeolocation.ts          # Browser geolocation
│   └── useHeartbeat.ts            # Player presence heartbeat
│
├── utils/                         # 🧰 Utility functions
│   ├── constants.ts               # ⭐ NEW: All config values centralized
│   ├── activity.ts                # Activity level calculations
│   └── geo.ts                     # Geolocation helpers
│
├── public/                        # Static assets
│
└── scripts/                       # 📊 Data import & admin scripts
    └── importCourtsMadrid.ts      # OSM court importer
```

## Core Principles

### 1. **Single Responsibility**
Each file/component has ONE clear job:
- **Components**: Render UI only
- **Services**: Business logic & API calls
- **Hooks**: State management & side effects
- **Utils**: Pure functions & calculations

### 2. **Separation of Concerns**
```
UI Layer (Components)
    ↓ imports from
Business Logic Layer (Services)
    ↓ imports from
Data Layer (Supabase + Types)
```

### 3. **Centralized Configuration**
All magic numbers & settings in `/utils/constants.ts`:
- Heartbeat intervals
- Activity thresholds
- Map coordinates
- Display limits
- etc.

No hardcoded values scattered through code!

### 4. **Reusable Components**
New `/components/common/` folder for:
- `CourtCard` - Used in Activity screen & Radar panel (3 variants!)
- `ErrorBoundary` - Catches render errors
- `LoadingState` - Loading, empty, error states

## Key Files Explained

### `utils/constants.ts` ⭐
**Purpose**: Single source of truth for all configuration

**Import it when**:
- You need heartbeat timing
- Activity level thresholds
- Map defaults
- Display counts

**Example**:
```ts
import { HEARTBEAT_INTERVAL_MS, ACTIVITY_DISPLAY_COUNT_INITIAL } from "@/utils/constants";
```

### `services/` Folder
**Purpose**: All API calls & business logic

**Never put this logic in components!**

**Example service call**:
```ts
// ❌ BAD - In component
const stats = await supabase.from("plans").select("*");

// ✅ GOOD - In service
export async function fetchCourtStats() { 
  return supabase.from("plans").select("*");
}
// Then in component:
import { fetchCourtStats } from "@/services/plans";
const stats = await fetchCourtStats();
```

### `components/common/` Folder
**Purpose**: Reusable UI components not tied to specific pages

**Examples**:
- `CourtCard.tsx` - Display court info (used 3+ places)
- `ErrorBoundary.tsx` - Catch errors globally
- `LoadingState.tsx` - Consistent loading UI

### `hooks/` Folder
**Purpose**: Custom React logic that multiple components share

**Examples**:
- `useSession` - Current user auth
- `useGeolocation` - Browser location
- `useHeartbeat` - Keep-alive for presence

## Data Flow

### Get Court List + Stats
```
Component
  ↓ imports from
services/courts.ts → fetchCourtsMadrid()
  ↓ imports from
services/supabase/browser.ts → supabaseBrowser()
  ↓ imports from
utils/constants.ts → COURT_CACHE_TTL_MS
  ↓ calls
Supabase DB
```

### User Checks In
```
Component (MadridMapScreen)
  ↓ calls
services/plans.ts → upsertMyPlan()
  ↓ calls
services/supabase/browser.ts
  ↓ calls
Supabase DB
  ↓ triggers realtime
Supabase Channel
  ↓ notifies
Component → refreshStats()
```

## Performance Optimizations

### ✅ Implemented
- **Cached court queries**: 60s in-memory cache (courts.ts)
- **Marker clustering**: ReactLeafletCluster
- **Dynamic imports**: SSR disabled for map
- **Heartbeat throttling**: 3-minute intervals
- **Auto-logout**: 10-minute inactivity timeout

### 🚀 Future Improvements
- Pagination on large court lists
- Server-side aggregation (edge functions)
- Image optimization (profile pictures)
- Offline support (Service Worker)
- Database query optimization

## Testing Architecture

```
__tests__/
├── services/
│   ├── auth.test.ts
│   └── plans.test.ts
├── utils/
│   ├── activity.test.ts
│   └── geo.test.ts
└── hooks/
    └── useHeartbeat.test.ts
```

Each service/hook should have unit tests.

## TypeScript Conventions

**Types location** (`services/db/types.ts`):
```ts
export interface Court {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  district?: string;
}

export interface CourtStats {
  court_id: string;
  players_going: number;
  avg_age: number | null;
  peak_eta: string | null;
  hot: boolean;
}

export interface Plan {
  id: string;
  user_id: string;
  court_id: string;
  arrival_time: string;
  created_at: string;
  last_seen: string;
}
```

**Import types**:
```ts
import type { Court, CourtStats } from "@/services/db/types";
```

## Best Practices Enforced

### ✅ DO
- Keep components < 200 lines
- Import from services, not Supabase directly
- Use constants instead of magic numbers
- Export reusable functions from utils
- Handle errors explicitly (don't silently fail)
- Use TypeScript types strictly

### ❌ DON'T
- Fetch data in render logic
- Import Supabase client directly (use browser.ts)
- Hardcode config values
- Create massive 400+ line components
- Silently catch errors (`console.warn` only for non-critical)
- Create duplicate logic

## Adding New Features

**Example: Add "favorites" feature**

1. **Create database table** (migration)
   ```sql
   CREATE TABLE favorites (
     user_id UUID,
     court_id UUID,
     PRIMARY KEY (user_id, court_id)
   );
   ```

2. **Add types** (`services/db/types.ts`)
   ```ts
   export interface Favorite {
     user_id: string;
     court_id: string;
   }
   ```

3. **Create service** (`services/favorites.ts`)
   ```ts
   export async function toggleFavorite(courtId: string) { }
   export async function getFavorites() { }
   ```

4. **Add constants if needed** (`utils/constants.ts`)
   ```ts
   export const MAX_FAVORITES = 50;
   ```

5. **Add hook if reused** (`hooks/useFavorites.ts`)
   ```ts
   export function useFavorites() {
     // State + calls to service
   }
   ```

6. **Create UI component** (`components/common/FavoriteButton.tsx`)
   ```ts
   export function FavoriteButton({ court }: Props) {
     const { favorites, toggle } = useFavorites();
   }
   ```

7. **Use in page**
   ```ts
   import { FavoriteButton } from "@/components/common/FavoriteButton";
   export function CourtDetail() {
     return <FavoriteButton court={court} />;
   }
   ```

## Deployment Checklist

- [ ] All constants are in `utils/constants.ts`
- [ ] No hardcoded API keys in code (use .env.local)
- [ ] All Supabase calls go through services
- [ ] Components are < 200 lines  
- [ ] Errors are logged (not silent)
- [ ] TypeScript compiles with no errors
- [ ] ESLint passes
- [ ] Build succeeds: `npm run build`

## Related Documentation

- [Full AGENTS.md specification](../AGENTS.md)
- [Setup guide](../SETUP.md)
- [Database schema](../scripts/supabase.sql)
- [API types](./services/db/types.ts)
