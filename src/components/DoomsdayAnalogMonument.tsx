import React, { useState } from 'react';
import { OFFICIAL_BULLETIN_STATUS } from '../data/doomsdayBulletinData';

interface DoomsdayAnalogMonumentProps {
  nowMs: number;
  liveSecondsSweep: boolean;
  darkEffectsEnabled: boolean;
  tickPulseActive: boolean;
  accentColor?: string;
  isLightSurface?: boolean;
}

export const DoomsdayAnalogMonument: React.FC<DoomsdayAnalogMonumentProps> = ({
  nowMs,
  liveSecondsSweep,
  darkEffectsEnabled,
  tickPulseActive,
  accentColor = '#ef4444',
  isLightSurface = false,
}) => {
  const [highlighted, setHighlighted] = useState(false);

  const currentSec = Math.floor(nowMs / 1000) % 60;
  const msFraction = (nowMs % 1000) / 1000;

  // Official Bulletin setting: 85 seconds to midnight = 23:58:35
  const minuteAngle = 351.5;
  const hourAngle = 359.29;
  const secondAngle = liveSecondsSweep ? (currentSec + msFraction * 0.06) * 6 : 210;

  const remainingOfMaxRatio = OFFICIAL_BULLETIN_STATUS.secondsToMidnight / 1020;

  const dangerColor = isLightSurface ? '#dc2626' : accentColor === '#ffffff' ? '#ef4444' : accentColor;
  const hourHandColor = isLightSurface ? '#18181b' : '#e4e4e7';
  const minuteHandColor = isLightSurface ? '#09090b' : '#f4f4f5';
  const tickPrimaryColor = isLightSurface ? '#27272a' : '#e4e4e7';
  const tickSecondaryColor = isLightSurface ? '#a1a1aa' : '#71717a';

  return (
    <div
      onMouseEnter={() => setHighlighted(true)}
      onMouseLeave={() => setHighlighted(false)}
      onClick={() => setHighlighted((h) => !h)}
      className="relative flex flex-col items-center justify-center select-none cursor-pointer group"
      role="img"
      aria-label="Doomsday Clock analog monument set at 85 seconds to midnight"
    >
      {/* Dramatic highlight aura synced with tick pulse */}
      {!isLightSurface && (
        <div
          className="pointer-events-none absolute inset-0 rounded-full transition-all duration-300"
          style={{
            background: highlighted
              ? `radial-gradient(circle, ${dangerColor}44 0%, ${dangerColor}18 48%, transparent 72%)`
              : `radial-gradient(circle, ${dangerColor}26 0%, ${dangerColor}0c 46%, transparent 70%)`,
            transform: tickPulseActive ? 'scale(1.03)' : 'scale(1)',
          }}
        />
      )}

      <div className="relative h-[300px] w-[300px] sm:h-[400px] sm:w-[400px] lg:h-[430px] lg:w-[430px]">
        <svg
          viewBox="0 0 400 400"
          className={`h-full w-full ${
            isLightSurface
              ? 'drop-shadow-[0_14px_30px_rgba(0,0,0,0.08)]'
              : 'drop-shadow-[0_0_45px_rgba(0,0,0,0.9)]'
          }`}
        >
          <defs>
            <radialGradient id="dialSurface" cx="50%" cy="45%" r="55%">
              <stop offset="0%" stopColor={isLightSurface ? '#ffffff' : '#1c191b'} />
              <stop offset="70%" stopColor={isLightSurface ? '#fafafa' : '#0d0c0e'} />
              <stop offset="100%" stopColor={isLightSurface ? '#f4f4f5' : '#050506'} />
            </radialGradient>
            <linearGradient id="silverBezel" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={isLightSurface ? '#d4d4d8' : '#d4d4d8'} stopOpacity="0.9" />
              <stop offset="45%" stopColor={isLightSurface ? '#a1a1aa' : '#52525b'} stopOpacity="0.9" />
              <stop offset="100%" stopColor={isLightSurface ? '#71717a' : '#a1a1aa'} stopOpacity="0.75" />
            </linearGradient>
            <linearGradient id="crimsonArc" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#991b1b" />
              <stop offset="100%" stopColor={dangerColor} />
            </linearGradient>
          </defs>

          {/* Outer bezel */}
          <circle
            cx="200"
            cy="200"
            r="192"
            fill="url(#dialSurface)"
            stroke="url(#silverBezel)"
            strokeWidth="3.5"
          />
          <circle
            cx="200"
            cy="200"
            r="181"
            fill="none"
            stroke={isLightSurface ? '#e4e4e7' : '#27272a'}
            strokeWidth="1"
          />

          {/* Symbolic Midnight Quadrant */}
          <path
            d="M 38 200 A 162 162 0 0 1 200 38"
            fill="none"
            stroke={dangerColor}
            strokeOpacity={isLightSurface ? 0.16 : 0.3}
            strokeWidth="12"
          />

          {/* Exact 85-second danger arc */}
          <path
            d="M 176.2 39.8 A 162 162 0 0 1 200 38"
            fill="none"
            stroke="url(#crimsonArc)"
            strokeWidth="12"
            strokeLinecap="round"
          />

          {/* Outer 240 sub-tick marks */}
          {Array.from({ length: 240 }, (_, i) => {
            const isHour = i % 20 === 0;
            const isMinute = i % 4 === 0;
            const angle = i * 1.5;
            const inTopZone = angle >= 340 || angle === 0;
            return (
              <line
                key={i}
                x1="200"
                y1={isHour ? 24 : isMinute ? 27 : 31}
                x2="200"
                y2={isHour ? 45 : isMinute ? 39 : 35}
                stroke={inTopZone ? dangerColor : isHour ? tickPrimaryColor : tickSecondaryColor}
                strokeOpacity={isHour ? 0.95 : isMinute ? 0.65 : 0.35}
                strokeWidth={isHour ? 3 : isMinute ? 1.5 : 0.8}
                strokeLinecap="round"
                transform={`rotate(${angle} 200 200)`}
              />
            );
          })}

          {/* Inner technical ring + rotating gear */}
          <circle
            cx="200"
            cy="200"
            r="122"
            fill="none"
            stroke={isLightSurface ? '#e4e4e7' : '#27272a'}
            strokeWidth="1"
            strokeDasharray="3 8"
          />
          <g
            opacity={isLightSurface ? 0.22 : darkEffectsEnabled ? 0.32 : 0.16}
            transform={`rotate(${currentSec * 6} 200 200)`}
          >
            <circle
              cx="200"
              cy="200"
              r="78"
              fill="none"
              stroke={dangerColor}
              strokeWidth="4"
              strokeDasharray="8 10"
            />
            <circle cx="200" cy="200" r="64" fill="none" stroke={tickSecondaryColor} strokeWidth="1.5" />
          </g>

          {/* Midnight reference marker */}
          <polygon points="200,14 195,25 205,25" fill={dangerColor} />

          {/* Hour Hand */}
          <g transform={`rotate(${hourAngle} 200 200)`}>
            <polygon points="196,214 198,92 200,84 202,92 204,214" fill={hourHandColor} />
          </g>

          {/* Minute Hand */}
          <g transform={`rotate(${minuteAngle} 200 200)`}>
            <polygon
              points="197,220 198.5,52 200,40 201.5,52 203,220"
              fill={minuteHandColor}
              stroke={dangerColor}
              strokeOpacity="0.65"
              strokeWidth="0.8"
            />
          </g>

          {/* Seconds Hand */}
          <g
            transform={`rotate(${secondAngle} 200 200)`}
            style={{
              transition: liveSecondsSweep ? 'transform 120ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none',
            }}
          >
            <line
              x1="200"
              y1="234"
              x2="200"
              y2="34"
              stroke={dangerColor}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <circle cx="200" cy="234" r="3.5" fill={dangerColor} />
          </g>

          {/* Center Pivot */}
          <circle
            cx="200"
            cy="200"
            r="9"
            fill={isLightSurface ? '#ffffff' : '#18181b'}
            stroke="#a1a1aa"
            strokeWidth="2"
          />
          <circle cx="200" cy="200" r="4" fill={dangerColor} />
        </svg>
      </div>

      {/* Visual Remaining Margin Bar */}
      <div className="mt-4 w-full max-w-xs space-y-1.5">
        <div
          className={`flex items-center justify-between text-[11px] font-mono ${
            isLightSurface ? 'text-zinc-600' : 'text-zinc-400'
          }`}
        >
          <span>85s remaining</span>
          <span>Midnight (0s)</span>
        </div>
        <div
          className={`h-1.5 w-full overflow-hidden rounded-full ${
            isLightSurface ? 'bg-zinc-200' : 'bg-zinc-800'
          }`}
        >
          <div
            className="h-full transition-all duration-500"
            style={{
              width: `${Math.max(8, Math.round(remainingOfMaxRatio * 100))}%`,
              backgroundColor: dangerColor,
            }}
          />
        </div>
        <p className={`text-center text-[11px] ${isLightSurface ? 'text-zinc-500' : 'text-zinc-500'}`}>
          Symbolic proximity relative to 1991 historical baseline (17 min)
        </p>
      </div>
    </div>
  );
};
