import React from 'react';
import type { ThemeEffectStyle } from '../data/cinematicThemes';

interface ThemeEffectsOverlayProps {
  effectStyle: ThemeEffectStyle;
  accentHex: string;
  secondaryHex: string;
  reducedMotion: boolean;
}

const PARTICLE_SEEDS = [
  { left: '8%', top: '78%', size: 3, delay: '0s', duration: '9s' },
  { left: '19%', top: '62%', size: 4, delay: '1.8s', duration: '11s' },
  { left: '31%', top: '84%', size: 2.5, delay: '3.2s', duration: '8.5s' },
  { left: '44%', top: '70%', size: 3.5, delay: '0.7s', duration: '10.5s' },
  { left: '57%', top: '88%', size: 3, delay: '2.6s', duration: '9.5s' },
  { left: '68%', top: '66%', size: 4, delay: '4.1s', duration: '12s' },
  { left: '79%', top: '80%', size: 2.5, delay: '1.2s', duration: '8.8s' },
  { left: '91%', top: '74%', size: 3.5, delay: '3.7s', duration: '10s' },
];

const MATRIX_COLS = [
  { left: '6%', delay: '0s', duration: '7s', height: '42%' },
  { left: '15%', delay: '2.1s', duration: '8.5s', height: '55%' },
  { left: '26%', delay: '1.0s', duration: '6.8s', height: '38%' },
  { left: '39%', delay: '3.4s', duration: '9.2s', height: '60%' },
  { left: '52%', delay: '0.5s', duration: '7.4s', height: '45%' },
  { left: '64%', delay: '2.8s', duration: '8.1s', height: '50%' },
  { left: '76%', delay: '1.6s', duration: '6.5s', height: '40%' },
  { left: '87%', delay: '3.9s', duration: '8.8s', height: '52%' },
  { left: '95%', delay: '0.9s', duration: '7.6s', height: '36%' },
];

const STAR_SEEDS = [
  { left: '10%', top: '14%', size: 2, delay: '0s' },
  { left: '22%', top: '30%', size: 1.5, delay: '1.2s' },
  { left: '36%', top: '10%', size: 2.5, delay: '0.4s' },
  { left: '51%', top: '22%', size: 1.5, delay: '2.1s' },
  { left: '66%', top: '12%', size: 2, delay: '0.9s' },
  { left: '78%', top: '28%', size: 1.5, delay: '1.7s' },
  { left: '89%', top: '16%', size: 2.5, delay: '2.8s' },
  { left: '14%', top: '54%', size: 1.5, delay: '3.1s' },
  { left: '84%', top: '58%', size: 2, delay: '0.6s' },
  { left: '42%', top: '46%', size: 1.5, delay: '2.4s' },
];

const RAIN_STREAKS = [
  { left: '8%', delay: '0s', duration: '1.9s' },
  { left: '18%', delay: '0.5s', duration: '2.2s' },
  { left: '29%', delay: '1.1s', duration: '1.7s' },
  { left: '41%', delay: '0.3s', duration: '2.4s' },
  { left: '54%', delay: '0.9s', duration: '1.8s' },
  { left: '66%', delay: '1.4s', duration: '2.1s' },
  { left: '77%', delay: '0.2s', duration: '2.0s' },
  { left: '88%', delay: '0.8s', duration: '1.85s' },
];

