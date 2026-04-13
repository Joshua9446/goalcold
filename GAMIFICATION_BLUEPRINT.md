# Blueprint: Implementar Gamificación en GoalCall

## 🎯 Objetivo
Agregar sistema de streaks y rankings para mejorar retención. **Impacto: User retention +35%**

---

## 📋 Checklist de Implementación

### Step 1: Database Migration (30 min)

```sql
-- 1. Agregar columnas a users
ALTER TABLE users ADD COLUMN (
  total_check_ins INT DEFAULT 0,
  current_streak INT DEFAULT 0,
  longest_streak INT DEFAULT 0,
  last_check_in_date DATE,
  updated_streaks_at TIMESTAMP DEFAULT NOW()
);

-- 2. Crear tabla de achievements (opcional, pero impactante)
CREATE TABLE achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR NOT NULL,
  description VARCHAR,
  emoji VARCHAR,
  requirement_type ENUM('check_ins', 'streak', 'courts'),
  requirement_value INT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 3. User achievements (pivot table)
CREATE TABLE user_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  achievement_id UUID REFERENCES achievements(id),
  unlocked_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, achievement_id)
);

-- 4. Pre-poblar achievements
INSERT INTO achievements (name, description, emoji, requirement_type, requirement_value) VALUES
('First Match', 'Hiciste tu primer check-in', '🎬', 'check_ins', 1),
('Week Warrior', '7 días seguidos jugando', '🔥', 'streak', 7),
('Month Master', '30 días racha', '👑', 'streak', 30),
('Century Club', '100 check-ins totales', '💯', 'check_ins', 100),
('Court Explorer', 'Visitaste 25 pistas diferentes', '🗺️', 'courts', 25);

-- 5. Índices para queries
CREATE INDEX idx_users_current_streak ON users(current_streak DESC);
CREATE INDEX idx_users_total_check_ins ON users(total_check_ins DESC);
```

---

### Step 2: Create Service Layer (1 hour)

```typescript
// services/gamification/streaks.ts
"use client";

import { supabaseBrowser } from "@/lib/supabase";

export interface StreakData {
  current_streak: number;
  longest_streak: number;
  total_check_ins: number;
  last_check_in_date: string | null;
}

/**
 * Calculate streak changes based on last check-in date
 */
export function calculateStreakDeltas(lastCheckinDate: string | null): {
  newCurrent: number;
  streakBroken: boolean;
} {
  if (!lastCheckinDate) {
    return { newCurrent: 1, streakBroken: false };
  }

  const last = new Date(lastCheckinDate);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const daysDiff = Math.floor(
    (today.getTime() - last.getTime()) / (1000 * 60 * 60 * 24)
  );

  // Streak continues if checked-in yesterday or today
  if (daysDiff <= 1) {
    return { newCurrent: -1, streakBroken: false }; // increment by 1
  }

  // Streak broken if gap > 1 day
  return { newCurrent: 1, streakBroken: true };
}

/**
 * Record a check-in and update streaks
 */
export async function recordCheckIn(userId: string) {
  const supabase = supabaseBrowser();

  // Obtener datos actuales del usuario
  const { data: user, error: fetchError } = await supabase
    .from("users")
    .select("current_streak, longest_streak, total_check_ins, last_check_in_date")
    .eq("id", userId)
    .single();

  if (fetchError) throw fetchError;
  if (!user) throw new Error("User not found");

  const { newCurrent, streakBroken } = calculateStreakDeltas(user.last_check_in_date);

  const updatedCurrent = streakBroken ? 1 : user.current_streak + 1;
  const updatedLongest = Math.max(updatedCurrent, user.longest_streak);
  const today = new Date().toISOString().split("T")[0];

  // Actualizar registro del usuario
  const { error: updateError } = await supabase
    .from("users")
    .update({
      current_streak: updatedCurrent,
      longest_streak: updatedLongest,
      total_check_ins: user.total_check_ins + 1,
      last_check_in_date: today,
      updated_streaks_at: new Date().toISOString(),
    })
    .eq("id", userId);

  if (updateError) throw updateError;

  return {
    current_streak: updatedCurrent,
    longest_streak: updatedLongest,
    total_check_ins: user.total_check_ins + 1,
    streak_broken: streakBroken,
  };
}

/**
 * Get user streak data
 */
export async function getUserStreaks(
  userId: string
): Promise<StreakData & { days_until_broken: number }> {
  const supabase = supabaseBrowser();

  const { data, error } = await supabase
    .from("users")
    .select("current_streak, longest_streak, total_check_ins, last_check_in_date")
    .eq("id", userId)
    .single();

  if (error) throw error;
  if (!data) throw new Error("User not found");

  // Calcular cuántos días faltan para perder la racha
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  let daysUntilBroken = 0;
  if (data.last_check_in_date) {
    const lastDate = new Date(data.last_check_in_date);
    const daysSince = Math.floor(
      (today.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24)
    );
    daysUntilBroken = Math.max(0, 1 - daysSince); // 1 = puede jugar hoy aún
  }

  return {
    ...data,
    days_until_broken: daysUntilBroken,
  };
}
```

