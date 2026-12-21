import { CURATED_WORLD_CITIES, DEFAULT_WORLD_CITY_IDS, getBrowserTimeZone } from '../engine/timeEngine';
import type {
  AlarmItem,
  CityEntry,
  CustomRingtoneMeta,
  DoomsdayConfig,
  GeneralSettings,
  StudioConfig,
  StudioPreset,
  WallpaperAppearance,
} from '../types/clock';

const KEYS = {
  settings: 'meridian_settings_v1',
  worldCities: 'meridian_world_cities_v1',
  referenceCityId: 'meridian_world_ref_v1',
  alarms: 'meridian_alarms_v1',
  studioConfig: 'meridian_studio_config_v1',
  studioPresets: 'meridian_studio_presets_v1',
  favouriteThemes: 'meridian_fav_themes_v1',
  recentThemes: 'meridian_recent_themes_v1',
  doomsdayConfig: 'meridian_doomsday_config_v1',
  customRingtonesMeta: 'meridian_custom_ringtones_meta_v1',
  cinematicThemeId: 'meridian_cinematic_theme_v1',
  favCinematicThemes: 'meridian_fav_cinematic_themes_v1',
  cinematicWallpaperIndexByTheme: 'meridian_cinematic_wp_idx_v1',
  wallpaperAppearance: 'meridian_wallpaper_appearance_v1',
};

export function getDefaultSettings(): GeneralSettings {
  return {
    use24Hour: false,
    showSeconds: true,
    showDate: true,
    darkMode: true,
    timeZone: getBrowserTimeZone(),
    dateFormat: 'full',
    reducedMotion: false,
    defaultSnoozeMinutes: 5,
    ambientSoundEnabled: false,
    ambientVolume: 0.35,
    mainTickEnabled: false,
    mainTickVolume: 0.45,
    mainTickStyle: 'classic-analog',
    doomsdayTickEnabled: false,
    doomsdayTickVolume: 0.65,
    doomsdayTickStyle: 'dark-cinematic',
  };
}

export function getDefaultWallpaperAppearance(): WallpaperAppearance {
  return {
    opacity: 0.65,
    blurPx: 0,
    overlayDarkness: 0.68,
    useCustomWallpaper: false,
    customWallpaperName: undefined,
  };
}

export function getDefaultStudioConfig(): StudioConfig {
  return {
    themeId: 'emerald-doom',
    clockType: 'digital',
    fontFamily: 'display',
    fontWeight: 600,
    fontSizeScale: 1,
    use24Hour: false,
    showSeconds: true,
    showDate: true,
    accentColor: '#10b981',
    animationStyle: 'cinematic',
    animationSpeed: 1,
    glowIntensity: 0.65,
    clockPosition: 'center',
    ambientSoundId: 'none',
  };
}

export function getDefaultDoomsdayConfig(): DoomsdayConfig {
  return {
    configured: false,
    targetDate: '',
    targetTime: '00:00:00',
    targetTimeZone: getBrowserTimeZone(),
    headline: 'DOOMSDAY IS COMING',
    variantId: 'emerald-doom',
    showDate: true,
    showMonths: true,
    showDays: true,
    showHours: true,
    showMinutes: true,
    showSeconds: true,
    compactLayout: false,
    elapsedMode: false,
    greenLightIntensity: 0.8,
    backgroundDarkness: 0.55,
    characterVisibility: 0.9,
    countdownScale: 1,
    countdownSpacing: 1,
    headlineSize: 1,
    fontFamily: 'display',
    particleDensity: 0.6,
    animationSpeed: 1,
    animationsEnabled: true,
    ambientSoundEnabled: false,
    ambientVolume: 0.3,
    completionMessage: 'THE HOUR HAS ARRIVED',
  };
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Graceful no-op if storage quota exceeded or private browsing blocks storage
  }
}

export function loadSettings(): GeneralSettings {
  return { ...getDefaultSettings(), ...readJson<Partial<GeneralSettings>>(KEYS.settings, {}) };
}

export function saveSettings(settings: GeneralSettings): void {
  writeJson(KEYS.settings, settings);
}

export function loadWorldCities(): CityEntry[] {
  const defaultCities = DEFAULT_WORLD_CITY_IDS.map((id) =>
    CURATED_WORLD_CITIES.find((c) => c.id === id)
  ).filter((c): c is CityEntry => Boolean(c));
  const saved = readJson<CityEntry[] | null>(KEYS.worldCities, null);
  return Array.isArray(saved) && saved.length > 0 ? saved : defaultCities;
}

export function saveWorldCities(cities: CityEntry[]): void {
  writeJson(KEYS.worldCities, cities);
}

export function loadReferenceCityId(): string {
  return readJson<string>(KEYS.referenceCityId, 'in-del');
}

export function saveReferenceCityId(id: string): void {
  writeJson(KEYS.referenceCityId, id);
}

export function loadAlarms(): AlarmItem[] {
  const saved = readJson<AlarmItem[]>(KEYS.alarms, []);
  return Array.isArray(saved) ? saved : [];
}

export function saveAlarms(alarms: AlarmItem[]): void {
  writeJson(KEYS.alarms, alarms);
}

export function loadStudioConfig(): StudioConfig {
  return { ...getDefaultStudioConfig(), ...readJson<Partial<StudioConfig>>(KEYS.studioConfig, {}) };
}

