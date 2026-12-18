import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Eye, Heart, Maximize2, Search } from 'lucide-react';
import { formatClockStrings } from '../engine/timeEngine';
import {
  type ClockThemeDefinition,
  THEME_CATEGORIES,
  THEME_REGISTRY,
  type ThemeCategory,
} from '../themes/themeRegistry';
import type { GeneralSettings } from '../types/clock';
import { ClockVisuals } from './ClockVisuals';
import { FullScreenOverlay } from './FullScreenOverlay';
import { ThemeBackdrop } from './ThemeBackdrop';

interface ThemeGalleryViewProps {
  nowMs: number;
  settings: GeneralSettings;
  activeThemeId: string;
  favouriteThemeIds: string[];
  recentThemeIds: string[];
  onToggleFavourite: (themeId: string) => void;
  onApplyTheme: (theme: ClockThemeDefinition) => void;
}

export const ThemeGalleryView: React.FC<ThemeGalleryViewProps> = ({
  nowMs,
  settings,
  activeThemeId,
  favouriteThemeIds,
  recentThemeIds,
  onToggleFavourite,
  onApplyTheme,
}) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | 'Favourites' | 'Recent' | ThemeCategory>('All');
  const [sortAlpha, setSortAlpha] = useState(false);
  const [previewTheme, setPreviewTheme] = useState<ClockThemeDefinition | null>(null);
  const [fullscreenTheme, setFullscreenTheme] = useState<ClockThemeDefinition | null>(null);

  const timeMini = formatClockStrings(nowMs, settings.timeZone, {
    use24Hour: settings.use24Hour,
    showSeconds: false,
  });

  const filteredThemes = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = THEME_REGISTRY.filter((theme) => {
      if (selectedCategory === 'Favourites') {
        if (!favouriteThemeIds.includes(theme.id)) return false;
      } else if (selectedCategory === 'Recent') {
        if (!recentThemeIds.includes(theme.id)) return false;
      } else if (selectedCategory !== 'All') {
        const matchesCat =
          theme.category === selectedCategory ||
          theme.secondaryCategories?.includes(selectedCategory);
        if (!matchesCat) return false;
      }

      if (!q) return true;
      return (
        theme.title.toLowerCase().includes(q) ||
        theme.description.toLowerCase().includes(q) ||
        theme.category.toLowerCase().includes(q)
      );
    });

    if (selectedCategory === 'Recent' && !sortAlpha) {
      list = [...list].sort(
        (a, b) => recentThemeIds.indexOf(a.id) - recentThemeIds.indexOf(b.id)
      );
    } else if (sortAlpha) {
      list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    }

    return list;
  }, [favouriteThemeIds, recentThemeIds, search, selectedCategory, sortAlpha]);

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-8 space-y-7">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
            Theme Gallery ({THEME_REGISTRY.length} Designs)
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Explore 10 Doomsday variants, 25 studio environments, and 6 original superhero-inspired displays.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSortAlpha((v) => !v)}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
              sortAlpha
                ? 'border-emerald-600 bg-emerald-600/15 text-emerald-700 dark:text-emerald-300'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
            }`}
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            <span>{sortAlpha ? 'A–Z Sorted' : 'Curated Order'}</span>
          </button>
        </div>
      </div>

      {/* Search & Category Filter Tabs */}
      <div className="space-y-3">
        <div className="relative max-w-xl">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search themes by name, style, or mood..."
            aria-label="Search clock themes"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['All', 'Favourites', 'Recent', ...THEME_CATEGORIES.slice(1)] as const).map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Preview Spotlight Banner */}
      {previewTheme && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-lg">
          <div className="relative flex min-h-[340px] flex-col items-center justify-center px-6 py-10">
            <ThemeBackdrop theme={previewTheme} animationsEnabled={!settings.reducedMotion} />
            <div className="relative z-10">
              <ClockVisuals
                nowMs={nowMs}
                timeZone={settings.timeZone}
                clockType={previewTheme.defaultClockType}
                use24Hour={settings.use24Hour}
                showSeconds={settings.showSeconds}
                showDate={settings.showDate}
                fontFamily={previewTheme.defaultFont}
                fontWeight={600}
                fontSizeScale={0.9}
                textColor={previewTheme.textColor}
                mutedColor={previewTheme.mutedColor}
                accentColor={previewTheme.accentColor}
                surfaceBg={previewTheme.surfaceBg}
                borderColor={previewTheme.borderColor}
                glowIntensity={0.75}
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 px-5 py-3.5 border-t border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-950 dark:text-white">
                {previewTheme.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {previewTheme.category} · {previewTheme.description}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFullscreenTheme(previewTheme)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span>Fullscreen</span>
              </button>
              <button
                type="button"
                onClick={() => onApplyTheme(previewTheme)}
                className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                Apply Theme
              </button>
              <button
                type="button"
                onClick={() => setPreviewTheme(null)}
                className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Theme Grid */}
      {filteredThemes.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 py-14 text-center text-sm text-slate-500 dark:text-slate-400">
          No themes match your current search or category filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredThemes.map((theme) => {
            const isActive = theme.id === activeThemeId;
            const isFav = favouriteThemeIds.includes(theme.id);
            return (
              <article
                key={theme.id}
                className={`group flex flex-col overflow-hidden rounded-xl border transition-colors ${
                  isActive
                    ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                } bg-white dark:bg-slate-900/80`}
              >
                {/* Live Miniature Stage */}
                <div className="relative h-44 w-full overflow-hidden">
                  <ThemeBackdrop theme={theme} compact animationsEnabled={false} />
                  <div className="relative z-10 flex h-full flex-col items-center justify-center px-4 text-center">
                    <span
                      className="font-mono text-2xl sm:text-3xl font-bold tabular-nums tracking-tight"
                      style={{ color: theme.textColor }}
                    >
                      {timeMini.timeText} {timeMini.period ?? ''}
                    </span>
                    <span className="mt-1 text-[11px] font-medium" style={{ color: theme.mutedColor }}>
                      {theme.defaultClockType.toUpperCase()}
                    </span>
                  </div>
                </div>

                {/* Metadata & Actions */}
                <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-base font-semibold text-slate-950 dark:text-white">
                        {theme.title}
                      </h3>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {theme.category}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {theme.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPreviewTheme(theme)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Preview</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleFavourite(theme.id)}
                        aria-label={isFav ? `Remove ${theme.title} from favourites` : `Favourite ${theme.title}`}
                        className={`rounded-lg border p-1.5 transition-colors ${
                          isFav
                            ? 'border-rose-500/40 bg-rose-50 dark:bg-rose-950/30 text-rose-500'
                            : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-500'
                        }`}
                      >
                        <Heart className={`h-3.5 w-3.5 ${isFav ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onApplyTheme(theme)}
                      className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        isActive
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-900 dark:bg-slate-800 text-white hover:bg-emerald-600'
                      }`}
                    >
                      {isActive ? 'Active' : 'Apply'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Fullscreen Preview */}
      <FullScreenOverlay
        isOpen={Boolean(fullscreenTheme)}
        onClose={() => setFullscreenTheme(null)}
        ariaLabel={fullscreenTheme ? `${fullscreenTheme.title} full-screen clock` : 'Full-screen theme'}
      >
        {fullscreenTheme && (
          <div className="relative flex min-h-screen w-full items-center justify-center px-6">
            <ThemeBackdrop theme={fullscreenTheme} animationsEnabled={!settings.reducedMotion} />
            <div className="relative z-10">
              <ClockVisuals
                nowMs={nowMs}
                timeZone={settings.timeZone}
                clockType={fullscreenTheme.defaultClockType}
                use24Hour={settings.use24Hour}
                showSeconds={settings.showSeconds}
                showDate={settings.showDate}
                fontFamily={fullscreenTheme.defaultFont}
                fontWeight={600}
                fontSizeScale={1.15}
                textColor={fullscreenTheme.textColor}
                mutedColor={fullscreenTheme.mutedColor}
                accentColor={fullscreenTheme.accentColor}
                surfaceBg={fullscreenTheme.surfaceBg}
                borderColor={fullscreenTheme.borderColor}
                glowIntensity={0.8}
              />
            </div>
          </div>
        )}
      </FullScreenOverlay>
    </section>
  );
};