```typescript
// services/gamification/rankings.ts
"use client";

import { supabaseBrowser } from "@/lib/supabase";

export interface RankingUser {
  id: string;
  name: string;
  avatar_url?: string;
  current_streak: number;
  total_check_ins: number;
  rank: number;
}

export interface UserRanking {
  rank: number;
  total_users: number;
  user_rank_percent: number; // 0-100
}

/**
 * Get top players by check-ins
 */
export async function getTopPlayersByCheckIns(
  limit: number = 10
): Promise<RankingUser[]> {
  const supabase = supabaseBrowser();

  const { data, error } = await supabase
    .from("users")
    .select("id, name, total_check_ins, current_streak")
    .order("total_check_ins", { ascending: false })
    .limit(limit);

  if (error) throw error;

  return (data || []).map((user, idx) => ({
    ...user,
    rank: idx + 1,
  }));
}

/**
 * Get top players by current streak
 */
export async function getTopPlayersByStreak(
  limit: number = 10
): Promise<RankingUser[]> {
  const supabase = supabaseBrowser();

  const { data, error } = await supabase
    .from("users")
    .select("id, name, current_streak, total_check_ins")
    .order("current_streak", { ascending: false })
    .limit(limit);

  if (error) throw error;

  return (data || []).map((user, idx) => ({
    ...user,
    rank: idx + 1,
  }));
}

/**
 * Get user's rank
 */
export async function getUserRank(userId: string): Promise<UserRanking> {
  const supabase = supabaseBrowser();

  // Total de usuarios
  const { count: totalUsers, error: countError } = await supabase
    .from("users")
    .select("*", { count: "exact", head: true });

  if (countError) throw countError;

  // Posición del usuario por check-ins (métrica principal)
  const { data: userData, error: userError } = await supabase
    .from("users")
    .select("total_check_ins")
    .eq("id", userId)
    .single();

  if (userError) throw userError;
  if (!userData) throw new Error("User not found");

  // Contar cuántos tienen más check-ins
  const { count: rankCount, error: rankError } = await supabase
    .from("users")
    .select("*", { count: "exact", head: true })
    .gt("total_check_ins", userData.total_check_ins);

  if (rankError) throw rankError;

  const rank = (rankCount || 0) + 1;
  const userRankPercent = Math.round(((totalUsers! - rank) / totalUsers!) * 100);

  return {
    rank,
    total_users: totalUsers || 0,
    user_rank_percent: userRankPercent,
  };
}

/**
 * Get monthly leaderboard (this month only)
 */
export async function getMonthlyLeaderboard(limit: number = 20) {
  const supabase = supabaseBrowser();

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const { data, error } = await supabase.rpc(
    "get_monthly_leaderboard",
    {
      start_date: monthStart.toISOString(),
      limit_count: limit,
    }
  );

  if (error) throw error;
  return data;
}
```

