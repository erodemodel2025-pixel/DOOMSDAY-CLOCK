import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  Heart,
  Layers,
  Maximize2,
  RotateCcw,
  Save,
  Upload,
} from 'lucide-react';
import { AMBIENT_SOUNDSCAPES, audioEngine } from '../audio/audioEngine';
import { getDefaultStudioConfig, sanitizeUserLabel } from '../storage/storageService';
import { getThemeById, THEME_REGISTRY } from '../themes/themeRegistry';
import type {
  AnimationStyleChoice,
  AppRoute,
  ClockDisplayType,
  ClockPositionChoice,
  FontFamilyChoice,
  GeneralSettings,
  StudioConfig,
  StudioPreset,
} from '../types/clock';
import { ClockVisuals } from './ClockVisuals';
import { FullScreenOverlay } from './FullScreenOverlay';
import { ThemeBackdrop } from './ThemeBackdrop';

interface ClockStudioViewProps {
  nowMs: number;
  settings: GeneralSettings;
  appliedConfig: StudioConfig;
  onApplyConfig: (config: StudioConfig) => void;
  presets: StudioPreset[];
  onSavePresets: (presets: StudioPreset[]) => void;
  favouriteThemeIds: string[];
  onToggleFavouriteTheme: (themeId: string) => void;
  onOpenGallery: () => void;
  onNavigate: (route: AppRoute) => void;
}

const CLOCK_TYPES: Array<{ id: ClockDisplayType; label: string }> = [
  { id: 'digital', label: 'Digital' },
  { id: 'analog', label: 'Analog' },
  { id: 'flip', label: 'Flip' },
  { id: 'led', label: 'LED' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'circular', label: 'Circular' },
  { id: 'mechanical', label: 'Mechanical' },
  { id: 'hud', label: 'Futuristic HUD' },
];

