import React, { useMemo, useState } from 'react';
import type { ClockThemeDefinition } from '../themes/themeRegistry';

interface ThemeBackdropProps {
  theme: ClockThemeDefinition;
  accentColor?: string;
  glowIntensity?: number; // 0..1
  backgroundDarkness?: number; // 0..1
  characterVisibility?: number; // 0..1
  particleDensity?: number; // 0..1
  animationsEnabled?: boolean;
  animationSpeed?: number; // 0.5..2
  compact?: boolean; // used for gallery thumbnails
}

export const ThemeBackdrop: React.FC<ThemeBackdropProps> = ({
  theme,
  accentColor,
  glowIntensity = 0.7,
  backgroundDarkness = 0.45,
  characterVisibility = 0.9,
  particleDensity = 0.5,
  animationsEnabled = true,
  animationSpeed = 1,
  compact = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const accent = accentColor || theme.accentColor;

  const particles = useMemo(() => {
    const count = compact ? 0 : Math.round(particleDensity * 24);
    return Array.from({ length: count }, (_, idx) => {
      const left = ((idx * 37 + 11) % 94) + 3;
      const top = ((idx * 53 + 19) % 86) + 7;
      const size = (idx % 3) + 2;
      const duration = ((idx % 5) + 6) / Math.max(0.4, animationSpeed);
      const delay = (idx % 7) * 0.65;
      return { id: idx, left, top, size, duration, delay };
    });
  }, [compact, particleDensity, animationSpeed]);

  const driftStyle = animationsEnabled && !compact
    ? { animationDuration: `${Math.round(28 / Math.max(0.4, animationSpeed))}s` }
    : undefined;

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      style={{ background: theme.bgStyle }}
      aria-hidden="true"
    >
      {/* Generated image artwork for primary Doomsday variants */}
      {theme.imageUrl && !imgFailed && (
        <img
          src={theme.imageUrl}
          alt=""
          referrerPolicy="no-referrer"
          loading={compact ? 'lazy' : 'eager'}
          onError={() => setImgFailed(true)}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
            animationsEnabled && !compact ? 'animate-meridian-drift' : ''
          }`}
          style={{
            opacity: characterVisibility,
            ...driftStyle,
          }}
        />
      )}

      {/* Bespoke geometric / architectural SVG artwork per pattern */}
      <PatternLayer
        pattern={theme.patternType}
        accent={accent}
        glow={glowIntensity}
        animationsEnabled={animationsEnabled && !compact}
        speed={animationSpeed}
      />

      {/* Ambient glow halo */}
      {theme.id !== 'minimal-white' && (
        <div
          className={`absolute inset-0 ${animationsEnabled && !compact ? 'animate-meridian-pulse' : ''}`}
          style={{
            background: `radial-gradient(circle at 50% 44%, ${accent}${Math.round(glowIntensity * 45)
              .toString(16)
              .padStart(2, '0')} 0%, transparent 64%)`,
          }}
        />
      )}

      {/* Contrast scrim */}
      {theme.id !== 'minimal-white' && (
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(180deg, rgba(0,0,0,${(backgroundDarkness * 0.65).toFixed(2)}) 0%, rgba(0,0,0,${(
              backgroundDarkness * 0.45
            ).toFixed(2)}) 45%, rgba(0,0,0,${Math.min(0.92, backgroundDarkness * 0.88).toFixed(2)}) 100%)`,
          }}
        />
      )}

      {/* Subtle floating atmospheric particles */}
      {animationsEnabled && particles.length > 0 && (
        <div className="absolute inset-0 overflow-hidden">
          {particles.map((p) => (
            <span
              key={p.id}
              className="absolute rounded-full"
              style={{
                left: `${p.left}%`,
                top: `${p.top}%`,
                width: `${p.size}px`,
                height: `${p.size}px`,
                backgroundColor: accent,
                opacity: 0.45 * glowIntensity,
                animation: `meridian-float-particle ${p.duration}s linear ${p.delay}s infinite`,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const PatternLayer: React.FC<{
  pattern: ClockThemeDefinition['patternType'];
  accent: string;
  glow: number;
  animationsEnabled: boolean;
  speed: number;
}> = ({ pattern, accent, glow, animationsEnabled, speed }) => {
  const spinClass = animationsEnabled ? 'animate-meridian-spin' : '';
  const revSpinClass = animationsEnabled ? 'animate-meridian-spin-reverse' : '';
  const spinStyle = animationsEnabled ? { animationDuration: `${Math.round(48 / speed)}s` } : undefined;

  switch (pattern) {
    case 'doomsday-apocalypse':
      return (
        <svg viewBox="0 0 1200 700" className="absolute inset-0 h-full w-full opacity-60" preserveAspectRatio="xMidYMid slice">
          <g className={spinClass} style={{ transformOrigin: '600px 350px', ...spinStyle }}>
            {[160, 230, 300, 390].map((r, i) => (
              <circle
                key={r}
                cx="600"
                cy="350"
                r={r}
                fill="none"
                stroke={accent}
                strokeOpacity={0.18 + i * 0.06}
                strokeWidth={i % 2 === 0 ? 1.5 : 3}
                strokeDasharray={i % 2 === 0 ? '14 10' : '4 18'}
              />
            ))}
          </g>
          <path d="M600 40 L635 320 L600 660 L565 320 Z" fill={accent} fillOpacity={0.08 * glow} />
        </svg>
      );

    case 'doomsday-final':
      return (
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className="h-px w-full max-w-5xl"
            style={{
              background: `linear-gradient(90deg, transparent 0%, ${accent} 50%, transparent 100%)`,
              opacity: 0.45 * glow + 0.15,
            }}
          />
        </div>
      );

    case 'doomsday-royal':
      return (
        <svg viewBox="0 0 1200 700" className="absolute inset-0 h-full w-full opacity-50" preserveAspectRatio="xMidYMid slice">
          <polygon points="600,70 760,350 600,630 440,350" fill="none" stroke={accent} strokeWidth="1.5" strokeOpacity="0.4" />
          <polygon points="600,120 715,350 600,580 485,350" fill="none" stroke="#10b981" strokeWidth="1" strokeOpacity="0.35" />
          <circle cx="600" cy="350" r="240" fill="none" stroke={accent} strokeWidth="1" strokeDasharray="6 12" strokeOpacity="0.3" />
          <path d="M490 190 L540 130 L600 170 L660 130 L710 190" fill="none" stroke={accent} strokeWidth="2" strokeOpacity="0.45" />
        </svg>
      );

    case 'doomsday-midnight':
      return (
        <div
          className="absolute inset-8 rounded-2xl border"
          style={{ borderColor: `${accent}22` }}
        />
      );

    case 'doomsday-protocol':
    case 'hud-reticle':
    case 'hero-ai-hud':
      return (
        <svg viewBox="0 0 1200 700" className="absolute inset-0 h-full w-full opacity-55" preserveAspectRatio="xMidYMid slice">
          <g stroke={accent} strokeOpacity="0.3" fill="none">
            <path d="M60 120 V60 H140 M1060 60 H1140 V120 M60 580 V640 H140 M1060 640 H1140 V580" strokeWidth="2" />
            <circle cx="600" cy="350" r="250" strokeDasharray="4 14" />
            <circle cx="600" cy="350" r="310" strokeOpacity="0.16" />
            <line x1="120" y1="350" x2="290" y2="350" strokeOpacity="0.2" />
            <line x1="910" y1="350" x2="1080" y2="350" strokeOpacity="0.2" />
          </g>
        </svg>
      );

    case 'arcade-grid':
      return (
        <svg viewBox="0 0 1200 700" className="absolute inset-0 h-full w-full opacity-50" preserveAspectRatio="xMidYMid slice">
          <g stroke={accent} strokeOpacity="0.26" fill="none">
            {[400, 440, 490, 550, 620, 690].map((y) => (
              <line key={y} x1="0" y1={y} x2="1200" y2={y} />
            ))}
            {[-400, -200, 0, 200, 400, 600, 800, 1000, 1200, 1400, 1600].map((x) => (
              <line key={x} x1="600" y1="360" x2={x} y2="700" />
            ))}
          </g>
        </svg>
      );

    case 'retro-pixel':
      return (
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: `radial-gradient(${accent} 1.5px, transparent 1.5px)`,
            backgroundSize: '18px 18px',
          }}
        />
      );

    case 'eight-bit':
      return (
        <svg viewBox="0 0 1200 700" className="absolute inset-0 h-full w-full opacity-40" preserveAspectRatio="xMidYMid slice">
          <rect x="72" y="72" width="1056" height="556" fill="none" stroke={accent} strokeWidth="6" strokeDasharray="16 8" />
          <rect x="96" y="96" width="1008" height="508" fill="none" stroke="#60a5fa" strokeWidth="2" />
        </svg>
      );

    case 'rgb-spectrum':
      return (
        <div
          className="absolute inset-4 rounded-2xl border opacity-55"
          style={{
            borderColor: accent,
            boxShadow: `inset 0 0 60px ${accent}25`,
          }}
        />
      );

    case 'cyber-skyline':
      return (
        <svg viewBox="0 0 1200 700" className="absolute inset-0 h-full w-full opacity-45" preserveAspectRatio="xMidYMid slice">
          <path
            d="M0 700 V540 H90 V460 H170 V570 H250 V400 H340 V530 H430 V480 H510 V600 H720 V450 H800 V540 H890 V390 H980 V510 H1080 V430 H1200 V700 Z"
            fill="#020617"
            stroke={accent}
            strokeOpacity="0.35"
            strokeWidth="1.5"
          />
        </svg>
      );

    case 'mission-telemetry':
    case 'dark-lab':
      return (
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: `linear-gradient(to right, ${accent}33 1px, transparent 1px), linear-gradient(to bottom, ${accent}33 1px, transparent 1px)`,
            backgroundSize: '48px 48px',
          }}
        />
      );

    case 'hologram-rings':
    case 'quantum-orbit':
    case 'time-rift':
      return (
        <svg viewBox="0 0 1200 700" className="absolute inset-0 h-full w-full opacity-55" preserveAspectRatio="xMidYMid slice">
          <g className={spinClass} style={{ transformOrigin: '600px 350px', ...spinStyle }}>
            <ellipse cx="600" cy="350" rx="340" ry="130" fill="none" stroke={accent} strokeWidth="1.5" strokeOpacity="0.35" />
            <ellipse cx="600" cy="350" rx="340" ry="130" transform="rotate(60 600 350)" fill="none" stroke={accent} strokeWidth="1.5" strokeOpacity="0.25" />
            <ellipse cx="600" cy="350" rx="340" ry="130" transform="rotate(120 600 350)" fill="none" stroke={accent} strokeWidth="1.5" strokeOpacity="0.25" />
          </g>
        </svg>
      );

    case 'space-station':
    case 'cosmic-nebula':
    case 'galaxy-spiral':
      return (
        <svg viewBox="0 0 1200 700" className="absolute inset-0 h-full w-full opacity-65" preserveAspectRatio="xMidYMid slice">
          {Array.from({ length: 48 }, (_, i) => (
            <circle
              key={i}
              cx={(i * 197 + 43) % 1180 + 10}
              cy={(i * 131 + 29) % 680 + 10}
              r={(i % 3) * 0.7 + 0.8}
              fill="#f8fafc"
              fillOpacity={0.25 + (i % 5) * 0.12}
            />
          ))}
          <circle cx="600" cy="350" r="290" fill="none" stroke={accent} strokeOpacity="0.18" strokeWidth="1" strokeDasharray="3 10" />
        </svg>
      );

    case 'nuclear-hazard':
      return (
        <div className="absolute inset-0 flex flex-col justify-between opacity-30">
          <div
            className="h-5 w-full"
            style={{
              backgroundImage: `repeating-linear-gradient(45deg, ${accent}, ${accent} 16px, #09090b 16px, #09090b 32px)`,
            }}
          />
          <div
            className="h-5 w-full"
            style={{
              backgroundImage: `repeating-linear-gradient(45deg, ${accent}, ${accent} 16px, #09090b 16px, #09090b 32px)`,
            }}
          />
        </div>
      );

    case 'red-alert':
      return (
        <div
          className="absolute inset-0 border-2 opacity-40"
          style={{ borderColor: accent }}
        />
      );

    case 'mech-gears':
    case 'watch-escapement':
      return (
        <svg viewBox="0 0 1200 700" className="absolute inset-0 h-full w-full opacity-35" preserveAspectRatio="xMidYMid slice">
          <g className={spinClass} style={{ transformOrigin: '260px 240px', ...spinStyle }}>
            <circle cx="260" cy="240" r="140" fill="none" stroke={accent} strokeWidth="6" strokeDasharray="18 14" />
            <circle cx="260" cy="240" r="100" fill="none" stroke={accent} strokeWidth="2" />
          </g>
          <g className={revSpinClass} style={{ transformOrigin: '940px 460px' }}>
            <circle cx="940" cy="460" r="180" fill="none" stroke={accent} strokeWidth="7" strokeDasharray="20 16" />
            <circle cx="940" cy="460" r="130" fill="none" stroke={accent} strokeWidth="2" />
          </g>
        </svg>
      );

    case 'last-transmission':
      return (
        <svg viewBox="0 0 1200 700" className="absolute inset-0 h-full w-full opacity-40" preserveAspectRatio="xMidYMid slice">
          <path
            d="M0 560 Q 150 520 300 560 T 600 560 T 900 560 T 1200 560"
            fill="none"
            stroke={accent}
            strokeWidth="2"
          />
          <path
            d="M0 580 Q 180 545 360 580 T 720 580 T 1080 580 T 1200 580"
            fill="none"
            stroke={accent}
            strokeOpacity="0.4"
            strokeWidth="1.5"
          />
        </svg>
      );

    case 'luxury-gold':
    case 'midnight-silver':
    case 'celestial-astrolabe':
      return (
        <svg viewBox="0 0 1200 700" className="absolute inset-0 h-full w-full opacity-40" preserveAspectRatio="xMidYMid slice">
          <circle cx="600" cy="350" r="280" fill="none" stroke={accent} strokeWidth="1" strokeOpacity="0.4" />
          <circle cx="600" cy="350" r="266" fill="none" stroke={accent} strokeWidth="0.75" strokeDasharray="2 12" strokeOpacity="0.55" />
          <rect x="48" y="48" width="1104" height="604" fill="none" stroke={accent} strokeWidth="0.75" strokeOpacity="0.22" />
        </svg>
      );

    case 'hero-red-gold':
    case 'hero-cosmic':
    case 'hero-multiverse':
      return (
        <svg viewBox="0 0 1200 700" className="absolute inset-0 h-full w-full opacity-55" preserveAspectRatio="xMidYMid slice">
          <g className={spinClass} style={{ transformOrigin: '600px 350px', ...spinStyle }}>
            <circle cx="600" cy="350" r="240" fill="none" stroke={accent} strokeWidth="2.5" strokeDasharray="60 22" strokeOpacity="0.45" />
            <circle cx="600" cy="350" r="190" fill="none" stroke={accent} strokeWidth="1.5" strokeDasharray="12 10" strokeOpacity="0.35" />
          </g>
          <polygon points="600,130 790,460 410,460" fill="none" stroke={accent} strokeWidth="1.2" strokeOpacity="0.24" />
        </svg>
      );

    case 'hero-armour':
    case 'hero-dark-slate':
      return (
        <svg viewBox="0 0 1200 700" className="absolute inset-0 h-full w-full opacity-40" preserveAspectRatio="xMidYMid slice">
          <path d="M120 120 L260 60 H940 L1080 120 V580 L940 640 H260 L120 580 Z" fill="none" stroke={accent} strokeWidth="1.5" strokeOpacity="0.35" />
        </svg>
      );

    default:
      return null;
  }
};
