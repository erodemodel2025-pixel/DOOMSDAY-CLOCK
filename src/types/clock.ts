export type AppRoute = 'home' | 'world' | 'alarms' | 'studio' | 'tools' | 'gallery' | 'doomsday';

export type DateFormatStyle = 'full' | 'medium' | 'iso';

export interface GeneralSettings {
  use24Hour: boolean;
  showSeconds: boolean;
  showDate: boolean;
  darkMode: boolean;
  timeZone: string;
  dateFormat: DateFormatStyle;
  reducedMotion: boolean;
  defaultSnoozeMinutes: number;
  ambientSoundEnabled: boolean;
  ambientVolume: number;
}

export interface SyncState {
  status: 'idle' | 'syncing' | 'synced' | 'unavailable' | 'offline';
  offsetMs: number;
  lastSyncedAt: number | null;
  roundTripMs: number | null;
  sourceLabel: string;
  errorMessage: string | null;
}

export interface CityEntry {
  id: string;
  city: string;
  country: string;
  region: string;
  timeZone: string;
  pinned?: boolean;
}

export interface AlarmItem {
  id: string;
  label: string;
  hour24: number;
  minute: number;
  second: number;
  mode: 'once' | 'recurring';
  date?: string; // YYYY-MM-DD for one-time alarm
  weekdays: number[]; // 0 (Sun) - 6 (Sat)
  enabled: boolean;
  soundId: string;
  volume: number; // 0 to 1
  snoozeMinutes: number;
  snoozedUntilMs: number | null;
  lastTriggeredKey: string | null;
  createdAt: number;
}

export interface CustomRingtoneMeta {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: number;
}

export type ClockDisplayType =
  | 'digital'
  | 'analog'
  | 'flip'
  | 'led'
  | 'minimal'
  | 'circular'
  | 'mechanical'
  | 'hud';

export type FontFamilyChoice = 'display' | 'mono' | 'sans' | 'cinzel';

export type AnimationStyleChoice = 'calm' | 'pulse' | 'cinematic' | 'none';

export type ClockPositionChoice = 'center' | 'top' | 'bottom';

export interface StudioConfig {
  themeId: string;
  clockType: ClockDisplayType;
  fontFamily: FontFamilyChoice;
  fontWeight: 400 | 500 | 600 | 700;
  fontSizeScale: number; // 0.7 to 1.4
  use24Hour: boolean;
  showSeconds: boolean;
  showDate: boolean;
  accentColor: string;
  animationStyle: AnimationStyleChoice;
  animationSpeed: number; // 0.5 to 2.0
  glowIntensity: number; // 0 to 1
  clockPosition: ClockPositionChoice;
  ambientSoundId: string; // 'none' or ambient id
}

export type DoomsdayVariantId =
  | 'emerald-doom'
  | 'dark-monarch'
  | 'iron-sovereign'
  | 'doom-citadel'
  | 'emerald-apocalypse'
  | 'the-final-hour'
  | 'gothic-doom'
  | 'royal-destruction'
  | 'midnight-doom'
  | 'doom-protocol';

export interface DoomsdayConfig {
  configured: boolean;
  targetDate: string; // YYYY-MM-DD
  targetTime: string; // HH:mm:ss
  targetTimeZone: string;
  headline: string;
  variantId: DoomsdayVariantId;
  showDate: boolean;
  showMonths: boolean;
  showDays: boolean;
  showHours: boolean;
  showMinutes: boolean;
  showSeconds: boolean;
  compactLayout: boolean;
  elapsedMode: boolean;
  greenLightIntensity: number; // 0 to 1
  backgroundDarkness: number; // 0 to 1
  characterVisibility: number; // 0 to 1
  countdownScale: number; // 0.7 to 1.35
  countdownSpacing: number; // 0.7 to 1.5
  headlineSize: number; // 0.75 to 1.4
  fontFamily: FontFamilyChoice;
  particleDensity: number; // 0 to 1
  animationSpeed: number; // 0.5 to 2.0
  animationsEnabled: boolean;
  ambientSoundEnabled: boolean;
  ambientVolume: number;
  completionMessage: string;
}

export interface StudioPreset {
  id: string;
  name: string;
  config: StudioConfig;
  savedAt: number;
}