export const ThemeEffectsOverlay: React.FC<ThemeEffectsOverlayProps> = ({
  effectStyle,
  accentHex,
  secondaryHex,
  reducedMotion,
}) => {
  if (effectStyle === 'none') return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {effectStyle === 'hud-rings' && (
        <svg
          viewBox="0 0 800 800"
          className="absolute left-1/2 top-1/2 h-[115%] w-[115%] -translate-x-1/2 -translate-y-1/2 opacity-[0.16]"
        >
          <g
            className={reducedMotion ? '' : 'animate-meridian-spin'}
            style={{ transformOrigin: '400px 400px' }}
          >
            <circle cx="400" cy="400" r="270" fill="none" stroke={secondaryHex} strokeWidth="1" strokeDasharray="10 18 40 18" />
            <circle cx="400" cy="400" r="325" fill="none" stroke={accentHex} strokeWidth="0.9" strokeDasharray="4 14" />
          </g>
          <g
            className={reducedMotion ? '' : 'animate-meridian-spin-reverse'}
            style={{ transformOrigin: '400px 400px' }}
          >
            <circle cx="400" cy="400" r="215" fill="none" stroke={accentHex} strokeWidth="1.2" strokeDasharray="60 32 16 32" />
            <line x1="400" y1="60" x2="400" y2="115" stroke={secondaryHex} strokeWidth="1.2" />
            <line x1="400" y1="685" x2="400" y2="740" stroke={secondaryHex} strokeWidth="1.2" />
            <line x1="60" y1="400" x2="115" y2="400" stroke={secondaryHex} strokeWidth="1.2" />
            <line x1="685" y1="400" x2="740" y2="400" stroke={secondaryHex} strokeWidth="1.2" />
          </g>
        </svg>
      )}

      {effectStyle === 'web-grid' && (
        <>
          <svg
            viewBox="0 0 420 420"
            className="absolute -top-6 -left-6 h-64 w-64 sm:h-80 sm:w-80 opacity-[0.18]"
          >
            <g stroke="#e4e4e7" strokeWidth="0.8" fill="none">
              <line x1="0" y1="0" x2="420" y2="120" />
              <line x1="0" y1="0" x2="360" y2="260" />
              <line x1="0" y1="0" x2="230" y2="390" />
              <line x1="0" y1="0" x2="90" y2="420" />
              <path d="M90 25 Q80 65 55 85 Q30 105 18 110" />
              <path d="M180 50 Q160 118 110 165 Q65 205 38 215" />
              <path d="M275 78 Q242 178 165 250 Q98 310 58 320" />
              <path d="M365 104 Q322 238 220 330 Q132 405 78 415" />
            </g>
          </svg>
          <svg
            viewBox="0 0 420 420"
            className="absolute -bottom-6 -right-6 h-64 w-64 sm:h-80 sm:w-80 rotate-180 opacity-[0.14]"
          >
            <g stroke={secondaryHex} strokeWidth="0.8" fill="none">
              <line x1="0" y1="0" x2="420" y2="120" />
              <line x1="0" y1="0" x2="360" y2="260" />
              <line x1="0" y1="0" x2="230" y2="390" />
              <path d="M110 32 Q95 82 65 110 Q38 135 22 142" />
              <path d="M225 64 Q195 152 135 215 Q82 268 48 278" />
              <path d="M335 95 Q292 220 198 308 Q120 378 70 390" />
            </g>
          </svg>
        </>
      )}

      {effectStyle === 'matrix-rain' && (
        <div className="absolute inset-0 opacity-25">
          {MATRIX_COLS.map((col, idx) => (
            <span
              key={idx}
              className={reducedMotion ? '' : 'animate-meridian-matrix'}
              style={{
                position: 'absolute',
                left: col.left,
                top: '-10%',
                width: '2px',
                height: col.height,
                borderRadius: '9999px',
                background: `linear-gradient(180deg, transparent 0%, ${accentHex} 65%, #ffffff 100%)`,
                animationDelay: col.delay,
                animationDuration: col.duration,
              }}
            />
          ))}
        </div>
      )}

      {effectStyle === 'portal-sparks' && (
        <>
          <svg
            viewBox="0 0 640 640"
            className="absolute left-1/2 top-1/2 h-[95%] w-[95%] -translate-x-1/2 -translate-y-1/2 opacity-[0.2]"
          >
            <g
              className={reducedMotion ? '' : 'animate-meridian-spin'}
              style={{ transformOrigin: '320px 320px' }}
            >
              <circle cx="320" cy="320" r="245" fill="none" stroke={accentHex} strokeWidth="2" strokeDasharray="18 8 4 8" />
              <rect x="150" y="150" width="340" height="340" fill="none" stroke={accentHex} strokeWidth="1" opacity="0.65" />
              <rect
                x="150"
                y="150"
                width="340"
                height="340"
                fill="none"
                stroke={secondaryHex}
                strokeWidth="1"
                opacity="0.65"
                transform="rotate(45 320 320)"
              />
            </g>
          </svg>
          {PARTICLE_SEEDS.map((p, idx) => (
            <span
              key={idx}
              className={reducedMotion ? '' : 'animate-meridian-float'}
              style={{
                position: 'absolute',
                left: p.left,
                top: p.top,
                width: `${p.size}px`,
                height: `${p.size}px`,
                borderRadius: '9999px',
                backgroundColor: idx % 2 === 0 ? accentHex : secondaryHex,
                boxShadow: `0 0 8px ${accentHex}`,
                animationDelay: p.delay,
                animationDuration: p.duration,
              }}
            />
          ))}
        </>
      )}

      {effectStyle === 'cosmic' && (
        <div className="absolute inset-0">
          {STAR_SEEDS.map((s, idx) => (
            <span
              key={idx}
              className={reducedMotion ? '' : 'animate-meridian-pulse'}
              style={{
                position: 'absolute',
                left: s.left,
                top: s.top,
                width: `${s.size}px`,
                height: `${s.size}px`,
                borderRadius: '9999px',
                backgroundColor: idx % 3 === 0 ? accentHex : '#ffffff',
                boxShadow: `0 0 6px ${idx % 3 === 0 ? accentHex : '#ffffff'}`,
                animationDelay: s.delay,
              }}
            />
          ))}
        </div>
      )}

      {effectStyle === 'aurora' && (
        <div
          className={`absolute -inset-x-12 -top-12 h-2/3 opacity-[0.22] blur-3xl ${
            reducedMotion ? '' : 'animate-meridian-drift'
          }`}
          style={{
            background: `linear-gradient(120deg, transparent 15%, ${accentHex} 45%, ${secondaryHex} 68%, transparent 88%)`,
          }}
        />
      )}

      {effectStyle === 'storm' && (
        <div className="absolute inset-0 opacity-[0.22]">
          {RAIN_STREAKS.map((r, idx) => (
            <span
              key={idx}
              className={reducedMotion ? '' : 'animate-meridian-rain'}
              style={{
                position: 'absolute',
                left: r.left,
                top: '-15%',
                width: '1px',
                height: '16%',
                background: `linear-gradient(180deg, transparent 0%, ${secondaryHex} 100%)`,
                animationDelay: r.delay,
                animationDuration: r.duration,
                transform: 'rotate(12deg)',
              }}
            />
          ))}
        </div>
      )}

      {(effectStyle === 'embers' || effectStyle === 'particles') && (
        <div className="absolute inset-0">
          {PARTICLE_SEEDS.map((p, idx) => (
            <span
              key={idx}
              className={reducedMotion ? '' : 'animate-meridian-float'}
              style={{
                position: 'absolute',
                left: p.left,
                top: p.top,
                width: `${p.size}px`,
                height: `${p.size}px`,
                borderRadius: '9999px',
                backgroundColor: idx % 2 === 0 ? accentHex : secondaryHex,
                boxShadow: effectStyle === 'embers' ? `0 0 10px ${accentHex}` : 'none',
                opacity: reducedMotion ? 0.35 : undefined,
                animationDelay: p.delay,
                animationDuration: p.duration,
              }}
            />
          ))}
        </div>
      )}

      {effectStyle === 'scanlines' && (
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(255,255,255,0.45) 0px, rgba(255,255,255,0.45) 1px, transparent 1px, transparent 3px)',
          }}
        />
      )}
    </div>
  );
};
