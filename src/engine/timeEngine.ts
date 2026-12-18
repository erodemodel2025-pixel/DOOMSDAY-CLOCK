import type { CityEntry, DateFormatStyle } from '../types/clock';

export interface ZonedDateTimeParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  weekday: string;
  weekdayIndex: number; // 0 = Sun .. 6 = Sat
}

const WEEKDAY_INDEX_MAP: Record<string, number> = {
  Sunday: 0,
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
};

const partsFormatterCache = new Map<string, Intl.DateTimeFormat>();
const tzNameFormatterCache = new Map<string, Intl.DateTimeFormat>();

function getPartsFormatter(timeZone: string): Intl.DateTimeFormat {
  let fmt = partsFormatterCache.get(timeZone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      weekday: 'long',
      hourCycle: 'h23',
    });
    partsFormatterCache.set(timeZone, fmt);
  }
  return fmt;
}

function getTzNameFormatter(timeZone: string): Intl.DateTimeFormat {
  let fmt = tzNameFormatterCache.get(timeZone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'long',
    });
    tzNameFormatterCache.set(timeZone, fmt);
  }
  return fmt;
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    Intl.DateTimeFormat('en-US', { timeZone }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

export function getBrowserTimeZone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && isValidTimeZone(tz)) return tz;
  } catch {
    // Fallback
  }
  return 'UTC';
}

export function getZonedParts(epochMs: number, timeZone: string): ZonedDateTimeParts {
  const safeZone = isValidTimeZone(timeZone) ? timeZone : 'UTC';
  const parts = getPartsFormatter(safeZone).formatToParts(new Date(epochMs));
  const lookup: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      lookup[part.type] = part.value;
    }
  }
  const hourRaw = Number(lookup.hour ?? 0);
  const weekday = lookup.weekday ?? 'Sunday';
  return {
    year: Number(lookup.year ?? 1970),
    month: Number(lookup.month ?? 1),
    day: Number(lookup.day ?? 1),
    hour: hourRaw % 24,
    minute: Number(lookup.minute ?? 0),
    second: Number(lookup.second ?? 0),
    weekday,
    weekdayIndex: WEEKDAY_INDEX_MAP[weekday] ?? 0,
  };
}

export function getTimeZoneOffsetMinutes(epochMs: number, timeZone: string): number {
  const parts = getZonedParts(epochMs, timeZone);
  const asUtcMs = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second
  );
  const epochSecMs = Math.floor(epochMs / 1000) * 1000;
  return Math.round((asUtcMs - epochSecMs) / 60000);
}

