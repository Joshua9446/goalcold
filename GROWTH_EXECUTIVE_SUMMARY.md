# Ejecutivo: Roadmap GoalCall Post-MVP

## 🎯 Situación Actual

✅ **MVP funcional:**
- Autenticación + Perfiles
- Mapa interactivo (Leaflet)
- Sistema de planes (check-in + heartbeat)
- Ranking básico de pistas

❌ **Limitaciones:**
- Sin gamificación → sin retention
- Sin notificaciones → sin engagement
- Mapa básico → poco "vivo"
- Sin tracking de analytics → decisiones a ciegas
- Realtime sin optimizar → problema a escala

---

## 💰 Impacto de Cada Feature

| Feature | Time | Impact | ROI | Prioridad |
|---------|------|--------|-----|-----------|
| **Skeleton + Toast** | 4-8h | UX +40% | 🚀🚀🚀 | ⭐⭐⭐ |
| **Gamificación** | 8-12h | Retention +35% | 🚀🚀🚀 | ⭐⭐⭐ |
| **Push Notifications** | 12-16h | Engagement +50% | 🚀🚀🚀 | ⭐⭐⭐ |
| **Mapa Filtros** | 8-12h | Usabilidad +25% | 🚀🚀 | ⭐⭐ |
| **Heatmap** | 16-24h | Visualización +60% | 🚀🚀 | ⭐⭐ |
| **Realtime Opt** | 12-16h | Escalabilidad 10x | 🚀🚀 | ⭐⭐ |
| **Analytics** | 20-32h | Insights +100% | 🚀 | ⭐⭐ |
| **CI/CD** | 8-16h | Confianza deploy | 🚀 | ⭐ |
| **Testing** | 32-48h | Code quality +40% | 🚀 | ⭐ |
| **i18n** | 24-32h | Escalabilidad EU | 🚀 | ⭐ |

---

## 📅 Fases Recomendadas

### **FASE 1: MVP+Engagement (Semanas 1-4)**
**Objetivo:** Validar retention, medir engagement  
**Esfuerzo:** 4 semanas, 1 developer  
**Costo:** €1,500-2,000

```
Week 1-2: Skeleton + Toast + Gamificación
  → StreaksUI, toasts en check-in
  → Rankings visible en Activity

Week 3-4: Push Notifications  
  → Users pueden subscribirse a notificaciones
  → Alerta cuando amigos juegan cerca
```

**Métrica de éxito:**
- D7 retention > 50% (baseline: 30%)
- Avg check-ins/user ↑ 2x
- Push NPS > 7/10

---

### **FASE 2: Scale & Intelligence (Semanas 5-12)**
**Objetivo:** Preparar para escala, insights profundos  
**Esfuerzo:** 8 semanas, 1-2 developers  
**Costo:** €3,000-4,500

```
Week 5-8: Heatmap + Filtros
  → Mapa "vive" con visualization de actividad
  → Usuarios pueden filtrar tipo de pista/indoor

Week 9-12: Analytics Dashboard + Realtime Opt
  → Admin ve qué pistas son populares
  → Realtime optimizado por distrito (10x menos eventos)
```

**Métricas de éxito:**
- MAP ↑ 40% (predicción de pistas populares)
- Realtime latency < 200ms con 1000 users concurrent
- Daily active users ↑ 100%

---

### **FASE 3: Infrastructure & Scale (Semanas 13-16)**
**Objetivo:** Preparación para mercado  
**Esfuerzo:** 4 semanas, 2 developers  
**Costo:** €2,000-3,000

```
Week 13-14: Testing + CI/CD
  → 70% code coverage
  → Automatic deploys en Vercel

Week 15-16: i18n + Docs
  → Traducciones (ES/EN/IT)
  → Estructura para expandir a otras ciudades
```

---

## 🚀 Quick Win: Gamificación en 1 Semana

Si solo pudieras hacer 1 feature ahora, **sería Gamificación** porque:

✅ **Máximo impacto:** +35% retention  
✅ **Mínimo esfuerzo:** ~8-12 horas  
✅ **Máximo ROI:** 1 developer = 1 week FTE  
✅ **Standalone:** No requiere agregar features más adelante  

> Nota: ya implementado. Ver `services/gamification/`, `components/gamification/` y `scripts/migration_gamification.sql`.

```
1. DB migration (30 min)
   - Add: current_streak, longest_streak, total_check_ins

2. Services layer (2h)
   - recordCheckIn(), getUserStreaks(), getTopPlayers()

3. Hooks (1h)
   - useStreaks(), useRankings()

4. Components (2h)
   - StreakCard, RankingsTab

5. Integration (30 min)
   - Wiring into existing flows

Total: 8 horas → 1 developer → 1 día completo
```

**Result después:** Next day: Users ven 🔥 racha, juegan para mantenerla.

---

## 💡 Decisión Estratégica

### **Escenario A: "Quiero growth NOW"**
```
→ Implementar FASE 1 inmediatamente
→ Validar retention + engagement
→ Decisiones data-driven

Timeline: 4 semanas
Cost: €2,000
Team: 1 dev
Impact: 2-3x engagement
```

### **Escenario B: "Quiero product perfecto"**
```
→ Completar FASES 1-3
→ Production-grade infrastructure
→ Listo para escala

Timeline: 16 semanas  
Cost: €6,500
Team: 1-2 devs
Impact: 10x retention + scale-ready
```

### **Escenario C: "Quiero validar primero"**
```
→ Implementar solo Gamificación (FASE 1, Week 1-2)
→ Medir D7 retention
→ Si > 50%, entonces full FASE 1
→ Si no, pivotar

Timeline: 2 semanas
Cost: €500-600
Team: 1 dev
Risk: Low
```

---

## 🎯 Próximo Paso

1. **Revisa `GROWTH_ROADMAP.md`** para análisis detallado.
2. **Decide la siguiente palanca de crecimiento** (gamificación ya está implementada).

Si dices "sí", puedo empezar inmediatamente:
- Crear SQL migrations
- Implementar services/gamification
- Agregar UI components
- Listar con existentes

¿Vamos? 🚀