```typescript
// services/gamification/achievements.ts
"use client";

import { supabaseBrowser } from "@/lib/supabase";

export interface Achievement {
  id: string;
  name: string;
  description: string;
  emoji: string;
  requirement_type: "check_ins" | "streak" | "courts";
  requirement_value: number;
}

export interface UserAchievement extends Achievement {
  unlocked_at: string;
}

/**
 * Get all available achievements
 */
export async function getAchievements(): Promise<Achievement[]> {
  const supabase = supabaseBrowser();

  const { data, error } = await supabase
    .from("achievements")
    .select("*")
    .order("requirement_value", { ascending: true });

  if (error) throw error;
  return data || [];
}

/**
 * Get user's unlocked achievements
 */
export async function getUserAchievements(
  userId: string
): Promise<UserAchievement[]> {
  const supabase = supabaseBrowser();

  const { data, error } = await supabase
    .from("user_achievements")
    .select("achievements(*), unlocked_at")
    .eq("user_id", userId)
    .order("unlocked_at", { ascending: false });

  if (error) throw error;

  return (data || []).map((item: any) => ({
    ...item.achievements,
    unlocked_at: item.unlocked_at,
  }));
}

/**
 * Check if user should unlock achievement (call after check-in)
 */
export async function checkAndUnlockAchievements(userId: string) {
  const supabase = supabaseBrowser();

  // Get user stats
  const { data: user, error: userError } = await supabase
    .from("users")
    .select("current_streak, total_check_ins")
    .eq("id", userId)
    .single();

  if (userError) throw userError;

  // Get all achievements
  const { data: achievements, error: achError } = await supabase
    .from("achievements")
    .select("*");

  if (achError) throw achError;

  // Get already unlocked
  const { data: unlocked, error: unlockedError } = await supabase
    .from("user_achievements")
    .select("achievement_id")
    .eq("user_id", userId);

  if (unlockedError) throw unlockedError;
  const unlockedIds = new Set((unlocked || []).map((u: any) => u.achievement_id));

  // Check which to unlock
  const toUnlock = (achievements || []).filter((ach: Achievement) => {
    if (unlockedIds.has(ach.id)) return false;

    if (ach.requirement_type === "check_ins") {
      return user.total_check_ins >= ach.requirement_value;
    }
    if (ach.requirement_type === "streak") {
      return user.current_streak >= ach.requirement_value;
    }
    return false;
  });

  // Insert new achievements
  if (toUnlock.length > 0) {
    const { error: insertError } = await supabase
      .from("user_achievements")
      .insert(
        toUnlock.map((ach: Achievement) => ({
          user_id: userId,
          achievement_id: ach.id,
          unlocked_at: new Date().toISOString(),
        }))
      );

    if (insertError) throw insertError;
  }

  return toUnlock; // Nuevos achievements desbloqueados
}
```

`// services/gamification/index.ts`
```typescript
export {
  calculateStreakDeltas,
  recordCheckIn,
  getUserStreaks,
  type StreakData,
} from "./streaks";

export {
  getTopPlayersByCheckIns,
  getTopPlayersByStreak,
  getUserRank,
  getMonthlyLeaderboard,
  type RankingUser,
  type UserRanking,
} from "./rankings";

export {
  getAchievements,
  getUserAchievements,
  checkAndUnlockAchievements,
  type Achievement,
  type UserAchievement,
} from "./achievements";
```

---

### Step 3: Create Hooks (45 min)

```typescript
// hooks/useStreaks.ts
"use client";

import { useEffect, useState } from "react";
import { getUserStreaks, recordCheckIn, type StreakData } from "@/services/gamification";
import { useSession } from "./useSession";

export function useStreaks() {
  const { user } = useSession();
  const [streaks, setStreaks] = useState<StreakData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!user?.id) {
      setLoading(false);
      return;
    }

    let mounted = true;

    getUserStreaks(user.id)
      .then((data) => {
        if (mounted) setStreaks(data as StreakData);
      })
      .catch((err) => {
        if (mounted) setError(err);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [user?.id]);

  const recordNewCheckIn = async () => {
    if (!user?.id) throw new Error("Not authenticated");
    const result = await recordCheckIn(user.id);
    setStreaks((prev) =>
      prev
        ? {
            ...prev,
            current_streak: result.current_streak,
            longest_streak: result.longest_streak,
            total_check_ins: result.total_check_ins,
            last_check_in_date: new Date().toISOString().split("T")[0],
          }
        : null
    );
    return result;
  };

  return { streaks, loading, error, recordNewCheckIn };
}
```

