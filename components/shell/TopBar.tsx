"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function TopBar() {
  const pathname = usePathname();
  const onMap = pathname.startsWith("/map");
  const onActivity = pathname.startsWith("/activity");
  const onProfile = pathname.startsWith("/profile");

  return (
    <header className="sticky top-0 z-50 flex justify-between items-center w-full px-5 py-4 bg-surface">
      <Link href="/map" className="flex items-center gap-3">
        <span className="w-8 h-8 bg-primary-container flex items-center justify-center">
          <span className="font-headline font-black text-on-primary-container text-sm">
            GC
          </span>
        </span>
        <h1 className="font-headline font-black uppercase tracking-widest text-xl text-primary">
          GOALCOLD
        </h1>
      </Link>

      <nav className="hidden md:flex items-center gap-6 font-label text-[10px] uppercase tracking-widest">
        <Link
          href="/map"
          className={onMap ? "text-primary font-bold border-b-2 border-primary pb-1" : "text-on-surface-variant hover:text-primary transition-colors"}
        >
          Mapa
        </Link>
        <Link
          href="/activity"
          className={onActivity ? "text-primary font-bold border-b-2 border-primary pb-1" : "text-on-surface-variant hover:text-primary transition-colors"}
        >
          Actividad
        </Link>
        <Link
          href="/profile"
          className={onProfile ? "text-primary font-bold border-b-2 border-primary pb-1" : "text-on-surface-variant hover:text-primary transition-colors"}
        >
          Perfil
        </Link>
      </nav>

      <div className="w-10 h-10 bg-surface-container-high flex items-center justify-center">
        <span className="font-label text-[10px] text-on-surface-variant uppercase">
          MAD
        </span>
      </div>
    </header>
  );
}

