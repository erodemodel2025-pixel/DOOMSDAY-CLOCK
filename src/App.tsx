import { useCallback, useEffect, useState } from 'react';
import {
  AlarmClock,
  Clock,
  Flame,
  Globe,
  Palette,
  Timer,
} from 'lucide-react';
import { audioEngine } from './audio/audioEngine';
import { AlarmManagerView } from './components/AlarmManagerView';
import { AlarmRingingModal } from './components/AlarmRingingModal';
import { ClockStudioView } from './components/ClockStudioView';
import { DoomsdayClockView } from './components/DoomsdayClockView';
import { HomeClockView } from './components/HomeClockView';
import { OfflineBanner, PWAInstallButton } from './components/PWAInstallBanner';
import {
  type FooterModalType,
  SettingsAndInfoModals,
} from './components/SettingsAndInfoModals';
import { ThemeGalleryView } from './components/ThemeGalleryView';
import { TimeToolsView } from './components/TimeToolsView';
import { WorldClockView } from './components/WorldClockView';
import { findDueAlarms } from './engine/alarmEngine';
import { synchronizeNetworkTime } from './engine/timeSync';
import { useSyncedTime } from './hooks/useSyncedTime';
import {
  getDefaultDoomsdayConfig,
  loadAlarms,
  loadCustomRingtonesMeta,
  loadDoomsdayConfig,
  loadFavouriteThemes,
  loadRecentThemes,
  loadReferenceCityId,
  loadSettings,
  loadStudioConfig,
  loadStudioPresets,
  loadWorldCities,
  saveAlarms,
  saveCustomRingtonesMeta,
  saveDoomsdayConfig,
  saveFavouriteThemes,
  saveRecentThemes,
  saveReferenceCityId,
  saveSettings,
  saveStudioConfig,
  saveStudioPresets,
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
} from './types/clock';

const VALID_ROUTES: AppRoute[] = ['home', 'world', 'alarms', 'studio', 'tools', 'gallery', 'doomsday'];

function getRouteFromHash(): AppRoute {
  if (typeof window === 'undefined') return 'home';
  const raw = window.location.hash.replace(/^#\/?/, '').trim() as AppRoute;
  return VALID_ROUTES.includes(raw) ? raw : 'home';
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => getRouteFromHash());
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

  // Smooth analog high-precision mode when viewing Studio analog/mechanical/circular clocks
  const needsSmoothFrames =
    route === 'studio' &&
    (studioConfig.clockType === 'analog' || studioConfig.clockType === 'mechanical');

  const nowMs = useSyncedTime(syncState.offsetMs, needsSmoothFrames);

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
    // Record triggerKey immediately and clear snooze to prevent duplicate firing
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

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-950 dark:bg-[#070908] dark:text-slate-100 pb-16 md:pb-0">
      {/* Top Bar Contract: [Brand title] — [5 concise single-line nav links] — [1 primary CTA] */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-[#070908]/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="font-display text-lg font-bold tracking-tight text-slate-950 dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-500 rounded"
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
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-900 dark:bg-emerald-600 text-white hover:bg-slate-800 dark:hover:bg-emerald-500'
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
          <DoomsdayClockView
            nowMs={nowMs}
            config={doomsdayConfig}
            onUpdateConfig={handleUpdateDoomsdayConfig}
            onResetConfig={handleResetDoomsdayConfig}
            reducedMotion={settings.reducedMotion}
          />
        )}

        {route === 'tools' && <TimeToolsView nowMs={nowMs} settings={settings} />}
      </main>

      {/* Clean Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800/80 bg-white/60 dark:bg-[#070908] py-6 px-4">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between text-xs text-slate-500 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <button
              type="button"
              onClick={() => navigate('gallery')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Theme Gallery
            </button>
            <button
              type="button"
              onClick={() => setFooterModal('accuracy')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Time Accuracy
            </button>
            <button
              type="button"
              onClick={() => setFooterModal('settings')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Settings
            </button>
            <button
              type="button"
              onClick={() => setFooterModal('about')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => setFooterModal('privacy')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Privacy
            </button>
            <button
              type="button"
              onClick={() => setFooterModal('help')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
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

      {/* Mobile Bottom Navigation Bar (<= 15% mobile viewport height) */}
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
                  ? 'text-emerald-600 dark:text-emerald-400'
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
    </div>
  );
}
