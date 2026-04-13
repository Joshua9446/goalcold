"use client";

import { useSession } from "@/hooks/useSession";
import { signOut } from "@/services/auth";
import { supabaseBrowser } from "@/lib/supabase";
import type { DbUser } from "@/types/user";
import { ProfileSectionSkeleton } from "@/components/common/SkeletonLoaders";
import { useEffect, useMemo, useState } from "react";
import { StreakCard } from "@/components/gamification/StreakCard";

export function ProfileScreen() {
  const supabase = useMemo(() => supabaseBrowser(), []);
  const { user } = useSession();
  const [profile, setProfile] = useState<DbUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    let mounted = true;
    setLoading(true);
    
    Promise.resolve(
      supabase
        .from("users")
        .select("id,name,email,age,created_at")
        .eq("id", user.id)
        .single()
    )
      .then(({ data, error }) => {
        if (!mounted) return;
        if (error) console.warn(error);
        setProfile((data ?? null) as DbUser | null);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    
    return () => {
      mounted = false;
    };
  }, [user, supabase]);

  return (
    <main className="pt-24 pb-32 px-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="mb-12 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h2 className="font-headline text-5xl md:text-7xl font-black uppercase leading-[0.85] tracking-tighter">
            Perfil
          </h2>
          <p className="font-label text-primary mt-2 uppercase tracking-widest text-xs">Tu estadísticas en Madrid</p>
        </div>
        <button
          onClick={() => signOut().then(() => window.location.assign("/login"))}
          className="bg-error hover:bg-error/80 transition-colors text-white px-8 py-4 font-headline font-bold uppercase tracking-tight active:scale-95"
        >
          Salir
        </button>
      </div>

      {/* Profile Card */}
      <section className="mb-16 bg-surface-container-low p-0 border-2 border-outline-variant/20">
        {loading ? (
          <div className="p-8">
            <ProfileSectionSkeleton />
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 p-8">
          {/* Avatar Section */}
          <div className="md:col-span-1 flex flex-col items-center">
            <div className="relative w-32 h-32 bg-surface-container-highest mb-6">
              <div className="absolute -bottom-6 -right-6 bg-primary text-on-primary px-4 py-3 font-headline font-black text-2xl">
                4.9
              </div>
            </div>
            <h3 className="font-headline text-3xl font-black uppercase text-center">
              {profile?.name ?? user?.email?.split("@")[0] ?? "Jugador"}
            </h3>
            <p className="font-label text-[10px] text-outline uppercase mt-2">{profile?.email ?? user?.email}</p>
          </div>

          {/* Stats Grid */}
          <div className="md:col-span-2 grid grid-cols-3 gap-0 bg-surface-container-high">
            <div className="p-6 border-r border-b border-outline-variant/10">
              <div className="font-label text-[10px] uppercase tracking-widest text-primary mb-2">Partidas</div>
              <div className="font-headline text-4xl font-black">42</div>
            </div>
            <div className="p-6 border-r border-b border-outline-variant/10">
              <div className="font-label text-[10px] uppercase tracking-widest text-secondary mb-2">Promedio Goles</div>
              <div className="font-headline text-4xl font-black">2.3</div>
            </div>
            <div className="p-6 border-b border-outline-variant/10">
              <div className="font-label text-[10px] uppercase tracking-widest text-white mb-2">Reputación</div>
              <div className="font-headline text-4xl font-black">4.9</div>
            </div>
            <div className="p-6 border-r border-outline-variant/10">
              <div className="font-label text-[10px] uppercase tracking-widest text-outline mb-2">Edad</div>
              <div className="font-headline text-3xl font-black">{profile?.age ?? "—"}</div>
            </div>
            <div className="p-6 border-r border-outline-variant/10">
              <div className="font-label text-[10px] uppercase tracking-widest text-outline mb-2">Ciudad</div>
              <div className="font-headline text-3xl font-black">Madrid</div>
            </div>
            <div className="p-6">
              <div className="font-label text-[10px] uppercase tracking-widest text-outline mb-2">Miembro desde</div>
              <div className="font-headline text-3xl font-black">2024</div>
            </div>
          </div>
        </div>
        )}
      </section>

      {/* Streak Card */}
      <section className="mb-16">
        <h3 className="font-headline text-2xl font-bold uppercase tracking-tight mb-6">Tu Racha</h3>
        <StreakCard />
      </section>

      {/* Current Match Card */}
      <section className="mb-16">
        <h3 className="font-headline text-2xl font-bold uppercase tracking-tight mb-6">Actividad Actual</h3>
        <div className="bg-gradient-to-br from-secondary/20 to-secondary/5 p-8 border-2 border-secondary/30">
          <div className="flex items-start justify-between mb-6">
            <div>
              <div className="font-label text-[10px] uppercase tracking-widest text-secondary mb-2">Jugando AHORA:</div>
              <h4 className="font-headline text-3xl font-black uppercase">Pista Central</h4>
            </div>
            <div className="bg-secondary text-on-secondary px-3 py-1 font-label font-bold text-xs uppercase">EN VIVO</div>
          </div>
          <div className="grid grid-cols-2 gap-6">
            <div>
              <div className="font-label text-[10px] uppercase tracking-widest text-outline mb-2">Ubicación</div>
              <p className="font-body text-lg font-bold flex items-center gap-2">
                <span className="material-symbols-outlined">location_on</span>
                Polideportivo Chamberí
              </p>
            </div>
            <div>
              <div className="font-label text-[10px] uppercase tracking-widest text-outline mb-2">Jugadores</div>
              <p className="font-body text-lg font-bold flex items-center gap-2">
                <span className="material-symbols-outlined">groups</span>
                14 / 16
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Settings */}
      <section>
        <h3 className="font-headline text-2xl font-bold uppercase tracking-tight mb-6">Configuración</h3>
        <div className="space-y-1 bg-surface-container-low p-0 border-2 border-outline-variant/20">
          {[
            { icon: "edit", label: "Editar Perfil" },
            { icon: "notifications", label: "Notificaciones" },
            { icon: "privacy_tip", label: "Privacidad" },
            { icon: "help", label: "Soporte" },
          ].map((item, idx) => (
            <button
              key={idx}
              className="w-full p-4 flex items-center justify-between hover:bg-surface-container transition-colors active:scale-95 group"
            >
              <div className="flex items-center gap-4">
                <span className="material-symbols-outlined text-primary group-hover:scale-110 transition-transform">
                  {item.icon}
                </span>
                <span className="font-headline font-bold uppercase">{item.label}</span>
              </div>
              <span className="material-symbols-outlined text-outline group-hover:translate-x-1 transition-transform">
                chevron_right
              </span>
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}

