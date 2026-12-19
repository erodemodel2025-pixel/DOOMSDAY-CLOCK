import React, { useEffect } from 'react';
import { RotateCcw, Volume2, VolumeX, X } from 'lucide-react';

interface TimeHasRunOutOverlayProps {
  isOpen: boolean;
  masterMuted: boolean;
  reducedMotion: boolean;
  onToggleMute: () => void;
  onReplayFanfare: () => void;
  onRestartCountdown: () => void;
  onDismiss: () => void;
}

const GOLDEN_EMBERS = [
  { left: '12%', top: '76%', size: 6, delay: '0s', dur: '3.8s' },
  { left: '22%', top: '82%', size: 4, delay: '0.4s', dur: '4.4s' },
  { left: '34%', top: '74%', size: 7, delay: '0.9s', dur: '3.5s' },
  { left: '48%', top: '86%', size: 5, delay: '0.2s', dur: '4.1s' },
  { left: '61%', top: '79%', size: 6, delay: '1.1s', dur: '3.9s' },
  { left: '72%', top: '83%', size: 4, delay: '0.7s', dur: '4.6s' },
  { left: '84%', top: '75%', size: 6, delay: '1.3s', dur: '3.7s' },
  { left: '18%', top: '48%', size: 5, delay: '0.5s', dur: '4.2s' },
  { left: '79%', top: '42%', size: 5, delay: '0.8s', dur: '4.0s' },
  { left: '53%', top: '24%', size: 4, delay: '1.0s', dur: '3.6s' },
];

export const TimeHasRunOutOverlay: React.FC<TimeHasRunOutOverlayProps> = ({
  isOpen,
  masterMuted,
  reducedMotion,
  onToggleMute,
  onReplayFanfare,
  onRestartCountdown,
  onDismiss,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onDismiss]);

  if (!isOpen) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="time-up-heading"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-black px-6 text-center text-white"
    >
      {/* Dramatic Red-and-Gold Cinematic Radial Atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(234, 179, 8, 0.24) 0%, rgba(185, 28, 28, 0.45) 36%, rgba(10, 4, 4, 0.96) 76%, #000000 100%)',
        }}
      />

      {/* Concentric Red-and-Gold Shockwave Rings */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute h-[420px] w-[420px] sm:h-[620px] sm:w-[620px] rounded-full border border-amber-400/35 shadow-[0_0_90px_rgba(245,158,11,0.28)] ${
          reducedMotion ? '' : 'animate-pulse'
        }`}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-[280px] w-[280px] sm:h-[420px] sm:w-[420px] rounded-full border-2 border-red-500/45 shadow-[0_0_70px_rgba(239,68,68,0.45)]"
      />

      {/* Subtle Golden & Crimson Drifting Particles */}
      {!reducedMotion && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {GOLDEN_EMBERS.map((ember, idx) => (
            <span
              key={idx}
              className="absolute rounded-full bg-amber-400 opacity-75"
              style={{
                left: ember.left,
                top: ember.top,
                width: `${ember.size}px`,
                height: `${ember.size}px`,
                boxShadow: '0 0 14px rgba(251, 191, 36, 0.85)',
                animation: `pulse ${ember.dur} ease-in-out ${ember.delay} infinite`,
              }}
            />
          ))}
        </div>
      )}

      {/* Top Close Button */}
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Close time up alert"
        className="fixed top-5 right-5 z-20 inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-amber-400/35 bg-black/70 px-3.5 py-2 text-xs font-medium text-amber-100 hover:bg-red-950/70 transition-colors"
      >
        <span>Close</span>
        <X className="h-4 w-4" />
      </button>

      {/* Main Content Stage */}
      <div className="relative z-10 max-w-3xl space-y-6">
        <p className="font-mono text-xs sm:text-sm uppercase tracking-[0.28em] text-amber-400">
          Zero Hour Reached · Chronometer Final Pulse
        </p>

        <h2
          id="time-up-heading"
          className="font-display text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight text-white text-balance"
          style={{
            textShadow: '0 0 42px rgba(239, 68, 68, 0.75), 0 0 18px rgba(245, 158, 11, 0.55)',
          }}
        >
          TIME HAS RUN OUT.
        </h2>

        <p className="font-mono text-2xl sm:text-3xl font-bold tracking-[0.22em] tabular-nums text-amber-300">
          00 : 00 : 00
        </p>

        <p className="mx-auto max-w-xl text-sm sm:text-base text-zinc-200 leading-relaxed">
          Regular chronometer ticking paused on completion. Use Replay to hear the original orchestral fanfare again, or Restart to reset and resume.
        </p>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onReplayFanfare}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-gradient-to-r from-red-600 to-amber-500 px-5 py-2.5 text-sm font-semibold text-white shadow-[0_0_25px_rgba(239,68,68,0.45)] hover:brightness-110 transition-all whitespace-nowrap shrink-0"
          >
            <Volume2 className="h-4 w-4" />
            <span>Replay Alarm</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-amber-400/40 bg-black/75 px-4 py-2.5 text-sm font-medium text-amber-100 hover:bg-zinc-900 transition-colors whitespace-nowrap shrink-0"
          >
            {masterMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            <span>{masterMuted ? 'Unmute Audio' : 'Mute Audio'}</span>
          </button>

          <button
            type="button"
            onClick={onRestartCountdown}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900/90 px-4 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Restart Countdown</span>
          </button>
        </div>
      </div>
    </div>
  );
};
