"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

function Tab({
  href,
  label,
  active,
  children,
}: {
  href: string;
  label: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={
        "flex flex-col items-center justify-center transition-all " +
        (active ? "text-primary font-bold brightness-125" : "text-outline hover:text-primary")
      }
    >
      {children}
      <span className="font-label text-[10px] uppercase tracking-widest mt-1">
        {label}
      </span>
    </Link>
  );
}

export function BottomNav() {
  const pathname = usePathname();
  const onMap = pathname.startsWith("/map");
  const onActivity = pathname.startsWith("/activity");
  const onProfile = pathname.startsWith("/profile");

  return (
    <nav className="fixed bottom-0 left-0 w-full z-50 flex justify-around items-center px-4 pb-6 pt-2 bg-surface/70 backdrop-blur-xl shadow-[0_-4px_40px_-5px_rgba(142,255,113,0.12)]">
      <Tab href="/map" label="Mapa" active={onMap}>
        <span className="text-2xl leading-none">{onMap ? "▣" : "▢"}</span>
      </Tab>

      <Tab href="/activity" label="Actividad" active={onActivity}>
        <span className="text-2xl leading-none">{onActivity ? "⚡" : "⟡"}</span>
      </Tab>

      <Link
        href="/map"
        className="flex flex-col items-center justify-center -mt-8 text-outline hover:text-primary transition-all"
      >
        <div className="bg-surface-container-high w-14 h-14 flex items-center justify-center border-t-2 border-primary hover:bg-primary transition-colors">
          <span className="text-3xl leading-none">＋</span>
        </div>
        <span className="font-label text-[10px] uppercase tracking-widest mt-1">
          Jugar
        </span>
      </Link>

      <Tab href="/profile" label="Perfil" active={onProfile}>
        <span className="text-2xl leading-none">{onProfile ? "◉" : "○"}</span>
      </Tab>
    </nav>
  );
}

