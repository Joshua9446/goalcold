# 🎯 GoalCold

**Where can I go play football right now?**

GoalCold es una plataforma web de descubrimiento en tiempo real para partidos de fútbol espontáneos en Madrid.

---

## ¿Cómo funciona?

1. **Login** → Google OAuth o Email
2. **Abre el mapa** → Ve todas las pistas de fútsal/fútbol en Madrid
3. **Selecciona una pista** → Mira cuántos jugadores van
4. **Marca "Voy a jugar"** → Otros te ven en tiempo real
5. **¡A jugar!** ⚽

---

## Características

- 🗺️ **Mapa interactivo** en tiempo real con Leaflet
- 📍 **Geolocalización** - Encuentra pistas cercanas
- 🔴 **Actividad en vivo** - Colores dinámicos (vacía → saturada)
- 🔥 **Hot Courts** - Pistas que se llenan rápido
- 📊 **Trending** - Ve dónde está activa la gente
- 👥 **Edad promedio** - Sabe la demografía de cada pista
- ⚡ **Realtime** - Todo actualiza al instante

---

## Stack

- **Frontend**: Next.js 16 + React 19 + TypeScript
- **Styling**: Tailwind CSS + Custom Design System
- **Maps**: Leaflet + OpenStreetMap
- **Backend**: Supabase (PostgreSQL)
- **Auth**: Google OAuth + Email
- **Deploy**: Vercel

---

## Setup (2 minutos)

```bash
# 1. Install
npm install

# 2. Setup Supabase
# - Copia scripts/supabase.sql a tu proyecto Supabase
# - Ejecuta ✓

# 3. Importa pistas
npm run import:madrid

# 4. Dev server
npm run dev

# Abre: http://localhost:3000
```

**Más detalles**: Ver `SETUP.md`

---

## Arquitectura

```
GoalCold/
├─ /app              → Next.js routes (auth, map, activity, profile)
├─ /components       → UI (MadridMapScreen, CourtMarker, etc)
├─ /hooks            → useSession, useGeolocation, useHeartbeat
├─ /services         → Supabase logic (auth, courts, plans)
├─ /scripts          → importCourtsMadrid.ts (OSM data)
└─ /utils            → activity levels, geo calculations
```

## Base de Datos

3 tablas PostgreSQL:
- `users` - Cuenta usuario (auto-sync con auth)
- `courts` - Pistas públicas (~200 en Madrid)
- `plans` - "Voy a jugar" planes (1 por usuario activo)

**Realtime**: Cambios en `plans` se sincronizan a todos en <100ms

---

## Variables de Entorno

```
.env.local:
NEXT_PUBLIC_SUPABASE_URL=https://...supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
NEXT_PUBLIC_GOOGLE_CLIENT_ID=123...apps.googleusercontent.com
SUPABASE_SERVICE_ROLE_KEY=eyJ... (solo scripts)
```

---

## Comandos

| Comando | Función |
|---------|---------|
| `npm run dev` | Dev server |
| `npm run build` | Build para producción |
| `npm run import:madrid` | Importar pistas de OSM |
| `npm run lint` | Lint con ESLint |

---

## Deployment

### Vercel
```bash
npm run build   # Test build
vercel          # Connect account
vercel --prod   # Deploy
```

1. Añade env vars en Vercel dashboard
2. Actualiza Google OAuth URIs
3. Listo ✓

---

## Design System

- **Logo**: Fútbol + "GOALCOLD" en verde neón (#8eff71)
- **Paleta**: Dark mode urbano ("Stadium Undercurrent")
- **Animaciones**: Markers con pulso, transiciones suave
- **Tipografía**: Headlines boldas, labels técnicas

---

## Roadmap

- [ ] Sistema de rating (⭐ para pistas/jugadores)
- [ ] Historial de partidos
- [ ] Chat en vivo
- [ ] Notificaciones push
- [ ] Más ciudades (Barcelona, Valencia, etc.)

---

## Soporte

- **Issues**: Ver GitHub Issues
- **Docs**: `SETUP.md` para configuración detallada
- **API**: Supabase GraphQL/REST en `/services`

---

## License

MIT - Free to use for football 🎯⚽

---

**¡Hecho con ❤️ para Madrid!**

Construido en 2026 con Next.js, Supabase y mucha pasión por el fútbol.
