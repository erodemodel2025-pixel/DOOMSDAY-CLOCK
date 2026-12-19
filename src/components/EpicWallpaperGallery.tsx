import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, Monitor, Smartphone, X } from 'lucide-react';
import { EPIC_WALLPAPERS, type WallpaperAsset } from '../data/doomsdayBulletinData';

interface EpicWallpaperGalleryProps {
  selectedHeroWallpaperId: string;
  onSelectHeroWallpaper: (id: string) => void;
  isLightSurface?: boolean;
}

export const WallpaperArtwork: React.FC<{
  wallpaper: WallpaperAsset;
  className?: string;
}> = ({ wallpaper, className = '' }) => {
  const [failed, setFailed] = useState(false);

  if (wallpaper.imageUrl && !failed) {
    return (
      <img
        src={wallpaper.imageUrl}
        alt={`${wallpaper.title} — ${wallpaper.subtitle}`}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  if (wallpaper.vectorTheme === 'digital-map') {
    return (
      <div
        className={`relative h-full w-full overflow-hidden bg-[#06070a] ${className}`}
        role="img"
        aria-label={wallpaper.title}
      >
        <svg viewBox="0 0 1200 675" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <radialGradient id="mapGlow" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#991b1b" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#050507" stopOpacity="1" />
            </radialGradient>
          </defs>
          <rect width="1200" height="675" fill="url(#mapGlow)" />
          <g stroke="#27272a" strokeWidth="0.8">
            {[135, 270, 405, 540].map((y) => (
              <line key={y} x1="0" y1={y} x2="1200" y2={y} />
            ))}
            {[200, 400, 600, 800, 1000].map((x) => (
              <line key={x} x1={x} y1="0" x2={x} y2="675" />
            ))}
          </g>
          <g fill="#18181b" stroke="#ef4444" strokeOpacity="0.38" strokeWidth="1.2">
            <path d="M120,130 L280,105 L360,165 L285,295 L205,310 L145,215 Z" />
            <path d="M300,340 L390,355 L440,455 L385,595 L325,545 L295,415 Z" />
            <path d="M530,125 L665,110 L695,210 L555,230 Z" />
            <path d="M535,260 L660,255 L705,390 L635,535 L545,425 Z" />
            <path d="M700,115 L1035,130 L1065,245 L915,355 L745,335 L695,220 Z" />
            <path d="M920,455 L1060,445 L1085,555 L945,565 Z" />
          </g>
          {[
            [275, 195],
            [595, 165],
            [645, 190],
            [830, 290],
            [975, 225],
            [390, 430],
          ].map(([cx, cy], idx) => (
            <g key={idx}>
              <circle cx={cx} cy={cy} r="18" fill="#ef4444" fillOpacity="0.16" />
              <circle cx={cx} cy={cy} r="5" fill="#ef4444" />
            </g>
          ))}
        </svg>
      </div>
    );
  }

  // Default / midnight-silhouette
  return (
    <div
      className={`relative h-full w-full overflow-hidden bg-gradient-to-b from-[#090406] via-[#130608] to-[#030304] ${className}`}
      role="img"
      aria-label={wallpaper.title}
    >
      <svg viewBox="0 0 1200 675" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="midnightHalo" cx="50%" cy="48%" r="48%">
            <stop offset="0%" stopColor="#dc2626" stopOpacity="0.38" />
            <stop offset="60%" stopColor="#7f1d1d" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#030304" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1200" height="675" fill="url(#midnightHalo)" />
        <circle cx="600" cy="338" r="240" fill="#070709" stroke="#ef4444" strokeOpacity="0.45" strokeWidth="2.5" />
        <path d="M565 101 A 240 240 0 0 1 600 98" fill="none" stroke="#ef4444" strokeWidth="10" strokeLinecap="round" />
        <line x1="600" y1="350" x2="594" y2="185" stroke="#e4e4e7" strokeWidth="8" strokeLinecap="round" />
        <line x1="600" y1="356" x2="578" y2="118" stroke="#ef4444" strokeWidth="5" strokeLinecap="round" />
        <circle cx="600" cy="338" r="10" fill="#ef4444" />
      </svg>
    </div>
  );
};

export const EpicWallpaperGallery: React.FC<EpicWallpaperGalleryProps> = ({
  selectedHeroWallpaperId,
  onSelectHeroWallpaper,
  isLightSurface = false,
}) => {
  const [layoutMode, setLayoutMode] = useState<'desktop' | 'mobile'>('desktop');
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  useEffect(() => {
    if (viewerIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setViewerIndex(null);
      if (e.key === 'ArrowRight') setViewerIndex((i) => (i === null ? 0 : (i + 1) % EPIC_WALLPAPERS.length));
      if (e.key === 'ArrowLeft')
        setViewerIndex((i) =>
          i === null ? 0 : (i - 1 + EPIC_WALLPAPERS.length) % EPIC_WALLPAPERS.length
        );
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewerIndex]);

  const activeViewerWallpaper = viewerIndex !== null ? EPIC_WALLPAPERS[viewerIndex] : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className={`font-mono text-xs uppercase tracking-[0.2em] ${isLightSurface ? 'text-red-700' : 'text-red-400'}`}>
            Visual Archive · 8 Original Scenes
          </p>
          <h2 className={`mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight ${isLightSurface ? 'text-zinc-950' : 'text-white'}`}>
            Cinematic Wallpaper Gallery
          </h2>
          <p className={`mt-1 text-sm ${isLightSurface ? 'text-zinc-600' : 'text-zinc-400'}`}>
            Inspect each scene in Desktop or Mobile framing, open the full-screen viewer, or apply it as the monitoring backdrop.
          </p>
        </div>

        <div
          className={`inline-flex items-center gap-1 rounded-lg border p-1 self-start sm:self-auto ${
            isLightSurface ? 'border-zinc-200 bg-zinc-100' : 'border-zinc-800 bg-zinc-900/90'
          }`}
        >
          <button
            type="button"
            onClick={() => setLayoutMode('desktop')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              layoutMode === 'desktop'
                ? 'bg-red-600 text-white'
                : isLightSurface
                  ? 'text-zinc-600 hover:text-zinc-950'
                  : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Monitor className="h-3.5 w-3.5" />
            <span>Desktop (16:9)</span>
          </button>
          <button
            type="button"
            onClick={() => setLayoutMode('mobile')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              layoutMode === 'mobile'
                ? 'bg-red-600 text-white'
                : isLightSurface
                  ? 'text-zinc-600 hover:text-zinc-950'
                  : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            <span>Mobile (9:16)</span>
          </button>
        </div>
      </div>

      <div
        className={`grid gap-5 ${
          layoutMode === 'desktop'
            ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
            : 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-4'
        }`}
      >
        {EPIC_WALLPAPERS.map((wp, idx) => {
          const isHeroActive = wp.id === selectedHeroWallpaperId;
          return (
            <article
              key={wp.id}
              className={`group flex flex-col overflow-hidden rounded-xl border transition-all ${
                isHeroActive
                  ? 'border-red-500 ring-2 ring-red-500/25'
                  : isLightSurface
                    ? 'border-zinc-200 hover:border-zinc-400 bg-white'
                    : 'border-zinc-800 hover:border-zinc-600 bg-zinc-950/90'
              }`}
            >
              <div
                className={`relative w-full overflow-hidden ${
                  layoutMode === 'desktop' ? 'aspect-video' : 'aspect-[9/16]'
                }`}
              >
                <WallpaperArtwork
                  wallpaper={wp}
                  className="transition-transform duration-500 group-hover:scale-105"
                />
                <button
                  type="button"
                  onClick={() => setViewerIndex(idx)}
                  aria-label={`Open ${wp.title} full-screen`}
                  className="absolute top-2.5 right-2.5 rounded-lg border border-white/15 bg-black/65 p-2 text-white backdrop-blur-md opacity-90 hover:bg-red-600 transition-colors"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                <div>
                  <div className={`flex items-center justify-between gap-2 text-[11px] font-mono ${isLightSurface ? 'text-zinc-500' : 'text-zinc-400'}`}>
                    <span>{wp.category}</span>
                    <span>#{String(idx + 1).padStart(2, '0')}</span>
                  </div>
                  <h3 className={`mt-1 font-display text-sm font-semibold ${isLightSurface ? 'text-zinc-950' : 'text-white'}`}>
                    {wp.title}
                  </h3>
                  <p className={`mt-0.5 text-xs line-clamp-2 ${isLightSurface ? 'text-zinc-600' : 'text-zinc-400'}`}>
                    {wp.description}
                  </p>
                </div>

                <div className={`flex items-center gap-2 pt-2 border-t ${isLightSurface ? 'border-zinc-200' : 'border-zinc-800/80'}`}>
                  <button
                    type="button"
                    onClick={() => setViewerIndex(idx)}
                    className={`flex-1 rounded-lg border py-1.5 text-xs font-medium transition-colors ${
                      isLightSurface
                        ? 'border-zinc-300 text-zinc-700 hover:bg-zinc-100'
                        : 'border-zinc-700 text-zinc-200 hover:bg-zinc-800'
                    }`}
                  >
                    Inspect
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectHeroWallpaper(wp.id)}
                    className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                      isHeroActive
                        ? 'bg-red-600 text-white'
                        : isLightSurface
                          ? 'bg-zinc-900 text-white hover:bg-red-600'
                          : 'bg-zinc-800 text-zinc-100 hover:bg-red-600'
                    }`}
                  >
                    {isHeroActive ? 'Active Scene' : 'Use Backdrop'}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Fullscreen Image Viewer */}
      {activeViewerWallpaper && viewerIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Fullscreen wallpaper: ${activeViewerWallpaper.title}`}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/95 p-4 sm:p-8"
        >
          <div className="fixed top-4 left-4 right-4 z-20 flex items-center justify-between">
            <div>
              <p className="font-mono text-xs text-red-400">
                {viewerIndex + 1} / {EPIC_WALLPAPERS.length} · {activeViewerWallpaper.category}
              </p>
              <h3 className="font-display text-lg font-bold text-white">
                {activeViewerWallpaper.title} — {activeViewerWallpaper.subtitle}
              </h3>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onSelectHeroWallpaper(activeViewerWallpaper.id);
                  setViewerIndex(null);
                }}
                className="rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-500"
              >
                Set as Main Backdrop
              </button>
              <button
                type="button"
                onClick={() => setViewerIndex(null)}
                aria-label="Close wallpaper viewer"
                className="rounded-lg border border-white/20 bg-black/70 p-2 text-white hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="relative flex w-full max-w-6xl items-center justify-center">
            <button
              type="button"
              onClick={() =>
                setViewerIndex((viewerIndex - 1 + EPIC_WALLPAPERS.length) % EPIC_WALLPAPERS.length)
              }
              aria-label="Previous wallpaper"
              className="absolute left-2 sm:left-4 z-10 rounded-full border border-white/20 bg-black/65 p-3 text-white hover:bg-red-600 transition-colors"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <div
              className={`overflow-hidden rounded-2xl border border-zinc-800 shadow-2xl transition-all duration-300 ${
                layoutMode === 'desktop' ? 'aspect-video w-full' : 'aspect-[9/16] h-[75vh]'
              }`}
            >
              <WallpaperArtwork wallpaper={activeViewerWallpaper} />
            </div>

            <button
              type="button"
              onClick={() => setViewerIndex((viewerIndex + 1) % EPIC_WALLPAPERS.length)}
              aria-label="Next wallpaper"
              className="absolute right-2 sm:right-4 z-10 rounded-full border border-white/20 bg-black/65 p-3 text-white hover:bg-red-600 transition-colors"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          <p className="mt-4 max-w-2xl text-center text-xs sm:text-sm text-zinc-400">
            {activeViewerWallpaper.description}
          </p>
        </div>
      )}
    </div>
  );
};
