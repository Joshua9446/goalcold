"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ActivitySquare, Search, UserCircle2 } from "lucide-react";

export function TopBar() {
  const pathname = usePathname();
  const onMap = pathname.startsWith("/map");
  const onActivity = pathname.startsWith("/activity");
  const onFriends = pathname.startsWith("/friends");
  const onProfile = pathname.startsWith("/profile");

  return (
    <header className="sticky top-0 z-50 w-full px-3 pt-3">
      <div className="stadium-panel mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-[22px] px-3 py-2">
        <Link href="/map" className="group flex min-w-0 items-center gap-2">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 shadow-[0_0_30px_-12px_rgba(142,255,113,0.7)]">
            <img
              src="/Logo.svg"
              alt="GoalCall Logo"
              className="h-9 w-9 object-contain"
            />
          </div>
          <div className="min-w-0">
            <h1 className="truncate font-headline text-xl font-black uppercase italic tracking-tighter text-primary sm:text-2xl">
              GOALCALL
            </h1>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
              <span className="font-label text-[9px] uppercase tracking-[0.28em] text-on-surface-variant">
                Madrid Live
              </span>
            </div>
          </div>
        </Link>

        <nav className="hidden items-center gap-2 lg:flex">
          {[
            { href: "/map", label: "Mapa", active: onMap },
            { href: "/activity", label: "Actividad", active: onActivity },
            { href: "/friends", label: "Amigos", active: onFriends },
            { href: "/profile", label: "Perfil", active: onProfile },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-full px-4 py-2 font-label text-[10px] uppercase tracking-[0.24em] transition-all ${
                item.active
                  ? "bg-primary text-on-primary shadow-[0_0_30px_-10px_rgba(142,255,113,0.85)]"
                  : "text-on-surface-variant hover:bg-surface-container-high hover:text-primary"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-2 rounded-full border border-outline-variant/20 bg-surface-container px-3 py-2 md:flex">
            <ActivitySquare size={15} className="text-secondary" />
            <span className="font-label text-[9px] uppercase tracking-[0.24em] text-on-surface-variant">
              Pickup Radar
            </span>
          </div>

          <button
            aria-label="Buscar"
            className="flex h-11 w-11 items-center justify-center rounded-2xl border border-outline-variant/20 bg-surface-container-high text-on-surface transition-colors hover:border-primary/40 hover:text-primary active:scale-95"
          >
            <Search size={18} />
          </button>

          <Link
            href="/profile"
            aria-label="Ir al perfil"
            className="flex h-11 w-11 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10 text-primary shadow-[0_0_30px_-14px_rgba(142,255,113,0.75)] transition-transform hover:scale-[1.03] active:scale-95"
          >
            <UserCircle2 size={22} />
          </Link>
        </div>
      </div>
    </header>
  );
}
