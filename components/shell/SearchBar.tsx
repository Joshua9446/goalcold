"use client";

import { useCourts } from "@/hooks/useCourts";
import { getCourtStats } from "@/services/plans";
import type { Court } from "@/types/court";
import type { CourtStats } from "@/types/stats";
import { MapPin, Search, Users, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

export type SearchSelectDetail = {
  courtId: string;
};

export const SEARCH_SELECT_EVENT = "goalcall:search-select-court";

export type SearchOpenChangeDetail = {
  open: boolean;
};

export const SEARCH_OPEN_CHANGE_EVENT = "goalcall:search-open-change";

function normalize(value: string | null | undefined): string {
  if (!value) return "";
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

type Ranked = {
  court: Court;
  priority: number;
  displayName: string;
  matchSource: "name" | "district";
  matchIndex: number;
  matchLength: number;
};

function rankCourt(court: Court, query: string): Ranked | null {
  const q = normalize(query);
  if (!q) return null;

  const displayName = court.name?.trim()
    ? court.name
    : court.district
    ? `Pista en ${court.district}`
    : "";

  if (!displayName) return null;

  const nName = normalize(displayName);
  const nDistrict = normalize(court.district);

  if (nName.startsWith(q)) {
    return {
      court,
      priority: 0,
      displayName,
      matchSource: "name",
      matchIndex: 0,
      matchLength: q.length,
    };
  }

  const nameIdx = nName.indexOf(q);
  if (nameIdx >= 0) {
    return {
      court,
      priority: 1,
      displayName,
      matchSource: "name",
      matchIndex: nameIdx,
      matchLength: q.length,
    };
  }

  if (nDistrict.startsWith(q)) {
    return {
      court,
      priority: 2,
      displayName,
      matchSource: "district",
      matchIndex: 0,
      matchLength: q.length,
    };
  }

  const distIdx = nDistrict.indexOf(q);
  if (distIdx >= 0) {
    return {
      court,
      priority: 3,
      displayName,
      matchSource: "district",
      matchIndex: distIdx,
      matchLength: q.length,
    };
  }

  return null;
}

function HighlightedText({
  text,
  start,
  length,
}: {
  text: string;
  start: number;
  length: number;
}) {
  if (start < 0 || length <= 0 || start >= text.length) {
    return <span>{text}</span>;
  }
  const before = text.slice(0, start);
  const match = text.slice(start, start + length);
  const after = text.slice(start + length);
  return (
    <Fragment>
      {before}
      <span className="font-semibold text-primary">{match}</span>
      {after}
    </Fragment>
  );
}

export function SearchBar({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { courts } = useCourts();

  const [rawQuery, setRawQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [highlight, setHighlight] = useState(0);
  const [stats, setStats] = useState<Record<string, CourtStats>>({});

  const inputRef = useRef<HTMLInputElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    getCourtStats()
      .then((s) => {
        if (!cancelled) setStats(s);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(rawQuery), 200);
    return () => window.clearTimeout(t);
  }, [rawQuery]);

  useEffect(() => {
    if (!open) {
      setRawQuery("");
      setDebounced("");
      setHighlight(0);
    }
  }, [open]);

  const results = useMemo<Ranked[]>(() => {
    const q = debounced.trim();
    if (!q) return [];
    const ranked: Ranked[] = [];
    for (const court of courts) {
      const r = rankCourt(court, q);
      if (r) ranked.push(r);
    }
    ranked.sort((a, b) => {
      if (a.priority !== b.priority) return a.priority - b.priority;
      const pa = stats[a.court.id]?.players_going ?? 0;
      const pb = stats[b.court.id]?.players_going ?? 0;
      if (pa !== pb) return pb - pa;
      return a.displayName.localeCompare(b.displayName, "es");
    });
    return ranked.slice(0, 5);
  }, [debounced, courts, stats]);

  useEffect(() => {
    setHighlight(0);
  }, [debounced]);

  const handleSelect = useCallback(
    (court: Court) => {
      try {
        localStorage.setItem("gc:selectedCourtId", court.id);
      } catch {}
      if (pathname?.startsWith("/map")) {
        window.dispatchEvent(
          new CustomEvent<SearchSelectDetail>(SEARCH_SELECT_EVENT, {
            detail: { courtId: court.id },
          })
        );
      } else {
        router.push("/map");
      }
      onClose();
    },
    [onClose, pathname, router]
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        if (results.length === 0) return;
        e.preventDefault();
        setHighlight((h) => (h + 1) % results.length);
      } else if (e.key === "ArrowUp") {
        if (results.length === 0) return;
        e.preventDefault();
        setHighlight((h) => (h - 1 + results.length) % results.length);
      } else if (e.key === "Enter") {
        if (results.length === 0) return;
        e.preventDefault();
        const picked = results[Math.min(highlight, results.length - 1)];
        if (picked) handleSelect(picked.court);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, results, highlight, handleSelect, onClose]);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (containerRef.current && target && !containerRef.current.contains(target)) {
        onClose();
      }
    };
    window.addEventListener("mousedown", onClick);
    return () => window.removeEventListener("mousedown", onClick);
  }, [open, onClose]);

  if (!open) return null;

  const showEmpty = debounced.trim().length > 0 && results.length === 0;

  return (
    <div
      className="fixed inset-0 z-[2000] flex items-start justify-center bg-black/55 px-3 pt-3 backdrop-blur-sm sm:pt-6"
      role="dialog"
      aria-modal="true"
      aria-label="Buscar cancha"
    >
      <div
        ref={containerRef}
        className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-white/[0.08] bg-[rgba(14,14,14,0.92)] shadow-[0_24px_70px_-20px_rgba(0,0,0,0.85),0_0_36px_-14px_rgba(142,255,113,0.25),inset_0_1px_0_rgba(255,255,255,0.05)] backdrop-blur-2xl"
      >
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-primary/55 to-transparent"
        />

        <div className="flex items-center gap-2 px-3 py-2.5">
          <Search size={17} strokeWidth={2.2} className="text-primary/80" />
          <input
            ref={inputRef}
            type="text"
            inputMode="search"
            autoComplete="off"
            spellCheck={false}
            value={rawQuery}
            onChange={(e) => setRawQuery(e.target.value)}
            placeholder="Busca una cancha o distrito..."
            className="min-w-0 flex-1 bg-transparent text-[15px] font-medium text-on-surface placeholder:text-on-surface-variant/55 focus:outline-none"
            aria-autocomplete="list"
            aria-controls="search-results"
            aria-activedescendant={
              results[highlight]
                ? `search-result-${results[highlight].court.id}`
                : undefined
            }
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar buscador"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-on-surface-variant transition-colors hover:border-primary/40 hover:text-primary active:scale-95"
          >
            <X size={15} strokeWidth={2.2} />
          </button>
        </div>

        {(results.length > 0 || showEmpty) && (
          <div className="border-t border-white/[0.05]">
            {results.length > 0 && (
              <ul
                id="search-results"
                role="listbox"
                className="max-h-[60vh] overflow-y-auto py-1"
              >
                {results.map((r, idx) => {
                  const players = stats[r.court.id]?.players_going ?? 0;
                  const active = idx === highlight;
                  return (
                    <li
                      key={r.court.id}
                      id={`search-result-${r.court.id}`}
                      role="option"
                      aria-selected={active}
                      onMouseEnter={() => setHighlight(idx)}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleSelect(r.court);
                      }}
                      className={`flex cursor-pointer items-center gap-3 px-3 py-2.5 transition-colors ${
                        active ? "bg-primary/[0.09]" : "hover:bg-white/[0.04]"
                      }`}
                    >
                      <div
                        className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl border ${
                          active
                            ? "border-primary/45 bg-primary/[0.10] text-primary"
                            : "border-white/[0.08] bg-white/[0.03] text-on-surface-variant"
                        }`}
                      >
                        <MapPin size={15} strokeWidth={2.1} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[14px] font-medium leading-tight text-on-surface">
                          {r.matchSource === "name" ? (
                            <HighlightedText
                              text={r.displayName}
                              start={r.matchIndex}
                              length={r.matchLength}
                            />
                          ) : (
                            r.displayName
                          )}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-on-surface-variant/80">
                          <span className="truncate">
                            {r.matchSource === "district" && r.court.district ? (
                              <HighlightedText
                                text={r.court.district}
                                start={r.matchIndex}
                                length={r.matchLength}
                              />
                            ) : (
                              r.court.district ?? "Madrid"
                            )}
                          </span>
                        </div>
                      </div>
                      <div
                        className={`flex flex-shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold tabular-nums ${
                          players > 0
                            ? "border-primary/35 bg-primary/[0.08] text-primary"
                            : "border-white/[0.08] bg-white/[0.03] text-on-surface-variant/70"
                        }`}
                      >
                        <Users size={11} strokeWidth={2.2} />
                        {players}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            {showEmpty && (
              <div className="px-4 py-5 text-center text-[13px] text-on-surface-variant/75">
                No se encontraron canchas para
                <span className="ml-1 font-medium text-on-surface">
                  &ldquo;{debounced}&rdquo;
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