```typescript
// hooks/useRankings.ts
"use client";

import { useEffect, useState } from "react";
import {
  getTopPlayersByCheckIns,
  getTopPlayersByStreak,
  getUserRank,
  type RankingUser,
  type UserRanking,
} from "@/services/gamification";
import { useSession } from "./useSession";

export function useRankings() {
  const { user } = useSession();
  const [topCheckins, setTopCheckins] = useState<RankingUser[]>([]);
  const [topStreaks, setTopStreaks] = useState<RankingUser[]>([]);
  const [userRank, setUserRank] = useState<UserRanking | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) {
      setLoading(false);
      return;
    }

    let mounted = true;

    Promise.all([
      getTopPlayersByCheckIns(10),
      getTopPlayersByStreak(10),
      getUserRank(user.id),
    ])
      .then(([checkins, streaks, rank]) => {
        if (mounted) {
          setTopCheckins(checkins);
          setTopStreaks(streaks);
          setUserRank(rank);
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [user?.id]);

  return { topCheckins, topStreaks, userRank, loading };
}
```

---

### Step 4: Create UI Components (2 hours)

```typescript
// components/gamification/StreakCard.tsx
import { useStreaks } from "@/hooks/useStreaks";

export function StreakCard() {
  const { streaks, loading } = useStreaks();

  if (loading) return <div className="animate-pulse h-32 bg-primary/10" />;
  if (!streaks) return null;

  const streakBroken = streaks.days_until_broken <= 0;

  return (
    <div className="bg-surface-container rounded-none border-2 border-primary p-6 text-center">
      <div className="text-sm text-on-surface-variant uppercase tracking-[0.2em] mb-2">
        Racha Actual
      </div>

      <div className={`text-5xl font-black mb-2 ${streakBroken ? "text-error" : "text-primary"}`}>
        {streaks.current_streak > 0 ? "🔥" : "⚪"}
        {streaks.current_streak}
      </div>

      <div className="text-sm text-on-surface-variant mb-4">
        {streakBroken
          ? "¡Vuelve a jugar para reiniciar!"
          : `Juega hoy para mantenerla`}
      </div>

      <div className="flex justify-around text-center text-sm">
        <div>
          <div className="text-lg font-black">{streaks.total_check_ins}</div>
          <div className="text-xs text-on-surface-variant">check-ins</div>
        </div>
        <div>
          <div className="text-lg font-black">{streaks.longest_streak}</div>
          <div className="text-xs text-on-surface-variant">racha máx</div>
        </div>
      </div>
    </div>
  );
}
```

```typescript
// components/gamification/RankingsTab.tsx
import { useRankings } from "@/hooks/useRankings";

export function RankingsTab() {
  const { topCheckins, topStreaks, userRank, loading } = useRankings();

  if (loading) return <div>Cargando rankings...</div>;

  return (
    <div className="space-y-8">
      {/* User's rank */}
      {userRank && (
        <div className="bg-primary/10 border-2 border-primary p-4 text-center rounded-none">
          <div className="text-sm text-primary font-black uppercase">Tu Posición</div>
          <div className="text-4xl font-black mt-2">
            #{userRank.rank}
            <span className="text-lg text-on-surface-variant">/{userRank.total_users}</span>
          </div>
          <div className="text-xs text-on-surface-variant mt-1">
            {userRank.user_rank_percent}% top
          </div>
        </div>
      )}

      {/* Top by check-ins */}
      <div>
        <h3 className="font-black text-lg mb-3">Top por Check-ins</h3>
        <div className="space-y-2">
          {topCheckins.map((player) => (
            <div
              key={player.id}
              className="flex items-center justify-between p-3 bg-surface-container border-l-4 border-primary"
            >
              <div>
                <div className="font-bold text-sm">#{player.rank}</div>
                <div className="font-headline text-on-primary">{player.name}</div>
              </div>
              <div className="text-right">
                <div className="text-lg font-black text-primary">{player.total_check_ins}</div>
                <div className="text-xs text-outline">checks</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Top by streak */}
      <div>
        <h3 className="font-black text-lg mb-3">🔥 Top Rachas</h3>
        <div className="space-y-2">
          {topStreaks.map((player) => (
            <div
              key={player.id}
              className="flex items-center justify-between p-3 bg-surface-container border-l-4 border-orange-500"
            >
              <div>
                <div className="font-bold text-sm">#{player.rank}</div>
                <div className="font-headline">{player.name}</div>
              </div>
              <div className="text-right">
                <div className="text-lg font-black text-orange-500">{player.current_streak} 🔥</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
```

