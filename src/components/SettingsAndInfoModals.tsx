import React from 'react';
import { X } from 'lucide-react';
import { formatClockStrings, getAllSearchableLocations } from '../engine/timeEngine';
import type { DateFormatStyle, GeneralSettings, SyncState } from '../types/clock';

export type FooterModalType = 'settings' | 'about' | 'privacy' | 'help' | 'accuracy' | null;

interface SettingsAndInfoModalsProps {
  activeModal: FooterModalType;
  onClose: () => void;
  settings: GeneralSettings;
  onUpdateSettings: (patch: Partial<GeneralSettings>) => void;
  syncState: SyncState;
  onSyncNow: () => void;
  nowMs: number;
}

export const SettingsAndInfoModals: React.FC<SettingsAndInfoModalsProps> = ({
  activeModal,
  onClose,
  settings,
  onUpdateSettings,
  syncState,
  onSyncNow,
  nowMs,
}) => {
  if (!activeModal) return null;

  const allZones = getAllSearchableLocations();

  const titles: Record<Exclude<FooterModalType, null>, string> = {
    settings: 'Preferences & General Settings',
    about: 'About Meridian',
    privacy: 'Privacy & Local Storage',
    help: 'Help & Browser Reliability',
    accuracy: 'Time Engine & Synchronization',
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={titles[activeModal]}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
            {titles[activeModal]}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {activeModal === 'settings' && (
          <div className="space-y-4 text-sm">
            <div>
              <label htmlFor="settings-tz" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Primary Time Zone
              </label>
              <select
                id="settings-tz"
                value={settings.timeZone}
                onChange={(e) => onUpdateSettings({ timeZone: e.target.value })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
              >
                {allZones.slice(0, 80).map((z) => (
                  <option key={z.id} value={z.timeZone}>
                    {z.city} — {z.timeZone}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="settings-datefmt" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Date Format
              </label>
              <select
                id="settings-datefmt"
                value={settings.dateFormat}
                onChange={(e) => onUpdateSettings({ dateFormat: e.target.value as DateFormatStyle })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
              >
                <option value="full">Full (Thursday, December 17, 2026)</option>
                <option value="medium">Compact (Thu, Dec 17, 2026)</option>
                <option value="iso">ISO 8601 (2026-12-17)</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              {[
                { key: 'use24Hour', label: '24-Hour Clock' },
                { key: 'showSeconds', label: 'Show Seconds' },
                { key: 'showDate', label: 'Show Date' },
                { key: 'darkMode', label: 'Dark Appearance' },
                { key: 'reducedMotion', label: 'Reduced Motion' },
              ].map((item) => {
                const active = Boolean(settings[item.key as keyof GeneralSettings]);
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onUpdateSettings({ [item.key]: !active })}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium text-left transition-colors ${
                      active
                        ? 'border-emerald-600 bg-emerald-600/15 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {item.label}: {active ? 'On' : 'Off'}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeModal === 'accuracy' && (
          <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            <p>
              <strong>Current Source:</strong> {syncState.sourceLabel}
            </p>
            <p>
              <strong>Offset Estimate:</strong>{' '}
              <span className="font-mono">
                {syncState.status === 'synced' ? `${syncState.offsetMs} ms` : '0 ms (local clock)'}
              </span>
            </p>
            <p>
              <strong>Current Timestamp ({settings.timeZone}):</strong>{' '}
              <span className="font-mono">
                {
                  formatClockStrings(nowMs, settings.timeZone, {
                    use24Hour: true,
                    showSeconds: true,
                    dateFormat: 'iso',
                  }).isoDate
                }{' '}
                {
                  formatClockStrings(nowMs, settings.timeZone, {
                    use24Hour: true,
                    showSeconds: true,
                  }).timeText
                }
              </span>
            </p>
            <p>
              All time zones use official IANA identifiers through Intl.DateTimeFormat. The Doomsday countdown computes calendar-aware month boundaries and exact epoch millisecond remainders without counter drift.
            </p>
            <button
              type="button"
              onClick={onSyncNow}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              Synchronize Now
            </button>
          </div>
        )}

        {activeModal === 'about' && (
          <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            <p>
              <strong>Meridian</strong> combines a minimal Time.is-inspired precision clock, a global IANA world clock, a Web Audio alarm manager, precision timers, and a customizable 41-theme studio anchored by the signature Doomsday countdown.
            </p>
            <p>
              The Doomsday countdown is a fictional, fully customizable timer designed for atmospheric visual displays and user-defined milestones—not a real-world prediction.
            </p>
          </div>
        )}

        {activeModal === 'privacy' && (
          <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            <p>
              Meridian stores your preferences, world cities, alarms, studio presets, and custom uploaded ringtones strictly locally in your browser (localStorage and IndexedDB).
            </p>
            <p>
              Custom audio files are never uploaded to external servers. Network calls are made only when requesting UTC time synchronization from public time APIs.
            </p>
          </div>
        )}

        {activeModal === 'help' && (
          <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            <p>
              <strong>Alarms in Web Browsers:</strong> Keep the Meridian tab open for scheduled alarms. Backgrounded tabs are supported via visibility-aware timestamp checks, though browsers cannot trigger alarms when the browser process is closed or the device is asleep/powered off.
            </p>
            <p>
              <strong>Offline Use:</strong> Once installed or cached as a PWA, the clock, world time, stopwatch, timer, and studio themes continue working offline using your device clock.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
