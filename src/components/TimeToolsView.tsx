import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Flag, Pause, Play, RotateCcw } from 'lucide-react';
import { audioEngine } from '../audio/audioEngine';
import {
  formatClockStrings,
  getAllSearchableLocations,
  zonedWallTimeToEpochMs,
} from '../engine/timeEngine';
import type { GeneralSettings } from '../types/clock';

interface TimeToolsViewProps {
  nowMs: number;
  settings: GeneralSettings;
}

type ToolTab = 'stopwatch' | 'timer' | 'converter' | 'utilities';

interface LapEntry {
  index: number;
  totalMs: number;
  lapMs: number;
}

function formatMsPrecise(ms: number): string {
  const clamped = Math.max(0, Math.floor(ms));
  const hrs = Math.floor(clamped / 3600_000);
  const mins = Math.floor((clamped % 3600_000) / 60_000);
  const secs = Math.floor((clamped % 60_000) / 1000);
  const centis = Math.floor((clamped % 1000) / 10);
  const prefix = hrs > 0 ? `${String(hrs).padStart(2, '0')}:` : '';
  return `${prefix}${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(
    centis
  ).padStart(2, '0')}`;
}

export const TimeToolsView: React.FC<TimeToolsViewProps> = ({ nowMs, settings }) => {
  const [activeTab, setActiveTab] = useState<ToolTab>('stopwatch');

  // ================= STOPWATCH (Timestamp-based) =================
  const [swRunning, setSwRunning] = useState(false);
  const [swBaseElapsedMs, setSwBaseElapsedMs] = useState(0);
  const [swStartPerfMs, setSwStartPerfMs] = useState<number | null>(null);
  const [swDisplayMs, setSwDisplayMs] = useState(0);
  const [laps, setLaps] = useState<LapEntry[]>([]);

  useEffect(() => {
    if (!swRunning || swStartPerfMs === null) return;
    let raf = 0;
    const tick = () => {
      setSwDisplayMs(swBaseElapsedMs + (performance.now() - swStartPerfMs));
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [swRunning, swStartPerfMs, swBaseElapsedMs]);

  const handleSwToggle = () => {
    if (swRunning) {
      const total = swBaseElapsedMs + (swStartPerfMs !== null ? performance.now() - swStartPerfMs : 0);
      setSwBaseElapsedMs(total);
      setSwDisplayMs(total);
      setSwStartPerfMs(null);
      setSwRunning(false);
    } else {
      setSwStartPerfMs(performance.now());
      setSwRunning(true);
    }
  };

  const handleSwReset = () => {
    setSwRunning(false);
    setSwBaseElapsedMs(0);
    setSwStartPerfMs(null);
    setSwDisplayMs(0);
    setLaps([]);
  };

  const handleSwLap = () => {
    const total = swRunning && swStartPerfMs !== null
      ? swBaseElapsedMs + (performance.now() - swStartPerfMs)
      : swDisplayMs;
    const prevTotal = laps.length > 0 ? laps[0].totalMs : 0;
    setLaps((prev) => [
      { index: prev.length + 1, totalMs: total, lapMs: total - prevTotal },
      ...prev,
    ]);
  };

  // ================= COUNTDOWN TIMER (Timestamp-based) =================
  const [timerH, setTimerH] = useState(0);
  const [timerM, setTimerM] = useState(5);
  const [timerS, setTimerS] = useState(0);
  const [timerRemainingMs, setTimerRemainingMs] = useState(5 * 60_000);
  const [timerTotalMs, setTimerTotalMs] = useState(5 * 60_000);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerEndPerfMs, setTimerEndPerfMs] = useState<number | null>(null);
  const [timerCompleted, setTimerCompleted] = useState(false);
  const completionFiredRef = useRef(false);

  useEffect(() => {
    if (!timerRunning || timerEndPerfMs === null) return;
    let raf = 0;
    const tick = () => {
      const rem = timerEndPerfMs - performance.now();
      if (rem <= 0) {
        setTimerRemainingMs(0);
        setTimerRunning(false);
        setTimerEndPerfMs(null);
        setTimerCompleted(true);
        if (!completionFiredRef.current) {
          completionFiredRef.current = true;
          void audioEngine.playAlarm('gentle-chime', 0.75, { loop: false });
        }
        return;
      }
      setTimerRemainingMs(rem);
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [timerRunning, timerEndPerfMs]);

  const applyTimerDuration = (h: number, m: number, s: number) => {
    const ms = Math.max(1000, (h * 3600 + m * 60 + s) * 1000);
    setTimerRunning(false);
    setTimerEndPerfMs(null);
    setTimerCompleted(false);
    completionFiredRef.current = false;
    setTimerH(h);
    setTimerM(m);
    setTimerS(s);
    setTimerTotalMs(ms);
    setTimerRemainingMs(ms);
  };

  const handleTimerStartPause = () => {
    audioEngine.stopAlarm();
    setTimerCompleted(false);
    if (timerRunning) {
      const rem = timerEndPerfMs !== null ? Math.max(0, timerEndPerfMs - performance.now()) : timerRemainingMs;
      setTimerRemainingMs(rem);
      setTimerEndPerfMs(null);
      setTimerRunning(false);
    } else {
      const base = timerRemainingMs > 0 ? timerRemainingMs : (timerH * 3600 + timerM * 60 + timerS) * 1000;
      if (base <= 0) return;
      completionFiredRef.current = false;
      setTimerTotalMs((prev) => (timerRemainingMs === 0 ? base : prev));
      setTimerEndPerfMs(performance.now() + base);
      setTimerRunning(true);
    }
  };

  const handleTimerReset = () => {
    audioEngine.stopAlarm();
    applyTimerDuration(timerH, timerM, timerS);
  };

  // ================= TIME-ZONE CONVERTER =================
  const allZones = useMemo(() => getAllSearchableLocations(), []);
  const nowParts = formatClockStrings(nowMs, settings.timeZone, {
    use24Hour: true,
    showSeconds: false,
  });
  const [srcZone, setSrcZone] = useState(settings.timeZone);
  const [dstZone, setDstZone] = useState('America/New_York');
  const [convDate, setConvDate] = useState(nowParts.isoDate);
  const [convTime, setConvTime] = useState(`${nowParts.hours}:${nowParts.minutes}`);

  const convertedOutput = useMemo(() => {
    const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(convDate);
    const tm = /^(\d{2}):(\d{2})$/.exec(convTime);
    if (!dm || !tm) return null;
    const epochMs = zonedWallTimeToEpochMs(
      {
        year: Number(dm[1]),
        month: Number(dm[2]),
        day: Number(dm[3]),
        hour: Number(tm[1]),
        minute: Number(tm[2]),
        second: 0,
      },
      srcZone
    );
    const srcInfo = formatClockStrings(epochMs, srcZone, {
      use24Hour: settings.use24Hour,
      showSeconds: false,
      dateFormat: 'full',
    });
    const dstInfo = formatClockStrings(epochMs, dstZone, {
      use24Hour: settings.use24Hour,
      showSeconds: false,
      dateFormat: 'full',
    });
    const diffMin = dstInfo.offsetMinutes - srcInfo.offsetMinutes;
    return { epochMs, srcInfo, dstInfo, diffMin };
  }, [convDate, convTime, srcZone, dstZone, settings.use24Hour]);

  // ================= EXTRA UTILITIES =================
  const utcInfo = formatClockStrings(nowMs, 'UTC', {
    use24Hour: true,
    showSeconds: true,
    dateFormat: 'full',
  });
  const [unixInput, setUnixInput] = useState(() => String(Math.floor(Date.now() / 1000)));
  const [dateA, setDateA] = useState(nowParts.isoDate);
  const [dateB, setDateB] = useState('2027-01-01');
  const [time24Input, setTime24Input] = useState('18:45');

  const parsedUnixMs = useMemo(() => {
    const n = Number(unixInput.trim());
    if (!Number.isFinite(n)) return null;
    // Heuristic: < 1e11 treated as seconds, otherwise milliseconds
    return Math.abs(n) < 1e11 ? n * 1000 : n;
  }, [unixInput]);

  const dateDiffResult = useMemo(() => {
    const a = Date.parse(`${dateA}T00:00:00Z`);
    const b = Date.parse(`${dateB}T00:00:00Z`);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
    const diffMs = Math.abs(b - a);
    const totalDays = Math.round(diffMs / 86400_000);
    const weeks = Math.floor(totalDays / 7);
    const remDays = totalDays % 7;
    return { totalDays, weeks, remDays, totalHours: totalDays * 24 };
  }, [dateA, dateB]);

  const time12Result = useMemo(() => {
    const m = /^(\d{2}):(\d{2})$/.exec(time24Input);
    if (!m) return '—';
    const h = Number(m[1]);
    const min = m[2];
    const period = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 || 12;
    return `${String(h12).padStart(2, '0')}:${min} ${period}`;
  }, [time24Input]);

  const timerProgress = timerTotalMs > 0 ? Math.max(0, Math.min(1, timerRemainingMs / timerTotalMs)) : 0;
  const timerFormatted = (() => {
    const totalSec = Math.ceil(timerRemainingMs / 1000);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  })();

  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-8 sm:py-10 space-y-8">
      {/* Header & Tabs */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
            Precision Time Tools
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Stopwatch, countdown timer, IANA time-zone converter, UTC clock, and timestamp utilities.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800">
          {[
            { id: 'stopwatch', label: 'Stopwatch' },
            { id: 'timer', label: 'Timer' },
            { id: 'converter', label: 'Zone Converter' },
            { id: 'utilities', label: 'UTC & Epoch' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as ToolTab)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                activeTab === t.id
                  ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: STOPWATCH */}
      {activeTab === 'stopwatch' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-6 sm:p-10 text-center space-y-8">
          <div
            className="font-mono font-bold tabular-nums tracking-tight text-slate-950 dark:text-white"
            style={{ fontSize: 'clamp(2.75rem, 10vw, 5.75rem)' }}
          >
            {formatMsPrecise(swDisplayMs)}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleSwToggle}
              className={`inline-flex min-h-[46px] min-w-[130px] items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition-colors ${
                swRunning
                  ? 'bg-amber-600 hover:bg-amber-500'
                  : 'bg-emerald-600 hover:bg-emerald-500'
              }`}
            >
              {swRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              <span>{swRunning ? 'Pause' : swDisplayMs > 0 ? 'Resume' : 'Start'}</span>
            </button>

            <button
              type="button"
              onClick={handleSwLap}
              disabled={!swRunning && swDisplayMs === 0}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-5 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              <Flag className="h-4 w-4" />
              <span>Lap</span>
            </button>

            <button
              type="button"
              onClick={handleSwReset}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-5 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reset</span>
            </button>
          </div>

          {laps.length > 0 && (
            <div className="mx-auto max-w-lg border-t border-slate-100 dark:border-slate-800 pt-6 text-left">
              <div className="flex justify-between text-xs font-medium text-slate-500 dark:text-slate-400 pb-2">
                <span>Lap</span>
                <span>Lap Split</span>
                <span>Total</span>
              </div>
              <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {laps.map((lap) => (
                  <div
                    key={lap.index}
                    className="flex justify-between py-2.5 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
                  >
                    <span className="text-slate-500">#{String(lap.index).padStart(2, '0')}</span>
                    <span>{formatMsPrecise(lap.lapMs)}</span>
                    <span className="font-semibold">{formatMsPrecise(lap.totalMs)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: COUNTDOWN TIMER */}
      {activeTab === 'timer' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-6 sm:p-10 space-y-7">
          <div className="text-center space-y-3">
            <div
              className={`font-mono font-bold tabular-nums tracking-tight ${
                timerCompleted ? 'text-emerald-500 animate-pulse' : 'text-slate-950 dark:text-white'
              }`}
              style={{ fontSize: 'clamp(2.75rem, 10vw, 5.75rem)' }}
            >
              {timerFormatted}
            </div>
            {timerCompleted && (
              <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                Timer Complete
              </p>
            )}
            <div className="mx-auto h-1.5 w-full max-w-md overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full bg-emerald-600 transition-all duration-150"
                style={{ width: `${Math.round(timerProgress * 100)}%` }}
              />
            </div>
          </div>

          {/* Presets */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {[
              { label: '1 min', h: 0, m: 1, s: 0 },
              { label: '5 min', h: 0, m: 5, s: 0 },
              { label: '10 min', h: 0, m: 10, s: 0 },
              { label: '15 min', h: 0, m: 15, s: 0 },
              { label: '25 min', h: 0, m: 25, s: 0 },
              { label: '1 hour', h: 1, m: 0, s: 0 },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => applyTimerDuration(p.h, p.m, p.s)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Custom Duration Inputs */}
          <div className="mx-auto grid max-w-sm grid-cols-3 gap-3">
            <div>
              <label htmlFor="timer-h" className="block text-center text-xs text-slate-500 mb-1">
                Hours
              </label>
              <input
                id="timer-h"
                type="number"
                min={0}
                max={99}
                value={timerH}
                disabled={timerRunning}
                onChange={(e) => {
                  const v = Math.max(0, Math.min(99, Number(e.target.value)));
                  applyTimerDuration(v, timerM, timerS);
                }}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 py-2 text-center font-mono text-base font-semibold text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="timer-m" className="block text-center text-xs text-slate-500 mb-1">
                Minutes
              </label>
              <input
                id="timer-m"
                type="number"
                min={0}
                max={59}
                value={timerM}
                disabled={timerRunning}
                onChange={(e) => {
                  const v = Math.max(0, Math.min(59, Number(e.target.value)));
                  applyTimerDuration(timerH, v, timerS);
                }}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 py-2 text-center font-mono text-base font-semibold text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="timer-s" className="block text-center text-xs text-slate-500 mb-1">
                Seconds
              </label>
              <input
                id="timer-s"
                type="number"
                min={0}
                max={59}
                value={timerS}
                disabled={timerRunning}
                onChange={(e) => {
                  const v = Math.max(0, Math.min(59, Number(e.target.value)));
                  applyTimerDuration(timerH, timerM, v);
                }}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 py-2 text-center font-mono text-base font-semibold text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={handleTimerStartPause}
              className={`inline-flex min-h-[46px] min-w-[140px] items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition-colors ${
                timerRunning
                  ? 'bg-amber-600 hover:bg-amber-500'
                  : 'bg-emerald-600 hover:bg-emerald-500'
              }`}
            >
              {timerRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              <span>{timerRunning ? 'Pause' : timerRemainingMs < timerTotalMs && timerRemainingMs > 0 ? 'Resume' : 'Start'}</span>
            </button>
            <button
              type="button"
              onClick={handleTimerReset}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-5 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: TIME-ZONE CONVERTER */}
      {activeTab === 'converter' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-6 space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="conv-src" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Source Location
              </label>
              <select
                id="conv-src"
                value={srcZone}
                onChange={(e) => setSrcZone(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-white"
              >
                {allZones.slice(0, 70).map((z) => (
                  <option key={`src-${z.id}`} value={z.timeZone}>
                    {z.city} ({z.timeZone})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="conv-dst" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Destination Location
              </label>
              <select
                id="conv-dst"
                value={dstZone}
                onChange={(e) => setDstZone(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-white"
              >
                {allZones.slice(0, 70).map((z) => (
                  <option key={`dst-${z.id}`} value={z.timeZone}>
                    {z.city} ({z.timeZone})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="conv-date" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Date
              </label>
              <input
                id="conv-date"
                type="date"
                value={convDate}
                onChange={(e) => setConvDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-sm font-mono text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="conv-time" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Time (24h)
              </label>
              <input
                id="conv-time"
                type="time"
                value={convTime}
                onChange={(e) => setConvTime(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-sm font-mono text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {convertedOutput && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-slate-100 dark:border-slate-800 pt-6">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-5">
                <p className="text-xs text-slate-500 dark:text-slate-400">Source · {srcZone}</p>
                <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-slate-950 dark:text-white">
                  {convertedOutput.srcInfo.timeText} {convertedOutput.srcInfo.period ?? ''}
                </p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  {convertedOutput.srcInfo.dateText}
                </p>
                <p className="mt-1 text-xs font-mono text-slate-500">
                  {convertedOutput.srcInfo.offsetLabel} {convertedOutput.srcInfo.isDST ? '· DST Active' : ''}
                </p>
              </div>

              <div className="rounded-xl border border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/20 p-5">
                <p className="text-xs text-emerald-700 dark:text-emerald-400">
                  Converted · {dstZone}
                </p>
                <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-slate-950 dark:text-white">
                  {convertedOutput.dstInfo.timeText} {convertedOutput.dstInfo.period ?? ''}
                </p>
                <p className="mt-1 text-sm text-slate-700 dark:text-slate-200">
                  {convertedOutput.dstInfo.dateText}
                </p>
                <p className="mt-1 text-xs font-mono text-slate-500 dark:text-slate-400">
                  {convertedOutput.dstInfo.offsetLabel}{' '}
                  {convertedOutput.dstInfo.isDST ? '· DST Active' : ''} · Difference:{' '}
                  {convertedOutput.diffMin >= 0 ? '+' : ''}
                  {(convertedOutput.diffMin / 60).toFixed(1)}h
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: UTC, EPOCH, DATE DIFF & 12/24H CONVERTER */}
      {activeTab === 'utilities' && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Live UTC Clock */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 space-y-2">
            <h2 className="font-display text-base font-semibold text-slate-950 dark:text-white">
              Coordinated Universal Time (UTC)
            </h2>
            <p className="font-mono text-3xl font-bold tabular-nums text-slate-950 dark:text-white">
              {utcInfo.timeText} UTC
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{utcInfo.dateText}</p>
            <p className="pt-2 font-mono text-xs text-slate-600 dark:text-slate-300">
              Current Unix Epoch: {Math.floor(nowMs / 1000)}s
            </p>
          </div>

          {/* Unix Timestamp Converter */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 space-y-3">
            <h2 className="font-display text-base font-semibold text-slate-950 dark:text-white">
              Unix Timestamp Converter
            </h2>
            <div className="flex gap-2">
              <input
                type="text"
                value={unixInput}
                onChange={(e) => setUnixInput(e.target.value)}
                aria-label="Unix timestamp seconds or milliseconds"
                className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 font-mono text-sm text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={() => setUnixInput(String(Math.floor(nowMs / 1000)))}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Use Now
              </button>
            </div>
            {parsedUnixMs !== null ? (
              <div className="text-xs font-mono space-y-1 text-slate-600 dark:text-slate-300">
                <p>UTC: {new Date(parsedUnixMs).toISOString()}</p>
                <p>
                  Local ({settings.timeZone}):{' '}
                  {
                    formatClockStrings(parsedUnixMs, settings.timeZone, {
                      use24Hour: settings.use24Hour,
                      showSeconds: true,
                      dateFormat: 'medium',
                    }).dateText
                  }{' '}
                  {
                    formatClockStrings(parsedUnixMs, settings.timeZone, {
                      use24Hour: settings.use24Hour,
                      showSeconds: true,
                    }).timeText
                  }
                </p>
              </div>
            ) : (
              <p className="text-xs text-rose-500">Enter a valid numeric Unix timestamp.</p>
            )}
          </div>

          {/* Date Difference Calculator */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 space-y-3">
            <h2 className="font-display text-base font-semibold text-slate-950 dark:text-white">
              Date Difference Calculator
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="date"
                value={dateA}
                onChange={(e) => setDateA(e.target.value)}
                aria-label="Start date"
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 font-mono text-xs text-slate-900 dark:text-white"
              />
              <input
                type="date"
                value={dateB}
                onChange={(e) => setDateB(e.target.value)}
                aria-label="End date"
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 font-mono text-xs text-slate-900 dark:text-white"
              />
            </div>
            {dateDiffResult && (
              <p className="text-sm font-mono text-slate-800 dark:text-slate-200">
                {dateDiffResult.totalDays} days ({dateDiffResult.weeks} weeks, {dateDiffResult.remDays} days ·{' '}
                {dateDiffResult.totalHours.toLocaleString()} hours)
              </p>
            )}
          </div>

          {/* 12/24-Hour Converter */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 space-y-3">
            <h2 className="font-display text-base font-semibold text-slate-950 dark:text-white">
              12-Hour / 24-Hour Format Converter
            </h2>
            <div className="flex items-center gap-4">
              <input
                type="time"
                value={time24Input}
                onChange={(e) => setTime24Input(e.target.value)}
                aria-label="24-hour input time"
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 font-mono text-sm text-slate-900 dark:text-white"
              />
              <span className="text-sm text-slate-500">→</span>
              <span className="font-mono text-xl font-bold text-slate-950 dark:text-white">
                {time12Result}
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
