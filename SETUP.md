# 🎯 GoalCold MVP - Setup & Deployment Guide

## Inicio Rápido

### 1️⃣ **Instalación de Dependencias**
```bash
npm install
```

### 2️⃣ **Configuración de Base de Datos (Supabase)**

#### A. Ejecutar SQL Schema
1. Ve a tu proyecto en [Supabase Dashboard](https://app.supabase.com)
2. Abre el **SQL Editor**
3. Copia y pega el contenido de `scripts/supabase.sql`
4. Ejecuta ✓

Esto crea:
- `users` tabla (sincronizada con Auth)
- `courts` tabla (pistas públicas)
- `plans` tabla (planes de jugadores)
- Row Level Security policies
- Realtime subscriptions

#### B. Configurar Google OAuth en Supabase
1. Ve a **Settings** → **Auth Providers**
2. Habilita **Google**
3. Ingresa tu Google Client ID y Secret
4. Añade URIs autorizadas:
   - `http://localhost:3000/auth/callback`
   - `http://localhost:3000`
   - Tu dominio de producción

### 3️⃣ **Variables de Entorno**
Verifica que `.env.local` tenga:
```
NEXT_PUBLIC_SUPABASE_URL=https://pfvmeociygpzhecsorla.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
NEXT_PUBLIC_GOOGLE_CLIENT_ID=253032...apps.googleusercontent.com
SUPABASE_SERVICE_ROLE_KEY=eyJ... (para scripts)
```

### 4️⃣ **Importar Pistas de OpenStreetMap**
```bash
npm run import:madrid
```

Este script:
- Consulta la API Overpass de OSM
- Extrae pistas de fútbol/futsal en Madrid
- Importa ~150-200 pistas automáticamente
- Toma 1-2 minutos

### 5️⃣ **Desarrollo Local**
```bash
npm run dev
```

Abre: `http://localhost:3000`

**Flujo de usuario:**
1. Login con Google o Email
2. Eres redirigido automáticamente a `/map`
3. Selecciona una pista y marca "Voy a jugar"
4. Tu plan aparece en tiempo real para otros

## Características Implementadas ✅

### Autenticación
- [x] Google OAuth
- [x] Email/Contraseña
- [x] Auto-sync con base de datos users

### Mapa en Tiempo Real
- [x] Visualización de pistas en Leaflet
- [x] Markers dinámicos por actividad (cambio de color)
- [x] Marcadores "Hot Courts" con animaciones
- [x] Geolocalización y recentrado
- [x] Radar de pistas cercanas

### Sistema de Planes
- [x] "Voy a jugar" con tiempos de llegada
- [x] Heartbeat cada 3 minutos (mantiene activo)
- [x] Auto-inactividad después de 10 minutos
- [x] Realtime de cambios con Supabase Realtime

### Pantalllas
- [x] **Mapa**: Vista principal con pistas
- [x] **Actividad**: Trending courts ordenado por jugadores
- [x] **Perfil**: Info de usuario, stats, logout

### Diseño
- [x] Dark mode con sistema de colores "Stadium Undercurrent"
- [x] Mobile-first, responsive
- [x] Tailwind + custom design tokens
- [x] Animaciones fluidas

## Deployment a Vercel

### 1. Prepara el Código
```bash
npm run build
npm run lint
```

### 2. Conecta a Vercel
```bash
npm i -g vercel
vercel
```

Sigue las prompts. Vercel auto-detectará Next.js.

### 3. Configura Variables de Entorno en Vercel
Dashboard → Settings → Environment Variables:
```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
NEXT_PUBLIC_GOOGLE_CLIENT_ID
SUPABASE_SERVICE_ROLE_KEY (solo para builds/scripts)
```

### 4. Actualiza Google OAuth
En [Google Cloud Console](https://console.cloud.google.com/):
- Añade tu dominio Vercel a URIs autorizados
- Ejemplo: `https://goalcold-prod.vercel.app/auth/callback`

### 5. Deploy
```bash
vercel --prod
```

## Arquitectura

```
goalcold/
├── app/                    # Next.js rutas y layouts
│   ├── (auth)/            # Rutas sin auth (login)
│   ├── (main)/            # Rutas protegidas (map, activity, profile)
│   └── globals.css        # Estilos base + Tailwind
├── components/
│   ├── auth/              # AuthPanel, AuthGate
│   ├── map/               # MadridMapScreen, CourtMarker, etc.
│   ├── activity/          # ActivityScreen - trending
│   ├── profile/           # ProfileScreen
│   └── shell/             # TopBar, BottomNav
├── hooks/
│   ├── useSession         # Manejo de sesión
│   ├── useGeolocation     # Localización del usuario
│   └── useHeartbeat       # Heartbeat cada 3 min
├── services/
│   ├── auth.ts            # Login, signup, logout
│   ├── courts.ts          # Fetch pistas
│   ├── plans.ts           # Upsert/heartbeat
│   ├── users.ts           # Crear profile
│   └── supabase/          # Cliente Supabase
├── utils/
│   ├── activity.ts        # Cálculo de niveles de actividad
│   └── geo.ts             # Cálculos de distancia (Haversine)
└── scripts/
    ├── supabase.sql       # Schema de BD
    └── importCourtsMadrid.ts # Script import OSM
```

## Datos en Tiempo Real

GoalCold usa **Supabase Realtime**:

1. **Escuchas en`plans`**: Cada vez que alguien entra/sale, todos los usuarios actualizan
2. **Heartbeat**: Cliente envía `last_seen` cada 3 minutos
3. **Auto-cleanup**: Jugadores desaparecen si `last_seen < 10 minutos`

## Colores de Actividad

| Jugadores | Color   | Hex     | Label |
|-----------|---------|---------|-------|
| 0         | Gris    | #484847 | Vacía |
| 1-2       | Verde   | #8eff71 | Tranquila |
| 3-6       | Verde   | #8eff71 | Activa |
| 7-10      | Naranja | #ff9800 | Llena |
| 11-16     | Naranja | #ff9800 | Muy llena |
| 17+       | Rojo    | #ff7351 | Saturada |

**Hot Courts**: Si 6+ jugadores se unen en 15 min → animación de pulso rojo

## Troubleshooting

### "Missing OAuth provider" error
→ Verifica Google Client ID en variables de entorno

### Pistas no aparecen
→ Ejecuta `npm run import:madrid` en producción (set `SUPABASE_SERVICE_ROLE_KEY`)
→ O ejecuta SQL import manualmente

### Realtime no funciona
→ Verifica que `plans` tabla esté habilitada en Realtime (SQL ya lo hace)

### Geolocalización lenta
→ Es normal en navegadores; requiere permiso del usuario
→ En desarrollo, permite "Always"

## Próximos Features (Roadmap)

- [ ] Sistema de rating de pistas y jugadores
- [ ] Historial de partidos / Estadísticas
- [ ] Chat en vivo durante sesión
- [ ] Notificaciones cuando pistas se llenan
- [ ] Soporte para "crear pista" (private pitches)
- [ ] Integración con WhatsApp para invitaciones
- [ ] Expandir a otras ciudades (Barcelona, Valencia, etc.)

---

**¡A jugar!** ⚽🎯