export const ClockStudioView: React.FC<ClockStudioViewProps> = ({
  nowMs,
  settings,
  appliedConfig,
  onApplyConfig,
  presets,
  onSavePresets,
  favouriteThemeIds,
  onToggleFavouriteTheme,
  onOpenGallery,
  onNavigate,
}) => {
  const [draft, setDraft] = useState<StudioConfig>(appliedConfig);
  const [presetName, setPresetName] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  // Sync draft when external theme selection updates appliedConfig
  useEffect(() => {
    setDraft(appliedConfig);
  }, [appliedConfig]);

  // Ambient soundscape lifecycle
  useEffect(() => {
    if (draft.ambientSoundId && draft.ambientSoundId !== 'none') {
      audioEngine.startAmbient(draft.ambientSoundId, settings.ambientVolume);
    } else {
      audioEngine.stopAmbient();
    }
    return () => audioEngine.stopAmbient();
  }, [draft.ambientSoundId, settings.ambientVolume]);

  const activeTheme = useMemo(() => getThemeById(draft.themeId), [draft.themeId]);
  const isFav = favouriteThemeIds.includes(activeTheme.id);
  const hasUnappliedChanges = JSON.stringify(draft) !== JSON.stringify(appliedConfig);

  const updateDraft = (patch: Partial<StudioConfig>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const selectTheme = (themeId: string) => {
    const theme = getThemeById(themeId);
    setDraft((prev) => ({
      ...prev,
      themeId: theme.id,
      clockType: theme.defaultClockType,
      fontFamily: theme.defaultFont,
      accentColor: theme.accentColor,
    }));
  };

  const handleApply = () => {
    onApplyConfig(draft);
    setStatusMessage('Studio configuration applied and saved.');
    window.setTimeout(() => setStatusMessage(null), 2600);
  };

  const handleResetToApplied = () => {
    setDraft(appliedConfig);
    setStatusMessage('Reverted unsaved changes.');
    window.setTimeout(() => setStatusMessage(null), 2200);
  };

  const handleRestoreDefault = () => {
    const def = getDefaultStudioConfig();
    setDraft(def);
    onApplyConfig(def);
    setStatusMessage('Restored factory defaults.');
    window.setTimeout(() => setStatusMessage(null), 2200);
  };

  const handleSavePreset = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = sanitizeUserLabel(presetName, 40) || `${activeTheme.title} Custom`;
    const next: StudioPreset = {
      id: `preset-${Date.now()}`,
      name: clean,
      config: draft,
      savedAt: Date.now(),
    };
    onSavePresets([next, ...presets].slice(0, 12));
    setPresetName('');
    onApplyConfig(draft);
    setStatusMessage(`Saved preset "${clean}".`);
    window.setTimeout(() => setStatusMessage(null), 2400);
  };

  const handleExportSettings = () => {
    const payload = JSON.stringify(draft, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meridian-studio-${draft.themeId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportSettings = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<StudioConfig>;
      if (!parsed || typeof parsed.themeId !== 'string') {
        throw new Error('Invalid studio configuration file.');
      }
      const merged: StudioConfig = { ...getDefaultStudioConfig(), ...parsed };
      setDraft(merged);
      onApplyConfig(merged);
      setStatusMessage('Imported studio configuration.');
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Failed to import JSON.');
    }
    window.setTimeout(() => setStatusMessage(null), 2600);
  };

  const positionClass =
    draft.clockPosition === 'top'
      ? 'justify-start pt-14'
      : draft.clockPosition === 'bottom'
        ? 'justify-end pb-14'
        : 'justify-center';

  const animationsEnabled = !settings.reducedMotion && draft.animationStyle !== 'none';

  const renderStage = (fullscreenMode: boolean) => (
    <div
      className={`relative flex w-full flex-col items-center overflow-hidden ${positionClass} ${
        fullscreenMode
          ? 'min-h-screen px-6 py-10'
          : 'min-h-[520px] rounded-2xl border px-6 py-12 shadow-xl'
      }`}
      style={{
        borderColor: activeTheme.borderColor,
      }}
    >
      <ThemeBackdrop
        theme={activeTheme}
        accentColor={draft.accentColor}
        glowIntensity={draft.glowIntensity}
        animationsEnabled={animationsEnabled}
        animationSpeed={draft.animationSpeed}
        particleDensity={draft.animationStyle === 'cinematic' ? 0.65 : draft.animationStyle === 'pulse' ? 0.35 : 0.15}
      />

      {/* Top Stage Header */}
      {!fullscreenMode && (
        <div className="absolute top-4 left-4 right-4 z-10 flex items-center justify-between gap-3">
          <div className="text-xs font-medium px-2.5 py-1 rounded-md backdrop-blur-md" style={{ backgroundColor: activeTheme.surfaceBg, color: activeTheme.mutedColor }}>
            {activeTheme.title} · {CLOCK_TYPES.find((c) => c.id === draft.clockType)?.label}
          </div>

          <div className="flex items-center gap-2">
            {activeTheme.isDoomsday && (
              <button
                type="button"
                onClick={() => onNavigate('doomsday')}
                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 transition-colors"
              >
                Open Doomsday Countdown
              </button>
            )}
            <button
              type="button"
              onClick={() => onToggleFavouriteTheme(activeTheme.id)}
              aria-label={isFav ? 'Remove theme from favourites' : 'Favourite theme'}
              className="rounded-lg border p-2 backdrop-blur-md transition-colors"
              style={{
                borderColor: activeTheme.borderColor,
                backgroundColor: activeTheme.surfaceBg,
                color: isFav ? '#f43f5e' : activeTheme.textColor,
              }}
            >
              <Heart className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => setIsFullscreen(true)}
              aria-label="Enter fullscreen studio clock"
              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium backdrop-blur-md transition-colors"
              style={{
                borderColor: activeTheme.borderColor,
                backgroundColor: activeTheme.surfaceBg,
                color: activeTheme.textColor,
              }}
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span>Fullscreen</span>
            </button>
          </div>
        </div>
      )}

      {/* Clock Visual Foreground */}
      <div className="relative z-10 flex flex-col items-center">
        <ClockVisuals
          nowMs={nowMs}
          timeZone={settings.timeZone}
          clockType={draft.clockType}
          use24Hour={draft.use24Hour}
          showSeconds={draft.showSeconds}
          showDate={draft.showDate}
          dateFormat={settings.dateFormat}
          fontFamily={draft.fontFamily}
          fontWeight={draft.fontWeight}
          fontSizeScale={draft.fontSizeScale}
          textColor={activeTheme.textColor}
          mutedColor={activeTheme.mutedColor}
          accentColor={draft.accentColor}
          surfaceBg={activeTheme.surfaceBg}
          borderColor={activeTheme.borderColor}
          glowIntensity={draft.glowIntensity}
        />
        <p className="mt-4 text-xs font-mono opacity-80" style={{ color: activeTheme.mutedColor }}>
          {settings.timeZone}
        </p>
      </div>
    </div>
  );

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-8 space-y-6">
      {/* Studio Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
            Custom Time Studio
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Combine 41 visual themes with 8 clock architectures, typography controls, and ambient soundscapes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenGallery}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Layers className="h-4 w-4" />
            <span>Browse All 41 Themes</span>
          </button>

          {hasUnappliedChanges && (
            <button
              type="button"
              onClick={handleApply}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 transition-colors"
            >
              <Check className="h-4 w-4" />
              <span>Apply Changes</span>
            </button>
          )}
        </div>
      </div>

      {statusMessage && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:text-emerald-200">
          {statusMessage}
        </div>
      )}

      {/* Main Split: Live Canvas + Control Inspector */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Live Preview Canvas */}
        <div className="lg:col-span-8 space-y-4">
          {renderStage(false)}

          {/* Saved Custom Presets */}
          {presets.length > 0 && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-4">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-3">
                Saved Studio Favourites
              </p>
              <div className="flex flex-wrap gap-2">
                {presets.map((preset) => (
                  <div
                    key={preset.id}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setDraft(preset.config);
                        onApplyConfig(preset.config);
                      }}
                      className="font-medium text-slate-900 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400"
                    >
                      {preset.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSavePresets(presets.filter((p) => p.id !== preset.id))}
                      aria-label={`Delete preset ${preset.name}`}
                      className="text-slate-400 hover:text-rose-500"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Controls Inspector */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 space-y-5">
          {/* Theme Dropdown */}
          <div>
            <label htmlFor="studio-theme-select" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Theme ({THEME_REGISTRY.length} available)
            </label>
            <select
              id="studio-theme-select"
              value={draft.themeId}
              onChange={(e) => selectTheme(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
            >
              {THEME_REGISTRY.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.category})
                </option>
              ))}
            </select>
          </div>

          {/* 8 Clock Display Types */}
          <div>
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Clock Type
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {CLOCK_TYPES.map((ct) => (
                <button
                  key={ct.id}
                  type="button"
                  onClick={() => updateDraft({ clockType: ct.id })}
                  className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors ${
                    draft.clockType === ct.id
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {ct.label}
                </button>
              ))}
            </div>
          </div>

          {/* Typography */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="studio-font" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Font Family
              </label>
              <select
                id="studio-font"
                value={draft.fontFamily}
                onChange={(e) => updateDraft({ fontFamily: e.target.value as FontFamilyChoice })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-white"
              >
                <option value="display">Outfit</option>
                <option value="mono">JetBrains Mono</option>
                <option value="sans">DM Sans</option>
                <option value="cinzel">Cinzel Serif</option>
              </select>
            </div>
            <div>
              <label htmlFor="studio-weight" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Font Weight
              </label>
              <select
                id="studio-weight"
                value={draft.fontWeight}
                onChange={(e) => updateDraft({ fontWeight: Number(e.target.value) as 400 | 500 | 600 | 700 })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-white"
              >
                <option value={400}>Regular (400)</option>
                <option value={500}>Medium (500)</option>
                <option value={600}>SemiBold (600)</option>
                <option value={700}>Bold (700)</option>
              </select>
            </div>
          </div>

          {/* Toggles */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => updateDraft({ use24Hour: !draft.use24Hour })}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                draft.use24Hour
                  ? 'border-emerald-600 bg-emerald-600/15 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {draft.use24Hour ? '24-Hour' : '12-Hour'}
            </button>
            <button
              type="button"
              onClick={() => updateDraft({ showSeconds: !draft.showSeconds })}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                draft.showSeconds
                  ? 'border-emerald-600 bg-emerald-600/15 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              Seconds
            </button>
            <button
              type="button"
              onClick={() => updateDraft({ showDate: !draft.showDate })}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                draft.showDate
                  ? 'border-emerald-600 bg-emerald-600/15 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              Date
            </button>
          </div>

          {/* Accent Color & Position */}
          <div className="grid grid-cols-2 gap-3 items-center">
            <div>
              <label htmlFor="studio-accent" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Accent Color
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="studio-accent"
                  type="color"
                  value={draft.accentColor}
                  onChange={(e) => updateDraft({ accentColor: e.target.value })}
                  className="h-9 w-12 cursor-pointer rounded border border-slate-200 dark:border-slate-700 bg-transparent"
                />
                <span className="font-mono text-xs text-slate-500">{draft.accentColor}</span>
              </div>
            </div>

            <div>
              <label htmlFor="studio-pos" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Position
              </label>
              <select
                id="studio-pos"
                value={draft.clockPosition}
                onChange={(e) => updateDraft({ clockPosition: e.target.value as ClockPositionChoice })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-white"
              >
                <option value="top">Top</option>
                <option value="center">Center</option>
                <option value="bottom">Bottom</option>
              </select>
            </div>
          </div>

          {/* Sliders */}
          <div className="space-y-3 text-xs">
            <label className="block space-y-1">
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Clock Size</span>
                <span className="font-mono">{draft.fontSizeScale.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min={0.7}
                max={1.4}
                step={0.05}
                value={draft.fontSizeScale}
                onChange={(e) => updateDraft({ fontSizeScale: Number(e.target.value) })}
                className="w-full accent-emerald-600"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Glow Intensity</span>
                <span className="font-mono">{Math.round(draft.glowIntensity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={draft.glowIntensity}
                onChange={(e) => updateDraft({ glowIntensity: Number(e.target.value) })}
                className="w-full accent-emerald-600"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Animation Speed</span>
                <span className="font-mono">{draft.animationSpeed.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={2}
                step={0.1}
                value={draft.animationSpeed}
                onChange={(e) => updateDraft({ animationSpeed: Number(e.target.value) })}
                className="w-full accent-emerald-600"
              />
            </label>
          </div>

          {/* Animation Style & Ambient Sound */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="studio-anim" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Animation Style
              </label>
              <select
                id="studio-anim"
                value={draft.animationStyle}
                onChange={(e) => updateDraft({ animationStyle: e.target.value as AnimationStyleChoice })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-white"
              >
                <option value="cinematic">Cinematic</option>
                <option value="pulse">Pulse</option>
                <option value="calm">Calm</option>
                <option value="none">None</option>
              </select>
            </div>
            <div>
              <label htmlFor="studio-ambient" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Ambient Audio
              </label>
              <select
                id="studio-ambient"
                value={draft.ambientSoundId}
                onChange={(e) => updateDraft({ ambientSoundId: e.target.value })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-white"
              >
                {AMBIENT_SOUNDSCAPES.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Save Preset */}
          <form onSubmit={handleSavePreset} className="flex gap-2 pt-1">
            <input
              type="text"
              value={presetName}
              maxLength={36}
              onChange={(e) => setPresetName(e.target.value)}
              placeholder="Preset name..."
              aria-label="Preset name"
              className="flex-1 min-w-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Save</span>
            </button>
          </form>

          {/* Apply / Reset / Export / Import */}
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={handleApply}
              className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500 transition-colors"
            >
              Apply Configuration
            </button>
            <button
              type="button"
              onClick={handleResetToApplied}
              className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Revert Unsaved
            </button>
            <button
              type="button"
              onClick={handleRestoreDefault}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Default</span>
            </button>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={handleExportSettings}
                title="Export JSON"
                className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export</span>
              </button>
              <input
                ref={importInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportSettings}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                title="Import JSON"
                className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Import</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Studio View */}
      <FullScreenOverlay
        isOpen={isFullscreen}
        onClose={() => setIsFullscreen(false)}
        ariaLabel="Full-screen custom clock studio"
      >
        {renderStage(true)}
      </FullScreenOverlay>
    </section>
  );
};
