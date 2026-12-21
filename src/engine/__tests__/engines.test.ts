import { describe, expect, it } from 'vitest';
import { findDueAlarms, getNextAlarmOccurrenceMs } from '../alarmEngine';
import {
  computeCalendarCountdown,
  daysInMonth,
  parseTargetDateTimeToEpochMs,
} from '../countdownEngine';
import {
  formatClockStrings,
  getAllSearchableLocations,
  getTimeZoneOffsetMinutes,
  isDaylightSavingActive,
  zonedWallTimeToEpochMs,
} from '../timeEngine';
import {
  audioEngine,
  BUILT_IN_ALARM_SOUNDS,
  TICK_SOUND_STYLES,
} from '../../audio/audioEngine';
import {
  CINEMATIC_THEME_CATEGORIES,
  CINEMATIC_THEMES,
} from '../../data/cinematicThemes';
import {
  DOOMSDAY_FAQS,
  DOOMSDAY_HISTORICAL_TIMELINE,
  EPIC_WALLPAPERS,
  GLOBAL_CHALLENGES,
  GLOBAL_MONITORING_NODES,
  OFFICIAL_BULLETIN_STATUS,
} from '../../data/doomsdayBulletinData';
import { THEME_REGISTRY } from '../../themes/themeRegistry';
import type { AlarmItem } from '../../types/clock';

describe('Central Time Engine', () => {
  it('calculates exact IST, London, New York, Tokyo, and Singapore times from UTC epoch', () => {
    // 2026-12-17T12:00:00Z (Winter / Standard time in northern hemisphere)
    const utcNoon = Date.UTC(2026, 11, 17, 12, 0, 0);

    const ist = formatClockStrings(utcNoon, 'Asia/Kolkata', { use24Hour: false, showSeconds: true });
    expect(ist.timeText).toBe('05:30:00');
    expect(ist.period).toBe('PM');
    expect(ist.offsetLabel).toBe('UTC +05:30');

    const lon = formatClockStrings(utcNoon, 'Europe/London', { use24Hour: true, showSeconds: true });
    expect(lon.timeText).toBe('12:00:00');
    expect(lon.offsetLabel).toBe('UTC +00:00');

    const nyc = formatClockStrings(utcNoon, 'America/New_York', { use24Hour: false, showSeconds: true });
    expect(nyc.timeText).toBe('07:00:00');
    expect(nyc.period).toBe('AM');
    expect(nyc.offsetLabel).toBe('UTC -05:00');

    const tyo = formatClockStrings(utcNoon, 'Asia/Tokyo', { use24Hour: true, showSeconds: true });
    expect(tyo.timeText).toBe('21:00:00');
    expect(tyo.offsetLabel).toBe('UTC +09:00');

    const sin = formatClockStrings(utcNoon, 'Asia/Singapore', { use24Hour: true, showSeconds: true });
    expect(sin.timeText).toBe('20:00:00');
    expect(sin.offsetLabel).toBe('UTC +08:00');
  });

  it('handles midnight, noon, and date rollover across time zones', () => {
    // 2026-12-17T20:00:00Z -> 2026-12-18 01:30:00 in Asia/Kolkata
    const utc20 = Date.UTC(2026, 11, 17, 20, 0, 0);
    const ist = formatClockStrings(utc20, 'Asia/Kolkata', { use24Hour: true, showSeconds: true });
    expect(ist.isoDate).toBe('2026-12-18');
    expect(ist.timeText).toBe('01:30:00');

    // Midnight 12-hour format -> 12:00:00 AM
    const midnightUtc = Date.UTC(2026, 11, 17, 0, 0, 0);
    const midFmt = formatClockStrings(midnightUtc, 'UTC', { use24Hour: false, showSeconds: true });
    expect(midFmt.timeText).toBe('12:00:00');
    expect(midFmt.period).toBe('AM');

    // Noon 12-hour format -> 12:00:00 PM
    const noonUtc = Date.UTC(2026, 11, 17, 12, 0, 0);
    const noonFmt = formatClockStrings(noonUtc, 'UTC', { use24Hour: false, showSeconds: true });
    expect(noonFmt.timeText).toBe('12:00:00');
    expect(noonFmt.period).toBe('PM');
  });

  it('detects Daylight Saving Time and handles spring-forward transitions accurately', () => {
    const winterNyc = Date.UTC(2026, 0, 15, 12, 0, 0);
    const summerNyc = Date.UTC(2026, 6, 15, 12, 0, 0);
    expect(isDaylightSavingActive(winterNyc, 'America/New_York')).toBe(false);
    expect(isDaylightSavingActive(summerNyc, 'America/New_York')).toBe(true);
    expect(getTimeZoneOffsetMinutes(winterNyc, 'America/New_York')).toBe(-300);
    expect(getTimeZoneOffsetMinutes(summerNyc, 'America/New_York')).toBe(-240);

    // India does not observe DST
    expect(isDaylightSavingActive(summerNyc, 'Asia/Kolkata')).toBe(false);
  });

  it('includes searchable IANA zones', () => {
    const all = getAllSearchableLocations();
    expect(all.length).toBeGreaterThan(30);
    expect(all.some((c) => c.city === 'New Delhi' && c.timeZone === 'Asia/Kolkata')).toBe(true);
    expect(all.some((c) => c.city === 'Bengaluru' && c.timeZone === 'Asia/Kolkata')).toBe(true);
  });
});

