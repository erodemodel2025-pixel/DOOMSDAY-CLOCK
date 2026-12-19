import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, X } from 'lucide-react';
import { audioEngine } from '../audio/audioEngine';

interface CinematicIntroProps {
  isOpen: boolean;
  onComplete: (audioEnabled: boolean) => void;
}

export const CinematicIntro: React.FC<CinematicIntroProps> = ({ isOpen, onComplete }) => {
  const [phase, setPhase] = useState<'prompt' | 'sequence' | 'fading'>('prompt');
  const [withAudio, setWithAudio] = useState(false);
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const tickTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setPhase('prompt');
      setStep(0);
      if (tickTimerRef.current) {
        window.clearInterval(tickTimerRef.current);
        tickTimerRef.current = null;
      }
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onComplete(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onComplete]);

  useEffect(() => {
    if (phase !== 'sequence') return;

    let count = 0;
    if (withAudio) {
      audioEngine.unlockAudio();
      audioEngine.playMechanicalTick(false, 0.55);
      tickTimerRef.current = window.setInterval(() => {
        count += 1;
        audioEngine.playMechanicalTick(count % 2 === 1, 0.55);
      }, 1000);
    }

    const t1 = window.setTimeout(() => setStep(1), 350);
    const t2 = window.setTimeout(() => setStep(2), 1300);
    const t3 = window.setTimeout(() => setStep(3), 2400);
    const t4 = window.setTimeout(() => setPhase('fading'), 4500);
    const t5 = window.setTimeout(() => onComplete(withAudio), 5100);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
      window.clearTimeout(t5);
      if (tickTimerRef.current) {
        window.clearInterval(tickTimerRef.current);
        tickTimerRef.current = null;
      }
    };
  }, [phase, withAudio, onComplete]);

  if (!isOpen) return null;

  const beginSequence = (enableAudio: boolean) => {
    if (enableAudio) {
      audioEngine.unlockAudio();
      audioEngine.setMasterMuted(false);
    }
    setWithAudio(enableAudio);
    setPhase('sequence');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Doomsday Clock cinematic introduction"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-black text-white px-6 transition-opacity duration-700 ${
        phase === 'fading' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Prominent Skip Control */}
      <button
        type="button"
        onClick={() => onComplete(withAudio)}
        className="fixed top-5 right-5 z-20 inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-zinc-300 hover:bg-white/10 hover:text-white transition-colors min-h-[40px]"
      >
        <span>Skip Intro</span>
        <X className="h-3.5 w-3.5" />
      </button>

      {/* Ambient crimson glow emerging during sequence */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-1000"
        style={{
          opacity: step >= 1 ? 0.85 : 0.15,
          background:
            'radial-gradient(circle at 50% 48%, rgba(185, 28, 28, 0.28) 0%, rgba(127, 29, 29, 0.08) 42%, rgba(0, 0, 0, 1) 75%)',
        }}
      />

      {phase === 'prompt' ? (
        <div className="relative z-10 flex max-w-lg flex-col items-center text-center space-y-6">
          <div className="h-16 w-16 rounded-full border border-red-500/40 flex items-center justify-center bg-red-950/20">
            <div className="h-3 w-3 rounded-full bg-red-500 shadow-[0_0_20px_rgba(239,68,68,0.9)]" />
          </div>
          <div className="space-y-2">
            <p className="font-mono text-xs tracking-[0.26em] uppercase text-red-400">
              Global Monitoring System
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white">
              Doomsday Clock: The Final Second
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Experience the cinematic briefing with synthesized mechanical chronometer ticking and crimson ambience, or continue silently.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => beginSequence(true)}
              className="w-full sm:w-auto inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-red-600 px-6 py-3 text-sm font-semibold text-white hover:bg-red-500 transition-colors"
            >
              <Volume2 className="h-4 w-4" />
              <span>Enter With Sound</span>
            </button>
            <button
              type="button"
              onClick={() => beginSequence(false)}
              className="w-full sm:w-auto inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900/80 px-6 py-3 text-sm font-medium text-zinc-200 hover:bg-zinc-800 transition-colors"
            >
              <VolumeX className="h-4 w-4" />
              <span>Enter Silently</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="relative z-10 flex flex-col items-center text-center">
          {/* Gradual Clock Silhouette */}
          <div
            className={`transition-all duration-1000 ${
              step >= 2 ? 'opacity-100 scale-100' : 'opacity-0 scale-90'
            }`}
          >
            <svg viewBox="0 0 220 220" className="h-44 w-44 sm:h-56 sm:w-56">
              <circle
                cx="110"
                cy="110"
                r="96"
                fill="none"
                stroke="#ef4444"
                strokeOpacity="0.45"
                strokeWidth="1.5"
              />
              <circle
                cx="110"
                cy="110"
                r="84"
                fill="none"
                stroke="#e4e4e7"
                strokeOpacity="0.25"
                strokeWidth="1"
              />
              {/* Top-left 85-second danger quadrant */}
              <path
                d="M 96 27 A 84 84 0 0 1 110 26"
                fill="none"
                stroke="#ef4444"
                strokeWidth="4"
                strokeLinecap="round"
              />
              {/* Hour & Minute hands at 85s to midnight */}
              <line
                x1="110"
                y1="114"
                x2="108"
                y2="62"
                stroke="#f4f4f5"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <line
                x1="110"
                y1="116"
                x2="101"
                y2="34"
                stroke="#ef4444"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <circle cx="110" cy="110" r="4.5" fill="#ef4444" />
            </svg>
          </div>

          <h2
            className={`mt-6 font-display text-2xl sm:text-5xl font-bold tracking-[0.14em] uppercase text-white transition-all duration-1000 text-balance ${
              step >= 3 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}
            style={{ textShadow: '0 0 34px rgba(239, 68, 68, 0.5)' }}
          >
            THE WORLD IS RUNNING OUT OF TIME.
          </h2>
          <p
            className={`mt-3 font-mono text-xs tracking-[0.22em] uppercase text-red-400 transition-opacity duration-700 ${
              step >= 3 ? 'opacity-100' : 'opacity-0'
            }`}
          >
            85 Seconds to Midnight · Bulletin Setting (Jan 27, 2026)
          </p>
        </div>
      )}
    </div>
  );
};
