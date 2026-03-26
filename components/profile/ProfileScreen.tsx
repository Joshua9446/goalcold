"use client";

import { useSession } from "@/hooks/useSession";
import { signOut } from "@/services/auth";
import { supabaseBrowser } from "@/services/supabase/browser";
import type { DbUser } from "@/services/db/types";
import { useEffect, useMemo, useState } from "react";

export function ProfileScreen() {
  const supabase = useMemo(() => supabaseBrowser(), []);
  const { user } = useSession();
  const [profile, setProfile] = useState<DbUser | null>(null);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("users")
      .select("id,name,email,age,created_at")
      .eq("id", user.id)
      .single()
      .then(({ data, error }) => {
        if (error) console.warn(error);
        setProfile((data ?? null) as DbUser | null);
      });
  }, [user, supabase]);

  return (
    <div className="min-h-[calc(100dvh-72px)] bg-surface text-on-surface pb-28">
      <section className="px-5 py-7 bg-surface-container-low">
        <div className="font-label text-primary text-xs uppercase tracking-[0.2em]">
          Perfil
        </div>
        <h2 className="font-headline text-5xl font-black uppercase tracking-tighter leading-none mt-1">
          Jugador
        </h2>
      </section>

      <div className="px-5 pt-5 space-y-4">
        <div className="bg-surface-container-high p-5">
          <div className="font-label text-[10px] uppercase tracking-widest text-outline">
            Identidad
          </div>
          <div className="mt-2 font-headline text-2xl font-black uppercase tracking-tight">
            {profile?.name ?? user?.email?.split("@")[0] ?? "Jugador"}
          </div>
          <div className="mt-2 font-body text-on-surface-variant text-sm">
            {profile?.email ?? user?.email ?? "—"}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="bg-surface-container-highest p-4">
              <div className="font-label text-[10px] uppercase tracking-widest text-outline">
                Edad
              </div>
              <div className="mt-1 font-headline font-black text-3xl">
                {profile?.age ?? "—"}
              </div>
            </div>
            <div className="bg-surface-container-highest p-4">
              <div className="font-label text-[10px] uppercase tracking-widest text-outline">
                Ciudad
              </div>
              <div className="mt-1 font-headline font-black text-3xl">MAD</div>
            </div>
          </div>
        </div>

        <button
          onClick={() => signOut().then(() => window.location.assign("/login"))}
          className="w-full py-4 bg-transparent border border-error text-error font-label text-xs font-black uppercase tracking-widest hover:bg-error/10 transition-colors active:scale-[0.98]"
        >
          Cerrar sesión
        </button>
      </div>
    </div>
  );
}

