import React, { useEffect, useRef, useState } from 'react';
import { formatClockStrings } from '../engine/timeEngine';
import type { ClockDisplayType, DateFormatStyle, FontFamilyChoice } from '../types/clock';

interface ClockVisualProps {
  nowMs: number;
  timeZone: string;
  clockType: ClockDisplayType;
  use24Hour: boolean;
  showSeconds: boolean;
  showDate: boolean;
  dateFormat?: DateFormatStyle;
  fontFamily: FontFamilyChoice;
  fontWeight: number;
  fontSizeScale: number;
  textColor: string;
  mutedColor: string;
  accentColor: string;
  surfaceBg: string;
  borderColor: string;
  glowIntensity: number;
}

function getFontClass(choice: FontFamilyChoice): string {
  switch (choice) {
    case 'mono':
      return 'font-mono';
    case 'cinzel':
      return 'font-cinzel';
    case 'sans':
      return 'font-sans';
    case 'display':
    default:
      return 'font-display';
  }
}

const FlipCard: React.FC<{
  value: string;
  textColor: string;
  surfaceBg: string;
  borderColor: string;
  fontClass: string;
}> = ({ value, textColor, surfaceBg, borderColor, fontClass }) => {
  const prevRef = useRef(value);
  const [flipping, setFlipping] = useState(false);

  useEffect(() => {
    if (prevRef.current !== value) {
      setFlipping(true);
      const t = window.setTimeout(() => {
        prevRef.current = value;
        setFlipping(false);
      }, 280);
      return () => window.clearTimeout(t);
    }
  }, [value]);

  return (
    <div
      className="relative flex items-center justify-center rounded-xl border px-3 py-2 sm:px-5 sm:py-3 shadow-lg select-none overflow-hidden"
      style={{
        backgroundColor: surfaceBg,
        borderColor,
        color: textColor,
        transform: flipping ? 'scaleY(0.94)' : 'scaleY(1)',
        transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      <span className={`${fontClass} tabular-nums tracking-tight leading-none`}>{value}</span>
      {/* Center split flap hairline */}
      <div
        className="pointer-events-none absolute inset-x-0 top-1/2 h-px"
        style={{ backgroundColor: borderColor }}
      />
    </div>
  );
};

export const ClockVisuals: React.FC<ClockVisualProps> = ({
  nowMs,
  timeZone,
  clockType,
  use24Hour,
  showSeconds,
  showDate,
  dateFormat = 'full',
  fontFamily,
  fontWeight,
  fontSizeScale,
  textColor,
  mutedColor,
  accentColor,
  surfaceBg,
  borderColor,
  glowIntensity,
}) => {
  const info = formatClockStrings(nowMs, timeZone, { use24Hour, showSeconds, dateFormat });
  const fontClass = getFontClass(fontFamily);
  const msFraction = (nowMs % 1000) / 1000;

  const secondAngle = (info.parts.second + msFraction * 0.05) * 6;
  const minuteAngle = (info.parts.minute + info.parts.second / 60) * 6;
  const hourAngle = ((info.parts.hour % 12) + info.parts.minute / 60 + info.parts.second / 3600) * 30;

  const textShadow =
    glowIntensity > 0.05
      ? `0 0 ${Math.round(glowIntensity * 28)}px ${accentColor}66`
      : 'none';

  const digitStyle: React.CSSProperties = {
    color: textColor,
    fontWeight,
    fontSize: `clamp(${(2.75 * fontSizeScale).toFixed(2)}rem, ${(7.5 * fontSizeScale).toFixed(2)}vw, ${(
      6.5 * fontSizeScale
    ).toFixed(2)}rem)`,
    textShadow,
  };

  if (clockType === 'analog' || clockType === 'mechanical') {
    const sizePx = Math.round(280 * Math.min(1.25, Math.max(0.8, fontSizeScale)));
    return (
      <div className="flex flex-col items-center gap-6">
        <div
          className="relative flex items-center justify-center rounded-full border shadow-2xl"
          style={{
            width: `${sizePx}px`,
            height: `${sizePx}px`,
            backgroundColor: surfaceBg,
            borderColor,
            boxShadow: `0 0 ${Math.round(glowIntensity * 36)}px ${accentColor}30`,
          }}
          role="img"
          aria-label={`Analog clock showing ${info.timeText} ${info.period ?? ''}`}
        >
          <svg viewBox="0 0 240 240" className="h-full w-full p-2">
            {/* Mechanical exposed inner gears */}
            {clockType === 'mechanical' && (
              <g opacity="0.28">
                <circle
                  cx="120"
                  cy="152"
                  r="34"
                  fill="none"
                  stroke={accentColor}
                  strokeWidth="4"
                  strokeDasharray="6 6"
                  transform={`rotate(${info.parts.second * 6} 120 152)`}
                />
                <circle
                  cx="88"
                  cy="104"
                  r="24"
                  fill="none"
                  stroke={mutedColor}
                  strokeWidth="3"
                  strokeDasharray="5 5"
                  transform={`rotate(${-info.parts.second * 12} 88 104)`}
                />
              </g>
            )}

            {/* Hour and minute ticks */}
            {Array.from({ length: 60 }, (_, idx) => {
              const isMajor = idx % 5 === 0;
              const angle = idx * 6;
              return (
                <line
                  key={idx}
                  x1="120"
                  y1={isMajor ? 14 : 17}
                  x2="120"
                  y2={isMajor ? 27 : 22}
                  stroke={isMajor ? textColor : mutedColor}
                  strokeOpacity={isMajor ? 0.9 : 0.4}
                  strokeWidth={isMajor ? 2.4 : 1}
                  strokeLinecap="round"
                  transform={`rotate(${angle} 120 120)`}
                />
              );
            })}

            {/* Hour hand */}
            <line
              x1="120"
              y1="128"
              x2="120"
              y2="64"
              stroke={textColor}
              strokeWidth="5.5"
              strokeLinecap="round"
              transform={`rotate(${hourAngle} 120 120)`}
            />
            {/* Minute hand */}
            <line
              x1="120"
              y1="130"
              x2="120"
              y2="38"
              stroke={textColor}
              strokeWidth="3.5"
              strokeLinecap="round"
              transform={`rotate(${minuteAngle} 120 120)`}
            />
            {/* Second hand */}
            {showSeconds && (
              <g transform={`rotate(${secondAngle} 120 120)`}>
                <line x1="120" y1="140" x2="120" y2="28" stroke={accentColor} strokeWidth="1.8" strokeLinecap="round" />
              </g>
            )}
            <circle cx="120" cy="120" r="5" fill={accentColor} />
          </svg>
        </div>

        <div className="text-center space-y-1.5">
          <p className={`${fontClass} text-xl sm:text-2xl tabular-nums tracking-tight`} style={{ color: textColor }}>
            {info.timeText} {info.period ?? ''}
          </p>
          {showDate && (
            <p className="text-sm" style={{ color: mutedColor }}>
              {info.dateText}
            </p>
          )}
        </div>
      </div>
    );
  }

  if (clockType === 'circular') {
    const secProgress = info.parts.second / 60;
    const minProgress = (info.parts.minute + secProgress) / 60;
    const hrProgress = ((info.parts.hour % 12) + minProgress) / 12;
    const ring = (r: number, progress: number) => {
      const c = 2 * Math.PI * r;
      return { c, offset: c * (1 - progress) };
    };
    const rSec = ring(118, secProgress);
    const rMin = ring(102, minProgress);
    const rHr = ring(86, hrProgress);

    return (
      <div className="flex flex-col items-center gap-5">
        <div className="relative flex items-center justify-center w-64 h-64 sm:w-80 sm:h-80">
          <svg viewBox="0 0 260 260" className="absolute inset-0 h-full w-full -rotate-90">
            <circle cx="130" cy="130" r="118" fill="none" stroke={borderColor} strokeWidth="4" />
            <circle
              cx="130"
              cy="130"
              r="118"
              fill="none"
              stroke={accentColor}
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray={rSec.c}
              strokeDashoffset={showSeconds ? rSec.offset : rSec.c}
              style={{ transition: 'stroke-dashoffset 180ms linear' }}
            />
            <circle cx="130" cy="130" r="102" fill="none" stroke={borderColor} strokeWidth="4" />
            <circle
              cx="130"
              cy="130"
              r="102"
              fill="none"
              stroke={textColor}
              strokeOpacity="0.85"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={rMin.c}
              strokeDashoffset={rMin.offset}
            />
            <circle cx="130" cy="130" r="86" fill="none" stroke={borderColor} strokeWidth="4" />
            <circle
              cx="130"
              cy="130"
              r="86"
              fill="none"
              stroke={mutedColor}
              strokeOpacity="0.7"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={rHr.c}
              strokeDashoffset={rHr.offset}
            />
          </svg>
          <div className="relative text-center">
            <div className={`${fontClass} tabular-nums text-3xl sm:text-4xl font-semibold`} style={{ color: textColor }}>
              {info.hours}:{info.minutes}
            </div>
            {showSeconds && (
              <div className="font-mono tabular-nums text-sm mt-1" style={{ color: accentColor }}>
                :{info.seconds} {info.period ?? ''}
              </div>
            )}
          </div>
        </div>
        {showDate && (
          <p className="text-sm sm:text-base" style={{ color: mutedColor }}>
            {info.dateText}
          </p>
        )}
      </div>
    );
  }

  if (clockType === 'flip') {
    return (
      <div className="flex flex-col items-center gap-6">
        <div
          className="flex flex-wrap items-center justify-center gap-2 sm:gap-3"
          style={{
            fontSize: `clamp(${(2.2 * fontSizeScale).toFixed(2)}rem, ${(6.2 * fontSizeScale).toFixed(2)}vw, ${(
              5 * fontSizeScale
            ).toFixed(2)}rem)`,
          }}
        >
          <FlipCard value={info.hours} textColor={textColor} surfaceBg={surfaceBg} borderColor={borderColor} fontClass={fontClass} />
          <span className="font-mono font-bold opacity-60" style={{ color: accentColor }}>:</span>
          <FlipCard value={info.minutes} textColor={textColor} surfaceBg={surfaceBg} borderColor={borderColor} fontClass={fontClass} />
          {showSeconds && (
            <>
              <span className="font-mono font-bold opacity-60" style={{ color: accentColor }}>:</span>
              <FlipCard value={info.seconds} textColor={accentColor} surfaceBg={surfaceBg} borderColor={borderColor} fontClass={fontClass} />
            </>
          )}
          {info.period && (
            <span
              className="ml-2 rounded-lg border px-3 py-1.5 text-base sm:text-xl font-mono font-semibold"
              style={{ borderColor, backgroundColor: surfaceBg, color: mutedColor }}
            >
              {info.period}
            </span>
          )}
        </div>
        {showDate && (
          <p className="text-sm sm:text-base tracking-wide" style={{ color: mutedColor }}>
            {info.dateText}
          </p>
        )}
      </div>
    );
  }

  if (clockType === 'hud') {
    return (
      <div className="flex flex-col items-center gap-5">
        <div
          className="relative rounded-2xl border px-8 py-7 sm:px-14 sm:py-10"
          style={{
            borderColor,
            backgroundColor: surfaceBg,
            boxShadow: `0 0 ${Math.round(glowIntensity * 32)}px ${accentColor}28`,
          }}
        >
          <div className="flex items-center justify-between text-xs font-mono mb-3" style={{ color: mutedColor }}>
            <span>ZONE {timeZone}</span>
            <span>{info.offsetLabel}</span>
          </div>
          <div className="flex items-baseline gap-2 sm:gap-3">
            <span className="font-mono tabular-nums tracking-tight leading-none" style={digitStyle}>
              {info.hours}:{info.minutes}
            </span>
            {showSeconds && (
              <span
                className="font-mono tabular-nums leading-none"
                style={{
                  color: accentColor,
                  fontSize: `clamp(${(1.4 * fontSizeScale).toFixed(2)}rem, ${(3 * fontSizeScale).toFixed(2)}vw, ${(
                    2.6 * fontSizeScale
                  ).toFixed(2)}rem)`,
                }}
              >
                .{info.seconds}
              </span>
            )}
            {info.period && (
              <span className="font-mono text-base sm:text-xl font-semibold ml-1" style={{ color: mutedColor }}>
                {info.period}
              </span>
            )}
          </div>
          {showDate && (
            <div className="mt-4 pt-3 border-t text-xs sm:text-sm font-mono flex items-center justify-between gap-6" style={{ borderColor, color: mutedColor }}>
              <span>{info.dateText}</span>
              <span>{info.isDST ? 'DST ACTIVE' : 'STANDARD'}</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (clockType === 'led') {
    return (
      <div className="flex flex-col items-center gap-4">
        <div
          className="rounded-xl border px-6 py-5 sm:px-10 sm:py-7"
          style={{
            backgroundColor: surfaceBg,
            borderColor,
            boxShadow: `0 0 ${Math.round(glowIntensity * 40)}px ${accentColor}33`,
          }}
        >
          <div className="flex items-baseline justify-center gap-2">
            <span
              className="font-mono tabular-nums tracking-widest leading-none"
              style={{
                ...digitStyle,
                textShadow: `0 0 ${Math.round(14 + glowIntensity * 28)}px ${accentColor}aa`,
              }}
            >
              {info.timeText}
            </span>
            {info.period && (
              <span className="font-mono text-lg sm:text-2xl font-bold" style={{ color: accentColor }}>
                {info.period}
              </span>
            )}
          </div>
        </div>
        {showDate && (
          <p className="font-mono text-sm sm:text-base tracking-wide" style={{ color: mutedColor }}>
            {info.dateText}
          </p>
        )}
      </div>
    );
  }

  if (clockType === 'minimal') {
    return (
      <div className="flex flex-col items-center text-center gap-3">
        <div className="flex items-baseline gap-3">
          <span className={`${fontClass} tabular-nums tracking-tight leading-none`} style={digitStyle}>
            {info.timeText}
          </span>
          {info.period && (
            <span className={`${fontClass} text-xl sm:text-2xl font-medium`} style={{ color: mutedColor }}>
              {info.period}
            </span>
          )}
        </div>
        {showDate && (
          <p className="text-sm sm:text-base font-medium tracking-normal" style={{ color: mutedColor }}>
            {info.dateText}
          </p>
        )}
      </div>
    );
  }

  // Default: digital
  return (
    <div className="flex flex-col items-center text-center gap-4">
      <div className="flex items-baseline justify-center gap-2 sm:gap-3">
        <span className={`${fontClass} tabular-nums tracking-tight leading-none`} style={digitStyle}>
          {info.hours}:{info.minutes}
        </span>
        {showSeconds && (
          <span
            className={`${fontClass} tabular-nums leading-none`}
            style={{
              color: accentColor,
              fontWeight,
              fontSize: `clamp(${(1.6 * fontSizeScale).toFixed(2)}rem, ${(4.2 * fontSizeScale).toFixed(2)}vw, ${(
                3.75 * fontSizeScale
              ).toFixed(2)}rem)`,
              textShadow,
            }}
          >
            :{info.seconds}
          </span>
        )}
        {info.period && (
          <span className={`${fontClass} text-lg sm:text-2xl font-semibold ml-1`} style={{ color: mutedColor }}>
            {info.period}
          </span>
        )}
      </div>
      {showDate && (
        <p className="text-sm sm:text-lg font-medium" style={{ color: mutedColor }}>
          {info.dateText}
        </p>
      )}
    </div>
  );
};
