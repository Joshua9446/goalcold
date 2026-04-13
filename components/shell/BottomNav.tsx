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
      className={`flex min-w-[64px] flex-col items-center justify-center gap-1 rounded-2xl px-3 py-2 transition-all duration-200 ${
        active
          ? "bg-primary text-on-primary shadow-[0_0_32px_-12px_rgba(142,255,113,0.8)]"
          : "text-on-surface-variant hover:bg-surface-container hover:text-primary"
      }`}
    >
      <Icon size={22} />
      <span className="font-label text-[10px] font-bold uppercase tracking-wider">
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
    <nav className="fixed bottom-0 left-0 z-50 w-full px-3 pb-3">
      <div className="stadium-panel mx-auto flex max-w-xl items-center justify-around rounded-[26px] px-2 py-2 [padding-bottom:max(0.5rem,env(safe-area-inset-bottom))]">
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
