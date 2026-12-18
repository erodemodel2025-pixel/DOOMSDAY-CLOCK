import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bell,
  Check,
  Edit3,
  Pause,
  Play,
  Plus,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { audioEngine, BUILT_IN_ALARM_SOUNDS } from '../audio/audioEngine';
import { formatAlarmCountdown, getNextAlarmOccurrenceMs } from '../engine/alarmEngine';
import { formatClockStrings } from '../engine/timeEngine';
import {
  deleteRingtoneBlob,
  sanitizeUserLabel,
  saveRingtoneBlob,
} from '../storage/storageService';
import type { AlarmItem, CustomRingtoneMeta, GeneralSettings } from '../types/clock';

interface AlarmManagerViewProps {
  nowMs: number;
  settings: GeneralSettings;
  alarms: AlarmItem[];
  onSaveAlarms: (alarms: AlarmItem[]) => void;
  customRingtones: CustomRingtoneMeta[];
  onSaveCustomRingtones: (list: CustomRingtoneMeta[]) => void;
  onTestRingingScreen: (alarm: AlarmItem) => void;
}

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MAX_AUDIO_BYTES = 10 * 1024 * 1024; // 10 MB

export const AlarmManagerView: React.FC<AlarmManagerViewProps> = ({
  nowMs,
  settings,
  alarms,
  onSaveAlarms,
  customRingtones,
  onSaveCustomRingtones,
  onTestRingingScreen,
}) => {
  const currentInfo = formatClockStrings(nowMs, settings.timeZone, {
    use24Hour: settings.use24Hour,
    showSeconds: true,
    dateFormat: 'full',
  });

  // Editor state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [label, setLabel] = useState('Morning Briefing');
  const [hourInput, setHourInput] = useState(7);
  const [minuteInput, setMinuteInput] = useState(30);
  const [secondInput, setSecondInput] = useState(0);
  const [periodInput, setPeriodInput] = useState<'AM' | 'PM'>('AM');
  const [mode, setMode] = useState<'once' | 'recurring'>('once');
  const [dateInput, setDateInput] = useState(currentInfo.isoDate);
  const [weekdays, setWeekdays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [soundId, setSoundId] = useState('classic-bell');
  const [volume, setVolume] = useState(0.75);
  const [snoozeMinutes, setSnoozeMinutes] = useState(settings.defaultSnoozeMinutes || 5);

  const [previewPlayingId, setPreviewPlayingId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [soundSearch, setSoundSearch] = useState('');
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const nextAlarmInfo = useMemo(() => {
    let best: { alarm: AlarmItem; atMs: number } | null = null;
    for (const alarm of alarms) {
      const nextMs = getNextAlarmOccurrenceMs(alarm, nowMs, settings.timeZone);
      if (nextMs !== null && (!best || nextMs < best.atMs)) {
        best = { alarm, atMs: nextMs };
      }
    }
    return best;
  }, [alarms, nowMs, settings.timeZone]);

  const filteredSounds = useMemo(() => {
    const q = soundSearch.trim().toLowerCase();
    if (!q) return BUILT_IN_ALARM_SOUNDS;
    return BUILT_IN_ALARM_SOUNDS.filter(
      (s) => s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q)
    );
  }, [soundSearch]);

  const resetForm = () => {
    setEditingId(null);
    setLabel('Morning Briefing');
    setHourInput(settings.use24Hour ? 7 : 7);
    setMinuteInput(30);
    setSecondInput(0);
    setPeriodInput('AM');
    setMode('once');
    setDateInput(currentInfo.isoDate);
    setWeekdays([1, 2, 3, 4, 5]);
    setSoundId('classic-bell');
    setVolume(0.75);
    setSnoozeMinutes(settings.defaultSnoozeMinutes || 5);
  };

  const loadForEdit = (alarm: AlarmItem) => {
    setEditingId(alarm.id);
    setLabel(alarm.label);
    if (settings.use24Hour) {
      setHourInput(alarm.hour24);
    } else {
      setPeriodInput(alarm.hour24 >= 12 ? 'PM' : 'AM');
      const h12 = alarm.hour24 % 12;
      setHourInput(h12 === 0 ? 12 : h12);
    }
    setMinuteInput(alarm.minute);
    setSecondInput(alarm.second);
    setMode(alarm.mode);
    setDateInput(alarm.date || currentInfo.isoDate);
    setWeekdays(alarm.weekdays.length ? alarm.weekdays : [1, 2, 3, 4, 5]);
    setSoundId(alarm.soundId);
    setVolume(alarm.volume);
    setSnoozeMinutes(alarm.snoozeMinutes);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveAlarm = (e: React.FormEvent) => {
    e.preventDefault();
    let hour24 = Math.max(0, Math.min(23, Math.floor(hourInput)));
    if (!settings.use24Hour) {
      const h12 = Math.max(1, Math.min(12, Math.floor(hourInput)));
      if (periodInput === 'AM') {
        hour24 = h12 === 12 ? 0 : h12;
      } else {
        hour24 = h12 === 12 ? 12 : h12 + 12;
      }
    }

    const cleanLabel = sanitizeUserLabel(label, 48) || 'Alarm';
    const item: AlarmItem = {
      id: editingId ?? `alarm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: cleanLabel,
      hour24,
      minute: Math.max(0, Math.min(59, Math.floor(minuteInput))),
      second: Math.max(0, Math.min(59, Math.floor(secondInput))),
      mode,
      date: mode === 'once' ? dateInput || undefined : undefined,
      weekdays: mode === 'recurring' ? (weekdays.length ? weekdays : [1, 2, 3, 4, 5]) : [],
      enabled: true,
      soundId,
      volume,
      snoozeMinutes: Math.max(1, Math.min(60, Math.floor(snoozeMinutes))),
      snoozedUntilMs: null,
      lastTriggeredKey: null,
      createdAt: Date.now(),
    };

    if (editingId) {
      onSaveAlarms(alarms.map((a) => (a.id === editingId ? item : a)));
    } else {
      onSaveAlarms([item, ...alarms]);
    }
    resetForm();
  };

  const toggleAlarm = (id: string) => {
    onSaveAlarms(
      alarms.map((a) =>
        a.id === id ? { ...a, enabled: !a.enabled, snoozedUntilMs: null } : a
      )
    );
  };

  const deleteAlarm = (id: string) => {
    onSaveAlarms(alarms.filter((a) => a.id !== id));
    if (editingId === id) resetForm();
  };

  const toggleWeekday = (dayIdx: number) => {
    setWeekdays((prev) =>
      prev.includes(dayIdx) ? prev.filter((d) => d !== dayIdx) : [...prev, dayIdx].sort()
    );
  };

  const togglePreviewSound = async (id: string) => {
    setAudioUnlocked(true);
    if (previewPlayingId === id) {
      audioEngine.stopAlarm();
      setPreviewPlayingId(null);
      return;
    }
    setPreviewPlayingId(id);
    const res = await audioEngine.playAlarm(id, volume, { loop: false });
    if (!res.ok) {
      setPreviewPlayingId(null);
      setUploadError(res.error ?? 'Audio preview failed.');
    } else {
      // Sync preview state if auto-stopped after pattern
      window.setTimeout(() => {
        if (audioEngine.getCurrentPlayingId() !== id) {
          setPreviewPlayingId((curr) => (curr === id ? null : curr));
        }
      }, 2800);
    }
  };

  const handleUploadRingtone = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    const validExt = ['mp3', 'wav', 'ogg'].includes(ext);
    const validMime = [
      'audio/mpeg',
      'audio/mp3',
      'audio/wav',
      'audio/wave',
      'audio/x-wav',
      'audio/ogg',
      'application/ogg',
    ].includes(file.type);

    if (!validExt && !validMime) {
      setUploadError('Unsupported file format. Please upload an MP3, WAV, or OGG audio file.');
      return;
    }

    if (file.size > MAX_AUDIO_BYTES) {
      setUploadError('File exceeds 10 MB limit. Please select a smaller audio file.');
      return;
    }

    const id = `custom:${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const cleanName = sanitizeUserLabel(file.name, 60) || 'Custom Audio';
    try {
      await saveRingtoneBlob(id, file);
      const meta: CustomRingtoneMeta = {
        id,
        name: cleanName,
        mimeType: file.type || `audio/${ext}`,
        sizeBytes: file.size,
        createdAt: Date.now(),
      };
      onSaveCustomRingtones([meta, ...customRingtones]);
      setSoundId(id);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Could not store custom audio locally.');
    }
  };

  const handleRemoveCustomRingtone = async (id: string) => {
    if (previewPlayingId === id) {
      audioEngine.stopAlarm();
      setPreviewPlayingId(null);
    }
    await deleteRingtoneBlob(id).catch(() => {});
    onSaveCustomRingtones(customRingtones.filter((r) => r.id !== id));
    if (soundId === id) setSoundId('classic-bell');
  };

  const formatAlarmDisplayTime = (alarm: AlarmItem) => {
    if (settings.use24Hour) {
      return `${String(alarm.hour24).padStart(2, '0')}:${String(alarm.minute).padStart(2, '0')}:${String(
        alarm.second
      ).padStart(2, '0')}`;
    }
    const period = alarm.hour24 >= 12 ? 'PM' : 'AM';
    const h12 = alarm.hour24 % 12 || 12;
    return `${String(h12).padStart(2, '0')}:${String(alarm.minute).padStart(2, '0')}:${String(
      alarm.second
    ).padStart(2, '0')} ${period}`;
  };

  const getSoundName = (id: string) => {
    const built = BUILT_IN_ALARM_SOUNDS.find((s) => s.id === id);
    if (built) return built.name;
    const custom = customRingtones.find((r) => r.id === id);
    return custom ? custom.name : 'Classic Bell';
  };

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-10 space-y-8">
      {/* Top Alarm Status Banner */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="lg:col-span-2">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Current Time ({settings.timeZone})
          </p>
          <div className="mt-1 flex items-baseline gap-3">
            <span className="font-display text-3xl sm:text-5xl font-bold tabular-nums text-slate-950 dark:text-white">
              {currentInfo.timeText} {currentInfo.period ?? ''}
            </span>
            <span className="text-sm text-slate-500 dark:text-slate-400">{currentInfo.dateText}</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-4 flex flex-col justify-center">
          {nextAlarmInfo ? (
            <>
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Next Active Alarm</span>
                <span className="font-medium text-emerald-700 dark:text-emerald-400">
                  {nextAlarmInfo.alarm.label}
                </span>
              </div>
              <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-950 dark:text-white">
                in {formatAlarmCountdown(nextAlarmInfo.atMs - nowMs)}
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {formatAlarmDisplayTime(nextAlarmInfo.alarm)} · {getSoundName(nextAlarmInfo.alarm.soundId)}
              </p>
            </>
          ) : (
            <div className="text-sm text-slate-500 dark:text-slate-400">
              No active alarms scheduled. Create or enable an alarm below.
            </div>
          )}
        </div>
      </div>

      {/* Main Split: Alarm Editor + Sound Library / Active List */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* Left: Alarm Creation & Edit Form */}
        <form
          onSubmit={handleSaveAlarm}
          className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
              {editingId ? 'Edit Alarm' : 'Create Alarm'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white"
              >
                Cancel Edit
              </button>
            )}
          </div>

          {/* Label */}
          <div>
            <label htmlFor="alarm-label" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Alarm Name
            </label>
            <input
              id="alarm-label"
              type="text"
              value={label}
              maxLength={48}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Morning Briefing"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {/* Time Picker: Hours, Minutes, Seconds, AM/PM */}
          <div>
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Time (HH : MM : SS)
            </span>
            <div className="grid grid-cols-4 gap-2">
              <div>
                <label htmlFor="alarm-hour" className="sr-only">Hour</label>
                <input
                  id="alarm-hour"
                  type="number"
                  min={settings.use24Hour ? 0 : 1}
                  max={settings.use24Hour ? 23 : 12}
                  value={hourInput}
                  onChange={(e) => setHourInput(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2.5 text-center font-mono text-base font-semibold text-slate-900 dark:text-white"
                />
                <span className="mt-1 block text-center text-[11px] text-slate-400">Hour</span>
              </div>
              <div>
                <label htmlFor="alarm-minute" className="sr-only">Minute</label>
                <input
                  id="alarm-minute"
                  type="number"
                  min={0}
                  max={59}
                  value={minuteInput}
                  onChange={(e) => setMinuteInput(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2.5 text-center font-mono text-base font-semibold text-slate-900 dark:text-white"
                />
                <span className="mt-1 block text-center text-[11px] text-slate-400">Min</span>
              </div>
              <div>
                <label htmlFor="alarm-second" className="sr-only">Second</label>
                <input
                  id="alarm-second"
                  type="number"
                  min={0}
                  max={59}
                  value={secondInput}
                  onChange={(e) => setSecondInput(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2.5 text-center font-mono text-base font-semibold text-slate-900 dark:text-white"
                />
                <span className="mt-1 block text-center text-[11px] text-slate-400">Sec</span>
              </div>
              {!settings.use24Hour ? (
                <div>
                  <button
                    type="button"
                    onClick={() => setPeriodInput((p) => (p === 'AM' ? 'PM' : 'AM'))}
                    className="w-full min-h-[44px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 font-mono text-sm font-bold text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                  >
                    {periodInput}
                  </button>
                  <span className="mt-1 block text-center text-[11px] text-slate-400">Period</span>
                </div>
              ) : (
                <div className="flex items-center justify-center pb-5 text-xs font-mono text-slate-400">
                  24h
                </div>
              )}
            </div>
          </div>

          {/* One-Time vs Recurring */}
          <div className="space-y-3">
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-950 p-1 border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setMode('once')}
                className={`flex-1 rounded-md py-1.5 text-xs font-medium transition-colors ${
                  mode === 'once'
                    ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                One-Time Date
              </button>
              <button
                type="button"
                onClick={() => setMode('recurring')}
                className={`flex-1 rounded-md py-1.5 text-xs font-medium transition-colors ${
                  mode === 'recurring'
                    ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Recurring Weekdays
              </button>
            </div>

            {mode === 'once' ? (
              <div>
                <label htmlFor="alarm-date" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Target Date
                </label>
                <input
                  id="alarm-date"
                  type="date"
                  value={dateInput}
                  onChange={(e) => setDateInput(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
                />
              </div>
            ) : (
              <div className="grid grid-cols-7 gap-1.5">
                {WEEKDAY_LABELS.map((dayName, idx) => {
                  const active = weekdays.includes(idx);
                  return (
                    <button
                      key={dayName}
                      type="button"
                      onClick={() => toggleWeekday(idx)}
                      className={`min-h-[40px] rounded-lg border text-xs font-medium transition-colors ${
                        active
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {dayName}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Volume & Snooze */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 mb-1.5">
                <span className="inline-flex items-center gap-1">
                  <Volume2 className="h-3.5 w-3.5" /> Volume
                </span>
                <span className="font-mono">{Math.round(volume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setVolume(val);
                  audioEngine.setAlarmVolume(val);
                }}
                aria-label="Alarm volume"
                className="w-full accent-emerald-600"
              />
            </div>

            <div>
              <label htmlFor="alarm-snooze" className="block text-xs text-slate-600 dark:text-slate-300 mb-1.5">
                Snooze (minutes)
              </label>
              <select
                id="alarm-snooze"
                value={snoozeMinutes}
                onChange={(e) => setSnoozeMinutes(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-sm text-slate-900 dark:text-white"
              >
                {[1, 3, 5, 10, 15, 20, 30].map((m) => (
                  <option key={m} value={m}>
                    {m} min
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Selected Sound Summary */}
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">Selected Sound</span>
            <span className="font-semibold text-slate-900 dark:text-white">{getSoundName(soundId)}</span>
          </div>

          <button
            type="submit"
            className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-lg bg-slate-900 dark:bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 dark:hover:bg-emerald-500 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>{editingId ? 'Save Alarm Changes' : 'Add Alarm'}</span>
          </button>
        </form>

        {/* Right: Scheduled Alarms + Sound Library & Custom Upload */}
        <div className="lg:col-span-7 space-y-6">
          {/* Scheduled Alarms List */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
                Scheduled Alarms ({alarms.length})
              </h2>
              <button
                type="button"
                onClick={() => {
                  setAudioUnlocked(true);
                  const sampleAlarm: AlarmItem = alarms[0] ?? {
                    id: 'test-preview',
                    label: 'Audio & Ring Screen Test',
                    hour24: currentInfo.parts.hour,
                    minute: currentInfo.parts.minute,
                    second: currentInfo.parts.second,
                    mode: 'once',
                    weekdays: [],
                    enabled: true,
                    soundId,
                    volume,
                    snoozeMinutes,
                    snoozedUntilMs: null,
                    lastTriggeredKey: null,
                    createdAt: Date.now(),
                  };
                  onTestRingingScreen(sampleAlarm);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <Bell className="h-3.5 w-3.5" />
                <span>Test Ring Screen</span>
              </button>
            </div>

            {alarms.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                No alarms created yet. Configure a time on the left to add your first alarm.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {alarms.map((alarm) => {
                  const nextMs = getNextAlarmOccurrenceMs(alarm, nowMs, settings.timeZone);
                  const repeatLabel =
                    alarm.mode === 'recurring'
                      ? alarm.weekdays.map((d) => WEEKDAY_LABELS[d]).join(', ')
                      : alarm.date || 'Next occurrence';

                  return (
                    <div
                      key={alarm.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4 first:pt-1 last:pb-1"
                    >
                      <div>
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`font-mono text-2xl font-semibold tabular-nums ${
                              alarm.enabled
                                ? 'text-slate-950 dark:text-white'
                                : 'text-slate-400 dark:text-slate-600 line-through'
                            }`}
                          >
                            {formatAlarmDisplayTime(alarm)}
                          </span>
                          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                            {alarm.label}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                          <span>{repeatLabel}</span>
                          <span>·</span>
                          <span>{getSoundName(alarm.soundId)}</span>
                          {nextMs !== null && alarm.enabled && (
                            <>
                              <span>·</span>
                              <span className="font-mono text-emerald-700 dark:text-emerald-400">
                                in {formatAlarmCountdown(nextMs - nowMs)}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleAlarm(alarm.id)}
                          className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                            alarm.enabled
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : 'border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {alarm.enabled ? 'Active' : 'Disabled'}
                        </button>
                        <button
                          type="button"
                          onClick={() => loadForEdit(alarm)}
                          aria-label={`Edit ${alarm.label}`}
                          className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteAlarm(alarm.id)}
                          aria-label={`Delete ${alarm.label}`}
                          className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Built-in 20 Sound Library + Custom Ringtone Upload */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 sm:p-6 space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
                  Alarm Sound Library (20 Built-In + Custom)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Click any sound to assign it to the alarm editor, or preview before saving.
                </p>
              </div>
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".mp3,.wav,.ogg,audio/mpeg,audio/wav,audio/ogg"
                  onChange={handleUploadRingtone}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload Ringtone (MP3/WAV/OGG)</span>
                </button>
              </div>
            </div>

            {uploadError && (
              <div className="flex items-center gap-2 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 px-3.5 py-2.5 text-xs text-rose-800 dark:text-rose-200">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}

            {/* Custom Uploaded Ringtones */}
            {customRingtones.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Custom Local Ringtones
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {customRingtones.map((ring) => {
                    const selected = soundId === ring.id;
                    const playing = previewPlayingId === ring.id;
                    return (
                      <div
                        key={ring.id}
                        className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 ${
                          selected
                            ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSoundId(ring.id)}
                          className="flex-1 text-left min-w-0"
                        >
                          <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                            {ring.name}
                          </p>
                          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            {(ring.sizeBytes / 1024).toFixed(0)} KB · Stored locally
                          </p>
                        </button>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => togglePreviewSound(ring.id)}
                            aria-label={playing ? `Pause ${ring.name}` : `Preview ${ring.name}`}
                            className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                          >
                            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveCustomRingtone(ring.id)}
                            aria-label={`Remove ${ring.name}`}
                            className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <input
              type="text"
              value={soundSearch}
              onChange={(e) => setSoundSearch(e.target.value)}
              placeholder="Filter 20 built-in sounds..."
              aria-label="Filter built-in alarm sounds"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
            />

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 max-h-80 overflow-y-auto pr-1">
              {filteredSounds.map((sound) => {
                const selected = soundId === sound.id;
                const playing = previewPlayingId === sound.id;
                return (
                  <div
                    key={sound.id}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 transition-colors ${
                      selected
                        ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSoundId(sound.id)}
                      className="flex flex-1 items-center gap-2 text-left min-w-0"
                    >
                      {selected && <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                          {sound.name}
                        </p>
                        <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                          {sound.category} · {sound.bpmHint}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => togglePreviewSound(sound.id)}
                      aria-label={playing ? `Pause ${sound.name}` : `Preview ${sound.name}`}
                      className={`p-2 rounded-md border text-xs transition-colors shrink-0 ${
                        playing
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Honest Browser Reliability Disclosure */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-4 text-xs text-slate-600 dark:text-slate-400 space-y-1.5 leading-relaxed">
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold text-slate-800 dark:text-slate-200">
                Browser Alarm Reliability & Audio Permission
              </p>
              <span className="font-mono text-[11px]">
                {audioUnlocked ? 'Audio unlocked' : 'Preview any sound to unlock audio'}
              </span>
            </div>
            <p>
              Web alarms trigger reliably while this browser tab remains open (even if minimized or backgrounded, with automatic visibility recovery). Because web apps cannot wake a powered-off device or run when the browser process is completely closed, keep this tab open for scheduled alarms and preview one sound once per session to grant browser audio playback permission.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
