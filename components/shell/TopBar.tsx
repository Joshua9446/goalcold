"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, SlidersHorizontal, UserCircle2 } from "lucide-react";
import { useCallback, useState } from "react";
import {
  SEARCH_OPEN_CHANGE_EVENT,
  SearchBar,
  type SearchOpenChangeDetail,
} from "@/components/shell/SearchBar";
import { useMapFiltersContext } from "@/contexts/MapFiltersContext";

export function TopBar() {
  const pathname = usePathname();
  const onMap = pathname.startsWith("/map");
  const onActivity = pathname.startsWith("/activity");
  const onFriends = pathname.startsWith("/friends");
  const onProfile = pathname.startsWith("/profile");
  const [searchOpen, setSearchOpen] = useState(false);
  const mapFilters = useMapFiltersContext();

  // Synchronous broadcast — same frame as the click, so the map chrome
  // (e.g. the LIVE badge) fades in lock-step with the filter button.
  const updateSearchOpen = useCallback((next: boolean) => {
    setSearchOpen(next);
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent<SearchOpenChangeDetail>(SEARCH_OPEN_CHANGE_EVENT, {
          detail: { open: next },
        })
      );
    }
  }, []);

  return (
    <header className="sticky top-0 z-50 w-full p-1.5 bg-gradient-to-b from-[#16191a] via-[#121413] to-[#0e0e0e] shadow-[0_10px_24px_-18px_rgba(0,0,0,0.9)]">
      {/* Faint stadium glow detrás de la pill para resaltarla sin romper la estética */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-full bg-[radial-gradient(ellipse_50%_120%_at_50%_-10%,rgba(142,255,113,0.08),transparent_65%)]"
      />
      {/* Hair-line de acento neón al borde inferior — premium, tonal */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-10 -bottom-px h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent"
      />
      <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-3 overflow-hidden rounded-2xl border border-white/[0.06] bg-[rgba(14,14,14,0.72)] px-3 py-2 shadow-[0_18px_44px_-22px_rgba(0,0,0,0.85),0_0_28px_-12px_rgba(142,255,113,0.18),inset_0_1px_0_rgba(255,255,255,0.05)] backdrop-blur-2xl">
        {/* Premium accent — sutil línea verde superior y glow lateral */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute -left-10 top-1/2 h-24 w-24 -translate-y-1/2 rounded-full bg-primary/15 blur-3xl"
        />

        <Link href="/map" className="group relative flex min-w-0 items-center gap-2.5">
          <div className="relative flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl border border-primary/30 bg-gradient-to-br from-primary/[0.18] via-primary/[0.06] to-transparent shadow-[0_0_24px_-10px_rgba(142,255,113,0.85),inset_0_1px_0_rgba(255,255,255,0.08)]">
            <span
              aria-hidden
              className="absolute inset-0 bg-gradient-to-br from-white/[0.06] to-transparent"
            />
            <img
              src="/Logo.svg"
              alt="GoalCall Logo"
              className="relative h-9 w-9 object-contain drop-shadow-[0_0_8px_rgba(142,255,113,0.45)]"
            />
          </div>
          <div className="flex min-w-0 flex-col items-start leading-none">
            <h1 className="truncate bg-gradient-to-b from-primary to-[#5cd13d] bg-clip-text font-headline text-xl font-black uppercase italic tracking-tighter text-transparent sm:text-[26px]">
              GOALCALL
            </h1>
            <div className="mt-0.5 flex items-center gap-1">
              <span className="relative flex h-1 w-1">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-70"></span>
                <span className="relative inline-flex h-1 w-1 rounded-full bg-primary"></span>
              </span>
              <span className="font-label text-[8px] uppercase tracking-[0.32em] text-on-surface-variant/70">
                Madrid · Live
              </span>
            </div>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {[
            { href: "/map", label: "Mapa", active: onMap },
            { href: "/activity", label: "Actividad", active: onActivity },
            { href: "/friends", label: "Amigos", active: onFriends },
            { href: "/profile", label: "Perfil", active: onProfile },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`group relative px-3.5 py-2 font-label text-[10px] uppercase tracking-[0.26em] transition-all duration-200 ${
                item.active
                  ? "text-primary"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <span className="relative z-10">{item.label}</span>
              {item.active && (
                <>
                  <span
                    aria-hidden
                    className="absolute inset-x-2 -bottom-[7px] h-[2px] bg-primary shadow-[0_0_10px_rgba(142,255,113,0.9)]"
                  />
                  <span
                    aria-hidden
                    className="absolute inset-0 -z-0 bg-gradient-to-b from-primary/[0.08] to-transparent"
                  />
                </>
              )}
            </Link>
          ))}
        </nav>

        <div className="relative flex items-center gap-1.5">
          {/* Separador vertical premium */}
          <span
            aria-hidden
            className="hidden h-7 w-px bg-gradient-to-b from-transparent via-white/15 to-transparent lg:mr-1 lg:block"
          />

          {onMap && (
            <button
              aria-label="Abrir filtros"
              onClick={() => mapFilters.setIsOpen(true)}
              className="group relative flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-on-surface-variant transition-all duration-200 hover:border-primary/40 hover:bg-primary/[0.06] hover:text-primary active:scale-95"
            >
              <SlidersHorizontal size={16} strokeWidth={2.2} />
              {mapFilters.activeFilterCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary px-1 font-headline text-[9px] font-bold leading-none text-on-primary-container shadow-[0_0_10px_-2px_rgba(142,255,113,0.85)] tabular-nums">
                  {mapFilters.activeFilterCount}
                </span>
              )}
            </button>
          )}

          <button
            aria-label="Buscar"
            onClick={() => updateSearchOpen(true)}
            className="group flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-on-surface-variant transition-all duration-200 hover:border-primary/40 hover:bg-primary/[0.06] hover:text-primary active:scale-95"
          >
            <Search size={17} strokeWidth={2.2} />
          </button>

          <Link
            href="/profile"
            aria-label="Ir al perfil"
            className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border border-primary/30 bg-gradient-to-br from-primary/[0.18] via-primary/[0.05] to-transparent text-primary shadow-[0_0_22px_-10px_rgba(142,255,113,0.85),inset_0_1px_0_rgba(255,255,255,0.08)] transition-all duration-200 hover:border-primary/60 hover:shadow-[0_0_30px_-6px_rgba(142,255,113,0.95),inset_0_1px_0_rgba(255,255,255,0.12)] active:scale-95"
          >
            <UserCircle2 size={20} strokeWidth={1.9} />
          </Link>
        </div>
      </div>
      <SearchBar open={searchOpen} onClose={() => updateSearchOpen(false)} />
    </header>
  );
}
