"use client";

export function FriendsListScreen() {
  return (
    <main className="pt-24 pb-32 px-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="mb-12 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <h2 className="font-headline text-5xl md:text-7xl font-black uppercase leading-[0.85] tracking-tighter">
            Amigos
          </h2>
          <p className="font-label text-primary mt-2 uppercase tracking-widest text-xs">Tu red de juego en Madrid</p>
        </div>
        <button className="bg-primary hover:bg-primary-container transition-all text-on-primary px-8 py-4 font-headline font-bold uppercase tracking-tight flex items-center gap-2 active:scale-95 group">
          <span className="material-symbols-outlined font-bold group-hover:rotate-90 transition-transform">person_add</span>
          Añadir Amigo
        </button>
      </div>

      {/* Activos Ahora Section */}
      <section className="mb-16">
        <div className="flex items-center gap-4 mb-8">
          <div className="h-3 w-3 bg-secondary animate-pulse rounded-full"></div>
          <h3 className="font-headline text-2xl font-bold uppercase tracking-tight">Activos Ahora</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-0.5 bg-outline-variant/10">
          {[
            { name: 'Javier "The Wall"', location: "Parque de la Bombilla", reputation: "4.9" },
            { name: "Sara Sniper", location: "Polideportivo Daoiz", reputation: "4.7" },
            { name: "Koke Madrid", location: "Pistas de la Chopera", reputation: "4.8" },
          ].map((friend, idx) => (
            <div key={idx} className="bg-surface-container-high p-6 flex flex-col justify-between aspect-square group">
              <div className="flex justify-between items-start">
                <div className="relative w-20 h-20">
                  <div className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500 bg-surface-container-highest"></div>
                  <div className="absolute -bottom-1 -right-1 bg-secondary text-white px-2 py-0.5 text-[10px] font-label font-bold uppercase">LIVE</div>
                </div>
                <div className="text-right">
                  <div className="font-label text-[10px] text-primary uppercase">Reputación</div>
                  <div className="font-headline text-3xl font-black italic">{friend.reputation}</div>
                </div>
              </div>
              <div>
                <h4 className="font-headline text-2xl font-bold uppercase mt-4">{friend.name}</h4>
                <div className="mt-4 bg-secondary/10 p-3">
                  <div className="font-label text-[10px] text-secondary uppercase font-bold tracking-widest mb-1">Actividad</div>
                  <p className="font-body text-sm font-bold text-white flex items-center gap-2">
                    <span className="material-symbols-outlined text-xs">location_on</span>
                    {friend.location}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Todos los Amigos Section */}
      <section>
        <div className="flex justify-between items-center mb-8">
          <h3 className="font-headline text-2xl font-bold uppercase tracking-tight">Todos los Amigos</h3>
          <span className="font-label text-xs text-outline uppercase">42 Contactos</span>
        </div>
        <div className="space-y-1">
          {[
            { name: "Marta Gomez", status: "FUERA DE JUEGO", points: "1,240" },
            { name: "Carlos V.", status: "FUERA DE JUEGO", points: "890" },
            { name: 'Daniel "9"', status: "CALENTANDO", points: "2,105" },
            { name: "Elena Swift", status: "FUERA DE JUEGO", points: "1,550" },
          ].map((friend, idx) => (
            <div key={idx} className="bg-surface-container-low hover:bg-surface-container transition-colors p-4 flex items-center justify-between group">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 object-cover grayscale group-hover:grayscale-0 transition-all bg-surface-container-highest"></div>
                <div>
                  <h5 className="font-headline font-bold uppercase text-lg leading-none">{friend.name}</h5>
                  <p className="font-label text-[10px] text-outline uppercase mt-1">{friend.status}</p>
                </div>
              </div>
              <div className="flex items-center gap-6">
                <div className="text-right hidden sm:block">
                  <div className="font-label text-[9px] text-outline uppercase">Puntos</div>
                  <div className="font-headline font-bold">{friend.points}</div>
                </div>
                <div className="bg-surface-container-highest p-2 border border-outline-variant/20">
                  <span className="material-symbols-outlined text-primary text-xl">chat_bubble</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
