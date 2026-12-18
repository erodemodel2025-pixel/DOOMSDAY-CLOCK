import { getZonedParts, zonedWallTimeToEpochMs } from './timeEngine';

export interface CountdownBreakdown {
  months: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMsDelta: number;
  isComplete: boolean;
  isElapsed: boolean;
  targetEpochMs: number;
}

export function daysInMonth(year: number, month1To12: number): number {
  return new Date(Date.UTC(year, month1To12, 0)).getUTCDate();
}

export function addCalendarMonthsClamped(
  year: number,
  month1To12: number,
  day: number,
  monthsToAdd: number
): { year: number; month: number; day: number } {
  const zeroBasedMonth = month1To12 - 1 + monthsToAdd;
  const targetYear = year + Math.floor(zeroBasedMonth / 12);
  const targetMonthZero = ((zeroBasedMonth % 12) + 12) % 12;
  const targetMonth = targetMonthZero + 1;
  const maxDay = daysInMonth(targetYear, targetMonth);
  return {
    year: targetYear,
    month: targetMonth,
    day: Math.min(day, maxDay),
  };
}

export function parseTargetDateTimeToEpochMs(
  targetDate: string,
  targetTime: string,
  timeZone: string
): number | null {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(targetDate.trim());
  const timeMatch = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(targetTime.trim());
  if (!dateMatch || !timeMatch) return null;

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);
  const second = Number(timeMatch[3] ?? 0);

  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
    return null;
  }
  if (hour > 23 || minute > 59 || second > 59) {
    return null;
  }

  return zonedWallTimeToEpochMs({ year, month, day, hour, minute, second }, timeZone);
}

/**
 * Calendar-aware countdown calculation:
 * 1. Derives exact difference between targetEpochMs and nowMs (never independent counters).
 * 2. Counts whole calendar months forward in the target IANA time zone (handling 28/29/30/31-day
 *    months and leap years accurately, clamping day-of-month when crossing short months).
 * 3. Converts the exact remaining timestamp delta from the month anchor to targetEpochMs into
 *    days, hours, minutes, and seconds so seconds decrement monotonically without drift.
 */
export function computeCalendarCountdown(
  nowMs: number,
  targetEpochMs: number,
  timeZone: string,
  elapsedMode = false
): CountdownBreakdown {
  const rawDelta = targetEpochMs - nowMs;

  if (rawDelta <= 0) {
    if (!elapsedMode) {
      return {
        months: 0,
        days: 0,
        hours: 0,
        minutes: 0,
        seconds: 0,
        totalMsDelta: 0,
        isComplete: true,
        isElapsed: false,
        targetEpochMs,
      };
    }

    // Elapsed mode: compute calendar-aware span from targetEpochMs -> nowMs
    const span = computePositiveCalendarSpan(targetEpochMs, nowMs, timeZone);
    return {
      ...span,
      totalMsDelta: nowMs - targetEpochMs,
      isComplete: true,
      isElapsed: true,
      targetEpochMs,
    };
  }

  const span = computePositiveCalendarSpan(nowMs, targetEpochMs, timeZone);
  return {
    ...span,
    totalMsDelta: rawDelta,
    isComplete: false,
    isElapsed: false,
    targetEpochMs,
  };
}

function computePositiveCalendarSpan(
  startMs: number,
  endMs: number,
  timeZone: string
): { months: number; days: number; hours: number; minutes: number; seconds: number } {
  const startFloorMs = Math.floor(startMs / 1000) * 1000;
  const endFloorMs = Math.floor(endMs / 1000) * 1000;

  if (endFloorMs <= startFloorMs) {
    return { months: 0, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }

  const startParts = getZonedParts(startFloorMs, timeZone);
  const endParts = getZonedParts(endFloorMs, timeZone);

  let months =
    (endParts.year - startParts.year) * 12 + (endParts.month - startParts.month);
  if (months < 0) months = 0;

  const anchorForMonths = (m: number): number => {
    if (m <= 0) return startFloorMs;
    const cal = addCalendarMonthsClamped(startParts.year, startParts.month, startParts.day, m);
    return zonedWallTimeToEpochMs(
      {
        year: cal.year,
        month: cal.month,
        day: cal.day,
        hour: startParts.hour,
        minute: startParts.minute,
        second: startParts.second,
      },
      timeZone
    );
  };

  let anchorMs = anchorForMonths(months);
  while (months > 0 && anchorMs > endFloorMs) {
    months -= 1;
    anchorMs = anchorForMonths(months);
  }

  const remainingSeconds = Math.max(0, Math.floor((endFloorMs - anchorMs) / 1000));
  const days = Math.floor(remainingSeconds / 86400);
  const remAfterDays = remainingSeconds % 86400;
  const hours = Math.floor(remAfterDays / 3600);
  const remAfterHours = remAfterDays % 3600;
  const minutes = Math.floor(remAfterHours / 60);
  const seconds = remAfterHours % 60;

  return { months, days, hours, minutes, seconds };
}
