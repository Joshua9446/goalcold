export type ActivityLevel =
  | "empty"
  | "tranquilo"
  | "calentando"
  | "formando"
  | "llena";

/**
 * Get activity level based on player count
 * 0 → empty (gray)
 * 1-5 → tranquilo (green)
 * 6-10 → calentando (yellow)
 * 11-15 → formando/partido (orange)
 * 16+ → llena/cancha llena (red)
 */
export function activityLevel(players: number): ActivityLevel {
  if (players === 0) return "empty";
  if (players <= 5) return "tranquilo";
  if (players <= 10) return "calentando";
  if (players <= 15) return "formando";
  return "llena";
}

export function activityLabel(level: ActivityLevel): string {
  switch (level) {
    case "empty":
      return "Vacía";
    case "tranquilo":
      return "Tranquilo";
    case "calentando":
      return "Calentando";
    case "formando":
      return "Partido formándose";
    case "llena":
      return "Cancha llena";
  }
}

export function activityIcon(level: ActivityLevel): string {
  switch (level) {
    case "empty":
      return "○";  // empty circle
    case "tranquilo":
      return "●";  // filled circle
    case "calentando":
      return "●";  // filled circle
    case "formando":
      return "🔥"; // fire
    case "llena":
      return "🔥🔥"; // double fire
  }
}

export function activityColor(level: ActivityLevel): string {
  switch (level) {
    case "empty":
      return "#666666";
    case "tranquilo":
      return "#8eff71";
    case "calentando":
      return "#ffeb3b";
    case "formando":
      return "#ff9800";
    case "llena":
      return "#ff0000";
  }
}

export function activityBgGradient(level: ActivityLevel): string {
  switch (level) {
    case "empty":
      return "from-[#666666] to-[#555555]";
    case "tranquilo":
      return "from-[#8eff71] to-[#6dd55d]";
    case "calentando":
      return "from-[#ffeb3b] to-[#fdd835]";
    case "formando":
      return "from-[#ff9800] to-[#f57c00]";
    case "llena":
      return "from-[#ff0000] to-[#dd0000]";
  }
}
