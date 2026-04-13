# GoalCall: Roadmap de Crecimiento Post-MVP

## 📊 Matriz Impacto vs Esfuerzo

```
IMPACTO ALTO / ESFUERZO BAJO (HACER PRIMERO)
├── Skeleton Loaders + Feedback Visual              [4-8h]
├── Gamificación Básica (Streaks)                    [8-12h]
├── Notificaciones Push (Web)                        [12-16h]
└── Filtros Básicos en Mapa                          [8-12h]

IMPACTO ALTO / ESFUERZO MEDIO (ROADMAP CORTO)
├── Heatmap por Barrio                               [16-24h]
├── Clustering Mejorado                              [12-16h]
├── Realtime Optimizado (Distritos)                  [12-16h]
└── Dashboard Analytics Interno                      [20-32h]

IMPACTO MEDIO / ESFUERZO ALTO (DESPUÉS)
├── i18n Completo                                    [24-32h]
├── Storybook + Tests (Jest)                         [32-48h]
└── CI/CD GitHub Actions                             [8-16h]

IMPACTO BAJO / ESFUERZO ALTO (ESPERAR)
└── Animaciones Avanzadas                             [16-32h]
```

---

## 🎯 TIER 1: Quick Wins (4-12 semanas)

### 1. Skeleton Loaders + Feedback Visual ⭐⭐⭐⭐⭐

**Impacto:** 8/10 (mejora UX dramáticamente)  
**Esfuerzo:** 4-8 horas  
**ROI:** Altísimo

Actualmente:
```tsx
{loading ? <Spinner /> : <CourtCard />}
```

Cambiar a:
```tsx
{loading ? <CourtCardSkeleton /> : <CourtCard />}
// + Toast notifications para confirmaciones
```

**Archivos a crear:**
- `components/common/SkeletonLoaders.tsx` (CourtCardSkeleton, MapSkeleton, etc.)
- `components/common/Toast.tsx` (for success/error feedback)
- Actualizar 3-4 screens

**Stack:** Usar `react-loading-skeleton` library

---

### 2. Gamificación Básica (Streaks) ⭐⭐⭐⭐

**Impacto:** 7/10 (retención user)  
**Esfuerzo:** 8-12 horas  
**ROI:** Muy bueno

**MVP de Gamificación:**
```sql
-- Agregar a users table
ALTER TABLE users ADD COLUMN (
  total_check_ins INT DEFAULT 0,
  current_streak INT DEFAULT 0,
  longest_streak INT DEFAULT 0,
  last_check_in DATE
);
```

**Lógica:**
```typescript
// services/gamification/streaks.ts
export function calculateStreak(lastCheckinDate: Date | null): {
  current: number,
  longest: number,
  isBroken: boolean
}

export async function recordCheckIn(userId: string) {
  // Actualiza total_check_ins, current_streak, last_check_in
  // Si hoy no jugó pero ayer sí → mantiene streak
  // Si pasó 1+ día sin jugar → reset streak
}
```

**UI:**
```tsx
// Profile Screen
<div className="text-center">
  <div className="text-3xl font-black">🔥 7</div>
  <p className="text-sm text-on-surface-variant">día racha</p>
</div>

<div>Total check-ins: <span className="text-2xl">42</span></div>
<div>Racha máxima: <span className="text-2xl">14</span></div>
```

**Ranking:**
```typescript
// services/gamification/rankings.ts
export async function getTopPlayers(limit = 10) {
  // Top 10 por check-ins este mes
  // Top 10 por racha actual
  // Posición del usuario actual
}
```

Agregar tab "Rankings" en Activity Screen.

---

### 3. Notificaciones Push (Web) ⭐⭐⭐⭐⭐

**Impacto:** 9/10 (engagement crítico)  
**Esfuerzo:** 12-16 horas  
**ROI:** Altísimo si logs son correctos

**Implementar:**
```typescript
// lib/notifications.ts
export async function requestNotificationPermission() {
  // Pedir permisos al usuario
}

export async function subscribeToNotifications(userId: string) {
  // Guardar subscription token en base de datos
}

// Edge Function en Supabase
export async function notifyNearbyFriends(userId: string, courtId: string) {
  // 1. Encontrar amigos del usuario
  // 2. Para cada amigo: si está en un radio de 5km → notificación
  // 3. Si ya llegó a la pista → notificación diferente
}
```

**Triggers en Supabase:**
- Cuando usuario hace check-in → notificar amigos cercanos
- Cuando court llega a "Hot" (6+ en 15min) → notificar followers de esa zona
- Cuando amigo se une a tu planning → notificación

**Usar:** `web-push` library + Supabase Edge Functions

---

### 4. Filtros Básicos en Mapa ⭐⭐⭐

