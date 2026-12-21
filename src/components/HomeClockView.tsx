import React, { useMemo, useState } from 'react';
import {
  AlarmClock,
  ChevronDown,
  ChevronUp,
  Globe,
  Maximize2,
  Moon,
  Palette,
  RefreshCw,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { audioEngine, TICK_SOUND_STYLES } from '../audio/audioEngine';
import { formatClockStrings, getAllSearchableLocations } from '../engine/timeEngine';
import type { AppRoute, GeneralSettings, SyncState, TickSoundStyle } from '../types/clock';
import { FullScreenOverlay } from './FullScreenOverlay';

interface HomeClockViewProps {
  nowMs: number;
  settings: GeneralSettings;
  onUpdateSettings: (patch: Partial<GeneralSettings>) => void;
  syncState: SyncState;
  onSyncNow: () => void;
  onNavigate: (route: AppRoute) => void;
}

export const HomeClockView: React.FC<HomeClockViewProps> = ({
  nowMs,
  settings,
  onUpdateSettings,
  syncState,
  onSyncNow,
  onNavigate,
}) => {
  const [accuracyOpen, setAccuracyOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zonePickerOpen, setZonePickerOpen] = useState(false);
  const [zoneQuery, setZoneQuery] = useState('');

  const info = formatClockStrings(nowMs, settings.timeZone, {
    use24Hour: settings.use24Hour,
    showSeconds: settings.showSeconds,
    dateFormat: settings.dateFormat,
  });

  const allZones = useMemo(() => getAllSearchableLocations(), []);
  const filteredZones = useMemo(() => {
    const q = zoneQuery.trim().toLowerCase();
    if (!q) return allZones.slice(0, 24);
    return allZones
      .filter(
        (z) =>
          z.city.toLowerCase().includes(q) ||
          z.country.toLowerCase().includes(q) ||
          z.timeZone.toLowerCase().includes(q)
      )
      .slice(0, 30);
  }, [allZones, zoneQuery]);

  const syncLabel = (() => {
    if (syncState.status === 'syncing') return 'Synchronizing with UTC network...';
    if (syncState.status === 'synced') {
      const sign = syncState.offsetMs >= 0 ? '+' : '';
      return `Synchronized (${sign}${syncState.offsetMs} ms offset)`;
    }
    if (syncState.status === 'offline') return 'Offline · Using device system clock';
    if (syncState.status === 'unavailable') return 'Network sync unavailable · Using device clock';
    return 'Using device system clock';
  })();

  const syncToneClass =
    syncState.status === 'synced'
      ? 'text-emerald-700 dark:text-emerald-400'
      : syncState.status === 'unavailable' || syncState.status === 'offline'
        ? 'text-amber-700 dark:text-amber-400'
        : 'text-slate-600 dark:text-slate-400';

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-col items-center justify-center px-4 py-10 sm:py-16">
      {/* Quiet top telemetry line */}
      <div className="mb-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
        <span className={syncToneClass}>● {syncLabel}</span>
        <span aria-hidden="true">·</span>
        <button
          type="button"
          onClick={onSyncNow}
          disabled={syncState.status === 'syncing'}
          className="inline-flex items-center gap-1.5 font-medium text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white transition-colors disabled:opacity-50 whitespace-nowrap"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${syncState.status === 'syncing' ? 'animate-spin' : ''}`} />
          <span>{syncState.status === 'unavailable' ? 'Retry Sync' : 'Sync Time'}</span>
        </button>
      </div>

      {/* Primary Hero Clock — Dominant Visual Anchor */}
      <div className="w-full text-center select-none">
        <h1
          className="font-display font-bold tracking-tight tabular-nums text-slate-950 dark:text-white leading-none"
          style={{
            fontSize: 'clamp(3.35rem, 13vw, 9.75rem)',
          }}
          aria-live="off"
        >
          <span>{info.hours}:{info.minutes}</span>
          {settings.showSeconds && (
            <span className="text-emerald-600 dark:text-emerald-400">:{info.seconds}</span>
          )}
          {info.period && (
            <span
              className="ml-2 sm:ml-4 font-semibold text-slate-500 dark:text-slate-400 align-baseline"
              style={{ fontSize: 'clamp(1.25rem, 3.6vw, 3rem)' }}
            >
              {info.period}
            </span>
          )}
        </h1>

        {settings.showDate && (
          <p className="mt-4 sm:mt-6 text-lg sm:text-2xl font-medium text-slate-700 dark:text-slate-200 tracking-tight">
            {info.dateText}
          </p>
        )}

        {/* Time zone metadata — clean unboxed typography */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
          <span className="font-medium text-slate-800 dark:text-slate-200">{info.timeZoneName}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono">{settings.timeZone}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono">{info.offsetLabel}</span>
          {info.isDST && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-amber-700 dark:text-amber-400 font-medium">Daylight Saving Time</span>
            </>
          )}
        </div>
      </div>

      {/* Quick Display Controls */}
      <div className="mt-10 flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
        <button
          type="button"
          onClick={() => onUpdateSettings({ use24Hour: !settings.use24Hour })}
          className="min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
        >
          {settings.use24Hour ? '24-Hour' : '12-Hour'}
        </button>

        <button
          type="button"
          onClick={() => onUpdateSettings({ showSeconds: !settings.showSeconds })}
          className="min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
        >
          {settings.showSeconds ? 'Hide Seconds' : 'Show Seconds'}
        </button>

        <button
          type="button"
          onClick={() => onUpdateSettings({ showDate: !settings.showDate })}
          className="min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
        >
          {settings.showDate ? 'Hide Date' : 'Show Date'}
        </button>

        <button
          type="button"
          onClick={() => onUpdateSettings({ darkMode: !settings.darkMode })}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          aria-label="Toggle light or dark mode"
        >
          {settings.darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          <span>{settings.darkMode ? 'Light' : 'Dark'}</span>
        </button>

        <button
          type="button"
          onClick={() => setZonePickerOpen((v) => !v)}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
        >
          <Globe className="h-4 w-4" />
          <span>Change Zone</span>
        </button>

        <button
          type="button"
          onClick={() => setIsFullscreen(true)}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-slate-900 dark:bg-emerald-600 px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-slate-800 dark:hover:bg-emerald-500 transition-colors whitespace-nowrap"
        >
          <Maximize2 className="h-4 w-4" />
          <span>Fullscreen</span>
        </button>
      </div>

      {/* Quick Time Zone Switcher Drawer */}
      {zonePickerOpen && (
        <div className="mt-5 w-full max-w-xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <div className="flex items-center justify-between gap-3 mb-3">
            <label htmlFor="home-tz-search" className="text-sm font-semibold text-slate-900 dark:text-white">
              Select Home Time Zone
            </label>
            <button
              type="button"
              onClick={() => setZonePickerOpen(false)}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              Close
            </button>
          </div>
          <input
            id="home-tz-search"
            type="text"
            value={zoneQuery}
            onChange={(e) => setZoneQuery(e.target.value)}
            placeholder="Search city, country, or IANA zone (e.g. Asia/Kolkata, Tokyo)..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-emerald-500 focus:outline-none"
          />
          <div className="mt-3 max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {filteredZones.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onUpdateSettings({ timeZone: item.timeZone });
                  setZonePickerOpen(false);
                }}
                className="flex w-full items-center justify-between px-2 py-2.5 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800/70 rounded transition-colors"
              >
                <span className="font-medium text-slate-900 dark:text-slate-100">
                  {item.city}, <span className="text-slate-500 dark:text-slate-400 font-normal">{item.country}</span>
                </span>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400">{item.timeZone}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Clock Ticking Sound Panel (Independent from Doomsday Clock) */}
      <div className="mt-6 w-full max-w-3xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                audioEngine.unlockAudio();
                const next = !settings.mainTickEnabled;
                onUpdateSettings({ mainTickEnabled: next });
                if (next && settings.mainTickVolume > 0) {
                  audioEngine.playTickWithStyle(settings.mainTickStyle, false, settings.mainTickVolume);
                }
              }}
              className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                settings.mainTickEnabled
                  ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                  : 'border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
              aria-pressed={settings.mainTickEnabled}
            >
              {settings.mainTickEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              <span>{settings.mainTickEnabled ? 'Ticking On' : 'Ticking Off'}</span>
            </button>
            <div>
              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                Clock Ticking Sound
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Separate from the Doomsday Clock sound settings
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Main clock ticking sound style"
              value={settings.mainTickStyle}
              onChange={(e) => {
                const style = e.target.value as TickSoundStyle;
                audioEngine.unlockAudio();
                onUpdateSettings({ mainTickStyle: style });
                audioEngine.playTickWithStyle(style, false, Math.max(0.25, settings.mainTickVolume));
              }}
              className="min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-900 dark:text-slate-100 focus:border-emerald-500 focus:outline-none"
            >
              {TICK_SOUND_STYLES.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.name}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-2 min-w-[140px]">
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.mainTickVolume}
                onChange={(e) => onUpdateSettings({ mainTickVolume: Number(e.target.value) })}
                aria-label="Main clock ticking volume"
                className="w-24 accent-emerald-600"
              />
              <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400 w-9 text-right">
                {Math.round(settings.mainTickVolume * 100)}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Mode Shortcuts Row */}
      <div className="mt-8 grid w-full max-w-3xl grid-cols-1 gap-3 sm:grid-cols-3 border-t border-slate-200 dark:border-slate-800/80 pt-8">
        <button
          type="button"
          onClick={() => onNavigate('world')}
          className="group flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 px-4 py-3.5 text-left hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">World Clock</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Compare global cities</p>
          </div>
          <Globe className="h-4 w-4 text-slate-400 group-hover:text-emerald-500 transition-colors" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('alarms')}
          className="group flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 px-4 py-3.5 text-left hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Alarm Mode</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">20 sounds & custom audio</p>
          </div>
          <AlarmClock className="h-4 w-4 text-slate-400 group-hover:text-emerald-500 transition-colors" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('studio')}
          className="group flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 px-4 py-3.5 text-left hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Custom Studio</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">41 themes & Doomsday</p>
          </div>
          <Palette className="h-4 w-4 text-slate-400 group-hover:text-emerald-500 transition-colors" />
        </button>
      </div>

      {/* Expandable Time Accuracy Details */}
      <div className="mt-8 w-full max-w-3xl">
        <button
          type="button"
          onClick={() => setAccuracyOpen((v) => !v)}
          aria-expanded={accuracyOpen}
          className="mx-auto flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition-colors py-2"
        >
          <span>Time Accuracy & Synchronization Details</span>
          {accuracyOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>

        {accuracyOpen && (
          <div className="mt-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 text-sm">
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Active Time Source</dt>
                <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100">{syncState.sourceLabel}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Last Synchronization</dt>
                <dd className="mt-1 font-mono text-slate-900 dark:text-slate-100">
                  {syncState.lastSyncedAt
                    ? formatClockStrings(syncState.lastSyncedAt, settings.timeZone, {
                        use24Hour: settings.use24Hour,
                        showSeconds: true,
                      }).timeText
                    : 'Not yet synchronized'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Estimated Clock Offset</dt>
                <dd className="mt-1 font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {syncState.status === 'synced'
                    ? `${syncState.offsetMs >= 0 ? '+' : ''}${syncState.offsetMs} ms (RTT ${syncState.roundTripMs ?? 0} ms)`
                    : '0 ms (local clock baseline)'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Synchronization Availability</dt>
                <dd className="mt-1 text-slate-800 dark:text-slate-200">
                  {syncState.status === 'synced'
                    ? 'Available and verified via HTTPS UTC endpoint'
                    : syncState.errorMessage || 'Available when online; falls back to device clock offline'}
                </dd>
              </div>
            </dl>
            <p className="mt-4 border-t border-slate-100 dark:border-slate-800 pt-3 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Time is computed directly from current UTC timestamps and IANA time-zone rules via Intl.DateTimeFormat, aligned to exact second boundaries with automatic visibility recovery after browser tab throttling.
            </p>
          </div>
        )}
      </div>

      {/* Home Fullscreen Clock */}
      <FullScreenOverlay isOpen={isFullscreen} onClose={() => setIsFullscreen(false)} ariaLabel="Full-screen precision clock">
        <div className="flex flex-col items-center justify-center px-6 text-center select-none">
          <div
            className="font-display font-bold tabular-nums tracking-tight text-white leading-none"
            style={{ fontSize: 'clamp(4rem, 16vw, 13rem)' }}
          >
            {info.hours}:{info.minutes}
            {settings.showSeconds && <span className="text-emerald-400">:{info.seconds}</span>}
            {info.period && (
              <span className="ml-4 text-slate-400" style={{ fontSize: 'clamp(1.5rem, 4vw, 3.5rem)' }}>
                {info.period}
              </span>
            )}
          </div>
          {settings.showDate && (
            <p className="mt-6 text-xl sm:text-3xl text-slate-300 font-medium">{info.dateText}</p>
          )}
          <p className="mt-3 text-sm sm:text-base font-mono text-slate-400">
            {info.timeZoneName} · {settings.timeZone} · {info.offsetLabel}
          </p>
        </div>
      </FullScreenOverlay>
    </section>
  );
};
