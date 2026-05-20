"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ActivitySquare, MapPin, User, Users } from "lucide-react";
import { NAV_LABELS } from "@/utils/constants";

const ICONS = {
  map: MapPin,
  activity: ActivitySquare,
  friends: Users,
  profile: User,
};

type NavKey = keyof typeof ICONS;

function Tab({
  href,
  icon: Icon,
  label,
  active,
}: {
  href: string;
  icon: React.ComponentType<{ size: number; className?: string }>;
  label: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={`group relative flex flex-1 flex-col items-center justify-center gap-1 px-2 py-3 transition-colors duration-200 ${
        active
          ? "text-primary"
          : "text-on-surface-variant hover:text-on-surface"
      }`}
    >
      <span
        aria-hidden
        className={`pointer-events-none absolute inset-x-4 top-0 h-[2px] bg-primary transition-opacity duration-200 ${
          active ? "opacity-100 shadow-[0_0_18px_rgba(142,255,113,0.9)]" : "opacity-0"
        }`}
      />
      <Icon
        size={22}
        className={active ? "drop-shadow-[0_0_10px_rgba(142,255,113,0.65)]" : ""}
      />
      <span className="font-label text-[10px] font-bold uppercase tracking-[0.14em]">
        {label}
      </span>
    </Link>
  );
}

export function BottomNav() {
  const pathname = usePathname();

  const isActive = (route: NavKey) => pathname.startsWith(`/${route}`);

  const navItems: { route: NavKey; icon: NavKey }[] = [
    { route: "map", icon: "map" },
    { route: "activity", icon: "activity" },
    { route: "friends", icon: "friends" },
    { route: "profile", icon: "profile" },
  ];

  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-white/5 bg-[rgba(14,14,14,0.88)] backdrop-blur-xl shadow-[0_-20px_50px_-30px_rgba(0,0,0,0.95)] [padding-bottom:env(safe-area-inset-bottom)]">
      <div className="flex items-stretch justify-around">
        {navItems.map(({ route, icon }) => (
          <Tab
            key={route}
            href={`/${route}`}
            icon={ICONS[icon]}
            label={NAV_LABELS[route]}
            active={isActive(route)}
          />
        ))}
      </div>
    </nav>
  );
}
