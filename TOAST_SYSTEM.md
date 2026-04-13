# Toast Notification System - GoalCall

Sistema de notificaciones emergentes para feedback de usuario en tiempo real.

## 📋 Características

- ✅ 4 tipos de notificaciones: success, error, info, warning
- ✅ Auto-dismiss configurable (default 3s)
- ✅ Cierre manual con botón X
- ✅ Animaciones suaves
- ✅ Posicionamiento inteligente (no interfiere con BottomNav)
- ✅ Manejo eficiente de memory leaks con clearTimeout

## 🎯 Uso

### Básico

```tsx
import { useToast } from "@/hooks/useToast";

export function MyComponent() {
  const { showToast } = useToast();

  const handleAction = async () => {
    try {
      await someAction();
      showToast("¡Éxito!", "success"); // Auto-dismiss en 3s
    } catch (err) {
      showToast("Error al realizar acción", "error", 4000); // 4 segundos
    }
  };

  return <button onClick={handleAction}>Acción</button>;
}
```

### Tipos de Toast

```tsx
// Success - verde, CheckCircle icon
showToast("¡Perfil actualizado!", "success");

// Error - rojo, AlertCircle icon
showToast("Email ya existe", "error");

// Info - azul, Info icon
showToast("Cargando pistas...", "info");

// Warning - amarillo, AlertCircle icon
showToast("Sesión expirará en 5 min", "warning");
```

### Control de Duración

```tsx
// Auto-dismiss después de 2s
showToast("Mensaje rápido", "success", 2000);

// Auto-dismiss después de 5s
showToast("Mensaje largo", "info", 5000);

// Sin auto-dismiss (manual close only)
showToast("Mensaje importante", "error", 0);
```

## 🏗️ Arquitectura

### Archivos

```
contexts/
  └── ToastContext.tsx      # Provider + Context
hooks/
  └── useToast.ts           # Hook para usar toasts
components/shell/
  └── ToastContainer.tsx    # UI renderizada
app/
  └── layout.tsx            # Provider wrapper
```

### Flow

1. `useToast()` en componente → obtiene `showToast()`
2. Usuario llama `showToast("mensaje", "tipo", duración)`
3. ToastContext agrega toast a estado
4. ToastContainer re-renderiza con animación
5. Auto-dismiss o click en X → removeToast()

## 🎨 Estilos

### Colores por Tipo

| Tipo    | Background       | Texto            | Icon              |
|---------|------------------|------------------|-------------------|
| success | emerald-950/90   | emerald-100      | CheckCircle verde |
| error   | red-950/90       | red-100          | AlertCircle rojo  |
| info    | blue-950/90      | blue-100         | Info azul         |
| warning | yellow-950/90    | yellow-100       | AlertCircle amar. |

### Animaciones

```css
/* Entrada */
@keyframes toast-in {
  from {
    opacity: 0;
    transform: translateY(100px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* Salida */
@keyframes toast-out {
  from {
    opacity: 1;
    transform: translateY(0);
  }
  to {
    opacity: 0;
    transform: translateY(100px);
  }
}
```

## 📍 Posicionamiento

- **Ubicación**: Bottom (24 unidades = 96px sobre BottomNav)
- **Z-index**: 500 (no interfiere con componentes)
- **Ancho**: Responsive (sm en mobile, md en desktop)
- **Centro horizontal**: Automático
- **Gap**: 12px entre múltiples toasts

## 🔧 Integración Actual

### CourtDetailSheet (Map)
```tsx
showToast(`¡Te uniste a ${court.name}! 🎉`, "success", 3000);
showToast(message, "error", 4000);
```

### MadridMapScreen (Map)
```tsx
showToast(`¡Te uniste a ${selected.name}! 🎉`, "success", 3000);
showToast(message, "error", 4000);
```

### AuthPanel (Login)
```tsx
showToast("Iniciando sesión con Google...", "info");
showToast("Iniciando sesión...", "info");
showToast("Creando tu cuenta...", "info");
showToast("¡Bienvenido a GoalCall! 🎉", "success", 2000);
showToast(msg, "error", 4000);
```

### EditProfileScreen (Profile)
```tsx
showToast("¡Perfil actualizado! ✅", "success", 3000);
showToast("Error al actualizar perfil", "error", 4000);
```

## 🐛 Troubleshooting

### Los toasts no aparecen
- ✅ Verificar que ToastProvider rodea {children} en layout.tsx
- ✅ Verificar que ToastContainer está dentro de ToastProvider
- ✅ Verificar que useToast() es llamado dentro de componente cliente ("use client")

### Los toasts aparecen pero no se cierran
- ✅ Verificar duración: `showToast(msg, type, 3000)` - debería ser > 0
- ✅ El botón X debe funcionar siempre para cierre manual

### Z-index conflictos con BottomNav
- ✅ ToastContainer: `z-[500]`
- ✅ BottomNav: `z-50` (por defecto)
- ✅ Distancia: `bottom-24` (96px, bien arriba del nav)

### Memoria leak de timeouts
- ✅ ToastContext usa `useRef` para almacenar timeoutIds
- ✅ `clearTimeout()` antes de remover toast
- ✅ Limpieza automática en dependency array

## 📝 Ejemplos Reales

### Éxito de acción
```tsx
const handleJoin = async () => {
  try {
    await createPlan({ courtId, choice: "now" });
    showToast("¡Te uniste! 🎉", "success");
  } catch (e) {
    showToast("Error al unirte", "error");
  }
};
```

### Carga
```tsx
const handleSearch = async () => {
  showToast("Buscando pistas cerca...", "info", 0); // Sin auto-close
  try {
    const results = await searchCourts();
    removeToast(loadingId); // Manual remove
    showToast(`${results.length} pistas encontradas`, "success");
  } catch (e) {
    removeToast(loadingId);
    showToast("Error en búsqueda", "error");
  }
};
```

## 🚀 Nuevas Características Futuras

- [ ] Toast con acciones (botones dentro del toast)
- [ ] Toast persistente (pin)
- [ ] Sonido de notificación
- [ ] Toast groups (agrupar similares)
- [ ] Custom icons
- [ ] Toast history/log

---

**Última actualización**: April 4, 2026  
**Status**: ✅ Production-ready
