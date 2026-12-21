import React, { useMemo, useState } from 'react';
import { Check, Heart, Shuffle } from 'lucide-react';
import {
  CINEMATIC_THEME_CATEGORIES,
  CINEMATIC_THEMES,
  type CinematicThemeCategory,
  type CinematicThemeItem,
} from '../data/cinematicThemes';

interface MultiThemeSwitcherProps {
  activeThemeId: string;
  favoriteThemeIds: string[];
  isLightSurface: boolean;
  onSelectTheme: (themeId: string) => void;
  onToggleFavorite: (themeId: string) => void;
}

export const MultiThemeSwitcher: React.FC<MultiThemeSwitcherProps> = ({
  activeThemeId,
  favoriteThemeIds,
  isLightSurface,
  onSelectTheme,
  onToggleFavorite,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<
    'All' | 'Favorites' | CinematicThemeCategory
  >('All');

  const filteredThemes = useMemo(() => {
    if (selectedCategory === 'All') return CINEMATIC_THEMES;
    if (selectedCategory === 'Favorites') {
      return CINEMATIC_THEMES.filter((t) => favoriteThemeIds.includes(t.id));
    }
    return CINEMATIC_THEMES.filter((t) => t.category === selectedCategory);
  }, [selectedCategory, favoriteThemeIds]);

  const handleRandomTheme = () => {
    const candidates = CINEMATIC_THEMES.filter((t) => t.id !== activeThemeId);
    const pool = candidates.length > 0 ? candidates : CINEMATIC_THEMES;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    onSelectTheme(pick.id);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p
            className={`font-mono text-xs uppercase tracking-[0.2em] ${
              isLightSurface ? 'text-red-700' : 'text-red-400'
            }`}
          >
            {CINEMATIC_THEME_CATEGORIES.length - 1} Categories · {CINEMATIC_THEMES.length} Distinct Experiences
          </p>
          <h2
            className={`mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight ${
              isLightSurface ? 'text-zinc-950' : 'text-white'
            }`}
          >
            Cinematic Wallpaper & Theme Switcher
          </h2>
          <p className={`mt-1 text-sm ${isLightSurface ? 'text-zinc-600' : 'text-zinc-400'}`}>
            Switch editions instantly with multiple wallpapers per theme, custom uploads, and live blur or overlay controls.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setSelectedCategory((prev) => (prev === 'Favorites' ? 'All' : 'Favorites'))
            }
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              selectedCategory === 'Favorites'
                ? 'border-red-600 bg-red-600 text-white'
                : isLightSurface
                  ? 'border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-100'
                  : 'border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800'
            }`}
          >
            <Heart
              className={`h-3.5 w-3.5 ${
                selectedCategory === 'Favorites' ? 'fill-white' : 'text-red-500'
              }`}
            />
            <span>Favorites ({favoriteThemeIds.length})</span>
          </button>

          <button
            type="button"
            onClick={handleRandomTheme}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              isLightSurface
                ? 'border-zinc-900 bg-zinc-900 text-white hover:bg-zinc-800'
                : 'border-amber-500/40 bg-red-600 text-white hover:bg-red-500'
            }`}
          >
            <Shuffle className="h-3.5 w-3.5" />
            <span>Random Theme</span>
          </button>
        </div>
      </div>

      {/* Category Filter Strip */}
      <div className="flex flex-wrap items-center gap-1.5">
        {CINEMATIC_THEME_CATEGORIES.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? isLightSurface
                    ? 'border-zinc-900 bg-zinc-900 text-white'
                    : 'border-red-500 bg-red-600 text-white'
                  : isLightSurface
                    ? 'border-zinc-200 bg-zinc-100 text-zinc-700 hover:border-zinc-400'
                    : 'border-zinc-800 bg-zinc-900/80 text-zinc-400 hover:text-white hover:border-zinc-700'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Theme Preview Grid */}
      {filteredThemes.length === 0 ? (
        <div
          className={`rounded-xl border p-8 text-center text-sm ${
            isLightSurface
              ? 'border-zinc-200 bg-zinc-50 text-zinc-600'
              : 'border-zinc-800 bg-zinc-950 text-zinc-400'
          }`}
        >
          No favorite themes saved yet. Click the heart button on any theme preview to save it.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredThemes.map((theme: CinematicThemeItem) => {
            const isActive = theme.id === activeThemeId;
            const isFav = favoriteThemeIds.includes(theme.id);
            const minimalWhiteCard = theme.id === 'minimal-white';

            return (
              <div
                key={theme.id}
                className={`group relative overflow-hidden rounded-xl border transition-all duration-300 ${
                  isActive
                    ? isLightSurface
                      ? 'border-zinc-950 ring-2 ring-zinc-950/25'
                      : 'border-red-500 ring-2 ring-red-500/35'
                    : isLightSurface
                      ? 'border-zinc-200 hover:border-zinc-400'
                      : 'border-zinc-800 hover:border-zinc-600'
                }`}
              >
                {/* Main Clickable Theme Card Preview (16:9 Widescreen) */}
                <button
                  type="button"
                  onClick={() => onSelectTheme(theme.id)}
                  className="relative block aspect-video w-full overflow-hidden text-left focus-visible:outline-2 focus-visible:outline-red-500"
                >
                  {theme.imageUrl ? (
                    <img
                      src={theme.imageUrl}
                      alt={`${theme.name} wallpaper preview`}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div
                      className={`h-full w-full ${
                        minimalWhiteCard ? 'bg-white' : 'bg-black'
                      }`}
                    />
                  )}

                  {/* Contrast Scrim */}
                  {theme.imageUrl && (
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/15"
                    />
                  )}

                  {/* Theme Name Over Preview */}
                  <div className="absolute inset-x-0 bottom-0 p-3.5 pr-12">
                    <div
                      className={`flex items-center gap-1.5 text-[11px] font-mono ${
                        minimalWhiteCard ? 'text-zinc-600' : 'text-zinc-300'
                      }`}
                    >
                      <span>{theme.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {theme.isMinimal
                          ? 'Plain Minimal'
                          : `${theme.wallpapers.length} Wallpapers`}
                      </span>
                    </div>
                    <h3
                      className={`mt-0.5 font-display text-sm font-bold leading-snug ${
                        minimalWhiteCard ? 'text-zinc-950' : 'text-white'
                      }`}
                    >
                      {theme.name}
                    </h3>
                    {!theme.isMinimal && (
                      <p className="mt-0.5 text-[11px] text-zinc-300/85 truncate">
                        {theme.subtitle}
                      </p>
                    )}
                  </div>
                </button>

                {/* Active Checkmark */}
                {isActive && (
                  <span
                    className="pointer-events-none absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-white shadow"
                    style={{
                      backgroundColor:
                        theme.accentHex === '#ffffff' ? '#18181b' : theme.accentHex,
                    }}
                  >
                    <Check className="h-3 w-3" />
                    <span>Active</span>
                  </span>
                )}

                {/* Favorite Button */}
                <button
                  type="button"
                  onClick={() => onToggleFavorite(theme.id)}
                  aria-label={
                    isFav ? `Remove ${theme.name} from favorites` : `Save ${theme.name} to favorites`
                  }
                  className={`absolute top-2.5 right-2.5 rounded-lg border p-2 transition-colors ${
                    minimalWhiteCard
                      ? 'border-zinc-300 bg-zinc-100/90 text-zinc-700 hover:text-red-600'
                      : 'border-white/15 bg-black/65 text-zinc-200 backdrop-blur-md hover:text-red-400'
                  }`}
                >
                  <Heart className={`h-3.5 w-3.5 ${isFav ? 'fill-red-500 text-red-500' : ''}`} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
