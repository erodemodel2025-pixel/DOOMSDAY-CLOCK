import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlarmClock,
  Clock,
  Flame,
  Globe,
  Palette,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { audioEngine } from './audio/audioEngine';
import { AlarmManagerView } from './components/AlarmManagerView';
import { AlarmRingingModal } from './components/AlarmRingingModal';
import { CinematicIntro } from './components/CinematicIntro';
import { ClockStudioView } from './components/ClockStudioView';
import { DoomsdayFinalSecondView } from './components/DoomsdayFinalSecondView';
import { HomeClockView } from './components/HomeClockView';
import { OfflineBanner, PWAInstallButton } from './components/PWAInstallBanner';
import {
  type FooterModalType,
  SettingsAndInfoModals,
} from './components/SettingsAndInfoModals';
import { ThemeGalleryView } from './components/ThemeGalleryView';
import { TimeHasRunOutOverlay } from './components/TimeHasRunOutOverlay';
import { TimeToolsView } from './components/TimeToolsView';
import { WorldClockView } from './components/WorldClockView';
import { getCinematicThemeById } from './data/cinematicThemes';
import { findDueAlarms } from './engine/alarmEngine';
import { synchronizeNetworkTime } from './engine/timeSync';
import { useSyncedTime } from './hooks/useSyncedTime';
import {
  deleteCustomWallpaperBlob,
  getDefaultDoomsdayConfig,
  getDefaultWallpaperAppearance,
  loadAlarms,
  loadCinematicThemeId,
  loadCustomRingtonesMeta,
  loadCustomWallpaperBlob,
  loadDoomsdayConfig,
  loadFavCinematicThemes,
  loadFavouriteThemes,
  loadRecentThemes,
  loadReferenceCityId,
  loadSettings,
  loadStudioConfig,
  loadStudioPresets,
  loadWallpaperAppearance,
  loadWallpaperIndexMap,
  loadWorldCities,
  saveAlarms,
  saveCinematicThemeId,
  saveCustomRingtonesMeta,
  saveCustomWallpaperBlob,
  saveDoomsdayConfig,
  saveFavCinematicThemes,
  saveFavouriteThemes,
  saveRecentThemes,
  saveReferenceCityId,
  saveSettings,
  saveStudioConfig,
  saveStudioPresets,
  saveWallpaperAppearance,
  saveWallpaperIndexMap,
  saveWorldCities,
} from './storage/storageService';
import type { ClockThemeDefinition } from './themes/themeRegistry';
import type {
  AlarmItem,
  AppRoute,
  CityEntry,
  CustomRingtoneMeta,
  DoomsdayConfig,
  GeneralSettings,
  StudioConfig,
  StudioPreset,
  SyncState,
  TickSoundStyle,
  WallpaperAppearance,
} from './types/clock';

const VALID_ROUTES: AppRoute[] = ['home', 'world', 'alarms', 'studio', 'tools', 'gallery', 'doomsday'];

const INTRO_SEEN_KEY = 'meridian_doomsday_intro_seen_v1';

