"use client";

/**
 * MapFiltersPanel - Panel de filtros del mapa
 * 
 * Permite filtrar courts por:
 * - Distrito
 * - Rango de edad
 * - Nivel de actividad
 * - Distancia
 */

import { X, Sliders } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import type { MapFiltersState } from "@/hooks/useMapFilters";
import type { ActivityLevel } from "@/utils/activity/level";

interface MapFiltersPanelProps {
  filters: MapFiltersState;
  isOpen: boolean;
  onClose: () => void;
  onSetDistricts: (districts: string[]) => void;
  onSetAgeRange: (min: number, max: number) => void;
  onSetActivityLevels: (levels: ActivityLevel[]) => void;
  onSetMaxDistance: (distance: number | null) => void;
  onReset: () => void;
  availableDistricts: string[];
  activeFilterCount: number;
}

// Mapa de nombres de distritos
const DISTRICT_NAMES: Record<string, string> = {
  "Centro": "📍 Centro",
  "Chamberí": "🏘️ Chamberí",
  "Vallecas": "🔴 Vallecas",
  "Malasaña": "🎨 Malasaña",
  "Salamanca": "💎 Salamanca",
  "Retiro": "🌳 Retiro",
  "Moncloa": "🏫 Moncloa",
  "Hortaleza": "🌻 Hortaleza",
  "Carabanchel": "🏗️ Carabanchel",
  "Usera": "🌽 Usera",
};

// Niveles de actividad
const ACTIVITY_LEVELS: Array<{ id: ActivityLevel; label: string; color: string; range: string }> = [
  { id: "empty", label: "Vacía", color: "bg-gray-600", range: "(0)" },
  { id: "tranquilo", label: "Tranquila", color: "bg-green-600", range: "(1-5)" },
  { id: "calentando", label: "Activa", color: "bg-yellow-500", range: "(6-10)" },
  { id: "formando", label: "Llena", color: "bg-orange-500", range: "(11-15)" },
  { id: "llena", label: "Muy Llena", color: "bg-red-500", range: "(16+)" },
];

