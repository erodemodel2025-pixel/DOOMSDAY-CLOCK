import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  Film,
  ImagePlus,
  Maximize2,
  Palette,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  Trash2,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { audioEngine, TICK_SOUND_STYLES } from '../audio/audioEngine';
import { type CinematicThemeItem } from '../data/cinematicThemes';
import {
  DOOMSDAY_FAQS,
  DOOMSDAY_HISTORICAL_TIMELINE,
  EPIC_WALLPAPERS,
  GLOBAL_AWARENESS_STATS,
  GLOBAL_CHALLENGES,
  OFFICIAL_BULLETIN_STATUS,
} from '../data/doomsdayBulletinData';
import { formatClockStrings } from '../engine/timeEngine';
import type {
  DoomsdayConfig,
  FontFamilyChoice,
  GeneralSettings,
  TickSoundStyle,
  WallpaperAppearance,
} from '../types/clock';
import { DoomsdayAnalogMonument } from './DoomsdayAnalogMonument';
import { DoomsdayClockView } from './DoomsdayClockView';
import { EpicWallpaperGallery, WallpaperArtwork } from './EpicWallpaperGallery';
import { FullScreenOverlay } from './FullScreenOverlay';
import { GlobalThreatMap } from './GlobalThreatMap';
import { MultiThemeSwitcher } from './MultiThemeSwitcher';
import { ThemeEffectsOverlay } from './ThemeEffectsOverlay';

interface DoomsdayFinalSecondViewProps {
  nowMs: number;
  settings: GeneralSettings;
  doomsdayConfig: DoomsdayConfig;
  onUpdateDoomsdayConfig: (patch: Partial<DoomsdayConfig>) => void;
  onResetDoomsdayConfig: () => void;
  onReplayIntro: () => void;
  // Multi-theme & wallpaper customization state
  activeTheme: CinematicThemeItem;
  favoriteThemeIds: string[];
  onSelectTheme: (themeId: string) => void;
  onToggleFavoriteTheme: (themeId: string) => void;
  activeWallpaperIndex: number;
  onSelectWallpaperIndex: (index: number) => void;
  wallpaperAppearance: WallpaperAppearance;
  onUpdateWallpaperAppearance: (patch: Partial<WallpaperAppearance>) => void;
  onResetWallpaperAppearance: () => void;
  customWallpaperUrl: string | null;
  onUploadCustomWallpaper: (file: File) => Promise<void>;
  onRemoveCustomWallpaper: () => Promise<void>;
  // Persistent root audio state (independent of route/theme/countdown)
  tickEnabled: boolean;
  tickVolume: number;
  doomsdayTickStyle: TickSoundStyle;
  ambienceEnabled: boolean;
  ambienceVolume: number;
  masterMuted: boolean;
  tickPulse: boolean;
  onToggleTick: () => void;
  onTickVolumeChange: (v: number) => void;
  onDoomsdayTickStyleChange: (style: TickSoundStyle) => void;
  onToggleAmbience: () => void;
  onAmbienceVolumeChange: (v: number) => void;
  onToggleMasterMute: () => void;
  // Live session countdown controls (triggers TIME HAS RUN OUT at 0)
  countdownRemainingSec: number;
  countdownDurationSec: number;
  countdownRunning: boolean;
  onStartCountdown: () => void;
  onPauseCountdown: () => void;
  onResetCountdown: () => void;
  onSelectCountdownPreset: (seconds: number) => void;
  onTriggerTimeUpPreview: () => void;
}

function formatHms(totalSec: number): string {
  const clamped = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  return `${String(hrs).padStart(2, '0')} : ${String(mins).padStart(2, '0')} : ${String(secs).padStart(2, '0')}`;
}

function getThemeFontClass(font: FontFamilyChoice): string {
  switch (font) {
    case 'cinzel':
      return 'font-cinzel';
    case 'mono':
      return 'font-mono';
    case 'sans':
      return 'font-sans';
    default:
      return 'font-display';
  }
}

