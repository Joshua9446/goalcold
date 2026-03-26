```markdown
# Design System Documentation: The Stadium Undercurrent

## 1. Overview & Creative North Star
This design system is built on the tension between raw urban grit and the high-octane precision of professional sports broadcasting. We call this creative direction **"The Stadium Undercurrent."** It rejects the "safe" layouts of modern SaaS in favor of an editorial, high-impact aesthetic inspired by Madrid’s street football culture—where the pitch is concrete, the lights are blinding, and the energy is relentless.

To achieve this, we lean into **Intentional Asymmetry** and **Rigid Brutalism**. By utilizing a 0px corner radius across the entire system, we create a sense of structural honesty. We move away from generic "card-and-shadow" layouts, instead using tonal shifts and "Stadium Lighting" (high-energy neon accents) to guide the user's eye.

---

## 2. Colors & Surface Logic
The palette is dominated by `background` (#0e0e0e), a deep charcoal that provides a high-contrast stage for our "Pitch Green" and "Warm-Up Orange."

### The "No-Line" Rule
Standard 1px borders are strictly prohibited for sectioning or containment. Boundaries must be defined through **Tonal Transitions**. To separate content, shift the background color:
*   Place a `surface_container_low` section against the `surface` background.
*   Use `surface_container_highest` for interactive card elements to create a "lift" without physical lines.

### Surface Hierarchy & Nesting
Treat the UI as a series of stacked slabs. Importance is dictated by the "closeness" to the light source:
1.  **Level 0 (Base):** `surface` (#0e0e0e) - The foundation.
2.  **Level 1 (Sub-sections):** `surface_container_low` (#131313).
3.  **Level 2 (Interactive Elements):** `surface_container_high` (#201f1f).
4.  **Level 3 (Floating Overlays):** Semi-transparent `surface_variant` with a 20px backdrop blur.

### Signature Textures: The "Broadcast Glow"
To provide professional polish, use a subtle linear gradient on primary CTAs:
*   **From:** `primary` (#8eff71) 
*   **To:** `primary_container` (#49b732) at a 135-degree angle.
This prevents the neon from feeling "flat" and mimics the luminous quality of stadium LEDs.

---

## 3. Typography
Typography is our primary tool for hierarchy. We use three distinct voices to represent the "Broadcast," the "Infrastructure," and the "Technical."

*   **Display & Headlines (Space Grotesk):** This is our "Athletic Sans." It should be used for scores, player names, and high-impact editorial moments. Use the `display-lg` scale to break the grid—don't be afraid to let a headline bleed off-center.
*   **Body & Titles (Inter):** The workhorse. It provides legibility amidst the high-contrast environment. Use `body-md` for general content.
*   **Technical Labels (Lexend):** Used for coordinates, timestamps, and performance metrics. Lexend’s geometric clarity provides a "telestrator" feel, appearing as if the data is being rendered live over a broadcast.

---

## 4. Elevation & Depth
In this system, depth is a product of light and layering, never "drop shadows" in the traditional sense.

### The Layering Principle
Achieve elevation by "stacking" container tiers. A `surface_container_lowest` card placed on a `surface_container_low` background creates a "recessed" effect, suggesting the element is carved into the interface.

### Ambient Shadows & Neon Underglow
When a floating effect is mandatory (e.g., a high-priority FAB), use an **Ambient Underglow** instead of a black shadow:
*   **Shadow Color:** `primary` (#8eff71) at 12% opacity.
*   **Blur:** 40px.
*   **Spread:** -5px.
This creates the illusion that the neon element is illuminating the "concrete" surface below it.

### Glassmorphism & Depth
For bottom sheets and mobile overlays, use glassmorphism. This maintains the "Madrid at night" vibe, allowing the high-energy colors of the background to bleed through the UI:
*   **Fill:** `surface_container` at 70% opacity.
*   **Effect:** Backdrop Blur (20px).
*   **Border:** Use the **"Ghost Border"** fallback—`outline_variant` (#484847) at 20% opacity.

---

## 5. Components

### Buttons
*   **Primary:** Solid `primary` (#8eff71) block. 0px radius. Text in `on_primary`. 
*   **Secondary:** Solid `secondary` (#ff9800) block. Use for urgent status changes (e.g., "Live Now").
*   **Tertiary:** No background. Text in `primary`. Use for "Back" or "Cancel" actions.
*   **Sizing:** Large padding (`spacing-4` horizontally) to emphasize the brutalist, heavy-set nature of the brand.

### Cards & Lists
*   **The No-Divider Rule:** Never use a line to separate list items. Use `spacing-3` or `spacing-4` gaps, or alternate background shades between `surface_container_low` and `surface_container_high`.
*   **Asymmetry:** In cards, align titles to the left but place technical data (`label-sm` in Lexend) in the bottom-right corner to create diagonal tension.

### Input Fields
*   **Base:** `surface_container_highest` background.
*   **Active State:** No border change; instead, shift the background to `primary` with 10% opacity and change the label color to `primary`.
*   **Error State:** Use `error` (#ff7351) text and a `surface_container` background.

### Tactical Chips
*   Used for player positions or match status. 
*   Style: `surface_variant` background, 0px radius, `label-md` typography.

---

## 6. Do’s and Don’ts

### Do:
*   **Do** lean into the 0px radius. If it feels "sharp," you're doing it right.
*   **Do** use extreme typography scales. A `display-lg` headline next to a `label-sm` creates an editorial, high-end feel.
*   **Do** use `secondary` (Warm-Up Orange) sparingly—only for moments of genuine urgency or active "Live" states.

### Don't:
*   **Don't** use any rounded corners. Even a 2px radius breaks the "Stadium Undercurrent" aesthetic.
*   **Don't** use standard grey shadows. They muddy the deep `Urban Charcoal` background.
*   **Don't** center-align everything. Brutalism thrives on the tension of off-balance compositions. Align content to the edges of your grid containers.
*   **Don't** use dividers. If two elements feel too close, increase the `spacing` scale rather than adding a line. 

---
*Director's Note: Remember, this is about the grit of the street meets the precision of the pro league. Keep it sharp, keep it loud, and keep it dark.*```