export function formatUtcOffset(offsetMinutes: number): string {
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMinutes);
  const hrs = Math.floor(abs / 60);
  const mins = abs % 60;
  return `UTC ${sign}${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export function isDaylightSavingActive(epochMs: number, timeZone: string): boolean {
  const { year } = getZonedParts(epochMs, timeZone);
  const janOffset = getTimeZoneOffsetMinutes(Date.UTC(year, 0, 1, 12, 0, 0), timeZone);
  const julOffset = getTimeZoneOffsetMinutes(Date.UTC(year, 6, 1, 12, 0, 0), timeZone);
  if (janOffset === julOffset) return false;
  const standardOffset = Math.min(janOffset, julOffset);
  const currentOffset = getTimeZoneOffsetMinutes(epochMs, timeZone);
  return currentOffset > standardOffset;
}

export function getTimeZoneLongName(epochMs: number, timeZone: string): string {
  const safeZone = isValidTimeZone(timeZone) ? timeZone : 'UTC';
  try {
    const parts = getTzNameFormatter(safeZone).formatToParts(new Date(epochMs));
    const found = parts.find((p) => p.type === 'timeZoneName');
    return found?.value ?? safeZone;
  } catch {
    return safeZone;
  }
}

export interface WallClockInput {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
  hour: number; // 0..23
  minute: number; // 0..59
  second: number; // 0..59
}

export function zonedWallTimeToEpochMs(wall: WallClockInput, timeZone: string): number {
  const safeZone = isValidTimeZone(timeZone) ? timeZone : 'UTC';
  const targetUtcApprox = Date.UTC(
    wall.year,
    wall.month - 1,
    wall.day,
    wall.hour,
    wall.minute,
    wall.second
  );
  // Two-pass offset refinement handles DST boundary jumps cleanly
  const offset1 = getTimeZoneOffsetMinutes(targetUtcApprox, safeZone);
  let candidate = targetUtcApprox - offset1 * 60000;
  const offset2 = getTimeZoneOffsetMinutes(candidate, safeZone);
  candidate = targetUtcApprox - offset2 * 60000;
  return candidate;
}

export function formatClockStrings(
  epochMs: number,
  timeZone: string,
  options: {
    use24Hour: boolean;
    showSeconds: boolean;
    dateFormat?: DateFormatStyle;
  }
): {
  hours: string;
  minutes: string;
  seconds: string;
  period: 'AM' | 'PM' | null;
  timeText: string;
  dateText: string;
  isoDate: string;
  parts: ZonedDateTimeParts;
  offsetMinutes: number;
  offsetLabel: string;
  timeZoneName: string;
  isDST: boolean;
} {
  const safeZone = isValidTimeZone(timeZone) ? timeZone : 'UTC';
  const parts = getZonedParts(epochMs, safeZone);
  const offsetMinutes = getTimeZoneOffsetMinutes(epochMs, safeZone);
  const offsetLabel = formatUtcOffset(offsetMinutes);
  const timeZoneName = getTimeZoneLongName(epochMs, safeZone);
  const isDST = isDaylightSavingActive(epochMs, safeZone);

  let displayHour = parts.hour;
  let period: 'AM' | 'PM' | null = null;
  if (!options.use24Hour) {
    period = parts.hour >= 12 ? 'PM' : 'AM';
    displayHour = parts.hour % 12;
    if (displayHour === 0) displayHour = 12;
  }

  const hours = String(displayHour).padStart(2, '0');
  const minutes = String(parts.minute).padStart(2, '0');
  const seconds = String(parts.second).padStart(2, '0');
  const timeText = options.showSeconds
    ? `${hours}:${minutes}:${seconds}`
    : `${hours}:${minutes}`;

  const isoDate = `${parts.year}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;

  let dateText: string;
  const dateObj = new Date(epochMs);
  if (options.dateFormat === 'iso') {
    dateText = isoDate;
  } else if (options.dateFormat === 'medium') {
    dateText = new Intl.DateTimeFormat('en-US', {
      timeZone: safeZone,
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(dateObj);
  } else {
    dateText = new Intl.DateTimeFormat('en-US', {
      timeZone: safeZone,
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(dateObj);
  }

  return {
    hours,
    minutes,
    seconds,
    period,
    timeText,
    dateText,
    isoDate,
    parts,
    offsetMinutes,
    offsetLabel,
    timeZoneName,
    isDST,
  };
}

export const CURATED_WORLD_CITIES: CityEntry[] = [
  // India
  { id: 'in-del', city: 'New Delhi', country: 'India', region: 'Asia', timeZone: 'Asia/Kolkata' },
  { id: 'in-bom', city: 'Mumbai', country: 'India', region: 'Asia', timeZone: 'Asia/Kolkata' },
  { id: 'in-maa', city: 'Chennai', country: 'India', region: 'Asia', timeZone: 'Asia/Kolkata' },
  { id: 'in-ccu', city: 'Kolkata', country: 'India', region: 'Asia', timeZone: 'Asia/Kolkata' },
  { id: 'in-blr', city: 'Bengaluru', country: 'India', region: 'Asia', timeZone: 'Asia/Kolkata' },
  // United States
  { id: 'us-nyc', city: 'New York', country: 'United States', region: 'Americas', timeZone: 'America/New_York' },
  { id: 'us-lax', city: 'Los Angeles', country: 'United States', region: 'Americas', timeZone: 'America/Los_Angeles' },
  { id: 'us-chi', city: 'Chicago', country: 'United States', region: 'Americas', timeZone: 'America/Chicago' },
  { id: 'us-den', city: 'Denver', country: 'United States', region: 'Americas', timeZone: 'America/Denver' },
  { id: 'us-hnl', city: 'Honolulu', country: 'United States', region: 'Pacific', timeZone: 'Pacific/Honolulu' },
  // Europe
  { id: 'uk-lon', city: 'London', country: 'United Kingdom', region: 'Europe', timeZone: 'Europe/London' },
  { id: 'fr-par', city: 'Paris', country: 'France', region: 'Europe', timeZone: 'Europe/Paris' },
  { id: 'de-ber', city: 'Berlin', country: 'Germany', region: 'Europe', timeZone: 'Europe/Berlin' },
  { id: 'it-rom', city: 'Rome', country: 'Italy', region: 'Europe', timeZone: 'Europe/Rome' },
  { id: 'nl-ams', city: 'Amsterdam', country: 'Netherlands', region: 'Europe', timeZone: 'Europe/Amsterdam' },
  // Asia
  { id: 'jp-tyo', city: 'Tokyo', country: 'Japan', region: 'Asia', timeZone: 'Asia/Tokyo' },
  { id: 'kr-sel', city: 'Seoul', country: 'South Korea', region: 'Asia', timeZone: 'Asia/Seoul' },
  { id: 'sg-sin', city: 'Singapore', country: 'Singapore', region: 'Asia', timeZone: 'Asia/Singapore' },
  { id: 'ae-dxb', city: 'Dubai', country: 'United Arab Emirates', region: 'Middle East', timeZone: 'Asia/Dubai' },
  { id: 'cn-sha', city: 'Shanghai', country: 'China', region: 'Asia', timeZone: 'Asia/Shanghai' },
  // Australia
  { id: 'au-syd', city: 'Sydney', country: 'Australia', region: 'Oceania', timeZone: 'Australia/Sydney' },
  { id: 'au-mel', city: 'Melbourne', country: 'Australia', region: 'Oceania', timeZone: 'Australia/Melbourne' },
  { id: 'au-per', city: 'Perth', country: 'Australia', region: 'Oceania', timeZone: 'Australia/Perth' },
  // Other
  { id: 'ca-yyz', city: 'Toronto', country: 'Canada', region: 'Americas', timeZone: 'America/Toronto' },
  { id: 'ca-yvr', city: 'Vancouver', country: 'Canada', region: 'Americas', timeZone: 'America/Vancouver' },
  { id: 'nz-akl', city: 'Auckland', country: 'New Zealand', region: 'Oceania', timeZone: 'Pacific/Auckland' },
  { id: 'za-jnb', city: 'Johannesburg', country: 'South Africa', region: 'Africa', timeZone: 'Africa/Johannesburg' },
];

export const DEFAULT_WORLD_CITY_IDS = [
  'in-del',
  'uk-lon',
  'us-nyc',
  'jp-tyo',
  'sg-sin',
  'au-syd',
  'ae-dxb',
  'fr-par',
];

const COUNTRY_BY_ZONE_PREFIX: Record<string, string> = {
  'America/New_York': 'United States',
  'America/Chicago': 'United States',
  'America/Denver': 'United States',
  'America/Los_Angeles': 'United States',
  'America/Phoenix': 'United States',
  'America/Anchorage': 'United States',
  'Pacific/Honolulu': 'United States',
  'Asia/Kolkata': 'India',
  'Asia/Calcutta': 'India',
  'Europe/London': 'United Kingdom',
  'Europe/Paris': 'France',
  'Europe/Berlin': 'Germany',
  'Europe/Rome': 'Italy',
  'Europe/Madrid': 'Spain',
  'Europe/Amsterdam': 'Netherlands',
  'Europe/Zurich': 'Switzerland',
  'Asia/Tokyo': 'Japan',
  'Asia/Seoul': 'South Korea',
  'Asia/Singapore': 'Singapore',
  'Asia/Dubai': 'United Arab Emirates',
  'Asia/Shanghai': 'China',
  'Asia/Hong_Kong': 'Hong Kong',
  'Asia/Bangkok': 'Thailand',
  'Asia/Jakarta': 'Indonesia',
  'Asia/Riyadh': 'Saudi Arabia',
  'Asia/Kathmandu': 'Nepal',
  'Asia/Karachi': 'Pakistan',
  'Asia/Dhaka': 'Bangladesh',
  'Australia/Sydney': 'Australia',
  'Australia/Melbourne': 'Australia',
  'Australia/Perth': 'Australia',
  'Australia/Brisbane': 'Australia',
  'America/Toronto': 'Canada',
  'America/Vancouver': 'Canada',
  'America/Sao_Paulo': 'Brazil',
  'America/Mexico_City': 'Mexico',
  'America/Argentina/Buenos_Aires': 'Argentina',
  'Pacific/Auckland': 'New Zealand',
  'Africa/Johannesburg': 'South Africa',
  'Africa/Cairo': 'Egypt',
  'Africa/Nairobi': 'Kenya',
  'Africa/Lagos': 'Nigeria',
};

let cachedAllCities: CityEntry[] | null = null;

export function getAllSearchableLocations(): CityEntry[] {
  if (cachedAllCities) return cachedAllCities;
  const result: CityEntry[] = [...CURATED_WORLD_CITIES];
  const seenZones = new Set<string>(CURATED_WORLD_CITIES.map((c) => c.timeZone));

  let supported: string[] = [];
  try {
    if (typeof Intl !== 'undefined' && typeof (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf === 'function') {
      supported = (Intl as unknown as { supportedValuesOf: (k: string) => string[] }).supportedValuesOf('timeZone');
    }
  } catch {
    supported = [];
  }

  for (const tz of supported) {
    if (seenZones.has(tz)) continue;
    seenZones.add(tz);
    const segments = tz.split('/');
    const region = segments[0]?.replace(/_/g, ' ') || 'Global';
    const rawCity = segments[segments.length - 1] || tz;
    const city = rawCity.replace(/_/g, ' ');
    const country = COUNTRY_BY_ZONE_PREFIX[tz] || region;
    result.push({
      id: `iana-${tz.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
      city,
      country,
      region,
      timeZone: tz,
    });
  }

  cachedAllCities = result;
  return result;
}
