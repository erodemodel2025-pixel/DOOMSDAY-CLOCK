import type { AlarmItem } from '../types/clock';
import { getZonedParts, zonedWallTimeToEpochMs } from './timeEngine';

export interface AlarmTriggerResult {
  alarm: AlarmItem;
  triggerKey: string;
  scheduledEpochMs: number;
}

function addCalendarDays(year: number, month: number, day: number, addDays: number) {
  const d = new Date(Date.UTC(year, month - 1, day + addDays));
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
  };
}

/**
 * Computes the next scheduled UTC epoch timestamp for an alarm in the active IANA timezone.
 * Returns null if the alarm is disabled or a one-time alarm has already passed.
 */
export function getNextAlarmOccurrenceMs(
  alarm: AlarmItem,
  nowMs: number,
  timeZone: string
): number | null {
  if (!alarm.enabled) return null;

  if (alarm.snoozedUntilMs !== null && alarm.snoozedUntilMs > nowMs) {
    return alarm.snoozedUntilMs;
  }

  const nowSecMs = Math.floor(nowMs / 1000) * 1000;

  if (alarm.mode === 'once') {
    if (alarm.date) {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(alarm.date);
      if (!m) return null;
      const target = zonedWallTimeToEpochMs(
        {
          year: Number(m[1]),
          month: Number(m[2]),
          day: Number(m[3]),
          hour: alarm.hour24,
          minute: alarm.minute,
          second: alarm.second,
        },
        timeZone
      );
      if (alarm.lastTriggeredKey === `once:${target}`) return null;
      return target >= nowSecMs - 15000 ? target : null;
    }

    // No explicit date: schedule for today or tomorrow
    const nowParts = getZonedParts(nowSecMs, timeZone);
    let candidate = zonedWallTimeToEpochMs(
      {
        year: nowParts.year,
        month: nowParts.month,
        day: nowParts.day,
        hour: alarm.hour24,
        minute: alarm.minute,
        second: alarm.second,
      },
      timeZone
    );
    if (candidate < nowSecMs) {
      const tomorrow = addCalendarDays(nowParts.year, nowParts.month, nowParts.day, 1);
      candidate = zonedWallTimeToEpochMs(
        {
          year: tomorrow.year,
          month: tomorrow.month,
          day: tomorrow.day,
          hour: alarm.hour24,
          minute: alarm.minute,
          second: alarm.second,
        },
        timeZone
      );
    }
    if (alarm.lastTriggeredKey === `once:${candidate}`) return null;
    return candidate;
  }

  // Recurring weekday alarm
  if (!alarm.weekdays || alarm.weekdays.length === 0) return null;
  const activeSet = new Set(alarm.weekdays);
  const nowParts = getZonedParts(nowSecMs, timeZone);

  for (let offsetDays = 0; offsetDays <= 7; offsetDays++) {
    const cal = addCalendarDays(nowParts.year, nowParts.month, nowParts.day, offsetDays);
    const candidateMs = zonedWallTimeToEpochMs(
      {
        year: cal.year,
        month: cal.month,
        day: cal.day,
        hour: alarm.hour24,
        minute: alarm.minute,
        second: alarm.second,
      },
      timeZone
    );
    const candidateParts = getZonedParts(candidateMs, timeZone);
    if (!activeSet.has(candidateParts.weekdayIndex)) continue;
    const key = `rec:${cal.year}-${cal.month}-${cal.day}:${alarm.hour24}:${alarm.minute}:${alarm.second}`;
    if (alarm.lastTriggeredKey === key) continue;
    if (candidateMs >= nowSecMs) {
      return candidateMs;
    }
  }

  return null;
}

/**
 * Evaluates all enabled alarms against current timestamp using visibility-safe
 * tolerance window (up to 45 seconds late if tab was suspended) and strict
 * triggerKey deduplication so an occurrence never fires twice.
 */
export function findDueAlarms(
  alarms: AlarmItem[],
  nowMs: number,
  timeZone: string
): AlarmTriggerResult[] {
  const due: AlarmTriggerResult[] = [];
  const nowParts = getZonedParts(nowMs, timeZone);
  const toleranceWindowMs = 45_000;

  for (const alarm of alarms) {
    if (!alarm.enabled) continue;

    // 1. Check active snooze
    if (alarm.snoozedUntilMs !== null) {
      const snoozeKey = `snooze:${alarm.snoozedUntilMs}`;
      if (
        nowMs >= alarm.snoozedUntilMs &&
        nowMs - alarm.snoozedUntilMs <= toleranceWindowMs &&
        alarm.lastTriggeredKey !== snoozeKey
      ) {
        due.push({
          alarm,
          triggerKey: snoozeKey,
          scheduledEpochMs: alarm.snoozedUntilMs,
        });
      }
      continue;
    }

    // 2. One-time alarm
    if (alarm.mode === 'once') {
      let targetMs: number;
      if (alarm.date) {
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(alarm.date);
        if (!m) continue;
        targetMs = zonedWallTimeToEpochMs(
          {
            year: Number(m[1]),
            month: Number(m[2]),
            day: Number(m[3]),
            hour: alarm.hour24,
            minute: alarm.minute,
            second: alarm.second,
          },
          timeZone
        );
      } else {
        targetMs = zonedWallTimeToEpochMs(
          {
            year: nowParts.year,
            month: nowParts.month,
            day: nowParts.day,
            hour: alarm.hour24,
            minute: alarm.minute,
            second: alarm.second,
          },
          timeZone
        );
      }

      const key = `once:${targetMs}`;
      if (
        nowMs >= targetMs &&
        nowMs - targetMs <= toleranceWindowMs &&
        alarm.lastTriggeredKey !== key
      ) {
        due.push({ alarm, triggerKey: key, scheduledEpochMs: targetMs });
      }
      continue;
    }

    // 3. Recurring alarm (check today & yesterday in case of midnight rollover while suspended)
    if (!alarm.weekdays || alarm.weekdays.length === 0) continue;
    const activeSet = new Set(alarm.weekdays);

    for (const dayOffset of [0, -1]) {
      const cal = addCalendarDays(nowParts.year, nowParts.month, nowParts.day, dayOffset);
      const scheduledMs = zonedWallTimeToEpochMs(
        {
          year: cal.year,
          month: cal.month,
          day: cal.day,
          hour: alarm.hour24,
          minute: alarm.minute,
          second: alarm.second,
        },
        timeZone
      );
      const scheduledParts = getZonedParts(scheduledMs, timeZone);
      if (!activeSet.has(scheduledParts.weekdayIndex)) continue;

      const key = `rec:${cal.year}-${cal.month}-${cal.day}:${alarm.hour24}:${alarm.minute}:${alarm.second}`;
      if (
        nowMs >= scheduledMs &&
        nowMs - scheduledMs <= toleranceWindowMs &&
        alarm.lastTriggeredKey !== key
      ) {
        due.push({ alarm, triggerKey: key, scheduledEpochMs: scheduledMs });
        break;
      }
    }
  }

  return due;
}

export function formatAlarmCountdown(msRemaining: number): string {
  if (msRemaining <= 0) return '00:00:00';
  const totalSec = Math.ceil(msRemaining / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  const hms = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  return days > 0 ? `${days}d ${hms}` : hms;
}