**Impacto:** 6/10 (usabilidad)  
**Esfuerzo:** 8-12 horas  
**ROI:** Bueno

**MVP Filters:**
```tsx
<FilterBar>
  <ChipButton selected={showEmpty} onClick={toggleEmpty}>
    📍 Mostrar vacías
  </ChipButton>
  <ChipButton selected={only5v5} onClick={toggleFilter}>
    5v5
  </ChipButton>
  <ChipButton selected={onlyIndoor} onClick={toggleFilter}>
    🏠 Indoor
  </ChipButton>
  <ChipButton selected={minPlayers} onClick={openMinPlayersSlider}>
    Mín. {minPlayers} jugadores
  </ChipButton>
</FilterBar>
```

**BD:**
```sql
-- Agregar a courts table
ALTER TABLE courts ADD COLUMN (
  court_type ENUM('futsal', '5v5', 'grass', 'hybrid'),
  is_indoor BOOLEAN,
  surface_type VARCHAR
);
```

**Lógica:**
```typescript
// services/courts/filter.ts
export function filterCourts(
  courts: Court[],
  stats: Record<string, CourtStats>,
  filters: {
    showEmpty?: boolean,
    courtTypes?: string[],
    indoorOnly?: boolean,
    minPlayers?: number
  }
) {
  // Aplicar filtros
}
```

---

## 🚀 TIER 2: Impacto Alto (3-6 meses)

### 5. Heatmap por Barrio ⭐⭐⭐⭐

**Impacto:** 8/10 (visualización poderosa)  
**Esfuerzo:** 16-24 horas  
**ROI:** Excelente para engagement

**Usando Leaflet HeatmapLayer:**
```typescript
// components/map/HeatmapOverlay.tsx
import HeatmapLayer from 'leaflet-heatmap';

export function HeatmapOverlay({ stats }: { stats: Record<string, CourtStats> }) {
  const heatmapData = Object.values(stats).map(stat => ({
    lat: courts[stat.court_id].latitude,
    lng: courts[stat.court_id].longitude,
    intensity: stat.players_going / 10 // Normalizar 0-1
  }));

  return <HeatmapLayer data={heatmapData} />;
}
```

**UI:**
```tsx
// MadridMapScreen
<ToggleButton onClick={toggleHeatmap}>
  🔥 Heatmap
</ToggleButton>

{showHeatmap && <HeatmapOverlay stats={stats} />}
```

**Bonus:** Agregar vista por distrito:
```typescript
// Para cada distrito MADRID_DISTRICTS
stats_by_district: Record<string, {
  total_players: number,
  active_courts: number,
  peak_time: string
}>
```

---

### 6. Realtime Optimizado (Filtrado por Distrito) ⭐⭐⭐⭐

**Impacto:** 8/10 (escalabilidad)  
**Esfuerzo:** 12-16 horas  
**ROI:** Crítico si user base crece

**Problema ahora:**
```typescript
// Suscribirse a TODOS los cambios en plans
const subscription = supabase
  .channel('plans')
  .on('*', payload => { /* update */ })
  .subscribe();
// → Si 1000 usuarios, 1000 eventos/min pueden llegar
```

**Solución:**
```typescript
// Suscribirse solo al distrito del usuario
const userDistrict = courts[selectedCourtId].district;

const subscription = supabase
  .channel(`plans:${userDistrict}`)
  .on('*', payload => { /* update */ })
  .subscribe();
```

**BD:**
```sql
-- Trigger en PostgreSQL
CREATE TRIGGER update_plans_district
AFTER INSERT/UPDATE ON plans
FOR EACH ROW
EXECUTE FUNCTION notify_district_change();

-- Notifica a canal específico: plans:madrid_norte
SELECT
  pg_notify(
    'pgsql_events',
    json_build_object(
      'channel', 'plans:' || courts.district,
      'event', 'INSERT'
    )::text
  );
```

**Implementación:**
```typescript
// hooks/useRealtimeCourts.ts - Mejorado
export function useRealtimeCourts(courtId: string) {
  const district = courts.find(c => c.id === courtId)?.district;

  useEffect(() => {
    const sub = supabase
      .channel(`plans:${district}`)
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'plans' },
        payload => setStats(prev => /* update */)
      )
      .subscribe();

    return () => sub.unsubscribe();
  }, [district]);
}
```

---

### 7. Dashboard Analytics Interno ⭐⭐⭐⭐

**Impacto:** 7/10 (decidir strategy)  
**Esfuerzo:** 20-32 horas  
**ROI:** Bueno a medio-largo plazo

**Ruta:** `/admin/dashboard` (protegida con RLS)