describe('Calendar-Aware Doomsday Countdown Engine', () => {
  it('handles leap years and different month lengths correctly', () => {
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2026, 2)).toBe(28);
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(daysInMonth(2026, 4)).toBe(30);

    // From Jan 31, 2024 00:00:00Z to Mar 01, 2024 00:00:00Z (leap year: Feb has 29 days)
    const start = zonedWallTimeToEpochMs({ year: 2024, month: 1, day: 31, hour: 0, minute: 0, second: 0 }, 'UTC');
    const target = zonedWallTimeToEpochMs({ year: 2024, month: 3, day: 1, hour: 0, minute: 0, second: 0 }, 'UTC');
    const cd = computeCalendarCountdown(start, target, 'UTC');
    // Jan 31 + 1 month clamped = Feb 29, remaining to Mar 1 = 1 day
    expect(cd.months).toBe(1);
    expect(cd.days).toBe(1);
    expect(cd.hours).toBe(0);
    expect(cd.minutes).toBe(0);
    expect(cd.seconds).toBe(0);
  });

  it('stops at zero upon completion unless elapsedMode is active', () => {
    const target = parseTargetDateTimeToEpochMs('2026-12-17', '12:00:00', 'UTC')!;
    const after = target + 65_000;

    const stopped = computeCalendarCountdown(after, target, 'UTC', false);
    expect(stopped.isComplete).toBe(true);
    expect(stopped.months).toBe(0);
    expect(stopped.seconds).toBe(0);

    const elapsed = computeCalendarCountdown(after, target, 'UTC', true);
    expect(elapsed.isComplete).toBe(true);
    expect(elapsed.isElapsed).toBe(true);
    expect(elapsed.minutes).toBe(1);
    expect(elapsed.seconds).toBe(5);
  });
});

describe('Alarm Scheduling & Deduplication Engine', () => {
  const baseAlarm: AlarmItem = {
    id: 'a1',
    label: 'Test',
    hour24: 7,
    minute: 30,
    second: 15,
    mode: 'once',
    date: '2026-12-17',
    weekdays: [],
    enabled: true,
    soundId: 'classic-bell',
    volume: 0.8,
    snoozeMinutes: 5,
    snoozedUntilMs: null,
    lastTriggeredKey: null,
    createdAt: 0,
  };

  it('triggers due one-time alarm and prevents duplicate triggers', () => {
    const targetMs = zonedWallTimeToEpochMs(
      { year: 2026, month: 12, day: 17, hour: 7, minute: 30, second: 15 },
      'UTC'
    );

    const due1 = findDueAlarms([baseAlarm], targetMs + 2000, 'UTC');
    expect(due1.length).toBe(1);

    const updatedAlarm: AlarmItem = { ...baseAlarm, lastTriggeredKey: due1[0].triggerKey };
    const due2 = findDueAlarms([updatedAlarm], targetMs + 3000, 'UTC');
    expect(due2.length).toBe(0);
  });

  it('computes next occurrence for recurring weekday alarms', () => {
    // 2026-12-17 is Thursday (weekday index 4)
    const nowMs = zonedWallTimeToEpochMs(
      { year: 2026, month: 12, day: 17, hour: 8, minute: 0, second: 0 },
      'UTC'
    );
    const recurring: AlarmItem = {
      ...baseAlarm,
      mode: 'recurring',
      date: undefined,
      weekdays: [5], // Friday
    };
    const nextMs = getNextAlarmOccurrenceMs(recurring, nowMs, 'UTC');
    const expectedMs = zonedWallTimeToEpochMs(
      { year: 2026, month: 12, day: 18, hour: 7, minute: 30, second: 15 },
      'UTC'
    );
    expect(nextMs).toBe(expectedMs);
  });
});

describe('Theme Registry & Built-In Sound Library Completeness', () => {
  it('contains 10 Doomsday variants and 31 additional themes (41 total)', () => {
    const doomsdayThemes = THEME_REGISTRY.filter((t) => t.isDoomsday);
    const nonDoomsdayThemes = THEME_REGISTRY.filter((t) => !t.isDoomsday);
    const heroThemes = THEME_REGISTRY.filter((t) => t.category === 'Superhero-Inspired');

    expect(doomsdayThemes.length).toBe(10);
    expect(nonDoomsdayThemes.length).toBeGreaterThanOrEqual(31);
    expect(heroThemes.length).toBe(6);

    const uniqueIds = new Set(THEME_REGISTRY.map((t) => t.id));
    expect(uniqueIds.size).toBe(THEME_REGISTRY.length);
  });

  it('provides at least 20 unique built-in alarm sounds', () => {
    expect(BUILT_IN_ALARM_SOUNDS.length).toBe(20);
    const uniqueSoundIds = new Set(BUILT_IN_ALARM_SOUNDS.map((s) => s.id));
    expect(uniqueSoundIds.size).toBe(20);
  });
});

