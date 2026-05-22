"use client";

/**
 * MapFiltersPanel — modern, glassy filters drawer.
 * Filters: district, age range, activity level, distance.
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

const ACTIVITY_LEVELS: Array<{
  id: ActivityLevel;
  label: string;
  dot: string;
  range: string;
}> = [
  { id: "empty", label: "Vacía", dot: "#6B7280", range: "0" },
  { id: "calm", label: "Tranquila", dot: "#B7F34D", range: "1-2" },
  { id: "warming_up", label: "Calentando", dot: "#FFD60A", range: "3-5" },
  { id: "match_forming", label: "Partido", dot: "#FF7A00", range: "6-9" },
  { id: "very_active", label: "Muy activa", dot: "#FF4500", range: "10-14" },
  { id: "crowded", label: "Cancha llena", dot: "#FF3B30", range: "15+" },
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
  const [districtSearch, setDistrictSearch] = useState("");
  const [showAllDistricts, setShowAllDistricts] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0, width: 0 });

  useEffect(() => {
    if (inputRef.current && districtSearch) {
      const rect = inputRef.current.getBoundingClientRect();
      setDropdownPos({
        top: rect.bottom + 4,
        left: rect.left,
        width: rect.width,
      });
    }
  }, [districtSearch]);

  const toggleDistrict = (district: string) => {
    const next = filters.districts.includes(district)
      ? filters.districts.filter((d) => d !== district)
      : [...filters.districts, district];
    onSetDistricts(next);
  };

  const toggleActivity = (level: ActivityLevel) => {
    const next = filters.activityLevels.includes(level)
      ? filters.activityLevels.filter((l) => l !== level)
      : [...filters.activityLevels, level];
    onSetActivityLevels(next);
  };

  if (!isOpen) return null;

  return (
    <>
      <button
        aria-label="Cerrar filtros"
        onClick={onClose}
        className="fixed inset-0 z-[440] bg-black/40 backdrop-blur-[2px]"
      />

      <div className="fixed top-2 left-2 right-2 z-[450] max-h-[88vh] overflow-hidden rounded-3xl glass-panel-strong sheet-enter">
        {/* Header */}
        <div className="sticky top-0 z-10 px-5 py-4 flex items-center justify-between bg-[rgba(20,23,27,0.85)] backdrop-blur-md border-b border-white/[0.06]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[#22c55e]/15 flex items-center justify-center">
              <Sliders size={15} className="text-[#22c55e]" strokeWidth={2.2} />
            </div>
            <div>
              <div className="text-[15px] font-semibold text-white leading-tight">
                Filtros
              </div>
              {activeFilterCount > 0 && (
                <div className="text-[11px] text-[#22c55e] font-medium">
                  {activeFilterCount} activo{activeFilterCount > 1 ? "s" : ""}
                </div>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors active:scale-95"
          >
            <X size={17} className="text-white/80" strokeWidth={2.2} />
          </button>
        </div>

        <div className="overflow-y-auto max-h-[calc(88vh-64px)] px-5 py-5 space-y-6 pb-32">
          {/* Distritos */}
          <Section
            title="Distritos"
            count={filters.districts.length}
            onClear={
              filters.districts.length > 0 ? () => onSetDistricts([]) : undefined
            }
          >
            <input
              ref={inputRef}
              type="text"
              placeholder="Buscar distrito…"
              value={districtSearch}
              onChange={(e) => setDistrictSearch(e.target.value)}
              className="w-full px-4 py-2.5 bg-white/5 border border-white/[0.06] text-white placeholder:text-white/40 text-[13px] rounded-xl focus:outline-none focus:border-[#22c55e]/60 transition-colors"
            />

            {districtSearch && (
              <div
                className="fixed z-[9999] glass-panel-strong rounded-xl max-h-48 overflow-y-auto"
                style={{
                  top: `${dropdownPos.top}px`,
                  left: `${dropdownPos.left}px`,
                  width: `${dropdownPos.width}px`,
                }}
              >
                {availableDistricts
                  .filter((d) =>
                    d.toLowerCase().includes(districtSearch.toLowerCase())
                  )
                  .slice(0, 8)
                  .map((district) => {
                    const active = filters.districts.includes(district);
                    return (
                      <button
                        key={district}
                        onClick={() => {
                          toggleDistrict(district);
                          setDistrictSearch("");
                        }}
                        className={`w-full px-4 py-2.5 text-[13px] text-left hover:bg-white/5 transition-colors border-b border-white/[0.04] last:border-b-0 ${
                          active ? "text-[#22c55e] font-semibold" : "text-white/85"
                        }`}
                      >
                        {district}
                      </button>
                    );
                  })}
              </div>
            )}

            {/* Selected chips */}
            {filters.districts.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {filters.districts.map((d) => (
                  <button
                    key={d}
                    onClick={() => toggleDistrict(d)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#22c55e]/15 text-[#22c55e] text-[11.5px] font-semibold hover:bg-[#22c55e]/25 transition-colors"
                  >
                    {d}
                    <X size={11} strokeWidth={2.5} />
                  </button>
                ))}
              </div>
            )}

            <button
              onClick={() => setShowAllDistricts((s) => !s)}
              className="mt-1 inline-flex items-center gap-1 px-1 py-1 text-[11px] font-medium text-white/50 hover:text-white/80 transition-colors"
            >
              {showAllDistricts ? "Ocultar lista" : "Ver todos los distritos"}
              <span
                aria-hidden
                className={`text-[10px] leading-none transition-transform ${
                  showAllDistricts ? "rotate-180" : ""
                }`}
              >
                ▾
              </span>
            </button>

            {showAllDistricts && (
              <div className="grid grid-cols-2 gap-1.5 mt-1">
                {availableDistricts.map((district) => {
                  const active = filters.districts.includes(district);
                  return (
                    <button
                      key={district}
                      onClick={() => toggleDistrict(district)}
                      className={`px-3 py-2 text-[12px] font-semibold rounded-xl transition-all active:scale-95 ${
                        active
                          ? "bg-[#22c55e] text-[#03110a] shadow-[0_4px_14px_-4px_rgba(34,197,94,0.5)]"
                          : "bg-white/5 text-white/85 hover:bg-white/10"
                      }`}
                    >
                      {district}
                    </button>
                  );
                })}
              </div>
            )}
          </Section>

          {/* Edad */}
          <Section
            title="Edad"
            subtitle={`${filters.ageMin} – ${filters.ageMax} años`}
            onClear={
              filters.ageMin !== 14 || filters.ageMax !== 50
                ? () => onSetAgeRange(14, 50)
                : undefined
            }
          >
            <div className="grid grid-cols-2 gap-2">
              <NumberField
                label="Desde"
                value={filters.ageMin}
                min={14}
                max={50}
                onChange={(v) => {
                  if (v <= filters.ageMax) onSetAgeRange(v, filters.ageMax);
                }}
              />
              <NumberField
                label="Hasta"
                value={filters.ageMax}
                min={14}
                max={50}
                onChange={(v) => {
                  if (v >= filters.ageMin) onSetAgeRange(filters.ageMin, v);
                }}
              />
            </div>
          </Section>

          {/* Actividad */}
          <Section
            title="Actividad"
            count={filters.activityLevels.length}
            onClear={
              filters.activityLevels.length > 0
                ? () => onSetActivityLevels([])
                : undefined
            }
          >
            <div className="grid grid-cols-2 gap-1.5">
              {ACTIVITY_LEVELS.map((level) => {
                const active = filters.activityLevels.includes(level.id);
                return (
                  <button
                    key={level.id}
                    onClick={() => toggleActivity(level.id)}
                    className={`px-3 py-2.5 rounded-xl transition-all active:scale-95 flex items-center gap-2 ${
                      active
                        ? "bg-white/10 ring-1 ring-[#22c55e]/60"
                        : "bg-white/5 hover:bg-white/8"
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ background: level.dot }}
                    />
                    <div className="flex-1 text-left min-w-0">
                      <div className="text-[12.5px] font-semibold text-white truncate">
                        {level.label}
                      </div>
                      <div className="text-[10.5px] text-white/50">
                        {level.range} jug.
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </Section>

          {/* Distancia */}
          <Section
            title="Distancia máx."
            subtitle={filters.maxDistance ? `${filters.maxDistance} km` : "Sin límite"}
            onClear={
              filters.maxDistance !== null
                ? () => onSetMaxDistance(null)
                : undefined
            }
          >
            <DistanceSlider
              value={filters.maxDistance}
              onChange={onSetMaxDistance}
            />
          </Section>
        </div>

        {/* Sticky footer */}
        <div className="absolute bottom-0 left-0 right-0 px-5 py-4 bg-gradient-to-t from-[#14171b] via-[#14171b]/95 to-transparent flex gap-2">
          <button
            onClick={onReset}
            className="flex-1 px-4 py-3 rounded-2xl bg-white/5 hover:bg-white/10 text-white/85 font-semibold text-[13px] transition-all active:scale-[0.98]"
          >
            Restablecer
          </button>
          <button
            onClick={onClose}
            className="flex-[2] px-4 py-3 rounded-2xl font-semibold text-[14px] text-[#03110a] border border-white/[0.18] transition-all active:scale-[0.98] hover:brightness-110"
            style={{
              background:
                "linear-gradient(135deg, #b6ff9d 0%, #8eff71 45%, #49b732 100%)",
            }}
          >
            Aplicar
          </button>
        </div>
      </div>
    </>
  );
}

function Section({
  title,
  subtitle,
  count,
  onClear,
  children,
}: {
  title: string;
  subtitle?: string;
  count?: number;
  onClear?: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-baseline gap-2">
          <h4 className="text-[13px] font-semibold text-white">{title}</h4>
          {(subtitle || (count !== undefined && count > 0)) && (
            <span className="text-[11.5px] text-[#22c55e] font-medium">
              {subtitle ?? `${count}`}
            </span>
          )}
        </div>
        {onClear && (
          <button
            onClick={onClear}
            className="text-[11px] text-white/50 hover:text-white transition-colors"
          >
            Limpiar
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

const DISTANCE_MIN = 1;
const DISTANCE_MAX = 50;

function DistanceSlider({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (v: number | null) => void;
}) {
  const isUnlimited = value === null;
  const sliderValue = value ?? DISTANCE_MAX;
  const pct = ((sliderValue - DISTANCE_MIN) / (DISTANCE_MAX - DISTANCE_MIN)) * 100;
  const fillPct = isUnlimited ? 0 : pct;

  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between">
        <span className="font-headline text-[20px] font-bold text-white tabular-nums leading-none">
          {isUnlimited ? "∞" : `${sliderValue}`}
          {!isUnlimited && (
            <span className="ml-1 text-[11px] font-medium text-white/50 uppercase tracking-wide">
              km
            </span>
          )}
        </span>
        <button
          onClick={() => onChange(isUnlimited ? DISTANCE_MAX : null)}
          className={`text-[10.5px] uppercase tracking-[0.18em] font-semibold px-2.5 py-1 rounded-full transition-colors ${
            isUnlimited
              ? "bg-[#22c55e]/15 text-[#22c55e]"
              : "bg-white/5 text-white/55 hover:text-white/85 hover:bg-white/10"
          }`}
        >
          Sin límite
        </button>
      </div>

      <div className="relative">
        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-1.5 bg-white/[0.08] rounded-full pointer-events-none" />
        <div
          className="absolute left-0 top-1/2 -translate-y-1/2 h-1.5 rounded-full pointer-events-none transition-all"
          style={{
            width: `${fillPct}%`,
            background: isUnlimited
              ? "transparent"
              : "linear-gradient(90deg, #8eff71 0%, #22c55e 100%)",
            boxShadow: isUnlimited
              ? "none"
              : "0 0 12px -2px rgba(142,255,113,0.55)",
          }}
        />
        <input
          type="range"
          min={DISTANCE_MIN}
          max={DISTANCE_MAX}
          step={1}
          value={sliderValue}
          onChange={(e) => onChange(parseInt(e.target.value, 10))}
          className="distance-range relative w-full h-6 appearance-none bg-transparent cursor-pointer"
          style={{ accentColor: "#22c55e" }}
        />
      </div>

      <div className="flex justify-between text-[10px] text-white/35 font-medium">
        <span>{DISTANCE_MIN} km</span>
        <span>{DISTANCE_MAX} km</span>
      </div>

      <style>{`
        .distance-range::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: #8eff71;
          border: 2px solid #0e0e0e;
          box-shadow: 0 0 0 1px rgba(142,255,113,0.6), 0 2px 8px rgba(142,255,113,0.45);
          cursor: pointer;
          margin-top: 0;
        }
        .distance-range::-moz-range-thumb {
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: #8eff71;
          border: 2px solid #0e0e0e;
          box-shadow: 0 0 0 1px rgba(142,255,113,0.6), 0 2px 8px rgba(142,255,113,0.45);
          cursor: pointer;
        }
        .distance-range::-webkit-slider-runnable-track {
          height: 6px;
          background: transparent;
        }
        .distance-range::-moz-range-track {
          height: 6px;
          background: transparent;
        }
      `}</style>
    </div>
  );
}

function NumberField({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  const [draft, setDraft] = useState<string>(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const commit = () => {
    if (draft === "") {
      setDraft(String(min));
      onChange(min);
      return;
    }
    const val = parseInt(draft, 10);
    if (Number.isNaN(val)) {
      setDraft(String(value));
      return;
    }
    const clamped = Math.min(Math.max(val, min), max);
    setDraft(String(clamped));
    if (clamped !== value) onChange(clamped);
  };

  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[10.5px] uppercase tracking-wide text-white/50 font-medium">
        {label}
      </span>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            commit();
            (e.target as HTMLInputElement).blur();
          }
        }}
        className="w-full px-3 py-2.5 bg-white/5 border border-white/[0.06] text-white text-[14px] font-semibold rounded-xl focus:outline-none focus:border-[#22c55e]/60 transition-colors"
      />
    </label>
  );
}
