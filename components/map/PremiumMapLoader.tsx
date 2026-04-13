"use client";

/**
 * PremiumMapLoader - Pantalla de carga premium para MadridMapScreen
 * Mostrada mientras se cargan datos del mapa
 * 
 * Características:
 * - Fondo con grid animado
 * - Textos neon en verde
 * - Animaciones smooth
 * - Tema GoalCall "editorial brutal"
 */

const gridAnimation = `
  @keyframes grid-pulse {
    0% {
      opacity: 0.1;
    }
    50% {
      opacity: 0.25;
    }
    100% {
      opacity: 0.1;
    }
  }

  @keyframes scan-line {
    0% {
      transform: translateY(-100%);
    }
    100% {
      transform: translateY(100%);
    }
  }

  @keyframes text-glow {
    0%, 100% {
      text-shadow: 0 0 10px rgba(142, 255, 113, 0.5), 0 0 20px rgba(142, 255, 113, 0.2);
    }
    50% {
      text-shadow: 0 0 20px rgba(142, 255, 113, 0.8), 0 0 40px rgba(142, 255, 113, 0.4);
    }
  }

  @keyframes pulse-circle {
    0%, 100% {
      opacity: 1;
      r: 4;
    }
    50% {
      opacity: 0.3;
      r: 8;
    }
  }

  @keyframes slide-in-fade {
    from {
      opacity: 0;
      transform: translateY(20px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .grid-bg {
    animation: grid-pulse 4s ease-in-out infinite;
  }

  .scan-line {
    animation: scan-line 3s ease-in infinite;
  }

  .text-neon {
    animation: text-glow 2s ease-in-out infinite;
  }

  .pulse-circle {
    animation: pulse-circle 2s ease-in-out infinite;
  }

  .slide-in {
    animation: slide-in-fade 0.8s ease-out forwards;
  }

  .delay-1 { animation-delay: 0.1s; }
  .delay-2 { animation-delay: 0.2s; }
  .delay-3 { animation-delay: 0.3s; }
`;

export function PremiumMapLoader() {
  return (
    <>
      <style>{gridAnimation}</style>
      
      <div className="absolute inset-0 w-full h-full bg-black/95 flex flex-col items-center justify-center overflow-hidden">
        
        {/* Grid Background */}
        <div className="absolute inset-0 grid-bg pointer-events-none">
          <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#8eff71" strokeWidth="0.5" opacity="0.15" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>

          {/* Animated Scan Line */}
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-b from-green-400 to-transparent scan-line opacity-40" />
        </div>

        {/* Content */}
        <div className="relative z-10 flex flex-col items-center justify-center gap-6">
          
          {/* Decorative Top Line */}
          <div className="h-1 w-24 bg-gradient-to-r from-transparent via-primary to-transparent mb-4 slide-in" />

          {/* Main Text */}
          <div className="text-center space-y-2">
            <h1 className="font-headline text-5xl font-black uppercase tracking-tighter text-primary text-neon slide-in delay-1">
              Cargando Canchas...
            </h1>
            <p className="font-label text-xs uppercase tracking-[0.3em] text-primary/70 text-neon slide-in delay-2">
              Localizando Satélite
            </p>
          </div>

          {/* Animated Spinner */}
          <div className="mt-8 flex items-center justify-center gap-4 slide-in delay-3">
            <div className="relative w-16 h-16">
              {/* Outer rotating ring */}
              <div className="absolute inset-0 border-2 border-transparent border-t-primary border-r-primary rounded-full animate-spin" style={{ animationDuration: "2s" }} />
              
              {/* Inner counter-rotating ring */}
              <div className="absolute inset-2 border-2 border-transparent border-b-primary border-l-primary rounded-full animate-spin" style={{ animationDuration: "3s", animationDirection: "reverse" }} />
              
              {/* Center pulse circle */}
              <svg className="absolute inset-0 w-full h-full" viewBox="0 0 64 64">
                <circle cx="32" cy="32" r="4" fill="#8eff71" className="pulse-circle" />
              </svg>
            </div>
          </div>

          {/* Status Messages - Cycling */}
          <div className="mt-12 text-center font-label text-[11px] uppercase tracking-widest text-primary/50 h-6 flex items-center justify-center">
            <span className="animate-pulse slide-in delay-1">◆ Conectando a OSM</span>
          </div>

          {/* Bottom Decorative Line */}
          <div className="h-1 w-24 bg-gradient-to-r from-transparent via-primary to-transparent mt-8 slide-in delay-2" />
        </div>

        {/* Corner Accents */}
        <div className="absolute top-8 left-8 w-8 h-8 border-t-2 border-l-2 border-primary/40" />
        <div className="absolute top-8 right-8 w-8 h-8 border-t-2 border-r-2 border-primary/40" />
        <div className="absolute bottom-8 left-8 w-8 h-8 border-b-2 border-l-2 border-primary/40" />
        <div className="absolute bottom-8 right-8 w-8 h-8 border-b-2 border-r-2 border-primary/40" />
      </div>
    </>
  );
}
