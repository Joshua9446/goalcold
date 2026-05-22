"use client";

import { createContext, useContext } from "react";
import { useMapFilters } from "@/hooks/useMapFilters";

type MapFiltersValue = ReturnType<typeof useMapFilters>;

const MapFiltersContext = createContext<MapFiltersValue | null>(null);

export function MapFiltersProvider({ children }: { children: React.ReactNode }) {
  const value = useMapFilters();
  return (
    <MapFiltersContext.Provider value={value}>
      {children}
    </MapFiltersContext.Provider>
  );
}

export function useMapFiltersContext(): MapFiltersValue {
  const ctx = useContext(MapFiltersContext);
  if (!ctx) {
    throw new Error("useMapFiltersContext must be used within MapFiltersProvider");
  }
  return ctx;
}