**Métricas:**
```typescript
{
  // Time Series
  daily_active_users: [{ date, count }],
  daily_check_ins: [{ date, count }],
  daily_new_users: [{ date, count }],

  // Rankings
  top_10_courts: [{ court, check_ins, avg_players }],
  top_peak_hours: [{ hour, check_ins }],
  top_districts: [{ district, check_ins }],

  // User Engagement
  total_users: 342,
  active_last_7d: 187,
  retention_d7: 0.54,
  avg_check_ins_per_user: 3.2
}
```

**Stack:** `recharts` para gráficas

**SQL Queries:**
```sql
-- Top courts by check-ins (last 7d)
SELECT
  c.id,
  c.name,
  COUNT(p.id) as check_ins,
  AVG((SELECT COUNT(*) FROM plans WHERE court_id = c.id AND last_seen > now() - '10 min'::interval)) as avg_concurrent
FROM plans p
JOIN courts c ON p.court_id = c.id
WHERE p.created_at > now() - interval '7 days'
GROUP BY c.id, c.name
ORDER BY check_ins DESC
LIMIT 10;

-- Peak hours
SELECT
  EXTRACT(HOUR FROM created_at)::INT as hour,
  COUNT(*) as check_ins
FROM plans
WHERE created_at > now() - interval '30 days'
GROUP BY hour
ORDER BY hour;

-- D7 Retention
WITH cohorts AS (
  SELECT
    DATE(created_at) as cohort_date,
    id as user_id
  FROM users
)
SELECT
  c.cohort_date,
  COUNT(DISTINCT c.user_id) as cohort_size,
  COUNT(DISTINCT CASE WHEN p.created_at > c.cohort_date + interval '7 days' THEN c.user_id END) as returning_d7
FROM cohorts c
LEFT JOIN plans p ON c.user_id = p.user_id
GROUP BY c.cohort_date
ORDER BY c.cohort_date DESC;
```

---

## 📅 TIER 3: Infraestructura (2-4 meses)

### 8. i18n Completo ⭐⭐⭐

**Impacto:** 5/10 (escalabilidad a otros países)  
**Esfuerzo:** 24-32 horas  
**ROI:** Bueno solo si plans es expandir a Italia/Portugal

**Usar:** `next-intl` library

**Estructura:**
```
locales/
  es/
    common.json       → "Voy a jugar", "Racha", etc.
    courts.json       → Nombres/distritos Madrid
    errors.json
  it/
    common.json
    ...
  pt/
    ...
```

**Implementación:**
```typescript
// app/[locale]/layout.tsx
export async function generateStaticParams() {
  return [{ locale: 'es' }, { locale: 'it' }, { locale: 'pt' }];
}

export default function RootLayout({ locale, children }) {
  return (
    <html lang={locale}>
      <body>
        <NextIntlClientProvider locale={locale}>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

// Components
import { useTranslations } from 'next-intl';

export function CourtCard() {
  const t = useTranslations('courts');
  return <h2>{t('details.players')}</h2>;
}
```

---

### 9. Testing (Jest + RTL) ⭐⭐⭐

**Impacto:** 7/10 (confianza deploy)  
**Esfuerzo:** 32-48 horas  
**ROI:** Muy bueno a largo plazo

**Cobertura Target:** 70%

```typescript
// __tests__/hooks/useHeartbeat.test.ts
import { renderHook, act, waitFor } from '@testing-library/react';
import { useHeartbeat } from '@/hooks/useHeartbeat';
import * as plansService from '@/services/plans';

jest.mock('@/services/plans');

describe('useHeartbeat', () => {
  it('sends heartbeat every 3 minutes when enabled', async () => {
    const mockUpdateHeartbeat = jest.fn();
    (plansService.updateHeartbeat as jest.Mock).mockResolvedValue(undefined);

    const { rerender } = renderHook(
      ({ enabled }) => useHeartbeat(enabled),
      { initialProps: { enabled: false } }
    );

    rerender({ enabled: true });

    // Mock timer
    jest.useFakeTimers();
    
    await waitFor(() => {
      expect(mockUpdateHeartbeat).toHaveBeenCalledTimes(1);
    });

    act(() => {
      jest.advanceTimersByTime(3 * 60 * 1000);
    });

    expect(mockUpdateHeartbeat).toHaveBeenCalledTimes(2);
  });
});
```

---

### 10. Storybook ⭐⭐⭐

**Impacto:** 6/10 (dev velocity)  
**Esfuerzo:** 24-32 horas  
**ROI:** Bueno para equipo grande

```typescript
// components/common/CourtCard.stories.ts
import { CourtCard } from './CourtCard';

export default {
  component: CourtCard,
  title: 'Components/CourtCard',
};

export const Compact = {
  args: {
    variant: 'compact',
    court: mockCourt,
    stats: mockStats,
  },
};

export const Full = {
  args: {
    variant: 'full',
    court: mockCourt,
    stats: mockStats,
  },
};
```