export const DoomsdayFinalSecondView: React.FC<DoomsdayFinalSecondViewProps> = ({
  nowMs,
  settings,
  doomsdayConfig,
  onUpdateDoomsdayConfig,
  onResetDoomsdayConfig,
  onReplayIntro,
  activeTheme,
  favoriteThemeIds,
  onSelectTheme,
  onToggleFavoriteTheme,
  activeWallpaperIndex,
  onSelectWallpaperIndex,
  wallpaperAppearance,
  onUpdateWallpaperAppearance,
  onResetWallpaperAppearance,
  customWallpaperUrl,
  onUploadCustomWallpaper,
  onRemoveCustomWallpaper,
  tickEnabled,
  tickVolume,
  doomsdayTickStyle,
  ambienceEnabled,
  ambienceVolume,
  masterMuted,
  tickPulse,
  onToggleTick,
  onTickVolumeChange,
  onDoomsdayTickStyleChange,
  onToggleAmbience,
  onAmbienceVolumeChange,
  onToggleMasterMute,
  countdownRemainingSec,
  countdownDurationSec,
  countdownRunning,
  onStartCountdown,
  onPauseCountdown,
  onResetCountdown,
  onSelectCountdownPreset,
  onTriggerTimeUpPreview,
}) => {
  const [subMode, setSubMode] = useState<'monitoring' | 'custom-countdown'>('monitoring');
  const [liveSweep, setLiveSweep] = useState(true);
  const [darkEffects, setDarkEffects] = useState(true);
  const [heroWallpaperOverrideId, setHeroWallpaperOverrideId] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedChallengeId, setSelectedChallengeId] = useState(GLOBAL_CHALLENGES[0].id);
  const [timelineFilter, setTimelineFilter] = useState<'all' | 'closer' | 'safer'>('all');
  const [selectedTimelineYear, setSelectedTimelineYear] = useState<number>(2026);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const isLight = Boolean(activeTheme.isLight);
  const isMinimal = Boolean(activeTheme.isMinimal);
  const accentHex = isLight ? '#dc2626' : activeTheme.accentHex === '#ffffff' ? '#ef4444' : activeTheme.accentHex;
  const headingFont = getThemeFontClass(activeTheme.fontFamily);

  // Use custom uploaded wallpaper, archival override, or active theme's selected wallpaper variation
  const heroWallpaperObj = useMemo(() => {
    if (heroWallpaperOverrideId) {
      return EPIC_WALLPAPERS.find((w) => w.id === heroWallpaperOverrideId) ?? null;
    }
    return null;
  }, [heroWallpaperOverrideId]);

  const themeWallpaperOption =
    activeTheme.wallpapers.length > 0
      ? activeTheme.wallpapers[activeWallpaperIndex % activeTheme.wallpapers.length]
      : null;

  const effectiveHeroImageUrl =
    wallpaperAppearance.useCustomWallpaper && customWallpaperUrl
      ? customWallpaperUrl
      : isMinimal
        ? null
        : heroWallpaperObj?.imageUrl ?? themeWallpaperOption?.imageUrl ?? activeTheme.imageUrl;

  const handleCustomFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Please choose an image file (JPG, PNG, or WebP).');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('Image must be 10 MB or smaller.');
      return;
    }
    setUploadError(null);
    setHeroWallpaperOverrideId(null);
    try {
      await onUploadCustomWallpaper(file);
    } catch {
      setUploadError('Could not save this image locally. Try another file.');
    }
  };

  const wpRedCity = EPIC_WALLPAPERS[1];
  const wpEarth = EPIC_WALLPAPERS[2];
  const wpControlRoom = EPIC_WALLPAPERS[3];
  const wpMechanism = EPIC_WALLPAPERS[4];
  const wpUnderground = EPIC_WALLPAPERS[6];

  const localInfo = formatClockStrings(nowMs, settings.timeZone, {
    use24Hour: settings.use24Hour,
    showSeconds: true,
    dateFormat: 'medium',
  });
  const utcInfo = formatClockStrings(nowMs, 'UTC', {
    use24Hour: true,
    showSeconds: true,
  });

  const activeChallenge = useMemo(
    () => GLOBAL_CHALLENGES.find((c) => c.id === selectedChallengeId) ?? GLOBAL_CHALLENGES[0],
    [selectedChallengeId]
  );

  const filteredTimeline = useMemo(() => {
    if (timelineFilter === 'all') return DOOMSDAY_HISTORICAL_TIMELINE;
    return DOOMSDAY_HISTORICAL_TIMELINE.filter((item) => item.direction === timelineFilter);
  }, [timelineFilter]);

  const activeTimelineItem = useMemo(
    () =>
      DOOMSDAY_HISTORICAL_TIMELINE.find((t) => t.year === selectedTimelineYear) ??
      DOOMSDAY_HISTORICAL_TIMELINE[DOOMSDAY_HISTORICAL_TIMELINE.length - 1],
    [selectedTimelineYear]
  );

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  if (subMode === 'custom-countdown') {
    return (
      <div className="bg-[#050607] text-white min-h-screen">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 pt-6">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
              Custom Countdown Studio · 10 Variants
            </p>
            <h2 className="font-display text-xl font-bold text-white">
              Fictional Customizable Doomsday Countdown
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setSubMode('monitoring')}
            className="rounded-lg border border-red-500/40 bg-red-950/40 px-4 py-2 text-xs font-semibold text-red-200 hover:bg-red-900/50 transition-colors"
          >
            Return to Bulletin Monitoring System (85s)
          </button>
        </div>

        <DoomsdayClockView
          nowMs={nowMs}
          config={doomsdayConfig}
          onUpdateConfig={onUpdateDoomsdayConfig}
          onResetConfig={onResetDoomsdayConfig}
          reducedMotion={settings.reducedMotion}
        />
      </div>
    );
  }

  // Theme-adaptive surface classes (strict WCAG contrast on Minimal White, Pure Black, and all 15 rich dark themes)
  const rootSurfaceClass = isLight
    ? 'bg-white text-zinc-950'
    : isMinimal
      ? 'bg-black text-white'
      : 'bg-[#050507] text-zinc-100';

  const cardSurfaceClass = isLight
    ? 'border-zinc-200 bg-white/95'
    : isMinimal
      ? 'border-zinc-800 bg-black'
      : 'border-zinc-800 bg-zinc-950/85 backdrop-blur-md';

  const mutedTextClass = isLight ? 'text-zinc-600' : 'text-zinc-400';
  const bodyTextClass = isLight ? 'text-zinc-700' : 'text-zinc-300';
  const sectionBorderClass = isLight ? 'border-zinc-200' : 'border-zinc-900';

  return (
    <div
      className={`relative min-h-screen overflow-x-hidden transition-colors duration-500 ${rootSurfaceClass}`}
    >
      {/* Subtle scanline effect for non-minimal dark themes when enabled */}
      {!isMinimal && darkEffects && !settings.reducedMotion && activeTheme.effectStyle === 'scanlines' && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-20 opacity-[0.04]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(255,255,255,0.4) 0px, rgba(255,255,255,0.4) 1px, transparent 1px, transparent 3px)',
          }}
        />
      )}

      {/* Sticky Section & Theme Bar */}
      <div
        className={`border-b backdrop-blur-md transition-colors duration-300 ${
          isLight
            ? 'border-zinc-200 bg-white/90'
            : 'border-zinc-800/90 bg-zinc-950/90'
        }`}
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs">
          <nav
            aria-label="Doomsday briefing sections"
            className={`flex flex-wrap items-center gap-x-4 gap-y-1 ${mutedTextClass}`}
          >
            {[
              { id: 'sec-clock', label: 'The Clock' },
              { id: 'sec-themes', label: 'Themes' },
              { id: 'sec-science', label: 'Science' },
              { id: 'sec-challenges', label: 'Challenges' },
              { id: 'sec-map', label: 'Global Map' },
              { id: 'sec-timeline', label: 'Timeline' },
              { id: 'sec-wallpapers', label: 'Wallpapers' },
              { id: 'sec-faq', label: 'FAQ' },
            ].map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => scrollToSection(link.id)}
                className={`transition-colors whitespace-nowrap py-1 ${
                  isLight ? 'hover:text-zinc-950' : 'hover:text-red-400'
                }`}
              >
                {link.label}
              </button>
            ))}
          </nav>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => scrollToSection('sec-themes')}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 font-medium transition-colors whitespace-nowrap ${
                isLight
                  ? 'border-zinc-300 bg-zinc-100 text-zinc-900 hover:bg-zinc-200'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-200 hover:border-zinc-700'
              }`}
            >
              <Palette className="h-3.5 w-3.5" style={{ color: accentHex }} />
              <span>Theme: {activeTheme.name}</span>
            </button>
            <button
              type="button"
              onClick={onReplayIntro}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 transition-colors whitespace-nowrap ${
                isLight
                  ? 'border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-white hover:border-zinc-700'
              }`}
            >
              <Film className="h-3.5 w-3.5 text-red-500" />
              <span>Replay Intro</span>
            </button>
            <button
              type="button"
              onClick={() => setSubMode('custom-countdown')}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 font-medium transition-colors whitespace-nowrap ${
                isLight
                  ? 'border-emerald-600/30 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  : 'border-emerald-500/35 bg-emerald-950/30 text-emerald-300 hover:bg-emerald-900/40'
              }`}
            >
              <Sliders className="h-3.5 w-3.5" />
              <span>Custom Date Timer</span>
            </button>
          </div>
        </div>
      </div>

      {/* ================= 1. HERO: DOOMSDAY MONUMENT & PERSISTENT AUDIO + COUNTDOWN ================= */}
      <section id="sec-clock" className={`relative overflow-hidden border-b ${sectionBorderClass}`}>
        {/* Active Theme Backdrop (Only Minimal themes omit imagery unless custom wallpaper uploaded) */}
        {(!isMinimal || (wallpaperAppearance.useCustomWallpaper && customWallpaperUrl)) && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-700">
            {heroWallpaperObj && !heroWallpaperObj.imageUrl && !(wallpaperAppearance.useCustomWallpaper && customWallpaperUrl) ? (
              <WallpaperArtwork wallpaper={heroWallpaperObj} className="opacity-45" />
            ) : (
              effectiveHeroImageUrl && (
                <img
                  key={effectiveHeroImageUrl}
                  src={effectiveHeroImageUrl}
                  alt={activeTheme.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-all duration-700"
                  style={{
                    opacity: wallpaperAppearance.opacity,
                    filter:
                      wallpaperAppearance.blurPx > 0
                        ? `blur(${wallpaperAppearance.blurPx}px)`
                        : undefined,
                    transform: wallpaperAppearance.blurPx > 0 ? 'scale(1.06)' : undefined,
                  }}
                />
              )
            )}
            <div
              className="absolute inset-0 transition-all duration-500"
              style={{
                background: isLight
                  ? `linear-gradient(to bottom, rgba(255,255,255,${Math.max(0.55, wallpaperAppearance.overlayDarkness)}), rgba(255,255,255,0.92))`
                  : `radial-gradient(circle at 46% 42%, ${activeTheme.glowRgba} 0%, rgba(5, 5, 7, ${wallpaperAppearance.overlayDarkness}) 58%, rgba(5, 5, 7, ${Math.min(0.98, wallpaperAppearance.overlayDarkness + 0.22)}) 100%)`,
              }}
            />
            {darkEffects && !isMinimal && (
              <ThemeEffectsOverlay
                effectStyle={activeTheme.effectStyle}
                accentHex={activeTheme.accentHex}
                secondaryHex={activeTheme.secondaryHex}
                reducedMotion={settings.reducedMotion}
              />
            )}
          </div>
        )}

        <div className="relative z-10 mx-auto max-w-7xl px-4 py-10 sm:py-14 lg:py-16">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
            {/* Left: Monumental Analog Doomsday Clock */}
            <div className="lg:col-span-6 flex flex-col items-center">
              <DoomsdayAnalogMonument
                nowMs={nowMs}
                liveSecondsSweep={liveSweep}
                darkEffectsEnabled={darkEffects}
                tickPulseActive={tickPulse}
                accentColor={activeTheme.accentHex}
                isLightSurface={isLight}
              />
            </div>

            {/* Right: Bulletin Status, Continuous Audio Console & Live Mission Countdown */}
            <div className="lg:col-span-6 space-y-5">
              <div className="space-y-2">
                <p
                  className="font-mono text-xs uppercase tracking-[0.22em]"
                  style={{ color: isLight ? '#b91c1c' : accentHex }}
                >
                  {OFFICIAL_BULLETIN_STATUS.organization} · {OFFICIAL_BULLETIN_STATUS.announcedDate}
                </p>
                <h1
                  className={`${headingFont} text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-none text-balance ${
                    isLight ? 'text-zinc-950' : 'text-white'
                  }`}
                >
                  <span style={{ color: accentHex }} className="tabular-nums">
                    85
                  </span>{' '}
                  Seconds to Midnight
                </h1>
                <p className={`text-sm sm:text-base leading-relaxed max-w-xl ${bodyTextClass}`}>
                  {OFFICIAL_BULLETIN_STATUS.summary}
                </p>
              </div>

              {/* Synchronized UTC / Local Clock + Honest Symbolic Clarification */}
              <div className={`rounded-xl border p-4 space-y-2 ${cardSurfaceClass}`}>
                <div className={`flex flex-wrap items-center justify-between gap-2 text-xs font-mono ${mutedTextClass}`}>
                  <span>
                    UTC: <strong className={isLight ? 'text-zinc-950' : 'text-zinc-100'}>{utcInfo.timeText}</strong>
                  </span>
                  <span>
                    LOCAL ({settings.timeZone}):{' '}
                    <strong className={isLight ? 'text-zinc-950' : 'text-zinc-100'}>
                      {localInfo.timeText} {localInfo.period ?? ''}
                    </strong>
                  </span>
                </div>
                <p className={`text-xs leading-relaxed ${mutedTextClass}`}>
                  <strong>Clarification:</strong> 85 seconds to midnight is the Bulletin’s official published setting (Jan 27, 2026), separate from any live interactive countdown timer started below.
                </p>
              </div>

              {/* Live Mission Countdown Console (Reaching 0 triggers "TIME HAS RUN OUT." + Superhero Fanfare) */}
              <div className={`rounded-xl border p-4 sm:p-5 space-y-3.5 ${cardSurfaceClass}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className={`font-display text-sm font-semibold ${isLight ? 'text-zinc-950' : 'text-white'}`}>
                      Live Countdown Trigger Console
                    </h2>
                    <p className={`text-xs ${mutedTextClass}`}>
                      Ticking continues independently even when this countdown is paused or navigating themes.
                    </p>
                  </div>
                  <span
                    className={`font-mono text-2xl sm:text-3xl font-bold tabular-nums transition-all duration-300 ${
                      !isLight ? activeTheme.countdownGlowClass : ''
                    }`}
                    style={{
                      color:
                        countdownRemainingSec <= 10 && countdownRunning
                          ? '#ef4444'
                          : isLight
                            ? '#09090b'
                            : '#ffffff',
                    }}
                  >
                    {formatHms(countdownRemainingSec)}
                  </span>
                </div>

                {/* Preset Durations */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { label: '10s Test', sec: 10 },
                    { label: '30s', sec: 30 },
                    { label: '85s Bulletin', sec: 85 },
                    { label: '5 Min', sec: 300 },
                  ].map((preset) => {
                    const active = countdownDurationSec === preset.sec && !countdownRunning;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => onSelectCountdownPreset(preset.sec)}
                        className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'border-red-500 bg-red-600 text-white'
                            : isLight
                              ? 'border-zinc-200 bg-zinc-100 text-zinc-800 hover:bg-zinc-200'
                              : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-white'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {!countdownRunning ? (
                    <button
                      type="button"
                      onClick={onStartCountdown}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-500 transition-colors whitespace-nowrap"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>Start Countdown</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onPauseCountdown}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-500 transition-colors whitespace-nowrap"
                    >
                      <Pause className="h-3.5 w-3.5" />
                      <span>Pause</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onResetCountdown}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      isLight
                        ? 'border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100'
                        : 'border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800'
                    }`}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset</span>
                  </button>

                  <button
                    type="button"
                    onClick={onTriggerTimeUpPreview}
                    className={`ml-auto inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      isLight
                        ? 'border-amber-500/50 bg-amber-50 text-amber-900 hover:bg-amber-100'
                        : 'border-amber-500/40 bg-amber-950/35 text-amber-300 hover:bg-amber-900/50'
                    }`}
                  >
                    <Zap className="h-3.5 w-3.5" />
                    <span>Preview Time-Up Alarm</span>
                  </button>
                </div>
              </div>

              {/* Persistent Mechanical Sound & Visual Effects Console */}
              <div className={`rounded-xl border p-4 sm:p-5 space-y-4 ${cardSurfaceClass}`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className={`font-display text-sm font-semibold ${isLight ? 'text-zinc-950' : 'text-white'}`}>
                      Persistent Chronometer Audio (1 Tick / Sec)
                    </h2>
                    <p className={`text-[11px] ${mutedTextClass}`}>
                      Runs independently across all themes, views, and pages until muted.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleMasterMute}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      masterMuted
                        ? 'border-amber-500/50 bg-amber-600 text-white'
                        : isLight
                          ? 'border-zinc-300 bg-zinc-100 text-zinc-900 hover:bg-zinc-200'
                          : 'border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800'
                    }`}
                  >
                    {masterMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                    <span>{masterMuted ? 'Unmute All' : 'Mute All'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* Continuous Mechanical Tick */}
                  <div
                    className={`space-y-2 rounded-lg border p-3 ${
                      isLight ? 'border-zinc-200 bg-zinc-50' : 'border-zinc-800/80 bg-zinc-900/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs font-medium ${isLight ? 'text-zinc-900' : 'text-zinc-200'}`}>
                        Continuous Tick
                      </span>
                      <button
                        type="button"
                        onClick={onToggleTick}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                          tickEnabled
                            ? 'bg-red-600 text-white'
                            : isLight
                              ? 'bg-zinc-200 text-zinc-700 hover:bg-zinc-300'
                              : 'bg-zinc-800 text-zinc-300 hover:text-white'
                        }`}
                      >
                        {tickEnabled ? 'Ticking On' : 'Enable Tick'}
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={tickVolume}
                        onChange={(e) => onTickVolumeChange(Number(e.target.value))}
                        aria-label="Doomsday clock ticking volume"
                        className="w-full accent-red-500"
                      />
                      <span className={`font-mono text-[11px] w-8 text-right ${mutedTextClass}`}>
                        {Math.round(tickVolume * 100)}%
                      </span>
                    </div>
                    <select
                      aria-label="Doomsday ticking sound style"
                      value={doomsdayTickStyle}
                      onChange={(e) => {
                        const style = e.target.value as TickSoundStyle;
                        audioEngine.unlockAudio();
                        onDoomsdayTickStyleChange(style);
                        audioEngine.playTickWithStyle(style, false, Math.max(0.25, tickVolume));
                      }}
                      className={`w-full rounded-md border px-2.5 py-1.5 text-[11px] font-medium focus:border-red-500 focus:outline-none ${
                        isLight
                          ? 'border-zinc-300 bg-white text-zinc-900'
                          : 'border-zinc-700 bg-zinc-950 text-zinc-100'
                      }`}
                    >
                      {TICK_SOUND_STYLES.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Crimson Ambience */}
                  <div
                    className={`space-y-2 rounded-lg border p-3 ${
                      isLight ? 'border-zinc-200 bg-zinc-50' : 'border-zinc-800/80 bg-zinc-900/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs font-medium ${isLight ? 'text-zinc-900' : 'text-zinc-200'}`}>
                        Ambient Soundscape
                      </span>
                      <button
                        type="button"
                        onClick={onToggleAmbience}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                          ambienceEnabled
                            ? 'bg-red-600 text-white'
                            : isLight
                              ? 'bg-zinc-200 text-zinc-700 hover:bg-zinc-300'
                              : 'bg-zinc-800 text-zinc-300 hover:text-white'
                        }`}
                      >
                        {ambienceEnabled ? 'Ambience On' : 'Enable Ambience'}
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min={0.05}
                        max={1}
                        step={0.05}
                        value={ambienceVolume}
                        onChange={(e) => onAmbienceVolumeChange(Number(e.target.value))}
                        aria-label="Cinematic ambience volume"
                        className="w-full accent-red-500"
                      />
                      <span className={`font-mono text-[11px] w-8 text-right ${mutedTextClass}`}>
                        {Math.round(ambienceVolume * 100)}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Display Toggles & Fullscreen */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setLiveSweep((v) => !v)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      liveSweep
                        ? isLight
                          ? 'border-red-600 bg-red-50 text-red-700'
                          : 'border-red-500/50 bg-red-950/40 text-red-200'
                        : isLight
                          ? 'border-zinc-300 bg-white text-zinc-600'
                          : 'border-zinc-700 bg-zinc-900 text-zinc-400'
                    }`}
                  >
                    {liveSweep ? 'Live Seconds Sweep' : 'Symbolic 85s Freeze'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDarkEffects((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      darkEffects
                        ? isLight
                          ? 'border-zinc-900 bg-zinc-100 text-zinc-900'
                          : 'border-red-500/50 bg-red-950/40 text-red-200'
                        : isLight
                          ? 'border-zinc-300 bg-white text-zinc-600'
                          : 'border-zinc-700 bg-zinc-900 text-zinc-400'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>{darkEffects ? 'Atmospheric FX On' : 'Clean Contrast'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsFullscreen(true)}
                    className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-red-500 transition-colors whitespace-nowrap"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                    <span>Fullscreen Clock</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= 2. MULTI-THEME SWITCHER & WALLPAPER CUSTOMIZATION ================= */}
      <section id="sec-themes" className={`border-b ${sectionBorderClass}`}>
        <div className="mx-auto max-w-7xl px-4 py-14 sm:py-16 space-y-10">
          {/* Active Theme Wallpaper Variants & Customization Controls */}
          <div className={`rounded-2xl border p-5 sm:p-6 space-y-5 ${cardSurfaceClass}`}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p
                  className="font-mono text-xs uppercase tracking-[0.2em]"
                  style={{ color: isLight ? '#b91c1c' : accentHex }}
                >
                  Active Edition · {activeTheme.name}
                </p>
                <h3
                  className={`mt-0.5 font-display text-lg font-bold ${
                    isLight ? 'text-zinc-950' : 'text-white'
                  }`}
                >
                  Wallpaper Customization & Atmosphere
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleCustomFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    isLight
                      ? 'border-zinc-300 bg-zinc-100 text-zinc-900 hover:bg-zinc-200'
                      : 'border-zinc-700 bg-zinc-900 text-zinc-100 hover:bg-zinc-800'
                  }`}
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>Upload Wallpaper</span>
                </button>

                {customWallpaperUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setUploadError(null);
                      void onRemoveCustomWallpaper();
                    }}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      isLight
                        ? 'border-red-300 bg-red-50 text-red-700 hover:bg-red-100'
                        : 'border-red-500/40 bg-red-950/35 text-red-300 hover:bg-red-900/45'
                    }`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove Custom</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setHeroWallpaperOverrideId(null);
                    onResetWallpaperAppearance();
                  }}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    isLight
                      ? 'border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-300 hover:text-white'
                  }`}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            {uploadError && (
              <p className="text-xs font-medium text-red-500">{uploadError}</p>
            )}

            {/* Theme Multi-Wallpaper Strip */}
            {!isMinimal && activeTheme.wallpapers.length > 0 && (
              <div className="space-y-2">
                <p className={`text-xs font-medium ${mutedTextClass}`}>
                  Choose a wallpaper for {activeTheme.name}
                  {wallpaperAppearance.useCustomWallpaper && customWallpaperUrl
                    ? ` (currently showing custom upload${wallpaperAppearance.customWallpaperName ? `: ${wallpaperAppearance.customWallpaperName}` : ''})`
                    : ''}
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {activeTheme.wallpapers.map((wp, idx) => {
                    const selected =
                      !wallpaperAppearance.useCustomWallpaper &&
                      !heroWallpaperOverrideId &&
                      idx === activeWallpaperIndex % activeTheme.wallpapers.length;
                    return (
                      <button
                        key={wp.id}
                        type="button"
                        onClick={() => {
                          setHeroWallpaperOverrideId(null);
                          onUpdateWallpaperAppearance({ useCustomWallpaper: false });
                          onSelectWallpaperIndex(idx);
                          scrollToSection('sec-clock');
                        }}
                        className={`group relative aspect-video overflow-hidden rounded-lg border text-left transition-all ${
                          selected
                            ? 'border-red-500 ring-2 ring-red-500/35'
                            : isLight
                              ? 'border-zinc-200 hover:border-zinc-400'
                              : 'border-zinc-800 hover:border-zinc-600'
                        }`}
                      >
                        <img
                          src={wp.imageUrl}
                          alt={wp.label}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                        <span className="absolute bottom-2 left-2.5 right-2.5 font-display text-xs font-semibold text-white truncate">
                          {wp.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Appearance Sliders: Opacity, Blur, Overlay Darkness */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 pt-1">
              <label className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className={bodyTextClass}>Background Opacity</span>
                  <span className={`font-mono tabular-nums ${mutedTextClass}`}>
                    {Math.round(wallpaperAppearance.opacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={wallpaperAppearance.opacity}
                  onChange={(e) =>
                    onUpdateWallpaperAppearance({ opacity: Number(e.target.value) })
                  }
                  className="w-full accent-red-500"
                />
              </label>

              <label className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className={bodyTextClass}>Background Blur</span>
                  <span className={`font-mono tabular-nums ${mutedTextClass}`}>
                    {wallpaperAppearance.blurPx}px
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={20}
                  step={1}
                  value={wallpaperAppearance.blurPx}
                  onChange={(e) =>
                    onUpdateWallpaperAppearance({ blurPx: Number(e.target.value) })
                  }
                  className="w-full accent-red-500"
                />
              </label>

              <label className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className={bodyTextClass}>Overlay Darkness</span>
                  <span className={`font-mono tabular-nums ${mutedTextClass}`}>
                    {Math.round(wallpaperAppearance.overlayDarkness * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={0.92}
                  step={0.02}
                  value={wallpaperAppearance.overlayDarkness}
                  onChange={(e) =>
                    onUpdateWallpaperAppearance({ overlayDarkness: Number(e.target.value) })
                  }
                  className="w-full accent-red-500"
                />
              </label>
            </div>
          </div>

          <MultiThemeSwitcher
            activeThemeId={activeTheme.id}
            favoriteThemeIds={favoriteThemeIds}
            isLightSurface={isLight}
            onSelectTheme={(id) => {
              setHeroWallpaperOverrideId(null);
              onUpdateWallpaperAppearance({ useCustomWallpaper: false });
              onSelectTheme(id);
            }}
            onToggleFavorite={onToggleFavoriteTheme}
          />
        </div>
      </section>

      {/* ================= 3. THE SCIENCE BEHIND THE CLOCK ================= */}
      <section id="sec-science" className={`relative border-b overflow-hidden ${sectionBorderClass}`}>
        {!isMinimal && (
          <div className="pointer-events-none absolute inset-0">
            <WallpaperArtwork wallpaper={wpControlRoom} className="opacity-20" />
            <div className="absolute inset-0 bg-gradient-to-b from-[#050507] via-[#050507]/85 to-[#050507]" />
          </div>
        )}

        <div className="relative z-10 mx-auto max-w-6xl px-4 py-14 sm:py-16 space-y-8">
          <div className="max-w-3xl space-y-3">
            <p className="font-mono text-xs uppercase tracking-[0.2em]" style={{ color: isLight ? '#b91c1c' : accentHex }}>
              Methodology & Origin · Founded 1945 / Clock Debuted 1947
            </p>
            <h2 className={`${headingFont} text-2xl sm:text-4xl font-bold tracking-tight ${isLight ? 'text-zinc-950' : 'text-white'}`}>
              The Science Behind the Clock
            </h2>
            <p className={`text-sm sm:text-base leading-relaxed ${bodyTextClass}`}>
              Created in June 1947 by Manhattan Project scientists—including Albert Einstein and J. Robert Oppenheimer—and artist Martyl Langsdorf, the Doomsday Clock measures humanity’s vulnerability to self-inflicted planetary catastrophe.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              {
                title: '01. Annual Board Review',
                body: 'Every January, the Bulletin’s Science and Security Board evaluates geopolitical diplomacy, nuclear arsenals, planetary climate trajectories, and dual-use emerging technologies.',
              },
              {
                title: '02. Multi-Disciplinary Evidence',
                body: 'Unlike speculative media, the Clock draws on peer-reviewed climate telemetry, verified nuclear force posture reports, biosecurity audits, and treaty compliance records.',
              },
              {
                title: '03. Bidirectional Assessment',
                body: 'The Clock is not a one-way countdown. When verified diplomacy succeeds—such as the 1963 Partial Test Ban Treaty or 1991 START Treaty—the hands move backward away from midnight.',
              },
            ].map((card) => (
              <div key={card.title} className={`rounded-xl border p-6 space-y-2.5 ${cardSurfaceClass}`}>
                <h3 className={`font-display text-lg font-semibold ${isLight ? 'text-zinc-950' : 'text-white'}`}>
                  {card.title}
                </h3>
                <p className={`text-sm leading-relaxed ${mutedTextClass}`}>{card.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= 4. GLOBAL CHALLENGES ================= */}
      <section id="sec-challenges" className={`relative border-b overflow-hidden ${sectionBorderClass}`}>
        {!isMinimal && (
          <div className="pointer-events-none absolute inset-0">
            <WallpaperArtwork wallpaper={wpRedCity} className="opacity-22" />
            <div className="absolute inset-0 bg-gradient-to-b from-[#050507] via-[#090405]/85 to-[#050507]" />
          </div>
        )}

        <div className="relative z-10 mx-auto max-w-6xl px-4 py-14 sm:py-16 space-y-8">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em]" style={{ color: isLight ? '#b91c1c' : accentHex }}>
              Five Core Risk Vectors
            </p>
            <h2 className={`${headingFont} mt-1 text-2xl sm:text-4xl font-bold tracking-tight ${isLight ? 'text-zinc-950' : 'text-white'}`}>
              Global Challenges
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {GLOBAL_CHALLENGES.map((item) => {
              const active = item.id === activeChallenge.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedChallengeId(item.id)}
                  className={`rounded-lg border px-4 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'border-red-500 bg-red-600 text-white'
                      : isLight
                        ? 'border-zinc-200 bg-zinc-100 text-zinc-800 hover:border-zinc-400'
                        : 'border-zinc-800 bg-zinc-950/80 text-zinc-300 hover:border-zinc-700 hover:text-white'
                  }`}
                >
                  {item.title}
                </button>
              );
            })}
          </div>

          <div className={`grid grid-cols-1 gap-6 lg:grid-cols-12 rounded-2xl border p-6 sm:p-8 ${cardSurfaceClass}`}>
            <div className="lg:col-span-7 space-y-4">
              <p className="font-mono text-xs uppercase tracking-wider" style={{ color: isLight ? '#b91c1c' : accentHex }}>
                {activeChallenge.severityLabel}
              </p>
              <h3 className={`font-display text-2xl font-bold ${isLight ? 'text-zinc-950' : 'text-white'}`}>
                {activeChallenge.title}
              </h3>
              <p className={`text-sm sm:text-base leading-relaxed ${bodyTextClass}`}>
                {activeChallenge.summary}
              </p>
              <div className="pt-2">
                <p className={`text-xs font-semibold uppercase tracking-wider mb-2 ${mutedTextClass}`}>
                  Primary Escalation Drivers
                </p>
                <ul className={`space-y-2 text-sm ${bodyTextClass}`}>
                  {activeChallenge.keyDrivers.map((d) => (
                    <li key={d} className="flex items-start gap-2">
                      <span className="text-red-500 font-mono">›</span>
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div
              className={`lg:col-span-5 flex flex-col justify-between rounded-xl border p-5 space-y-4 ${
                isLight ? 'border-zinc-200 bg-zinc-50' : 'border-zinc-800 bg-zinc-900/60'
              }`}
            >
              <div>
                <p className={`font-mono text-xs uppercase tracking-wider ${mutedTextClass}`}>
                  Actionable Mitigation Pathway
                </p>
                <p className={`mt-2 text-sm leading-relaxed ${isLight ? 'text-zinc-800' : 'text-zinc-200'}`}>
                  {activeChallenge.mitigationPath}
                </p>
              </div>
              <p className={`text-xs border-t pt-3 ${isLight ? 'border-zinc-200 text-zinc-500' : 'border-zinc-800 text-zinc-500'}`}>
                Synthesized from Bulletin of the Atomic Scientists Science & Security Board statements (2023–2026).
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ================= 5. GLOBAL MONITORING MAP ================= */}
      <section id="sec-map" className={`relative border-b overflow-hidden ${sectionBorderClass}`}>
        {!isMinimal && (
          <div className="pointer-events-none absolute inset-0">
            <WallpaperArtwork wallpaper={wpUnderground} className="opacity-18" />
            <div className="absolute inset-0 bg-gradient-to-b from-[#050507] via-[#050507]/88 to-[#050507]" />
          </div>
        )}

        <div className="relative z-10 mx-auto max-w-6xl px-4 py-14 sm:py-16 space-y-6">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em]" style={{ color: isLight ? '#b91c1c' : accentHex }}>
              Interactive Sector Briefings
            </p>
            <h2 className={`${headingFont} mt-1 text-2xl sm:text-4xl font-bold tracking-tight ${isLight ? 'text-zinc-950' : 'text-white'}`}>
              Global Monitoring Network
            </h2>
            <p className={`mt-1 text-sm ${mutedTextClass}`}>
              Select any regional indicator to examine documented nuclear, climate, biosecurity, or technology drivers.
            </p>
          </div>
          <GlobalThreatMap isLightSurface={isLight} accentColor={activeTheme.accentHex} />
        </div>
      </section>

      {/* ================= 6. INTERACTIVE HISTORICAL TIMELINE (1947–2026) ================= */}
      <section id="sec-timeline" className={`relative border-b overflow-hidden ${sectionBorderClass}`}>
        {!isMinimal && (
          <div className="pointer-events-none absolute inset-0">
            <WallpaperArtwork wallpaper={wpMechanism} className="opacity-18" />
            <div className="absolute inset-0 bg-gradient-to-b from-[#050507] via-[#050507]/88 to-[#050507]" />
          </div>
        )}

        <div className="relative z-10 mx-auto max-w-6xl px-4 py-14 sm:py-16 space-y-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.2em]" style={{ color: isLight ? '#b91c1c' : accentHex }}>
                1947 – January 27, 2026
              </p>
              <h2 className={`${headingFont} mt-1 text-2xl sm:text-4xl font-bold tracking-tight ${isLight ? 'text-zinc-950' : 'text-white'}`}>
                Historical Clock Timeline
              </h2>
            </div>

            <div
              className={`flex items-center gap-1 rounded-lg border p-1 self-start ${
                isLight ? 'border-zinc-200 bg-zinc-100' : 'border-zinc-800 bg-zinc-900/90'
              }`}
            >
              {[
                { id: 'all', label: 'All Shifts' },
                { id: 'closer', label: 'Closer to Midnight' },
                { id: 'safer', label: 'Safer Shifts' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTimelineFilter(f.id as 'all' | 'closer' | 'safer')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    timelineFilter === f.id
                      ? 'bg-red-600 text-white'
                      : isLight
                        ? 'text-zinc-600 hover:text-zinc-950'
                        : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className={`rounded-2xl border p-5 space-y-4 ${cardSurfaceClass}`}>
            <div className={`flex items-center justify-between text-xs font-mono ${mutedTextClass}`}>
              <span>Seconds to Midnight (Lower = Greater Danger)</span>
              <span>
                Selected: {activeTimelineItem.year} ({activeTimelineItem.settingText})
              </span>
            </div>
            <div
              className="grid gap-1 sm:gap-1.5 items-end h-36 pt-4 overflow-x-auto"
              style={{
                gridTemplateColumns: `repeat(${DOOMSDAY_HISTORICAL_TIMELINE.length}, minmax(18px, 1fr))`,
              }}
            >
              {DOOMSDAY_HISTORICAL_TIMELINE.map((item) => {
                const heightPct = Math.max(10, Math.round((item.secondsToMidnight / 1020) * 100));
                const isSelected = item.year === selectedTimelineYear;
                return (
                  <button
                    key={item.year}
                    type="button"
                    onClick={() => setSelectedTimelineYear(item.year)}
                    title={`${item.year}: ${item.settingText}`}
                    className="group flex flex-col items-center justify-end h-full min-w-[18px] focus-visible:outline-2 focus-visible:outline-red-400"
                  >
                    <div
                      className={`w-full rounded-t transition-all ${
                        isSelected
                          ? 'bg-red-500 shadow-[0_0_16px_rgba(239,68,68,0.7)]'
                          : item.direction === 'safer'
                            ? isLight
                              ? 'bg-zinc-400 group-hover:bg-zinc-600'
                              : 'bg-zinc-600 group-hover:bg-zinc-400'
                            : 'bg-red-900/80 group-hover:bg-red-600'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                    <span
                      className={`mt-1.5 font-mono text-[10px] ${
                        isSelected ? 'text-red-500 font-bold' : mutedTextClass
                      }`}
                    >
                      {String(item.year).slice(2)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className={`lg:col-span-5 rounded-2xl border p-6 space-y-3 ${isLight ? 'border-red-200 bg-red-50/40' : 'border-red-500/35 bg-zinc-950/90'}`}>
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-red-500">{activeTimelineItem.dateLabel}</span>
                <span className={mutedTextClass}>
                  {activeTimelineItem.direction === 'safer'
                    ? 'Moved Back (Safer)'
                    : activeTimelineItem.direction === 'initial'
                      ? 'Initial Setting'
                      : 'Moved Closer'}
                </span>
              </div>
              <h3 className={`font-display text-2xl font-bold ${isLight ? 'text-zinc-950' : 'text-white'}`}>
                {activeTimelineItem.settingText}
              </h3>
              <p className={`text-sm font-semibold ${isLight ? 'text-zinc-800' : 'text-zinc-200'}`}>
                {activeTimelineItem.headline}
              </p>
              <p className={`text-sm leading-relaxed ${mutedTextClass}`}>
                {activeTimelineItem.details}
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
              {filteredTimeline.map((entry) => {
                const selected = entry.year === selectedTimelineYear;
                return (
                  <button
                    key={entry.year}
                    type="button"
                    onClick={() => setSelectedTimelineYear(entry.year)}
                    className={`rounded-xl border p-4 text-left transition-colors ${
                      selected
                        ? isLight
                          ? 'border-red-600 bg-red-50'
                          : 'border-red-500 bg-red-950/30'
                        : isLight
                          ? 'border-zinc-200 bg-white hover:border-zinc-400'
                          : 'border-zinc-800 bg-zinc-950/80 hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className={`font-bold ${isLight ? 'text-zinc-950' : 'text-white'}`}>
                        {entry.year}
                      </span>
                      <span className={entry.direction === 'safer' ? 'text-emerald-500' : 'text-red-500'}>
                        {entry.settingText}
                      </span>
                    </div>
                    <p className={`mt-1.5 text-xs font-semibold ${isLight ? 'text-zinc-800' : 'text-zinc-200'}`}>
                      {entry.headline}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ================= 7. ARCHIVAL DOOMSDAY WALLPAPER GALLERY ================= */}
      <section id="sec-wallpapers" className={`border-b ${sectionBorderClass}`}>
        <div className="mx-auto max-w-7xl px-4 py-14 sm:py-16">
          <EpicWallpaperGallery
            selectedHeroWallpaperId={heroWallpaperOverrideId ?? EPIC_WALLPAPERS[0].id}
            isLightSurface={isLight}
            onSelectHeroWallpaper={(id) => {
              if (isMinimal) {
                onSelectTheme('cinema-midnight-monument');
              }
              setHeroWallpaperOverrideId(id);
              scrollToSection('sec-clock');
            }}
          />
        </div>
      </section>

      {/* ================= 8. WHY IT MATTERS & GLOBAL AWARENESS ================= */}
      <section className={`relative border-b overflow-hidden ${sectionBorderClass}`}>
        {!isMinimal && (
          <div className="pointer-events-none absolute inset-0">
            <WallpaperArtwork wallpaper={wpEarth} className="opacity-22" />
            <div className="absolute inset-0 bg-gradient-to-b from-[#050507] via-[#050507]/82 to-[#050507]" />
          </div>
        )}

        <div className="relative z-10 mx-auto max-w-6xl px-4 py-14 sm:py-16 space-y-12">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
            <div className="lg:col-span-5 space-y-3">
              <p className="font-mono text-xs uppercase tracking-[0.2em]" style={{ color: isLight ? '#b91c1c' : accentHex }}>
                Why It Matters
              </p>
              <h2 className={`${headingFont} text-2xl sm:text-3xl font-bold tracking-tight ${isLight ? 'text-zinc-950' : 'text-white'}`}>
                A Call to Action, Not Fatalism
              </h2>
              <p className={`text-sm sm:text-base leading-relaxed ${bodyTextClass}`}>
                The Doomsday Clock’s symbolism does not predict inevitable destruction—it measures the urgency of human choices. Because every existential threat tracked by the Bulletin is human-made, every threat remains solvable through verifiable treaties, scientific transparency, and international cooperation.
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {GLOBAL_AWARENESS_STATS.map((stat) => (
                <div key={stat.label} className={`rounded-xl border p-5 space-y-2 ${cardSurfaceClass}`}>
                  <div className="font-mono text-3xl font-bold tabular-nums text-red-500">
                    {stat.metric}
                  </div>
                  <h3 className={`font-display text-sm font-semibold ${isLight ? 'text-zinc-950' : 'text-white'}`}>
                    {stat.label}
                  </h3>
                  <p className={`text-xs leading-relaxed ${mutedTextClass}`}>{stat.context}</p>
                  <p className="text-[11px] font-mono text-zinc-500 pt-1">{stat.source}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ================= 9. FREQUENTLY ASKED QUESTIONS ================= */}
      <section id="sec-faq">
        <div className="mx-auto max-w-4xl px-4 py-14 sm:py-16 space-y-6">
          <div className="text-center space-y-2">
            <p className="font-mono text-xs uppercase tracking-[0.2em]" style={{ color: isLight ? '#b91c1c' : accentHex }}>
              Frequently Asked Questions
            </p>
            <h2 className={`${headingFont} text-2xl sm:text-3xl font-bold tracking-tight ${isLight ? 'text-zinc-950' : 'text-white'}`}>
              Understanding the Doomsday Clock
            </h2>
          </div>

          <div
            className={`divide-y rounded-2xl border ${
              isLight ? 'divide-zinc-200 border-zinc-200 bg-white' : 'divide-zinc-800 border-zinc-800 bg-zinc-950/90'
            }`}
          >
            {DOOMSDAY_FAQS.map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={faq.question} className="px-5 py-4">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left"
                  >
                    <span className={`font-display text-sm sm:text-base font-semibold ${isLight ? 'text-zinc-950' : 'text-white'}`}>
                      {faq.question}
                    </span>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 text-red-500 shrink-0" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-zinc-400 shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <p className={`mt-3 text-sm leading-relaxed ${mutedTextClass}`}>{faq.answer}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Fullscreen Clock Mode */}
      <FullScreenOverlay
        isOpen={isFullscreen}
        onClose={() => setIsFullscreen(false)}
        ariaLabel="Full-screen Doomsday Clock monitoring display"
      >
        <div
          className={`relative flex min-h-screen w-full flex-col items-center justify-center px-6 py-12 overflow-hidden ${
            isLight ? 'bg-white text-zinc-950' : 'bg-black text-white'
          }`}
        >
          {(!isMinimal || (wallpaperAppearance.useCustomWallpaper && customWallpaperUrl)) && effectiveHeroImageUrl && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <img
                src={effectiveHeroImageUrl}
                alt={activeTheme.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-all duration-700"
                style={{
                  opacity: Math.max(0.25, wallpaperAppearance.opacity),
                  filter:
                    wallpaperAppearance.blurPx > 0
                      ? `blur(${wallpaperAppearance.blurPx}px)`
                      : undefined,
                  transform: wallpaperAppearance.blurPx > 0 ? 'scale(1.06)' : undefined,
                }}
              />
              <div
                className="absolute inset-0"
                style={{
                  background: `radial-gradient(circle at center, ${activeTheme.glowRgba} 0%, rgba(0, 0, 0, ${wallpaperAppearance.overlayDarkness}) 55%, rgba(0, 0, 0, ${Math.min(0.98, wallpaperAppearance.overlayDarkness + 0.2)}) 100%)`,
                }}
              />
              {darkEffects && !isMinimal && (
                <ThemeEffectsOverlay
                  effectStyle={activeTheme.effectStyle}
                  accentHex={activeTheme.accentHex}
                  secondaryHex={activeTheme.secondaryHex}
                  reducedMotion={settings.reducedMotion}
                />
              )}
            </div>
          )}

          <div className="relative z-10 flex flex-col items-center text-center space-y-6">
            <p className="font-mono text-xs uppercase tracking-[0.26em]" style={{ color: accentHex }}>
              {OFFICIAL_BULLETIN_STATUS.organization} · {OFFICIAL_BULLETIN_STATUS.announcedDate}
            </p>
            <DoomsdayAnalogMonument
              nowMs={nowMs}
              liveSecondsSweep={liveSweep}
              darkEffectsEnabled={darkEffects}
              tickPulseActive={tickPulse}
              accentColor={activeTheme.accentHex}
              isLightSurface={isLight}
            />
            <h2 className={`${headingFont} text-3xl sm:text-5xl font-bold tracking-tight`}>
              <span style={{ color: accentHex }}>85</span> Seconds to Midnight
            </h2>
            <p className={`font-mono text-xs ${mutedTextClass}`}>
              {utcInfo.timeText} UTC · Local {localInfo.timeText} {localInfo.period ?? ''} · Countdown{' '}
              {formatHms(countdownRemainingSec)}
            </p>
          </div>
        </div>
      </FullScreenOverlay>
    </div>
  );
};
