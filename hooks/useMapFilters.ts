import { useState, useCallback, useMemo } from "react";
import type { Court } from "@/types/court";
import type { CourtStats } from "@/types/stats";
import type { ActivityLevel } from "@/utils/activity/level";
import { activityLevel } from "@/utils/activity/level";
import { haversineKm } from "@/utils/geo";

export interface MapFiltersState {
  districts: string[];
  ageMin: number;
  ageMax: number;
  activityLevels: ActivityLevel[];
  maxDistance: number | null; // null = sin límite
}

const DEFAULT_FILTERS: MapFiltersState = {
  districts: [],
  ageMin: 14,
  ageMax: 50,
  activityLevels: [],
  maxDistance: null,
};

export function useMapFilters() {
  const [filters, setFilters] = useState<MapFiltersState>(DEFAULT_FILTERS);
  const [isOpen, setIsOpen] = useState(false);

  // Actualizar filtro de distritos
  const setDistricts = useCallback((districts: string[]) => {
    setFilters((prev) => ({ ...prev, districts }));
  }, []);

  // Actualizar rango de edad
  const setAgeRange = useCallback((min: number, max: number) => {
    setFilters((prev) => ({ ...prev, ageMin: min, ageMax: max }));
  }, []);

  // Actualizar niveles de actividad
  const setActivityLevels = useCallback((levels: ActivityLevel[]) => {
    setFilters((prev) => ({ ...prev, activityLevels: levels }));
  }, []);

  // Actualizar distancia máxima
  const setMaxDistance = useCallback((distance: number | null) => {
    setFilters((prev) => ({ ...prev, maxDistance: distance }));
  }, []);

  // Resetear todos los filtros
  const reset = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  // Filtrar courts basado en los filtros actuales
  const filterCourts = useCallback(
    (courts: Court[], statsByCourt: Record<string, CourtStats>, userPos: [number, number] | null) => {
      return courts.filter((court) => {
        const stats = statsByCourt[court.id];

        // Filtro de distancia
        if (filters.maxDistance && userPos) {
          const distance = haversineKm(
            { lat: userPos[0], lng: userPos[1] },
            { lat: court.latitude, lng: court.longitude }
          );
          if (distance > filters.maxDistance) return false;
        }

        // Filtro de distritos
        if (filters.districts.length > 0) {
          if (!court.district || !filters.districts.includes(court.district)) return false;
        }

        // Filtro de edad (solo si hay stats disponibles)
        if (stats?.avg_age) {
          if (stats.avg_age < filters.ageMin || stats.avg_age > filters.ageMax) return false;
        }

        // Filtro de nivel de actividad (solo si hay stats disponibles)
        if (filters.activityLevels.length > 0 && stats) {
          const level = activityLevel(stats.players_going);
          if (!filters.activityLevels.includes(level)) return false;
        }

        return true;
      });
    },
    [filters]
  );

  // Contar cuántos filtros están activos
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.districts.length > 0) count++;
    if (filters.ageMin !== DEFAULT_FILTERS.ageMin || filters.ageMax !== DEFAULT_FILTERS.ageMax) count++;
    if (filters.activityLevels.length > 0) count++;
    if (filters.maxDistance !== null) count++;
    return count;
  }, [filters]);

  return {
    filters,
    isOpen,
    setIsOpen,
    setDistricts,
    setAgeRange,
    setActivityLevels,
    setMaxDistance,
    reset,
    filterCourts,
    activeFilterCount,
  };
}