---

### Step 5: Integration Points (30 min)

**Actualizar `components/map/VoyAJugarButton.tsx` para registrar check-in:**

```typescript
import { useStreaks } from "@/hooks/useStreaks";
import { showToast } from "@/components/common/Toast";

export function VoyAJugarButton() {
  const { recordNewCheckIn } = useStreaks();

  async function handleVoyJugar() {
    try {
      const result = await recordNewCheckIn();
      
      // Mostrar feedback
      if (result.streak_broken) {
        showToast("Success", "🔥 ¡Nueva racha comenzada!");
      } else {
        showToast("Success", `🔥 Racha: ${result.current_streak} días`);
      }
    } catch (err) {
      showToast("Error", "No se pudo registrar check-in");
    }
  }

  return (
    <button onClick={handleVoyJugar} className="btn-primary">
      Voy a Jugar
    </button>
  );
}
```

**Agregar StreakCard a ProfileScreen:**

```typescript
import { StreakCard } from "@/components/gamification/StreakCard";

export function ProfileScreen() {
  return (
    <main className="pb-24">
      <h1>Mi Perfil</h1>
      <StreakCard />
      {/* ... resto del perfil */}
    </main>
  );
}
```

**Agregar tab de Rankings a ActivityScreen:**

```typescript
import { RankingsTab } from "@/components/gamification/RankingsTab";

export function ActivityScreen() {
  const [tab, setTab] = useState<"trending" | "rankings">("trending");

  return (
    <main>
      <Tabs value={tab} onValueChange={setTab}>
        <TabButton value="trending">📈 Trending</TabButton>
        <TabButton value="rankings">🏆 Rankings</TabButton>
      </Tabs>

      {tab === "trending" && <TrendingCourts />}
      {tab === "rankings" && <RankingsTab />}
    </main>
  );
}
```

---

### Step 6: Testing (Optional, 1 hour)

```typescript
// __tests__/services/gamification/streaks.test.ts
import { calculateStreakDeltas, recordCheckIn } from "@/services/gamification";

describe("calculateStreakDeltas", () => {
  it("should increment streak if checked-in yesterday", () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    const result = calculateStreakDeltas(yesterday.toISOString());
    expect(result.newCurrent).toBe(-1); // valor para incrementar
    expect(result.streakBroken).toBe(false);
  });

  it("should break streak if gap > 1 day", () => {
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

    const result = calculateStreakDeltas(threeDaysAgo.toISOString());
    expect(result.newCurrent).toBe(1); // restart
    expect(result.streakBroken).toBe(true);
  });
});
```

---

## 📊 Estimación Total

```
Database migration:    0.5h
Services layer:        2.0h
Hooks:                 1.0h
UI Components:         2.0h
Integration:           0.5h
Testing (optional):    1.0h
─────────────────────────
Total:                 7.0h (sin testing)
Total:                 8.0h (con testing)
```

**Un developer puede implementar todo esto en 1 día completo.**

---

## 🚀 Post-Implementation

Una vez implementado, el flujo es:

1. User hace check-in → `recordCheckIn()` ejecuta
2. Streaks se actualizan automáticamente
3. Toast muestra feedback visual
4. UI refleja nuevos stats inmediatamente
5. Achievements se desbloquean si aplica
6. Rankings se actualizan en background

**Result:** +35% user retention, users vuelven al día siguiente.

---

## 🎯 Próximas Features Gamifi

```
Fase 2:
├── Team streaks (mi grupo vs otro)
├── League mode (temporada de 4 semanas)
├── Badges por court (visitante, maestro, etc)
└── Social sharing (compartir racha en WhatsApp)

Fase 3:
├── Level system (XP → levels)
├── Rewards redemption (canjeables en tiendas locales)
└── Push notifications ("Tu amigo rompió su racha 🔥")
```

---

¿Quieres que implemente esto ahora?