function getRouteFromHash(): AppRoute {
  if (typeof window === 'undefined') return 'doomsday';
  const raw = window.location.hash.replace(/^#\/?/, '').trim() as AppRoute;
  return VALID_ROUTES.includes(raw) ? raw : 'doomsday';
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => getRouteFromHash());
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const initialRoute = getRouteFromHash();
    if (initialRoute !== 'doomsday') return false;
    return window.sessionStorage.getItem(INTRO_SEEN_KEY) !== '1';
  });
  const [footerModal, setFooterModal] = useState<FooterModalType>(null);

  const [settings, setSettings] = useState<GeneralSettings>(() => loadSettings());
  const [syncState, setSyncState] = useState<SyncState>({
    status: 'idle',
    offsetMs: 0,
    lastSyncedAt: null,
    roundTripMs: null,
    sourceLabel: 'Device Local Clock',
    errorMessage: null,
  });

  const [worldCities, setWorldCities] = useState<CityEntry[]>(() => loadWorldCities());
  const [referenceCityId, setReferenceCityId] = useState<string>(() => loadReferenceCityId());
  const [alarms, setAlarms] = useState<AlarmItem[]>(() => loadAlarms());
  const [customRingtones, setCustomRingtones] = useState<CustomRingtoneMeta[]>(() =>
    loadCustomRingtonesMeta()
  );
  const [studioConfig, setStudioConfig] = useState<StudioConfig>(() => loadStudioConfig());
  const [studioPresets, setStudioPresets] = useState<StudioPreset[]>(() => loadStudioPresets());
  const [favouriteThemes, setFavouriteThemes] = useState<string[]>(() => loadFavouriteThemes());
  const [recentThemes, setRecentThemes] = useState<string[]>(() => loadRecentThemes());
  const [doomsdayConfig, setDoomsdayConfig] = useState<DoomsdayConfig>(() => loadDoomsdayConfig());

  // Multi-Theme Wallpaper System & customization state (persisted)
  const [cinematicThemeId, setCinematicThemeId] = useState<string>(() => loadCinematicThemeId());
  const [favCinematicThemes, setFavCinematicThemes] = useState<string[]>(() =>
    loadFavCinematicThemes()
  );
  const [wallpaperIndexMap, setWallpaperIndexMap] = useState<Record<string, number>>(() =>
    loadWallpaperIndexMap()
  );
  const [wallpaperAppearance, setWallpaperAppearance] = useState<WallpaperAppearance>(() =>
    loadWallpaperAppearance()
  );
  const [customWallpaperUrl, setCustomWallpaperUrl] = useState<string | null>(null);
  const customWallpaperUrlRef = useRef<string | null>(null);

  const activeCinematicTheme = useMemo(
    () => getCinematicThemeById(cinematicThemeId),
    [cinematicThemeId]
  );

  // Load saved custom wallpaper blob from IndexedDB on mount
  useEffect(() => {
    let active = true;
    void loadCustomWallpaperBlob()
      .then((blob) => {
        if (!active || !blob) return;
        const url = URL.createObjectURL(blob);
        customWallpaperUrlRef.current = url;
        setCustomWallpaperUrl(url);
      })
      .catch(() => {
        // Ignore IndexedDB unavailability
      });
    return () => {
      active = false;
      if (customWallpaperUrlRef.current) {
        URL.revokeObjectURL(customWallpaperUrlRef.current);
        customWallpaperUrlRef.current = null;
      }
    };
  }, []);

  // Persistent Continuous Clock-Audio State (volume & style persisted in settings)
  const [tickEnabled, setTickEnabled] = useState<boolean>(() => loadSettings().doomsdayTickEnabled);
  const tickVolume = settings.doomsdayTickVolume;
  const doomsdayTickStyle = settings.doomsdayTickStyle;
  const [ambienceEnabled, setAmbienceEnabled] = useState(false);
  const [ambienceVolume, setAmbienceVolume] = useState(0.35);
  const [masterMuted, setMasterMuted] = useState(false);
  const [tickPulse, setTickPulse] = useState(false);

  // Live Session Countdown Trigger State (never auto-fires on refresh)
  const [countdownDurationSec, setCountdownDurationSec] = useState(85);
  const [countdownPausedRemainingSec, setCountdownPausedRemainingSec] = useState(85);
  const [countdownTargetMs, setCountdownTargetMs] = useState<number | null>(null);
  const [countdownRunning, setCountdownRunning] = useState(false);
  const [timeUpOpen, setTimeUpOpen] = useState(false);
  const hasTriggeredZeroRef = useRef(false);

  // Ringing alarm state
  const [ringingAlarm, setRingingAlarm] = useState<AlarmItem | null>(null);
  const [autoplayError, setAutoplayError] = useState<string | null>(null);

  // Sync dark mode & reduced motion classes on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    if (settings.reducedMotion) {
      root.classList.add('reduce-motion');
    } else {
      root.classList.remove('reduce-motion');
    }
  }, [settings.darkMode, settings.reducedMotion]);

  // Smooth analog high-precision mode when viewing Studio analog/mechanical clocks
  const needsSmoothFrames =
    route === 'studio' &&
    (studioConfig.clockType === 'analog' || studioConfig.clockType === 'mechanical');

  const nowMs = useSyncedTime(syncState.offsetMs, needsSmoothFrames);

  // Subscribe UI pulse to persistent drift-corrected 1Hz clock-audio ticks
  useEffect(() => {
    let pulseTimer: number | null = null;
    const unsubscribe = audioEngine.subscribeTick(() => {
      setTickPulse(true);
      if (pulseTimer !== null) window.clearTimeout(pulseTimer);
      pulseTimer = window.setTimeout(() => setTickPulse(false), 180);
    });
    return () => {
      unsubscribe();
      if (pulseTimer !== null) window.clearTimeout(pulseTimer);
    };
  }, []);

  // Visual tick pulse & Main Precision Clock tick on displayed second boundary
  const currentIntegerSec = Math.floor(nowMs / 1000);
  const lastVisualSecRef = useRef(currentIntegerSec);
  useEffect(() => {
    if (currentIntegerSec === lastVisualSecRef.current) return;
    lastVisualSecRef.current = currentIntegerSec;

    // Separate Main Clock tick (strictly deduplicated & never double-ticks with Doomsday continuous tick)
    if (route === 'home' && settings.mainTickEnabled && !tickEnabled && !masterMuted) {
      audioEngine.triggerMainClockTick(
        currentIntegerSec,
        settings.mainTickStyle,
        settings.mainTickVolume
      );
    }

    if (!tickEnabled) {
      setTickPulse(true);
      const t = window.setTimeout(() => setTickPulse(false), 160);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [
    currentIntegerSec,
    tickEnabled,
    route,
    settings.mainTickEnabled,
    settings.mainTickStyle,
    settings.mainTickVolume,
    masterMuted,
  ]);

  // Keep continuous audio engine synced without ever restarting on route/theme changes
  useEffect(() => {
    audioEngine.setTickVolume(tickVolume);
  }, [tickVolume]);

  useEffect(() => {
    audioEngine.setTickStyle(doomsdayTickStyle);
  }, [doomsdayTickStyle]);

  useEffect(() => {
    audioEngine.setMasterMuted(masterMuted);
  }, [masterMuted]);

  // Gracefully enable saved continuous tick once user interacts (respecting browser autoplay policies)
  useEffect(() => {
    if (!tickEnabled && !settings.mainTickEnabled) return;
    const unlockOnce = () => {
      audioEngine.unlockAudio();
      if (tickEnabled && !audioEngine.isContinuousTickEnabled()) {
        audioEngine.setContinuousTickEnabled(true);
      }
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
  }, [tickEnabled, settings.mainTickEnabled]);

  useEffect(() => {
    if (ambienceEnabled) {
      audioEngine.startAmbient('crimson-sub', ambienceVolume);
    } else {
      audioEngine.stopAmbient();
    }
  }, [ambienceEnabled, ambienceVolume]);

  // Live Mission Countdown evaluator — triggers once when transitioning from > 0 to 0 while running
  const countdownRemainingSec = useMemo(() => {
    if (countdownRunning && countdownTargetMs !== null) {
      return Math.max(0, Math.ceil((countdownTargetMs - nowMs) / 1000));
    }
    return countdownPausedRemainingSec;
  }, [countdownRunning, countdownTargetMs, nowMs, countdownPausedRemainingSec]);

  useEffect(() => {
    if (!countdownRunning || countdownTargetMs === null) return;
    if (countdownRemainingSec <= 0 && !hasTriggeredZeroRef.current) {
      hasTriggeredZeroRef.current = true;
      setCountdownRunning(false);
      setCountdownTargetMs(null);
      setCountdownPausedRemainingSec(0);

      // Immediately pause regular ticking and fire original orchestral superhero fanfare
      audioEngine.pauseTickingForAlarm();
      audioEngine.playSuperheroTimeUpFanfare();
      setTimeUpOpen(true);
    }
  }, [countdownRunning, countdownTargetMs, countdownRemainingSec]);

  // Network time synchronization
  const runTimeSync = useCallback(async () => {
    setSyncState((prev) => ({ ...prev, status: 'syncing', errorMessage: null }));
    const res = await synchronizeNetworkTime();
    setSyncState(res);
  }, []);

  useEffect(() => {
    void runTimeSync();
  }, [runTimeSync]);

  // Browser back/forward navigation support
  const navigate = useCallback((nextRoute: AppRoute) => {
    setRoute(nextRoute);
    const targetHash = `#/${nextRoute}`;
    if (window.location.hash !== targetHash) {
      window.history.pushState({ route: nextRoute }, '', targetHash);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onHashOrPop = () => {
      setRoute(getRouteFromHash());
    };
    window.addEventListener('popstate', onHashOrPop);
    window.addEventListener('hashchange', onHashOrPop);
    return () => {
      window.removeEventListener('popstate', onHashOrPop);
      window.removeEventListener('hashchange', onHashOrPop);
    };
  }, []);

  // Central Alarm Trigger Evaluator (runs across all views, deduplicated by triggerKey)
  useEffect(() => {
    if (alarms.length === 0 || ringingAlarm) return;
    const dueList = findDueAlarms(alarms, nowMs, settings.timeZone);
    if (dueList.length === 0) return;

    const first = dueList[0];
    const updatedAlarms = alarms.map((a) => {
      const match = dueList.find((d) => d.alarm.id === a.id);
      if (!match) return a;
      return {
        ...a,
        lastTriggeredKey: match.triggerKey,
        snoozedUntilMs: null,
        enabled: a.mode === 'once' ? false : a.enabled,
      };
    });

    setAlarms(updatedAlarms);
    saveAlarms(updatedAlarms);
    setRingingAlarm(first.alarm);
    setAutoplayError(null);

    void audioEngine.playAlarm(first.alarm.soundId, first.alarm.volume, { loop: true }).then((res) => {
      if (!res.ok) {
        setAutoplayError(res.error ?? 'Audio autoplay blocked');
      }
    });
  }, [alarms, nowMs, settings.timeZone, ringingAlarm]);

  const updateSettings = (patch: Partial<GeneralSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  };

  const handleSaveCities = (next: CityEntry[]) => {
    setWorldCities(next);
    saveWorldCities(next);
  };

  const handleSelectReferenceCity = (id: string) => {
    setReferenceCityId(id);
    saveReferenceCityId(id);
  };

  const handleSaveAlarms = (next: AlarmItem[]) => {
    setAlarms(next);
    saveAlarms(next);
  };

  const handleSaveCustomRingtones = (next: CustomRingtoneMeta[]) => {
    setCustomRingtones(next);
    saveCustomRingtonesMeta(next);
  };

  const handleApplyStudioConfig = (next: StudioConfig) => {
    setStudioConfig(next);
    saveStudioConfig(next);
    setRecentThemes((prev) => {
      const updated = [next.themeId, ...prev.filter((id) => id !== next.themeId)].slice(0, 10);
      saveRecentThemes(updated);
      return updated;
    });
  };

  const handleSavePresets = (next: StudioPreset[]) => {
    setStudioPresets(next);
    saveStudioPresets(next);
  };

  const handleToggleFavouriteTheme = (themeId: string) => {
    setFavouriteThemes((prev) => {
      const updated = prev.includes(themeId)
        ? prev.filter((id) => id !== themeId)
        : [themeId, ...prev];
      saveFavouriteThemes(updated);
      return updated;
    });
  };

  const handleUpdateDoomsdayConfig = (patch: Partial<DoomsdayConfig>) => {
    setDoomsdayConfig((prev) => {
      const next = { ...prev, ...patch };
      saveDoomsdayConfig(next);
      return next;
    });
  };

  const handleResetDoomsdayConfig = () => {
    const def = getDefaultDoomsdayConfig();
    setDoomsdayConfig(def);
    saveDoomsdayConfig(def);
  };

  const handleApplyGalleryTheme = (theme: ClockThemeDefinition) => {
    if (theme.isDoomsday && theme.doomsdayVariantId) {
      handleUpdateDoomsdayConfig({ variantId: theme.doomsdayVariantId });
      setRecentThemes((prev) => {
        const updated = [theme.id, ...prev.filter((id) => id !== theme.id)].slice(0, 10);
        saveRecentThemes(updated);
        return updated;
      });
      navigate('doomsday');
      return;
    }

    const nextStudio: StudioConfig = {
      ...studioConfig,
      themeId: theme.id,
      clockType: theme.defaultClockType,
      fontFamily: theme.defaultFont,
      accentColor: theme.accentColor,
    };
    handleApplyStudioConfig(nextStudio);
    navigate('studio');
  };

  // Multi-theme switcher handlers
  const handleSelectCinematicTheme = (themeId: string) => {
    setCinematicThemeId(themeId);
    saveCinematicThemeId(themeId);
  };

  const handleToggleFavCinematicTheme = (themeId: string) => {
    setFavCinematicThemes((prev) => {
      const updated = prev.includes(themeId)
        ? prev.filter((id) => id !== themeId)
        : [themeId, ...prev];
      saveFavCinematicThemes(updated);
      return updated;
    });
  };

  const handleSelectWallpaperIndex = (index: number) => {
    setWallpaperIndexMap((prev) => {
      const next = { ...prev, [activeCinematicTheme.id]: index };
      saveWallpaperIndexMap(next);
      return next;
    });
  };

  const handleUpdateWallpaperAppearance = (patch: Partial<WallpaperAppearance>) => {
    setWallpaperAppearance((prev) => {
      const next = { ...prev, ...patch };
      saveWallpaperAppearance(next);
      return next;
    });
  };

  const handleResetWallpaperAppearance = () => {
    const def = getDefaultWallpaperAppearance();
    setWallpaperAppearance(def);
    saveWallpaperAppearance(def);
  };

  const handleUploadCustomWallpaper = async (file: File) => {
    await saveCustomWallpaperBlob(file);
    if (customWallpaperUrlRef.current) {
      URL.revokeObjectURL(customWallpaperUrlRef.current);
    }
    const url = URL.createObjectURL(file);
    customWallpaperUrlRef.current = url;
    setCustomWallpaperUrl(url);
    handleUpdateWallpaperAppearance({
      useCustomWallpaper: true,
      customWallpaperName: file.name,
    });
  };

  const handleRemoveCustomWallpaper = async () => {
    await deleteCustomWallpaperBlob();
    if (customWallpaperUrlRef.current) {
      URL.revokeObjectURL(customWallpaperUrlRef.current);
      customWallpaperUrlRef.current = null;
    }
    setCustomWallpaperUrl(null);
    handleUpdateWallpaperAppearance({
      useCustomWallpaper: false,
      customWallpaperName: undefined,
    });
  };

  // Persistent audio engine handlers (synced to persisted settings)
  const handleToggleTick = () => {
    audioEngine.unlockAudio();
    const next = !tickEnabled;
    setTickEnabled(next);
    updateSettings({ doomsdayTickEnabled: next });
    audioEngine.setContinuousTickEnabled(next);
  };

  const handleTickVolumeChange = (volume: number) => {
    updateSettings({ doomsdayTickVolume: volume });
  };

  const handleDoomsdayTickStyleChange = (style: TickSoundStyle) => {
    updateSettings({ doomsdayTickStyle: style });
    audioEngine.setTickStyle(style);
  };

  const handleToggleAmbience = () => {
    audioEngine.unlockAudio();
    setAmbienceEnabled((v) => !v);
  };

  const handleToggleMasterMute = () => {
    audioEngine.unlockAudio();
    setMasterMuted((m) => !m);
  };

  // Live countdown handlers
  const handleStartCountdown = () => {
    audioEngine.unlockAudio();
    hasTriggeredZeroRef.current = false;
    const baseSec =
      countdownPausedRemainingSec > 0 ? countdownPausedRemainingSec : countdownDurationSec;
    setCountdownTargetMs(nowMs + baseSec * 1000);
    setCountdownRunning(true);
  };

  const handlePauseCountdown = () => {
    setCountdownPausedRemainingSec(countdownRemainingSec);
    setCountdownRunning(false);
    setCountdownTargetMs(null);
  };

  const handleResetCountdown = () => {
    hasTriggeredZeroRef.current = false;
    setCountdownRunning(false);
    setCountdownTargetMs(null);
    setCountdownPausedRemainingSec(countdownDurationSec);
  };

  const handleSelectCountdownPreset = (seconds: number) => {
    hasTriggeredZeroRef.current = false;
    setCountdownRunning(false);
    setCountdownTargetMs(null);
    setCountdownDurationSec(seconds);
    setCountdownPausedRemainingSec(seconds);
  };

  const handleTriggerTimeUpPreview = () => {
    audioEngine.unlockAudio();
    audioEngine.pauseTickingForAlarm();
    audioEngine.playSuperheroTimeUpFanfare();
    setTimeUpOpen(true);
  };

  const handleDismissTimeUp = () => {
    audioEngine.stopTimeUpAlarm();
    setTimeUpOpen(false);
    audioEngine.resumeTickingAfterAlarm();
  };

  const handleRestartFromTimeUp = () => {
    audioEngine.stopTimeUpAlarm();
    setTimeUpOpen(false);
    hasTriggeredZeroRef.current = false;
    setCountdownPausedRemainingSec(countdownDurationSec);
    setCountdownTargetMs(Date.now() + countdownDurationSec * 1000);
    setCountdownRunning(true);
    audioEngine.resumeTickingAfterAlarm();
  };

  // Ringing modal handlers
  const handleStopRinging = () => {
    audioEngine.stopAlarm();
    setRingingAlarm(null);
    setAutoplayError(null);
  };

  const handleSnoozeRinging = () => {
    if (!ringingAlarm) return;
    audioEngine.stopAlarm();
    const snoozeUntil = Date.now() + ringingAlarm.snoozeMinutes * 60_000;
    if (ringingAlarm.id !== 'test-preview') {
      const updated = alarms.map((a) =>
        a.id === ringingAlarm.id
          ? { ...a, enabled: true, snoozedUntilMs: snoozeUntil }
          : a
      );
      setAlarms(updated);
      saveAlarms(updated);
    }
    setRingingAlarm(null);
    setAutoplayError(null);
  };

  const handleTestRingingScreen = (sampleAlarm: AlarmItem) => {
    setRingingAlarm(sampleAlarm);
    setAutoplayError(null);
    void audioEngine.playAlarm(sampleAlarm.soundId, sampleAlarm.volume, { loop: true }).then((res) => {
      if (!res.ok) setAutoplayError(res.error ?? 'Audio autoplay blocked');
    });
  };

  const handleRingingVolumeChange = (volume: number) => {
    audioEngine.setAlarmVolume(volume);
    if (ringingAlarm) {
      setRingingAlarm({ ...ringingAlarm, volume });
    }
  };

  const handleRetryRingingAudio = () => {
    if (!ringingAlarm) return;
    setAutoplayError(null);
    void audioEngine.playAlarm(ringingAlarm.soundId, ringingAlarm.volume, { loop: true }).then((res) => {
      if (!res.ok) setAutoplayError(res.error ?? 'Audio failed');
    });
  };

  const handleIntroComplete = useCallback((audioEnabled: boolean) => {
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(INTRO_SEEN_KEY, '1');
    }
    if (audioEnabled) {
      setTickEnabled(true);
      updateSettings({ doomsdayTickEnabled: true });
      audioEngine.setContinuousTickEnabled(true);
    }
    setShowIntro(false);
  }, []);

  const handleReplayIntro = useCallback(() => {
    setShowIntro(true);
  }, []);

  const isDoomsdayRoute = route === 'doomsday';
  const isDoomsdayLightMinimal = isDoomsdayRoute && Boolean(activeCinematicTheme.isLight);

  return (
    <div
      className={`min-h-screen flex flex-col pb-16 md:pb-0 ${
        isDoomsdayLightMinimal
          ? 'bg-white text-zinc-950'
          : isDoomsdayRoute
            ? 'bg-[#050507] text-zinc-100'
            : 'bg-slate-50 text-slate-950 dark:bg-[#070908] dark:text-slate-100'
      }`}
    >
      {/* Top Bar Contract: [Brand title] — [5 concise single-line nav links] — [1 primary CTA] */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md transition-colors duration-300 ${
          isDoomsdayLightMinimal
            ? 'border-zinc-200 bg-white/95'
            : isDoomsdayRoute
              ? 'border-zinc-800/80 bg-[#050507]/90'
              : 'border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-[#070908]/85'
        }`}
      >
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => navigate('home')}
            className={`font-display text-lg font-bold tracking-tight whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-red-500 rounded ${
              isDoomsdayLightMinimal
                ? 'text-zinc-950'
                : isDoomsdayRoute
                  ? 'text-white'
                  : 'text-slate-950 dark:text-white'
            }`}
          >
            Meridian
          </button>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6 text-sm font-medium">
            {[
              { id: 'home', label: 'Home' },
              { id: 'world', label: 'World Clock' },
              { id: 'alarms', label: 'Alarms' },
              { id: 'studio', label: 'Studio' },
              { id: 'tools', label: 'Tools' },
            ].map((item) => {
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id as AppRoute)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    active
                      ? 'border-emerald-600 text-slate-950 dark:text-white'
                      : isDoomsdayLightMinimal
                        ? 'border-transparent text-zinc-600 hover:text-zinc-950'
                        : isDoomsdayRoute
                          ? 'border-transparent text-zinc-400 hover:text-white'
                          : 'border-transparent text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => navigate('doomsday')}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                route === 'doomsday'
                  ? 'bg-red-600 text-white shadow-[0_0_20px_rgba(220,38,38,0.45)]'
                  : 'bg-slate-900 dark:bg-red-600 text-white hover:bg-slate-800 dark:hover:bg-red-500'
              }`}
            >
              Doomsday
            </button>
          </div>
        </div>
      </header>

      {/* Main Route Outlet */}
      <main className="flex-1 flex flex-col">
        {route === 'home' && (
          <HomeClockView
            nowMs={nowMs}
            settings={settings}
            onUpdateSettings={updateSettings}
            syncState={syncState}
            onSyncNow={runTimeSync}
            onNavigate={navigate}
          />
        )}

        {route === 'world' && (
          <WorldClockView
            nowMs={nowMs}
            settings={settings}
            onUpdateSettings={updateSettings}
            cities={worldCities}
            onSaveCities={handleSaveCities}
            referenceCityId={referenceCityId}
            onSelectReferenceCity={handleSelectReferenceCity}
          />
        )}

        {route === 'alarms' && (
          <AlarmManagerView
            nowMs={nowMs}
            settings={settings}
            alarms={alarms}
            onSaveAlarms={handleSaveAlarms}
            customRingtones={customRingtones}
            onSaveCustomRingtones={handleSaveCustomRingtones}
            onTestRingingScreen={handleTestRingingScreen}
          />
        )}

        {route === 'studio' && (
          <ClockStudioView
            nowMs={nowMs}
            settings={settings}
            appliedConfig={studioConfig}
            onApplyConfig={handleApplyStudioConfig}
            presets={studioPresets}
            onSavePresets={handleSavePresets}
            favouriteThemeIds={favouriteThemes}
            onToggleFavouriteTheme={handleToggleFavouriteTheme}
            onOpenGallery={() => navigate('gallery')}
            onNavigate={navigate}
          />
        )}

        {route === 'gallery' && (
          <ThemeGalleryView
            nowMs={nowMs}
            settings={settings}
            activeThemeId={studioConfig.themeId}
            favouriteThemeIds={favouriteThemes}
            recentThemeIds={recentThemes}
            onToggleFavourite={handleToggleFavouriteTheme}
            onApplyTheme={handleApplyGalleryTheme}
          />
        )}

        {route === 'doomsday' && (
          <DoomsdayFinalSecondView
            nowMs={nowMs}
            settings={settings}
            doomsdayConfig={doomsdayConfig}
            onUpdateDoomsdayConfig={handleUpdateDoomsdayConfig}
            onResetDoomsdayConfig={handleResetDoomsdayConfig}
            onReplayIntro={handleReplayIntro}
            activeTheme={activeCinematicTheme}
            favoriteThemeIds={favCinematicThemes}
            onSelectTheme={handleSelectCinematicTheme}
            onToggleFavoriteTheme={handleToggleFavCinematicTheme}
            activeWallpaperIndex={wallpaperIndexMap[activeCinematicTheme.id] ?? 0}
            onSelectWallpaperIndex={handleSelectWallpaperIndex}
            wallpaperAppearance={wallpaperAppearance}
            onUpdateWallpaperAppearance={handleUpdateWallpaperAppearance}
            onResetWallpaperAppearance={handleResetWallpaperAppearance}
            customWallpaperUrl={customWallpaperUrl}
            onUploadCustomWallpaper={handleUploadCustomWallpaper}
            onRemoveCustomWallpaper={handleRemoveCustomWallpaper}
            tickEnabled={tickEnabled}
            tickVolume={tickVolume}
            doomsdayTickStyle={doomsdayTickStyle}
            ambienceEnabled={ambienceEnabled}
            ambienceVolume={ambienceVolume}
            masterMuted={masterMuted}
            tickPulse={tickPulse}
            onToggleTick={handleToggleTick}
            onTickVolumeChange={handleTickVolumeChange}
            onDoomsdayTickStyleChange={handleDoomsdayTickStyleChange}
            onToggleAmbience={handleToggleAmbience}
            onAmbienceVolumeChange={setAmbienceVolume}
            onToggleMasterMute={handleToggleMasterMute}
            countdownRemainingSec={countdownRemainingSec}
            countdownDurationSec={countdownDurationSec}
            countdownRunning={countdownRunning}
            onStartCountdown={handleStartCountdown}
            onPauseCountdown={handlePauseCountdown}
            onResetCountdown={handleResetCountdown}
            onSelectCountdownPreset={handleSelectCountdownPreset}
            onTriggerTimeUpPreview={handleTriggerTimeUpPreview}
          />
        )}

        {route === 'tools' && <TimeToolsView nowMs={nowMs} settings={settings} />}
      </main>

      {/* Persistent Audio Control Floating Strip when browsing other views */}
      {route !== 'doomsday' && (tickEnabled || ambienceEnabled) && (
        <div className="fixed bottom-16 right-4 md:bottom-5 md:right-5 z-30 flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950/92 px-3 py-2 text-xs text-zinc-100 shadow-lg backdrop-blur-md">
          <span className="font-mono text-[11px] text-zinc-300 whitespace-nowrap">
            {tickEnabled ? 'Clock Ticking' : 'Ambience'}
          </span>
          <button
            type="button"
            onClick={handleToggleMasterMute}
            className="inline-flex items-center gap-1 rounded-md bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-500 whitespace-nowrap shrink-0"
          >
            {masterMuted ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
            <span>{masterMuted ? 'Unmute' : 'Mute'}</span>
          </button>
        </div>
      )}

      {/* Clean Quiet Footer */}
      <footer
        className={`border-t py-6 px-4 ${
          isDoomsdayLightMinimal
            ? 'border-zinc-200 bg-white text-zinc-600'
            : 'border-slate-200 dark:border-slate-800/80 bg-white/60 dark:bg-[#070908] text-slate-500 dark:text-slate-400'
        }`}
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between text-xs">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <button
              type="button"
              onClick={() => navigate('gallery')}
              className="hover:text-red-500 transition-colors"
            >
              Theme Gallery
            </button>
            <button
              type="button"
              onClick={() => setFooterModal('accuracy')}
              className="hover:text-red-500 transition-colors"
            >
              Time Accuracy
            </button>
            <button
              type="button"
              onClick={() => setFooterModal('settings')}
              className="hover:text-red-500 transition-colors"
            >
              Settings
            </button>
            <button
              type="button"
              onClick={() => setFooterModal('about')}
              className="hover:text-red-500 transition-colors"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => setFooterModal('privacy')}
              className="hover:text-red-500 transition-colors"
            >
              Privacy
            </button>
            <button
              type="button"
              onClick={() => setFooterModal('help')}
              className="hover:text-red-500 transition-colors"
            >
              Help
            </button>
          </div>

          <div className="flex items-center gap-4">
            <PWAInstallButton />
            <span>Meridian Precision Time</span>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-30 md:hidden grid grid-cols-6 h-14 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#070908]/95 backdrop-blur-md"
      >
        {[
          { id: 'home', label: 'Home', icon: Clock },
          { id: 'world', label: 'World', icon: Globe },
          { id: 'alarms', label: 'Alarms', icon: AlarmClock },
          { id: 'studio', label: 'Studio', icon: Palette },
          { id: 'tools', label: 'Tools', icon: Timer },
          { id: 'doomsday', label: 'Doom', icon: Flame },
        ].map((item) => {
          const Icon = item.icon;
          const active = route === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id as AppRoute)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                active
                  ? item.id === 'doomsday'
                    ? 'text-red-500'
                    : 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <OfflineBanner />

      <SettingsAndInfoModals
        activeModal={footerModal}
        onClose={() => setFooterModal(null)}
        settings={settings}
        onUpdateSettings={updateSettings}
        syncState={syncState}
        onSyncNow={runTimeSync}
        nowMs={nowMs}
      />

      <AlarmRingingModal
        alarm={ringingAlarm}
        nowMs={nowMs}
        settings={settings}
        customRingtones={customRingtones}
        autoplayBlockedError={autoplayError}
        onRetryAudio={handleRetryRingingAudio}
        onStop={handleStopRinging}
        onSnooze={handleSnoozeRinging}
        onVolumeChange={handleRingingVolumeChange}
      />

      <TimeHasRunOutOverlay
        isOpen={timeUpOpen}
        masterMuted={masterMuted}
        reducedMotion={settings.reducedMotion}
        onToggleMute={handleToggleMasterMute}
        onReplayFanfare={() => audioEngine.playSuperheroTimeUpFanfare()}
        onRestartCountdown={handleRestartFromTimeUp}
        onDismiss={handleDismissTimeUp}
      />

      <CinematicIntro isOpen={showIntro} onComplete={handleIntroComplete} />
    </div>
  );
}
