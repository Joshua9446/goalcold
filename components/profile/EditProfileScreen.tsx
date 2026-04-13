"use client";

import { useState, useMemo, useEffect } from "react";
import { useSession } from "@/hooks/useSession";
import { useToast } from "@/hooks/useToast";
import { supabaseBrowser } from "@/lib/supabase";
import type { DbUser } from "@/types/user";

export function EditProfileScreen() {
  const supabase = useMemo(() => supabaseBrowser(), []);
  const { user } = useSession();
  const { showToast } = useToast();
  const [profile, setProfile] = useState<DbUser | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    age: "",
    district: "",
    bio: "",
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("users")
      .select("id,name,email,age,created_at")
      .eq("id", user.id)
      .single()
      .then(({ data, error }) => {
        if (error) console.warn(error);
        if (data) {
          setProfile(data as DbUser);
          setFormData({
            name: data.name || "",
            age: data.age?.toString() || "",
            district: "01",
            bio: "",
          });
        }
      });
  }, [user, supabase]);

  const handleSave = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { error } = await supabase
        .from("users")
        .update({
          name: formData.name,
          age: parseInt(formData.age) || 0,
        })
        .eq("id", user.id);
      if (error) throw error;
      showToast("¡Perfil actualizado! ✅", "success", 3000);
    } catch (err) {
      console.error(err);
      showToast("Error al actualizar perfil", "error", 4000);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="pt-24 pb-32 px-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="mb-12">
        <h2 className="font-headline text-5xl md:text-7xl font-black uppercase leading-[0.85] tracking-tighter">
          Editar
          <br />
          Perfil
        </h2>
        <p className="font-label text-primary mt-2 uppercase tracking-widest text-xs">Actualiza tu información</p>
      </div>

      {/* Form */}
      <section className="space-y-6">
        {/* Avatar Section */}
        <div className="bg-surface-container-low p-8 border-2 border-outline-variant/20 text-center">
          <div className="w-32 h-32 bg-surface-container-highest mx-auto mb-6"></div>
          <button className="bg-primary hover:bg-primary-container transition-colors text-on-primary px-6 py-3 font-headline font-bold uppercase tracking-tight active:scale-95">
            <span className="material-symbols-outlined mr-2 align-middle">photo_camera</span>
            Cambiar Foto
          </button>
        </div>

        {/* Name Field */}
        <div>
          <label className="font-label text-xs uppercase tracking-widest text-primary block mb-3">Nombre</label>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="w-full bg-surface-container-low border-2 border-outline-variant/20 p-4 font-headline font-bold uppercase text-white focus:border-primary focus:outline-none transition-colors placeholder-outline-variant/40"
            placeholder="Tu nombre"
          />
        </div>

        {/* Age Field */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="font-label text-xs uppercase tracking-widest text-primary block mb-3">Edad</label>
            <input
              type="number"
              value={formData.age}
              onChange={(e) => setFormData({ ...formData, age: e.target.value })}
              className="w-full bg-surface-container-low border-2 border-outline-variant/20 p-4 font-headline font-bold uppercase text-white focus:border-primary focus:outline-none transition-colors placeholder-outline-variant/40"
              placeholder="25"
              min="16"
              max="99"
            />
          </div>
          <div>
            <label className="font-label text-xs uppercase tracking-widest text-primary block mb-3">Distrito</label>
            <select
              value={formData.district}
              onChange={(e) => setFormData({ ...formData, district: e.target.value })}
              className="w-full bg-surface-container-low border-2 border-outline-variant/20 p-4 font-headline font-bold uppercase text-white focus:border-primary focus:outline-none transition-colors"
            >
              <option value="01">01 - Centro</option>
              <option value="02">02 - Arganzuela</option>
              <option value="03">03 - Retiro</option>
              <option value="04">04 - Salamanca</option>
              <option value="05">05 - Chamberí</option>
              <option value="06">06 - Tetúan</option>
            </select>
          </div>
        </div>

        {/* Bio Field */}
        <div>
          <label className="font-label text-xs uppercase tracking-widest text-secondary block mb-3">Bio</label>
          <textarea
            value={formData.bio}
            onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
            className="w-full bg-surface-container-low border-2 border-outline-variant/20 p-4 font-body text-white focus:border-primary focus:outline-none transition-colors placeholder-outline-variant/40 resize-none h-24"
            placeholder="Cuéntale a otros jugadores sobre ti..."
          />
        </div>

        {/* Stats Read-Only */}
        <div className="grid grid-cols-3 gap-0 bg-surface-container-low">
          <div className="p-6 border-r border-b border-outline-variant/10">
            <div className="font-label text-[10px] uppercase tracking-widest text-outline mb-2">Partidas</div>
            <div className="font-headline text-3xl font-black">42</div>
          </div>
          <div className="p-6 border-r border-b border-outline-variant/10">
            <div className="font-label text-[10px] uppercase tracking-widest text-outline mb-2">Reputación</div>
            <div className="font-headline text-3xl font-black">4.9</div>
          </div>
          <div className="p-6 border-b border-outline-variant/10">
            <div className="font-label text-[10px] uppercase tracking-widest text-outline mb-2">Miembro</div>
            <div className="font-headline text-3xl font-black">2024</div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-4 pt-6">
          <button className="bg-surface-container-low hover:bg-surface-container transition-colors border-2 border-outline-variant/20 p-4 font-headline font-bold uppercase tracking-tight active:scale-95">
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={loading}
            className="bg-primary hover:bg-primary-container transition-colors text-on-primary p-4 font-headline font-bold uppercase tracking-tight active:scale-95 disabled:opacity-50"
          >
            {loading ? "Guardando..." : "Guardar"}
          </button>
        </div>
      </section>
    </main>
  );
}
