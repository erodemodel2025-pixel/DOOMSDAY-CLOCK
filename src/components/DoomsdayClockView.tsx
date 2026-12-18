import React, { useEffect, useMemo, useState } from 'react';
import {
  Maximize2,
  RotateCcw,
  Sliders,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { audioEngine } from '../audio/audioEngine';
import {
  computeCalendarCountdown,
  parseTargetDateTimeToEpochMs,
} from '../engine/countdownEngine';
import { formatClockStrings, getAllSearchableLocations } from '../engine/timeEngine';
import { sanitizeUserLabel } from '../storage/storageService';
import { THEME_REGISTRY } from '../themes/themeRegistry';
import type { DoomsdayConfig, DoomsdayVariantId, FontFamilyChoice } from '../types/clock';
import { FullScreenOverlay } from './FullScreenOverlay';
import { ThemeBackdrop } from './ThemeBackdrop';

interface DoomsdayClockViewProps {
  nowMs: number;
  config: DoomsdayConfig;
  onUpdateConfig: (patch: Partial<DoomsdayConfig>) => void;
  onResetConfig: () => void;
  reducedMotion: boolean;
}

const DOOMSDAY_VARIANTS = THEME_REGISTRY.filter((t) => t.isDoomsday);

function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

function getDoomFontClass(font: FontFamilyChoice): string {
  switch (font) {
    case 'mono':
      return 'font-mono';
    case 'cinzel':
      return 'font-cinzel';
    case 'sans':
      return 'font-sans';
    default:
      return 'font-display';
  }
}

export const DoomsdayClockView: React.FC<DoomsdayClockViewProps> = ({
  nowMs,
  config,
  onUpdateConfig,
  onResetConfig,
  reducedMotion,
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Local draft target inputs so typing doesn't glitch before clicking Save Target
  const defaultFutureParts = useMemo(() => {
    const plus7Days = nowMs + 7 * 86400_000;
    return formatClockStrings(plus7Days, config.targetTimeZone, {
      use24Hour: true,
      showSeconds: true,
    });
  }, []); // intentionally computed once on mount for default picker value

  const [draftDate, setDraftDate] = useState(config.targetDate || defaultFutureParts.isoDate);
  const [draftHour, setDraftHour] = useState(() => {
    const p = config.targetTime.split(':');
    return Number(p[0] ?? 0);
  });
  const [draftMinute, setDraftMinute] = useState(() => {
    const p = config.targetTime.split(':');
    return Number(p[1] ?? 0);
  });
  const [draftSecond, setDraftSecond] = useState(() => {
    const p = config.targetTime.split(':');
    return Number(p[2] ?? 0);
  });
  const [draftTimeZone, setDraftTimeZone] = useState(config.targetTimeZone);
  const [targetError, setTargetError] = useState<string | null>(null);

  // Preview anchor timestamp (computed once on mount as a clearly labeled preview target: +14h 36m 17s)
  const [previewBaseTargetMs] = useState(() => Date.now() + (14 * 3600 + 36 * 60 + 17) * 1000);

  const activeTheme = useMemo(
    () =>
      DOOMSDAY_VARIANTS.find((t) => t.doomsdayVariantId === config.variantId) ??
      DOOMSDAY_VARIANTS[0],
    [config.variantId]
  );

  const allZones = useMemo(() => getAllSearchableLocations(), []);

  // Sync ambient audio strictly on user toggle
  useEffect(() => {
    if (config.ambientSoundEnabled) {
      audioEngine.startAmbient('emerald-drone', config.ambientVolume);
    } else {
      audioEngine.stopAmbient();
    }
    return () => {
      audioEngine.stopAmbient();
    };
  }, [config.ambientSoundEnabled, config.ambientVolume]);

  const targetEpochMs = useMemo(() => {
    if (!config.configured || !config.targetDate) {
      return previewBaseTargetMs;
    }
    return (
      parseTargetDateTimeToEpochMs(config.targetDate, config.targetTime, config.targetTimeZone) ??
      previewBaseTargetMs
    );
  }, [config.configured, config.targetDate, config.targetTime, config.targetTimeZone, previewBaseTargetMs]);

  const breakdown = useMemo(
    () =>
      computeCalendarCountdown(
        nowMs,
        targetEpochMs,
        config.targetTimeZone,
        config.elapsedMode
      ),
    [nowMs, targetEpochMs, config.targetTimeZone, config.elapsedMode]
  );

  const handleApplyTarget = (e: React.FormEvent) => {
    e.preventDefault();
    setTargetError(null);
    const timeStr = `${pad2(draftHour)}:${pad2(draftMinute)}:${pad2(draftSecond)}`;
    const parsed = parseTargetDateTimeToEpochMs(draftDate, timeStr, draftTimeZone);
    if (parsed === null) {
      setTargetError('Please enter a valid date and time.');
      return;
    }
    onUpdateConfig({
      configured: true,
      targetDate: draftDate,
      targetTime: timeStr,
      targetTimeZone: draftTimeZone,
    });
  };

  const handleClearTarget = () => {
    onUpdateConfig({ configured: false, targetDate: '' });
  };

  const animationsOn = config.animationsEnabled && !reducedMotion;
  const fontClass = getDoomFontClass(config.fontFamily);

  const visibleUnits = [
    config.showMonths && { key: 'months', label: 'MONTHS', value: pad2(breakdown.months) },
    config.showDays && { key: 'days', label: 'DAYS', value: pad2(breakdown.days) },
    config.showHours && { key: 'hours', label: 'HOURS', value: pad2(breakdown.hours) },
    config.showMinutes && { key: 'minutes', label: 'MINUTES', value: pad2(breakdown.minutes) },
    config.showSeconds && { key: 'seconds', label: 'SECONDS', value: pad2(breakdown.seconds) },
  ].filter((u): u is { key: string; label: string; value: string } => Boolean(u));

  const renderCountdownStage = (fullscreenMode: boolean) => (
    <div
      className={`relative flex w-full flex-col items-center justify-center overflow-hidden ${
        fullscreenMode ? 'min-h-screen px-6 py-12' : 'min-h-[74vh] rounded-2xl border border-emerald-500/20 px-4 py-12 sm:px-8 sm:py-16 shadow-2xl'
      }`}
    >
      <ThemeBackdrop
        theme={activeTheme}
        glowIntensity={config.greenLightIntensity}
        backgroundDarkness={config.backgroundDarkness}
        characterVisibility={config.characterVisibility}
        particleDensity={config.particleDensity}
        animationsEnabled={animationsOn}
        animationSpeed={config.animationSpeed}
      />

      {/* Protocol HUD technical frame for Doom Protocol variant */}
      {config.variantId === 'doom-protocol' && (
        <div className="pointer-events-none absolute inset-4 sm:inset-8 border border-teal-400/20 rounded-lg flex flex-col justify-between p-4 text-[11px] font-mono text-teal-300/70">
          <div className="flex items-center justify-between">
            <span>DOOM PROTOCOL // SECTOR 01</span>
            <span>ZONE: {config.targetTimeZone}</span>
          </div>
          <div className="flex items-center justify-between">
            <span>CALENDAR ENGINE: ACTIVE</span>
            <span>{breakdown.isComplete ? 'STATE: ZERO POINT' : 'STATE: COUNTDOWN ACTIVE'}</span>
          </div>
        </div>
      )}

      {/* Stage Foreground Content */}
      <div className="relative z-10 flex w-full max-w-5xl flex-col items-center text-center">
        {/* Honest Preview Notice until user configures a real target */}
        {!config.configured && (
          <p className="mb-4 text-xs font-medium tracking-wider uppercase text-emerald-300/90">
            Fictional Countdown Preview · Configure your custom target below
          </p>
        )}

        {config.configured && breakdown.isElapsed && (
          <p className="mb-3 text-xs font-semibold tracking-widest uppercase text-amber-300">
            Time Elapsed Since Target
          </p>
        )}

        {/* Headline */}
        <h1
          className={`${fontClass} font-bold uppercase tracking-[0.18em] text-white drop-shadow-[0_2px_18px_rgba(16,185,129,0.35)] text-balance`}
          style={{
            fontSize: `clamp(${(1.15 * config.headlineSize).toFixed(2)}rem, ${(
              2.8 * config.headlineSize
            ).toFixed(2)}vw, ${(2.35 * config.headlineSize).toFixed(2)}rem)`,
          }}
        >
          {config.headline || 'DOOMSDAY IS COMING'}
        </h1>

        {/* Completion Banner */}
        {config.configured && breakdown.isComplete && !breakdown.isElapsed ? (
          <div className="mt-8 space-y-4">
            <p
              className={`${fontClass} font-bold tracking-widest text-emerald-400 animate-pulse`}
              style={{ fontSize: 'clamp(1.75rem, 5vw, 3.75rem)' }}
            >
              {config.completionMessage}
            </p>
            <p className="font-mono text-sm text-emerald-200/80">00 : 00 : 00 : 00 : 00</p>
          </div>
        ) : (
          /* Five-Unit Countdown Display */
          <div
            className={`mt-6 sm:mt-8 flex flex-wrap items-start justify-center select-none ${
              config.compactLayout ? 'gap-2 sm:gap-4' : 'gap-3 sm:gap-6'
            }`}
            style={{
              gap: `${(config.compactLayout ? 0.75 : 1.35) * config.countdownSpacing}rem`,
            }}
            aria-label="Doomsday countdown timer"
          >
            {visibleUnits.map((unit, idx) => (
              <React.Fragment key={unit.key}>
                <div className="flex flex-col items-center">
                  <span
                    className={`${fontClass} font-semibold tabular-nums leading-none text-white`}
                    style={{
                      fontSize: `clamp(${(2.25 * config.countdownScale).toFixed(2)}rem, ${(
                        6.8 * config.countdownScale
                      ).toFixed(2)}vw, ${(5.6 * config.countdownScale).toFixed(2)}rem)`,
                      textShadow: `0 0 ${Math.round(config.greenLightIntensity * 32)}px rgba(34, 197, 94, 0.55)`,
                    }}
                  >
                    {unit.value}
                  </span>
                  <span className="mt-2 sm:mt-3 text-[10px] sm:text-xs font-medium tracking-[0.22em] text-emerald-200/80 uppercase">
                    {unit.label}
                  </span>
                </div>
                {idx < visibleUnits.length - 1 && (
                  <span
                    className={`${fontClass} font-light text-emerald-300/85 leading-none`}
                    style={{
                      fontSize: `clamp(${(2 * config.countdownScale).toFixed(2)}rem, ${(
                        5.8 * config.countdownScale
                      ).toFixed(2)}vw, ${(4.8 * config.countdownScale).toFixed(2)}rem)`,
                    }}
                    aria-hidden="true"
                  >
                    :
                  </span>
                )}
              </React.Fragment>
            ))}
          </div>
        )}

        {/* Optional Target Date & Current Variant Subtitle */}
        {config.showDate && (
          <div className="mt-7 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-emerald-100/75">
            <span>{activeTheme.title}</span>
            <span aria-hidden="true">·</span>
            {config.configured ? (
              <span className="font-mono">
                Target: {config.targetDate} {config.targetTime} ({config.targetTimeZone})
              </span>
            ) : (
              <span>Fictional customizable countdown</span>
            )}
          </div>
        )}

        {/* Stage Action Controls (hidden when fullscreen except exit button in overlay) */}
        {!fullscreenMode && (
          <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                document.getElementById('doomsday-controls')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-emerald-400/35 bg-black/55 px-4 py-2 text-xs font-medium text-emerald-100 backdrop-blur-md hover:bg-black/75 transition-colors"
            >
              <Sliders className="h-3.5 w-3.5" />
              <span>Configure Target & Style</span>
            </button>

            <button
              type="button"
              onClick={() => onUpdateConfig({ ambientSoundEnabled: !config.ambientSoundEnabled })}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-emerald-400/35 bg-black/55 px-3.5 py-2 text-xs font-medium text-emerald-100 backdrop-blur-md hover:bg-black/75 transition-colors"
            >
              {config.ambientSoundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              <span>{config.ambientSoundEnabled ? 'Ambient On' : 'Ambient Off'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsFullscreen(true)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 transition-colors"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span>Fullscreen</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-6 sm:py-8 space-y-6">
      {/* Main Cinematic Stage */}
      {renderCountdownStage(false)}

      {/* 10 Doomsday Variant Quick Strip */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-slate-950 dark:text-white">
            10 Doomsday Visual Variants
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Active: {activeTheme.title}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          {DOOMSDAY_VARIANTS.map((variant) => {
            const active = variant.doomsdayVariantId === config.variantId;
            return (
              <button
                key={variant.id}
                type="button"
                onClick={() =>
                  onUpdateConfig({ variantId: variant.doomsdayVariantId as DoomsdayVariantId })
                }
                className={`group relative overflow-hidden rounded-xl border p-3 text-left transition-all min-h-[76px] ${
                  active
                    ? 'border-emerald-500 ring-2 ring-emerald-500/30'
                    : 'border-slate-200 dark:border-slate-800 hover:border-emerald-500/50'
                }`}
              >
                <ThemeBackdrop theme={variant} compact animationsEnabled={false} backgroundDarkness={0.55} />
                <div className="relative z-10 flex h-full flex-col justify-end">
                  <span className="text-xs font-semibold text-white drop-shadow">{variant.title}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Target Configuration & Visual Customization Panel */}
      <div id="doomsday-controls" className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Target Setup Form */}
        <form
          onSubmit={handleApplyTarget}
          className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-slate-950 dark:text-white">
              Countdown Target Setup
            </h3>
            {config.configured && (
              <button
                type="button"
                onClick={handleClearTarget}
                className="text-xs font-medium text-slate-500 hover:text-rose-600 dark:hover:text-rose-400"
              >
                Clear Target
              </button>
            )}
          </div>

          <div>
            <label htmlFor="doom-headline" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Headline Text
            </label>
            <input
              id="doom-headline"
              type="text"
              maxLength={48}
              value={config.headline}
              onChange={(e) => onUpdateConfig({ headline: sanitizeUserLabel(e.target.value, 48) })}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="doom-date" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Target Date
              </label>
              <input
                id="doom-date"
                type="date"
                value={draftDate}
                onChange={(e) => setDraftDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="doom-tz" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Target Time Zone
              </label>
              <select
                id="doom-tz"
                value={draftTimeZone}
                onChange={(e) => setDraftTimeZone(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-sm text-slate-900 dark:text-white"
              >
                {allZones.slice(0, 60).map((z) => (
                  <option key={z.id} value={z.timeZone}>
                    {z.city} ({z.timeZone})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label htmlFor="doom-hr" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Hours (24h)
              </label>
              <input
                id="doom-hr"
                type="number"
                min={0}
                max={23}
                value={draftHour}
                onChange={(e) => setDraftHour(Math.max(0, Math.min(23, Number(e.target.value))))}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-center font-mono text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="doom-min" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Minutes
              </label>
              <input
                id="doom-min"
                type="number"
                min={0}
                max={59}
                value={draftMinute}
                onChange={(e) => setDraftMinute(Math.max(0, Math.min(59, Number(e.target.value))))}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-center font-mono text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="doom-sec" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Seconds
              </label>
              <input
                id="doom-sec"
                type="number"
                min={0}
                max={59}
                value={draftSecond}
                onChange={(e) => setDraftSecond(Math.max(0, Math.min(59, Number(e.target.value))))}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-center font-mono text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {targetError && <p className="text-xs text-rose-500">{targetError}</p>}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="submit"
              className="flex-1 min-h-[42px] rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500 transition-colors"
            >
              {config.configured ? 'Update Target' : 'Activate Target'}
            </button>
            <button
              type="button"
              onClick={onResetConfig}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </form>

        {/* Visual & Unit Customization */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 space-y-5">
          <h3 className="font-display text-base font-semibold text-slate-950 dark:text-white">
            Atmosphere, Layout & Units
          </h3>

          {/* Unit toggles */}
          <div className="flex flex-wrap items-center gap-2">
            {[
              { key: 'showMonths', label: 'Months' },
              { key: 'showDays', label: 'Days' },
              { key: 'showHours', label: 'Hours' },
              { key: 'showMinutes', label: 'Minutes' },
              { key: 'showSeconds', label: 'Seconds' },
              { key: 'showDate', label: 'Target Info' },
              { key: 'compactLayout', label: 'Compact' },
              { key: 'elapsedMode', label: 'Elapsed Mode' },
              { key: 'animationsEnabled', label: 'Animations' },
            ].map((toggle) => {
              const active = Boolean(config[toggle.key as keyof DoomsdayConfig]);
              return (
                <button
                  key={toggle.key}
                  type="button"
                  onClick={() => onUpdateConfig({ [toggle.key]: !active })}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'border-emerald-600 bg-emerald-600/15 text-emerald-700 dark:text-emerald-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {toggle.label}
                </button>
              );
            })}
          </div>

          {/* Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <label className="space-y-1.5">
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Emerald Light Intensity</span>
                <span className="font-mono">{Math.round(config.greenLightIntensity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={config.greenLightIntensity}
                onChange={(e) => onUpdateConfig({ greenLightIntensity: Number(e.target.value) })}
                className="w-full accent-emerald-600"
              />
            </label>

            <label className="space-y-1.5">
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Background Darkness</span>
                <span className="font-mono">{Math.round(config.backgroundDarkness * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={0.95}
                step={0.05}
                value={config.backgroundDarkness}
                onChange={(e) => onUpdateConfig({ backgroundDarkness: Number(e.target.value) })}
                className="w-full accent-emerald-600"
              />
            </label>

            <label className="space-y-1.5">
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Artwork Visibility</span>
                <span className="font-mono">{Math.round(config.characterVisibility * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={config.characterVisibility}
                onChange={(e) => onUpdateConfig({ characterVisibility: Number(e.target.value) })}
                className="w-full accent-emerald-600"
              />
            </label>

            <label className="space-y-1.5">
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Particle Density</span>
                <span className="font-mono">{Math.round(config.particleDensity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={config.particleDensity}
                onChange={(e) => onUpdateConfig({ particleDensity: Number(e.target.value) })}
                className="w-full accent-emerald-600"
              />
            </label>

            <label className="space-y-1.5">
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Countdown Scale</span>
                <span className="font-mono">{config.countdownScale.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min={0.7}
                max={1.35}
                step={0.05}
                value={config.countdownScale}
                onChange={(e) => onUpdateConfig({ countdownScale: Number(e.target.value) })}
                className="w-full accent-emerald-600"
              />
            </label>

            <label className="space-y-1.5">
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Countdown Spacing</span>
                <span className="font-mono">{config.countdownSpacing.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min={0.7}
                max={1.5}
                step={0.05}
                value={config.countdownSpacing}
                onChange={(e) => onUpdateConfig({ countdownSpacing: Number(e.target.value) })}
                className="w-full accent-emerald-600"
              />
            </label>

            <label className="space-y-1.5">
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Headline Size</span>
                <span className="font-mono">{config.headlineSize.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min={0.75}
                max={1.4}
                step={0.05}
                value={config.headlineSize}
                onChange={(e) => onUpdateConfig({ headlineSize: Number(e.target.value) })}
                className="w-full accent-emerald-600"
              />
            </label>

            <label className="space-y-1.5">
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Animation Speed</span>
                <span className="font-mono">{config.animationSpeed.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={2}
                step={0.1}
                value={config.animationSpeed}
                onChange={(e) => onUpdateConfig({ animationSpeed: Number(e.target.value) })}
                className="w-full accent-emerald-600"
              />
            </label>
          </div>

          {/* Font & Ambient Volume */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div>
              <label htmlFor="doom-font" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Typography Style
              </label>
              <select
                id="doom-font"
                value={config.fontFamily}
                onChange={(e) => onUpdateConfig({ fontFamily: e.target.value as FontFamilyChoice })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
              >
                <option value="display">Outfit Geometric</option>
                <option value="cinzel">Cinzel Gothic Serif</option>
                <option value="mono">JetBrains Technical Mono</option>
                <option value="sans">DM Sans Clean</option>
              </select>
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-600 dark:text-slate-300 mb-1.5">
                <span>Ambient Sound Volume</span>
                <span className="font-mono">{Math.round(config.ambientVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.05}
                max={1}
                step={0.05}
                value={config.ambientVolume}
                onChange={(e) => onUpdateConfig({ ambientVolume: Number(e.target.value) })}
                className="w-full accent-emerald-600"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Doomsday Experience */}
      <FullScreenOverlay
        isOpen={isFullscreen}
        onClose={() => setIsFullscreen(false)}
        ariaLabel="Full-screen Doomsday countdown"
      >
        {renderCountdownStage(true)}
      </FullScreenOverlay>
    </section>
  );
};