export function saveStudioConfig(config: StudioConfig): void {
  writeJson(KEYS.studioConfig, config);
}

export function loadStudioPresets(): StudioPreset[] {
  const saved = readJson<StudioPreset[]>(KEYS.studioPresets, []);
  return Array.isArray(saved) ? saved : [];
}

export function saveStudioPresets(presets: StudioPreset[]): void {
  writeJson(KEYS.studioPresets, presets);
}

export function loadFavouriteThemes(): string[] {
  const saved = readJson<string[]>(KEYS.favouriteThemes, ['emerald-doom', 'premium-gold', 'neon-arcade']);
  return Array.isArray(saved) ? saved : [];
}

export function saveFavouriteThemes(ids: string[]): void {
  writeJson(KEYS.favouriteThemes, ids);
}

export function loadRecentThemes(): string[] {
  const saved = readJson<string[]>(KEYS.recentThemes, ['emerald-doom']);
  return Array.isArray(saved) ? saved : [];
}

export function saveRecentThemes(ids: string[]): void {
  writeJson(KEYS.recentThemes, ids);
}

export function loadDoomsdayConfig(): DoomsdayConfig {
  return { ...getDefaultDoomsdayConfig(), ...readJson<Partial<DoomsdayConfig>>(KEYS.doomsdayConfig, {}) };
}

export function saveDoomsdayConfig(config: DoomsdayConfig): void {
  writeJson(KEYS.doomsdayConfig, config);
}

export function loadCustomRingtonesMeta(): CustomRingtoneMeta[] {
  const saved = readJson<CustomRingtoneMeta[]>(KEYS.customRingtonesMeta, []);
  return Array.isArray(saved) ? saved : [];
}

export function saveCustomRingtonesMeta(list: CustomRingtoneMeta[]): void {
  writeJson(KEYS.customRingtonesMeta, list);
}

export function loadCinematicThemeId(): string {
  return readJson<string>(KEYS.cinematicThemeId, 'cinema-midnight-monument');
}

export function saveCinematicThemeId(themeId: string): void {
  writeJson(KEYS.cinematicThemeId, themeId);
}

export function loadFavCinematicThemes(): string[] {
  const saved = readJson<string[]>(KEYS.favCinematicThemes, [
    'cinema-midnight-monument',
    'marvel-infinity',
    'tvk-vijay-rally',
  ]);
  return Array.isArray(saved) ? saved : [];
}

export function saveFavCinematicThemes(ids: string[]): void {
  writeJson(KEYS.favCinematicThemes, ids);
}

export function loadWallpaperIndexMap(): Record<string, number> {
  const saved = readJson<Record<string, number>>(KEYS.cinematicWallpaperIndexByTheme, {});
  return saved && typeof saved === 'object' ? saved : {};
}

export function saveWallpaperIndexMap(map: Record<string, number>): void {
  writeJson(KEYS.cinematicWallpaperIndexByTheme, map);
}

export function loadWallpaperAppearance(): WallpaperAppearance {
  return {
    ...getDefaultWallpaperAppearance(),
    ...readJson<Partial<WallpaperAppearance>>(KEYS.wallpaperAppearance, {}),
  };
}

export function saveWallpaperAppearance(appearance: WallpaperAppearance): void {
  writeJson(KEYS.wallpaperAppearance, appearance);
}

// IndexedDB storage for custom uploaded audio blobs & custom wallpapers
const IDB_NAME = 'meridian_audio_db';
const IDB_STORE = 'ringtones';
const IDB_WALLPAPER_KEY = 'custom_doomsday_wallpaper_v1';

function openAudioDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable in this environment'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open audio storage'));
  });
}

export async function saveCustomWallpaperBlob(blob: Blob): Promise<void> {
  const db = await openAudioDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(blob, IDB_WALLPAPER_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save wallpaper'));
  });
}

export async function loadCustomWallpaperBlob(): Promise<Blob | null> {
  const db = await openAudioDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readonly');
    const req = tx.objectStore(IDB_STORE).get(IDB_WALLPAPER_KEY);
    req.onsuccess = () => resolve((req.result as Blob | undefined) ?? null);
    req.onerror = () => reject(req.error ?? new Error('Failed to load wallpaper'));
  });
}

export async function deleteCustomWallpaperBlob(): Promise<void> {
  const db = await openAudioDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).delete(IDB_WALLPAPER_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to delete wallpaper'));
  });
}

export async function saveRingtoneBlob(id: string, blob: Blob): Promise<void> {
  const db = await openAudioDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(blob, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save ringtone'));
  });
}

export async function loadRingtoneBlob(id: string): Promise<Blob | null> {
  const db = await openAudioDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readonly');
    const req = tx.objectStore(IDB_STORE).get(id);
    req.onsuccess = () => resolve((req.result as Blob | undefined) ?? null);
    req.onerror = () => reject(req.error ?? new Error('Failed to read ringtone'));
  });
}

export async function deleteRingtoneBlob(id: string): Promise<void> {
  const db = await openAudioDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to delete ringtone'));
  });
}

export function sanitizeUserLabel(input: string, maxLength = 64): string {
  return input.replace(/[<>]/g, '').trim().slice(0, maxLength);
}