export function MapFiltersPanel({
  filters,
  isOpen,
  onClose,
  onSetDistricts,
  onSetAgeRange,
  onSetActivityLevels,
  onSetMaxDistance,
  onReset,
  availableDistricts,
  activeFilterCount,
}: MapFiltersPanelProps) {
  const [localDistrictSearch, setLocalDistrictSearch] = useState("");
  const [showDistrictsGrid, setShowDistrictsGrid] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0, width: 0 });

  // Calcular posición del dropdown cuando el input cambia
  useEffect(() => {
    if (inputRef.current && localDistrictSearch) {
      const rect = inputRef.current.getBoundingClientRect();
      setDropdownPos({
        top: rect.bottom + 4, // 4px de margen debajo del input
        left: rect.left,
        width: rect.width,
      });
    }
  }, [localDistrictSearch]);

  const handleDistrictToggle = (district: string) => {
    const newDistricts = filters.districts.includes(district)
      ? filters.districts.filter((d) => d !== district)
      : [...filters.districts, district];
    onSetDistricts(newDistricts);
  };

  const handleActivityToggle = (level: ActivityLevel) => {
    const newLevels = filters.activityLevels.includes(level)
      ? filters.activityLevels.filter((l) => l !== level)
      : [...filters.activityLevels, level];
    onSetActivityLevels(newLevels);
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-x-0 top-0 z-[450] bg-surface-container-high/98 backdrop-blur-md border-b-2 border-primary max-h-[80vh] overflow-y-auto">
      {/* Header */}
      <div className="sticky top-0 bg-surface-container-high/98 border-b border-outline-variant/20 flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-3">
          <Sliders size={20} className="text-primary" />
          <h3 className="font-headline text-lg font-black uppercase text-primary">Filtros</h3>
        </div>
        <button
          onClick={onClose}
          className="p-2 hover:bg-primary/10 transition-colors active:scale-95"
        >
          <X size={20} className="text-primary" />
        </button>
      </div>

      <div className="p-6 space-y-6">
        {/* Distritos */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-label text-xs uppercase tracking-widest text-primary font-bold">
              Distritos ({filters.districts.length})
            </h4>
            {filters.districts.length > 0 && (
              <button
                onClick={() => onSetDistricts([])}
                className="text-[10px] text-on-surface-variant hover:text-primary transition-colors"
              >
                Limpiar
              </button>
            )}
          </div>

          {/* Search */}
          <div className="relative w-full">
            <input
              ref={inputRef}
              type="text"
              placeholder="Buscar distrito (ej: M, Malasaña...)..."
              value={localDistrictSearch}
              onChange={(e) => setLocalDistrictSearch(e.target.value)}
              className="w-full px-3 py-2 bg-surface-container border border-outline-variant/30 text-on-surface placeholder:text-on-surface-variant/50 font-label text-sm focus:outline-none focus:border-primary"
            />

            {/* Autocomplete Suggestions - Fixed para escapar del overflow */}
            {localDistrictSearch && (
              <div className="fixed z-[9999] bg-surface-container border-2 border-primary max-h-40 overflow-y-auto rounded-sm shadow-xl" 
                style={{ 
                  top: `${dropdownPos.top}px`,
                  left: `${dropdownPos.left}px`,
                  width: `${dropdownPos.width}px`
                }}>
                {availableDistricts
                  .filter((d) => {
                    const searchTerm = localDistrictSearch.toLowerCase();
                    const districtName = DISTRICT_NAMES[d] || d;
                    const rawName = d.toLowerCase();
                    const niceName = districtName.toLowerCase();
                    
                    // Buscar tanto en el nombre bonito como en el nombre crudo
                    return niceName.includes(searchTerm) || rawName.includes(searchTerm);
                  })
                  .slice(0, 6)
                  .map((district) => (
                    <button
                      key={district}
                      onClick={() => {
                        onSetDistricts(
                          filters.districts.includes(district)
                            ? filters.districts.filter((d) => d !== district)
                            : [...filters.districts, district]
                        );
                        setLocalDistrictSearch("");
                      }}
                      className={`w-full px-3 py-2 text-sm text-left font-label hover:bg-primary/20 transition-colors border-b border-outline-variant/20 last:border-b-0 ${
                        filters.districts.includes(district)
                          ? "text-primary font-bold bg-primary/10"
                          : "text-on-surface"
                      }`}
                    >
                      {DISTRICT_NAMES[district] || district}
                    </button>
                  ))}
              </div>
            )}
          </div>

          {/* Ver Distritos Button */}
          <button
            onClick={() => setShowDistrictsGrid(!showDistrictsGrid)}
            className="w-full px-4 py-3 bg-surface-container-low border-2 border-primary/50 text-primary font-label font-bold uppercase text-sm hover:bg-primary/10 transition-all active:scale-95"
          >
            {filters.districts.length > 0 
              ? `${filters.districts.length} Distrito${filters.districts.length > 1 ? 's' : ''} Seleccionado${filters.districts.length > 1 ? 's' : ''}`
              : "Ver Distritos"
            }
          </button>

          {/* Grid de distritos expandible */}
          {showDistrictsGrid && (
            <div className="grid grid-cols-2 gap-2">
              {availableDistricts
                .map((district) => (
                  <button
                    key={district}
                    onClick={() => {
                      handleDistrictToggle(district);
                      // Collapsar después de seleccionar
                      setShowDistrictsGrid(false);
                    }}
                    className={`px-3 py-2 text-sm font-label font-bold uppercase text-[11px] transition-all border-2 ${
                      filters.districts.includes(district)
                        ? "bg-primary text-on-primary border-primary"
                        : "bg-surface-container-low border-outline-variant/30 text-on-surface hover:border-primary"
                    }`}
                  >
                    {DISTRICT_NAMES[district] || district}
                  </button>
                ))}
            </div>
          )}
        </div>

        {/* Rango de Edad */}
        <div className="space-y-3 border-t border-outline-variant/20 pt-6">
          <div className="flex items-center justify-between">
            <h4 className="font-label text-xs uppercase tracking-widest text-primary font-bold">
              Edad: {filters.ageMin} - {filters.ageMax} años
            </h4>
            {(filters.ageMin !== 14 || filters.ageMax !== 50) && (
              <button
                onClick={() => onSetAgeRange(14, 50)}
                className="text-[10px] text-on-surface-variant hover:text-primary transition-colors"
              >
                Resetear
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {/* Edad Mínima */}
            <div className="space-y-1">
              <label className="text-[10px] text-on-surface-variant font-label uppercase">Desde</label>
              <input
                type="number"
                min="14"
                max="50"
                value={filters.ageMin}
                onChange={(e) => {
                  const val = parseInt(e.target.value);
                  if (val <= filters.ageMax) onSetAgeRange(val, filters.ageMax);
                }}
                className="w-full px-3 py-2 bg-surface-container border border-outline-variant/30 text-on-surface font-label text-sm focus:outline-none focus:border-primary rounded"
              />
            </div>

            {/* Edad Máxima */}
            <div className="space-y-1">
              <label className="text-[10px] text-on-surface-variant font-label uppercase">Hasta</label>
              <input
                type="number"
                min="14"
                max="50"
                value={filters.ageMax}
                onChange={(e) => {
                  const val = parseInt(e.target.value);
                  if (val >= filters.ageMin) onSetAgeRange(filters.ageMin, val);
                }}
                className="w-full px-3 py-2 bg-surface-container border border-outline-variant/30 text-on-surface font-label text-sm focus:outline-none focus:border-primary rounded"
              />
            </div>
          </div>
        </div>

        {/* Nivel Actividad */}
        <div className="space-y-3 border-t border-outline-variant/20 pt-6">
          <div className="flex items-center justify-between">
            <h4 className="font-label text-xs uppercase tracking-widest text-primary font-bold">
              Actividad ({filters.activityLevels.length})
            </h4>
            {filters.activityLevels.length > 0 && (
              <button
                onClick={() => onSetActivityLevels([])}
                className="text-[10px] text-on-surface-variant hover:text-primary transition-colors"
              >
                Limpiar
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {ACTIVITY_LEVELS.map((level) => (
              <button
                key={level.id}
                onClick={() => handleActivityToggle(level.id)}
                className={`px-3 py-2 text-sm font-label font-bold uppercase text-[11px] transition-all border-2 ${
                  filters.activityLevels.includes(level.id)
                    ? `${level.color} text-white border-white`
                    : `bg-surface-container-low border-outline-variant/30 text-on-surface hover:border-${level.color.split("-")[1]}-500`
                }`}
              >
                <div className="flex flex-col items-center gap-0.5">
                  <span>{level.label}</span>
                  <span className="text-[9px] opacity-75">{level.range}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Distancia */}
        <div className="space-y-3 border-t border-outline-variant/20 pt-6">
          <div className="flex items-center justify-between">
            <h4 className="font-label text-xs uppercase tracking-widest text-primary font-bold">
              Distancia Máxima {filters.maxDistance && `(${filters.maxDistance} km)`}
            </h4>
            {filters.maxDistance !== null && (
              <button
                onClick={() => onSetMaxDistance(null)}
                className="text-[10px] text-on-surface-variant hover:text-primary transition-colors"
              >
                Sin límite
              </button>
            )}
          </div>

          <div className="space-y-2">
            <div className="grid grid-cols-5 gap-1">
              {[2, 5, 10, 20, 50].map((dist) => (
                <button
                  key={dist}
                  onClick={() => onSetMaxDistance(dist)}
                  className={`px-2 py-2 text-xs font-label font-bold uppercase transition-all border-2 ${
                    filters.maxDistance === dist
                      ? "bg-primary text-on-primary border-primary"
                      : "bg-surface-container-low border-outline-variant/30 text-on-surface hover:border-primary"
                  }`}
                >
                  {dist}km
                </button>
              ))}
            </div>
            <button
              onClick={() => onSetMaxDistance(null)}
              className={`w-full px-3 py-2 text-xs font-label font-bold uppercase transition-all border-2 ${
                filters.maxDistance === null
                  ? "bg-primary text-on-primary border-primary"
                  : "bg-surface-container-low border-outline-variant/30 text-on-surface hover:border-primary"
              }`}
            >
              Sin límite
            </button>
          </div>
        </div>

        {/* Reset All & Apply */}
        <div className="border-t border-outline-variant/20 pt-6 space-y-2">
          <button
            onClick={onReset}
            className="w-full px-4 py-3 bg-surface-container-low border-2 border-outline-variant/30 text-on-surface font-label font-bold uppercase text-sm hover:border-primary hover:text-primary transition-all active:scale-95"
          >
            Restablecer Filtros
          </button>
          <button
            onClick={onClose}
            className="w-full px-4 py-3 bg-primary text-on-primary border-2 border-primary font-label font-bold uppercase text-sm hover:brightness-110 transition-all active:scale-95 shadow-[0_0_20px_-5px_rgba(142,255,113,0.4)]"
          >
            Aplicar Filtros
          </button>
        </div>
      </div>
    </div>
  );
}
