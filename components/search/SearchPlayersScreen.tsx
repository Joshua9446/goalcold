"use client";

export function SearchPlayersScreen() {
  return (
    <main className="pt-24 pb-32 px-6 max-w-2xl mx-auto">
      {/* Search Hero Section */}
      <section className="mb-12">
        <h2 className="font-headline text-6xl font-black uppercase tracking-tighter mb-8 leading-none italic">
          BUSCAR <span className="text-primary block">JUGADORES</span>
        </h2>
        <div className="relative group">
          <input
            className="w-full bg-surface-container-highest border-2 border-transparent focus:border-primary p-6 font-label text-lg text-white focus:bg-primary/5 transition-all placeholder:text-outline outline-none"
            placeholder="Nombre, equipo o ID..."
            type="text"
          />
          <div className="absolute right-4 top-1/2 -translate-y-1/2 flex gap-2">
            <span className="material-symbols-outlined text-outline group-focus-within:text-primary" data-icon="manage_search">manage_search</span>
          </div>
        </div>
      </section>

      {/* Search Results / Suggestions */}
      <section className="space-y-6">
        <div className="flex justify-between items-end mb-4 border-b-2 border-primary/20 pb-2">
          <h3 className="font-headline text-xl uppercase tracking-widest text-on-surface font-black">Sugerencias</h3>
          <span className="font-label text-[10px] text-primary uppercase tracking-tighter font-bold">12 Jugadores cerca</span>
        </div>

        {/* Player Cards */}
        {[
          { name: "MARCOS R.", district: "CHAMBERÍ", level: "PRO" },
          { name: 'JAVI "EL MURO"', district: "RETIRO", level: "SEMI" },
          { name: "SANTIAGO V.", district: "MALASAÑA", level: "AM" },
          { name: "LUCÍA M.", district: "SALAMANCA", level: "PRO" },
        ].map((player, idx) => (
          <div
            key={idx}
            className="bg-surface-container-low border border-primary/10 flex items-center gap-4 group hover:bg-surface-container-high transition-colors"
          >
            <div className="w-20 h-20 flex-shrink-0 bg-surface-container-highest"></div>
            <div className="flex-grow py-2">
              <div className="flex justify-between items-start pr-4">
                <div>
                  <h4 className="font-headline text-xl font-bold leading-none mb-1">
                    {player.name}
                  </h4>
                  <p className="font-label text-[10px] text-primary uppercase tracking-widest font-bold">
                    {player.district}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-label text-[10px] text-outline uppercase tracking-widest">
                    NIVEL
                  </p>
                  <p className="font-headline text-lg font-black text-secondary leading-none">
                    {player.level}
                  </p>
                </div>
              </div>
            </div>
            <button className="h-20 w-16 bg-gradient-to-br from-primary to-primary-container flex items-center justify-center text-on-primary hover:opacity-90 active:scale-95 transition-all">
              <span className="material-symbols-outlined font-bold" data-icon="add">add</span>
            </button>
          </div>
        ))}
      </section>

      {/* Promotional Card */}
      <div className="mt-12 bg-primary/5 border-2 border-primary p-6 shadow-[0_0_20px_rgba(142,255,113,0.15)]">
        <p className="font-label text-xs text-primary uppercase tracking-[0.2em] mb-2 font-black">TRUCO TACTICAL</p>
        <p className="font-body text-sm text-on-surface-variant leading-relaxed">
          Busca por <span className="text-white font-bold">&quot;Madrid Sur&quot;</span> para encontrar jugadores en tu zona horaria de juego preferida.
        </p>
      </div>
    </main>
  );
}