---

### 11. CI/CD con GitHub Actions ⭐⭐⭐

**Impacto:** 7/10 (confianza deploy)  
**Esfuerzo:** 8-16 horas  
**ROI:** Muy bueno

```yaml
# .github/workflows/deploy.yml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '20'
      - run: npm ci
      - run: npm run build
      - run: npm run lint
      - run: npm run test
      
      - name: Deploy to Vercel
        run: vercel --prod
        env:
          VERCEL_TOKEN: ${{ secrets.VERCEL_TOKEN }}
```

---

## 🎯 Plan de Implementación Recomendado

### **Fase 1: Semanas 1-4** (Quick Wins)
```
Week 1-2: Skeleton Loaders + Feedback Visual
  ✓ SkeletonLoaders.tsx (4h)
  ✓ Toast component (3h)  
  ✓ Integrar en 4 screens (4h)
  → 11 horas total

Week 2-3: Gamificación Básica
  ✓ DB migration: streaks (1h)
  ✓ services/gamification/ (3h)
  ✓ UI: Profile + Rankings (4h)
  → 8 horas

Week 3-4: Notificaciones Push
  ✓ lib/notifications.ts (4h)
  ✓ Supabase Edge Function (4h)
  ✓ Subscribe UI (3h)
  → 11 horas

Total Fase 1: 30 horas = 1 semana developer full-time
```

### **Fase 2: Semanas 5-8** (Impact + Scale)
```
Week 5: Filtros + Heatmap
  ✓ Filter UI (4h)
  ✓ Heatmap integration (8h)
  → 12 horas

Week 6-7: Realtime Optimization
  ✓ District-based channels (8h)
  ✓ Test & debug (4h)
  → 12 horas

Week 8: Analytics Dashboard MVP
  ✓ Queries + DB views (8h)
  ✓ Recharts dashboard (8h)
  → 16 horas

Total Fase 2: 40 horas = 2 semanas developer
```

### **Fase 3: Semanas 9-12** (Infrastructure)
```
Week 9-10: Testing + Storybook
  ✓ Jest setup (4h)
  ✓ 20-30 unit tests (12h)
  ✓ Storybook setup (4h)
  → 20 horas

Week 11: CI/CD
  ✓ GitHub Actions workflow (6h)
  ✓ Test in staging (4h)
  → 10 horas

Week 12: Buffer + i18n start
  ✓ i18n setup (8h)

Total Fase 3: 38 horas
```

---

## ⚠️ Consideraciones Arquitectura

Con la **arquitectura escalable que acabamos de implementar**, es súper fácil agregar esto:

**1. Gamificación:**
```
services/
  gamification/          ← NUEVA CARPETA
    streaks.ts
    rankings.ts
    achievements.ts
```

**2. Notifications:**
```
services/
  notifications/         ← NUEVA CARPETA
    subscriptions.ts
    triggers.ts
    scheduling.ts
```

**3. Analytics:**
```
services/
  analytics/             ← NUEVA CARPETA
    queries.ts
    aggregations.ts
    dashboards.ts
```

**Sin reescribir un solo import existente.**

---

## 💰 Roadmap Realista (Costo Dev)

| Feature | Horas | Senior Dev | Junior + PR |
|---------|-------|-----------|------------|
| Skeleton + Toast | 11h | €220 | €150 |
| Gamificación | 8h | €160 | €110 |
| Push Notifications | 11h | €220 | €150 |
| Filtros | 12h | €240 | €165 |
| **Fase 1 Total** | **42h** | **€840** | **€575** |
| Heatmap | 16h | €320 | €220 |
| Realtime Opt | 12h | €240 | €165 |
| Analytics | 16h | €320 | €220 |
| **Fase 2 Total** | **44h** | **€880** | **€605** |
| Testing | 20h | €400 | €275 |
| Storybook | 16h | €320 | €220 |
| CI/CD | 10h | €200 | €140 |
| **Fase 3 Total** | **46h** | **€920** | **€635** |
| **GRAND TOTAL** | **132h** | **€2,640** | **€1,815** |

---

## 🚦 Mi Recomendación

**If objetivo es "MVP funcional lanzado":**
→ **Tier 1 (Quick wins)** - Da valor inmediato

**If objetivo es "Product-market fit en Madrid":**
→ **Tier 1 + parte Tier 2** - Gamificación + filtros + analytics

**If objetivo es "Escalar a otras ciudades":**
→ **Todo Tier 2 + i18n** - Antes de escalar

**¿Quieres que implemente algo de esto? ¿Cuál es tu prioridad?**
