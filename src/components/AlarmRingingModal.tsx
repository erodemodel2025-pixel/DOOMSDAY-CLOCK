import React from 'react';
import { BellRing, Volume2 } from 'lucide-react';
import { BUILT_IN_ALARM_SOUNDS } from '../audio/audioEngine';
import { formatClockStrings } from '../engine/timeEngine';
import type { AlarmItem, CustomRingtoneMeta, GeneralSettings } from '../types/clock';

interface AlarmRingingModalProps {
  alarm: AlarmItem | null;
  nowMs: number;
  settings: GeneralSettings;
  customRingtones: CustomRingtoneMeta[];
  autoplayBlockedError: string | null;
  onRetryAudio: () => void;
  onStop: () => void;
  onSnooze: () => void;
  onVolumeChange: (volume: number) => void;
}

export const AlarmRingingModal: React.FC<AlarmRingingModalProps> = ({
  alarm,
  nowMs,
  settings,
  customRingtones,
  autoplayBlockedError,
  onRetryAudio,
  onStop,
  onSnooze,
  onVolumeChange,
}) => {
  if (!alarm) return null;

  const info = formatClockStrings(nowMs, settings.timeZone, {
    use24Hour: settings.use24Hour,
    showSeconds: true,
    dateFormat: 'full',
  });

  const soundName =
    BUILT_IN_ALARM_SOUNDS.find((s) => s.id === alarm.soundId)?.name ??
    customRingtones.find((r) => r.id === alarm.soundId)?.name ??
    'Classic Bell';

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-label={`Alarm ringing: ${alarm.label}`}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950 text-white px-6 py-10 overflow-hidden"
    >
      {/* Animated radial pulse rings */}
      <div
        className="pointer-events-none absolute h-[420px] w-[420px] rounded-full border border-emerald-500/30 animate-ping"
        style={{ animationDuration: '2.8s' }}
      />
      <div className="pointer-events-none absolute h-[320px] w-[320px] rounded-full bg-emerald-500/10 blur-3xl animate-meridian-pulse" />

      <div className="relative z-10 flex w-full max-w-2xl flex-col items-center text-center">
        <div className="mb-4 flex items-center gap-2 text-emerald-400">
          <BellRing className="h-6 w-6" />
          <span className="text-sm font-semibold tracking-wider uppercase">Alarm Active</span>
        </div>

        <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
          {alarm.label}
        </h2>

        <div
          className="mt-6 font-display font-bold tabular-nums tracking-tight text-white leading-none"
          style={{ fontSize: 'clamp(3.5rem, 14vw, 8.5rem)' }}
        >
          {info.timeText}
          {info.period && <span className="ml-3 text-2xl sm:text-4xl text-slate-400">{info.period}</span>}
        </div>

        <p className="mt-3 text-base sm:text-lg text-slate-300">{info.dateText}</p>
        <p className="mt-1 text-xs font-mono text-slate-400">Sound: {soundName}</p>

        {autoplayBlockedError && (
          <div className="mt-5 rounded-xl border border-amber-500/40 bg-amber-950/50 px-4 py-3 text-xs text-amber-200 flex flex-col sm:flex-row items-center gap-3">
            <span>Browser blocked audio autoplay ({autoplayBlockedError}).</span>
            <button
              type="button"
              onClick={onRetryAudio}
              className="rounded-lg bg-amber-500 px-3 py-1.5 font-semibold text-slate-950 hover:bg-amber-400"
            >
              Play Sound Now
            </button>
          </div>
        )}

        {/* Volume Slider */}
        <div className="mt-7 flex items-center gap-3 w-full max-w-xs">
          <Volume2 className="h-4 w-4 text-slate-400 shrink-0" />
          <input
            type="range"
            min={0.05}
            max={1}
            step={0.05}
            value={alarm.volume}
            onChange={(e) => onVolumeChange(Number(e.target.value))}
            aria-label="Ringing alarm volume"
            className="w-full accent-emerald-500"
          />
          <span className="font-mono text-xs text-slate-400 w-9 text-right">
            {Math.round(alarm.volume * 100)}%
          </span>
        </div>

        {/* Stop / Snooze */}
        <div className="mt-9 flex flex-col sm:flex-row items-center gap-4 w-full max-w-md">
          <button
            type="button"
            onClick={onSnooze}
            className="w-full min-h-[52px] rounded-xl border border-white/20 bg-white/10 px-6 py-3.5 text-base font-semibold text-white hover:bg-white/20 transition-colors"
          >
            Snooze ({alarm.snoozeMinutes} min)
          </button>
          <button
            type="button"
            onClick={onStop}
            className="w-full min-h-[52px] rounded-xl bg-emerald-500 px-6 py-3.5 text-base font-semibold text-slate-950 hover:bg-emerald-400 transition-colors"
          >
            Stop Alarm
          </button>
        </div>
      </div>
    </div>
  );
};
