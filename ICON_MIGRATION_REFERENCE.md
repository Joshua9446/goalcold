# Remaining Icon Migration - Reference Document

## Overview

While the primary UI improvements for Bottom Navigation and Map have been completed, several other components throughout the application still use `material-symbols-outlined` icons.

This document serves as a reference for future improvements.

---

## Components Still Using Material Symbols

### Priority: HIGH (User-Facing)

**1. ActivityScreen.tsx**
- Location: `components/activity/ActivityScreen.tsx`
- Icons: `trending_up` (line 109), `schedule` (line 166)
- Count: 2 occurrences

```tsx
<span className="material-symbols-outlined text-secondary">trending_up</span>
<span className="material-symbols-outlined text-sm">schedule</span>
```

**Suggestion:** Replace with:
- `TrendingUp` from lucide-react
- `Clock` or `Timer` from lucide-react

---

**2. FriendsListScreen.tsx**
- Location: `components/friends/FriendsListScreen.tsx`
- Icons: `person_add` (line 15), `location_on` (line 48), `chat_bubble` (line 85)
- Count: 3 occurrences

```tsx
<span className="material-symbols-outlined">person_add</span>
<span className="material-symbols-outlined">location_on</span>
<span className="material-symbols-outlined text-primary text-xl">chat_bubble</span>
```

**Suggestion:** Replace with:
- `UserPlus` or `Plus` from lucide-react
- `MapPin` or `Locatio  n` from lucide-react
- `MessageCircle` or `MessageSquare` from lucide-react

---

**3. ProfileScreen.tsx**
- Location: `components/profile/ProfileScreen.tsx`
- Icons: `location_on` (line 113), `groups` (line 120)
- Count: 2 occurrences

```tsx
<span className="material-symbols-outlined">location_on</span>
<span className="material-symbols-outlined">groups</span>
```

**Suggestion:** Replace with:
- `MapPin` or `Location` from lucide-react
- `Users` from lucide-react

---

### Priority: MEDIUM (Component UI)

**4. CourtCard.tsx**
- Location: `components/common/CourtCard.tsx`
- Icons: `groups` (line 57, 153), activity indicator (line 93)
- Count: 3 occurrences

```tsx
<span className="material-symbols-outlined text-sm">groups</span>
```

**Suggestion:** Replace with:
- `Users` from lucide-react

---

**5. AuthPanel.tsx**
- Location: `components/auth/AuthPanel.tsx`
- Icons: Generic icon injection (line 84), `login` (line 120)
- Count: 2 occurrences

```tsx
<span className="material-symbols-outlined">{feat.icon}</span>
<span className="material-symbols-outlined">login</span>
```

**Suggestion:** This requires dynamic icon mapping. Consider:
- Creating an icon mapper object
- Or use fixed icons like `LogIn` from lucide-react

---

### Priority: LOW (Utility/Helper Components)

**6. LoadingState.tsx**
- Location: `components/common/LoadingState.tsx`
- Icons: Generic loading/error icons (line 49, 83)
- Count: 2 occurrences

---

**7. SearchPlayersScreen.tsx**
- Location: `components/search/SearchPlayersScreen.tsx`
- Icons: `manage_search` (line 18), `add` (line 63)
- Count: 2 occurrences

**Suggestion:** Replace with:
- `Search` from lucide-react
- `Plus` from lucide-react

---

## Summary Statistics

| Component | Icons | Priority |
|-----------|-------|----------|
| ActivityScreen | 2 | High |
| FriendsListScreen | 3 | High |
| ProfileScreen | 2 | High |
| CourtCard | 3 | Medium |
| AuthPanel | 2 | Medium |
| LoadingState | 2 | Low |
| SearchPlayersScreen | 2 | Low |
| **TOTAL** | **16** | - |

---

## Lucide-React Icon Mapping Reference

**Common Material → Lucide Mappings:**

| Material Symbol | Lucide Alternative | Notes |
|-----------------|-------------------|-------|
| `map` | `MapPin` | ✅ Already used |
| `explore` | `Activity` or `Compass` | - |
| `group` / `groups` | `Users` | ✅ Already used |
| `person` | `User` | ✅ Already used |
| `person_add` | `UserPlus` | - |
| `location_on` | `MapPin` or `Navigation` | - |
| `chat_bubble` | `MessageCircle` or `MessageSquare` | - |
| `search` | `Search` | ✅ Already used |
| `trending_up` | `TrendingUp` | - |
| `schedule` | `Clock` or `Calendar` | - |
| `add` | `Plus` | - |
| `login` | `LogIn` | - |
| `progress_activity` | `Loader` | ✅ Already used |
| `sports_soccer` | `Zap` | ✅ Already used (for VOY A button) |

---

## Migration Strategy

### Phase 1 (Completed) ✅
- Bottom Navigation
- Map Screen (Recenter)
- Court Detail Sheet
- VOY A JUGAR Button
- Top Bar

### Phase 2 (Recommended Next)
1. **ActivityScreen.tsx** - Trending Up, Clock icons
2. **FriendsListScreen.tsx** - User Plus, Map Pin, Message icons
3. **ProfileScreen.tsx** - Map Pin, Users icons

### Phase 3 (Optional)
- AuthPanel.tsx - Requires icon mapping pattern
- SearchPlayersScreen.tsx - Simple replacements
- LoadingState.tsx - Generic loading states
- CourtCard.tsx - Card component icons

---

## How to Execute Phase 2

Each component follows the same pattern:

1. Add lucide-react imports at top
2. Find all `material-symbols-outlined` spans
3. Replace with corresponding lucide-react component
4. Adjust sizing (typically `size={20}` or `size={24}`)
5. Test component rendering
6. Run `npm run build` to verify

**Example:**

```tsx
// Before
import { FriendsListScreen } from "@/components/friends/FriendsListScreen";

// After (in the component)
import { UserPlus, MapPin, MessageCircle } from "lucide-react";

// Replace:
<span className="material-symbols-outlined">person_add</span>
// With:
<UserPlus size={20} />
```

---

## Technical Notes

- All lucide-react icons are automatically tree-shaken (unused imports removed)
- No additional bundle bloat if icons aren't used
- All replacements maintain backward compatibility
- No database or API changes needed
- No breaking changes to existing interfaces

---

## Estimated Time to Complete

- **Phase 2:** 30-45 minutes (3 components)
- **Phase 3:** 20-30 minutes (4 components)
- **Total Remaining:** ~60-75 minutes for full migration

---

## Files to Reference

- Completed: `UI_IMPROVEMENTS.md` - Details of Phase 1 changes
- Constants: `utils/constants.ts` - Navigation labels and icons
- Icon Pattern: `components/shell/BottomNav.tsx` - Reference implementation

---

## Questions?

Refer to lucide-react documentation: https://lucide.dev/
Or check the completed components for implementation patterns.