describe('Doomsday Clock: The Final Second Data Integrity', () => {
  it('reflects the verified January 27, 2026 Bulletin setting (85 seconds to midnight)', () => {
    expect(OFFICIAL_BULLETIN_STATUS.secondsToMidnight).toBe(85);
    expect(OFFICIAL_BULLETIN_STATUS.announcedDate).toContain('2026');
  });

  it('maintains chronological historical timeline from 1947 through 2026', () => {
    expect(DOOMSDAY_HISTORICAL_TIMELINE[0].year).toBe(1947);
    const last = DOOMSDAY_HISTORICAL_TIMELINE[DOOMSDAY_HISTORICAL_TIMELINE.length - 1];
    expect(last.year).toBe(2026);
    expect(last.secondsToMidnight).toBe(85);

    for (let i = 1; i < DOOMSDAY_HISTORICAL_TIMELINE.length; i += 1) {
      expect(DOOMSDAY_HISTORICAL_TIMELINE[i].year).toBeGreaterThan(
        DOOMSDAY_HISTORICAL_TIMELINE[i - 1].year
      );
    }
  });

  it('provides 8 unique wallpapers with zero duplicate image paths', () => {
    expect(EPIC_WALLPAPERS.length).toBe(8);
    const uniqueIds = new Set(EPIC_WALLPAPERS.map((w) => w.id));
    expect(uniqueIds.size).toBe(8);

    const imageUrls = EPIC_WALLPAPERS.map((w) => w.imageUrl).filter(Boolean);
    expect(new Set(imageUrls).size).toBe(imageUrls.length);
  });

  it('includes all 5 global challenge vectors, monitoring nodes, and FAQs', () => {
    expect(GLOBAL_CHALLENGES.length).toBe(5);
    expect(GLOBAL_MONITORING_NODES.length).toBeGreaterThanOrEqual(7);
    expect(DOOMSDAY_FAQS.length).toBeGreaterThanOrEqual(5);
  });
});

describe('10-Universe Multi-Theme Wallpaper & Persistent Audio Engine', () => {
  it('covers all 10 requested theme categories cleanly with zero duplicate wallpaper images', () => {
    const requiredCategories = CINEMATIC_THEME_CATEGORIES.filter((c) => c !== 'All');
    expect(requiredCategories.length).toBe(10);

    requiredCategories.forEach((cat) => {
      expect(CINEMATIC_THEMES.some((t) => t.category === cat)).toBe(true);
    });

    const nonMinimalThemes = CINEMATIC_THEMES.filter((t) => !t.isMinimal);
    const minimalThemes = CINEMATIC_THEMES.filter((t) => t.isMinimal);

    expect(minimalThemes.length).toBe(2);
    expect(minimalThemes.map((t) => t.id).sort()).toEqual(['minimal-pure-black', 'minimal-white']);

    // Every non-minimal theme has a unique, non-empty background image & multiple wallpapers
    expect(nonMinimalThemes.length).toBe(24);
    nonMinimalThemes.forEach((t) => {
      expect(Boolean(t.imageUrl)).toBe(true);
      expect(t.wallpapers.length).toBeGreaterThanOrEqual(2);
    });
    const urls = nonMinimalThemes.map((t) => t.imageUrl);
    expect(new Set(urls).size).toBe(urls.length);

    // Ensure requested flagship editions exist
    const names = CINEMATIC_THEMES.map((t) => t.name);
    [
      'TVK Special Edition',
      'Marvel Universe',
      'Iron Man Edition',
      'Spider-Man Edition',
      'Avengers Endgame Edition',
      'Batman Dark Knight Edition',
      'Anime Apocalypse',
      'Interstellar',
      'Cyberpunk 2077',
      'Nuclear Apocalypse',
      'Dark Galaxy',
      'Matrix',
      'Venom',
      'Doctor Strange',
      'Black Panther',
      'Loki',
      'Neon Future',
      'Sci-Fi Technology',
      'Minimal Dark',
      'Minimal White',
    ].forEach((requiredName) => {
      expect(names).toContain(requiredName);
    });
  });

  it('exposes continuous clock ticking, 5 ticking styles, and superhero alarm controls cleanly', () => {
    expect(TICK_SOUND_STYLES.length).toBe(5);
    expect(new Set(TICK_SOUND_STYLES.map((s) => s.id)).size).toBe(5);
    expect(typeof audioEngine.setContinuousTickEnabled).toBe('function');
    expect(typeof audioEngine.triggerMainClockTick).toBe('function');
    expect(typeof audioEngine.playTickWithStyle).toBe('function');
    expect(typeof audioEngine.setTickStyle).toBe('function');
    expect(typeof audioEngine.pauseTickingForAlarm).toBe('function');
    expect(typeof audioEngine.resumeTickingAfterAlarm).toBe('function');
    expect(typeof audioEngine.playSuperheroTimeUpFanfare).toBe('function');
    expect(audioEngine.isContinuousTickEnabled()).toBe(false);
  });
});
