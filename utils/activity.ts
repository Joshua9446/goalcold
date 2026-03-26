export type ActivityLevel =
  | "empty"
  | "quiet"
  | "active"
  | "full"
  | "very_full"
  | "extremely_crowded";

export function activityLevel(players: number): ActivityLevel {
  if (players <= 0) return "empty";
  if (players <= 2) return "quiet";
  if (players <= 6) return "active";
  if (players <= 10) return "full";
  if (players <= 16) return "very_full";
  return "extremely_crowded";
}

export function activityLabel(level: ActivityLevel) {
  switch (level) {
    case "empty":
      return "Vacía";
    case "quiet":
      return "Tranquila";
    case "active":
      return "Activa";
    case "full":
      return "Llena";
    case "very_full":
      return "Muy llena";
    case "extremely_crowded":
      return "Saturada";
  }
}

export function activityColor(level: ActivityLevel) {
  switch (level) {
    case "empty":
      return "#484847";
    case "quiet":
      return "#8eff71";
    case "active":
      return "#8eff71";
    case "full":
      return "#ff9800";
    case "very_full":
      return "#ff9800";
    case "extremely_crowded":
      return "#ff7351";
  }
}

