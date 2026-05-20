# GoalCall

**¿Dónde puedo ir a jugar al fútbol ahora mismo?**

GoalCall es una plataforma de descubrimiento en tiempo real para partidos de fútbol espontáneos en pistas públicas de Madrid. En vez de organizar partidos, los jugadores ven a dónde van otros jugadores — y los pachangueos se forman solos.

---

## ¿Cómo funciona?

1. **Login** con Google OAuth o email.
2. **Abre el mapa** y verás todas las pistas públicas de Madrid.
3. **Selecciona una pista** → mira cuántos jugadores van y la edad media.
4. **Marca "Voy a jugar"** con tu hora de llegada (Ahora / 30 min / 1 h / Más tarde).
5. Otros usuarios te ven en tiempo real. ¡A jugar! ⚽

---

## Características

- 🗺️ **Mapa interactivo** Leaflet sobre OpenStreetMap, ~1.300 pistas importadas desde OSM
- 🎯 **Markers por actividad** — gris (vacía) → verde → naranja → rojo (saturada)
- 🔥 **Hot Courts** — pistas que se llenan rápido (6+ jugadores en 15 min) parpadean
- 📍 **Radar de cercanía** por geolocalización (2 km)
- 📊 **Trending** — pantalla de Actividad ordenada por jugadores
- 🧭 **Filtros** del mapa por nivel, distrito y distancia
- 🏆 **Gamificación** — rachas diarias y ranking
- 👥 **Amigos y búsqueda** de jugadores
- ⚡ **Realtime** vía Supabase Realtime (heartbeat de 3 min, timeout 10 min)
- 🔔 **Toasts** para feedback en vivo

---

## Stack

- **Frontend:** Next.js 16 + React 19 + TypeScript 5
- **Estilos:** Tailwind CSS v4 (design system "Stadium Undercurrent")
- **Mapa:** React Leaflet 5 + cluster, OpenStreetMap, Overpass API
- **Backend:** Supabase (PostgreSQL + Realtime)
- **Auth:** Google OAuth + Email/Contraseña
- **Deploy:** Vercel

---

## Setup rápido

```bash
# 1. Instalar
npm install

# 2. Crear proyecto Supabase y ejecutar scripts/supabase.sql en el SQL editor
#    (+ scripts/migration_gamification.sql para rachas/rankings)

# 3. Crear .env.local con:
#    NEXT_PUBLIC_SUPABASE_URL
#    NEXT_PUBLIC_SUPABASE_ANON_KEY
#    SUPABASE_SERVICE_ROLE_KEY  (solo para el import)

# 4. Importar pistas de Madrid desde OpenStreetMap
npm run import:madrid

# 5. Dev server
npm run dev
```

Abre `http://localhost:3000`. Detalles completos en [SETUP.md](SETUP.md).

---

## Arquitectura

```
GoalCall/
├─ app/              Rutas Next.js (auth, map, activity, profile, friends)
├─ components/       UI por feature (map, activity, auth, profile, friends,
│                    search, gamification, shell, common)
├─ contexts/         ToastContext
├─ hooks/            useSession, useCourts, usePlans, useGeolocation,
│                    useHeartbeat, useMapFilters, useRankings, useStreaks, useToast
├─ services/         Lógica Supabase (auth, courts, plans, users, gamification)
├─ lib/              supabase.ts (cliente)
├─ types/            Tipos del dominio
├─ utils/            constants.ts + activity/ + geo/
├─ scripts/          supabase.sql, migraciones, importCourtsMadrid.ts
└─ skills/           Prompts de skills para agentes
```

Detalle completo en [ARCHITECTURE.md](ARCHITECTURE.md).

---

## Base de datos

3 tablas centrales en PostgreSQL:

| Tabla   | Propósito                                                          |
|---------|---------------------------------------------------------------------|
| `users` | Perfiles (id = auth.users.id, name, email, age, streak fields)      |
| `courts`| Pistas públicas (id OSM, nombre, lat/lng, distrito)                 |
| `plans` | Planes activos — **un plan por usuario** (constraint único)         |

`public.plans` está en la publicación `supabase_realtime`. Realtime entrega cambios en < 100 ms.

---

## Colores de actividad

| Jugadores | Nivel       | Color         |
|-----------|-------------|---------------|
| 0         | Vacía       | `#484847` 🟫 |
| 1–2       | Tranquila   | `#8eff71` 🟢 |
| 3–6       | Activa      | `#8eff71` 🟢 |
| 7–10      | Llena       | `#ff9800` 🟠 |
| 11–16     | Muy llena   | `#ff9800` 🟠 |
| 17+       | Saturada    | `#ff7351` 🔴 |

**Hot Court:** ≥ 6 jugadores nuevos en 15 min → marker con pulso.

---

## Comandos

| Comando                   | Función                                |
|---------------------------|----------------------------------------|
| `npm run dev`             | Dev server                             |
| `npm run build`           | Build de producción                    |
| `npm start`               | Servir build                           |
| `npm run lint`            | ESLint                                 |
| `npm run import:madrid`   | Importar pistas de OSM (Overpass)      |

---

## Deploy en Vercel

```bash
npm run build
vercel
vercel --prod
```

1. Añade las env vars en el dashboard de Vercel.
2. Actualiza las URIs autorizadas en Google OAuth con tu dominio Vercel.
3. ✓

---

## Roadmap

- Sistema de rating ⭐ para pistas y jugadores
- Historial de partidos / stats personales
- Chat en vivo durante la sesión
- Notificaciones push cuando las pistas se llenan
- Más ciudades (Barcelona, Valencia…)

---

**Hecho con ❤️ para Madrid.**
