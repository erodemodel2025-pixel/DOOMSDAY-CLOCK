import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Pin,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  CURATED_WORLD_CITIES,
  formatClockStrings,
  getAllSearchableLocations,
  getTimeZoneOffsetMinutes,
} from '../engine/timeEngine';
import type { CityEntry, GeneralSettings } from '../types/clock';

interface WorldClockViewProps {
  nowMs: number;
  settings: GeneralSettings;
  onUpdateSettings: (patch: Partial<GeneralSettings>) => void;
  cities: CityEntry[];
  onSaveCities: (cities: CityEntry[]) => void;
  referenceCityId: string;
  onSelectReferenceCity: (id: string) => void;
}

function formatDiffFromRef(diffMinutes: number): string {
  if (diffMinutes === 0) return 'Same time';
  const sign = diffMinutes > 0 ? '+' : '-';
  const abs = Math.abs(diffMinutes);
  const hrs = Math.floor(abs / 60);
  const mins = abs % 60;
  return mins === 0 ? `${sign}${hrs}h` : `${sign}${hrs}h ${mins}m`;
}

export const WorldClockView: React.FC<WorldClockViewProps> = ({
  nowMs,
  settings,
  onUpdateSettings,
  cities,
  onSaveCities,
  referenceCityId,
  onSelectReferenceCity,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'clocks' | 'compare'>('clocks');
  const [timelineHourOffset, setTimelineHourOffset] = useState(0);

  const allLocations = useMemo(() => getAllSearchableLocations(), []);
  const existingIds = useMemo(() => new Set(cities.map((c) => c.id)), [cities]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return CURATED_WORLD_CITIES.filter((c) => !existingIds.has(c.id)).slice(0, 10);
    }
    return allLocations
      .filter(
        (c) =>
          !existingIds.has(c.id) &&
          (c.city.toLowerCase().includes(q) ||
            c.country.toLowerCase().includes(q) ||
            c.timeZone.toLowerCase().includes(q) ||
            c.region.toLowerCase().includes(q))
      )
      .slice(0, 18);
  }, [allLocations, existingIds, searchQuery]);

  const orderedCities = useMemo(() => {
    const pinned = cities.filter((c) => c.pinned);
    const unpinned = cities.filter((c) => !c.pinned);
    return [...pinned, ...unpinned];
  }, [cities]);

  const referenceCity = useMemo(
    () => cities.find((c) => c.id === referenceCityId) ?? orderedCities[0] ?? CURATED_WORLD_CITIES[0],
    [cities, orderedCities, referenceCityId]
  );

  const refOffsetMinutes = getTimeZoneOffsetMinutes(nowMs, referenceCity.timeZone);
  const compareEpochMs = nowMs + timelineHourOffset * 3600_000;

  const addCity = (city: CityEntry) => {
    if (existingIds.has(city.id)) return;
    onSaveCities([...cities, city]);
  };

  const removeCity = (id: string) => {
    if (cities.length <= 1) return;
    onSaveCities(cities.filter((c) => c.id !== id));
  };

  const togglePin = (id: string) => {
    onSaveCities(cities.map((c) => (c.id === id ? { ...c, pinned: !c.pinned } : c)));
  };

  const moveCity = (id: string, direction: -1 | 1) => {
    const idx = orderedCities.findIndex((c) => c.id === id);
    const nextIdx = idx + direction;
    if (idx < 0 || nextIdx < 0 || nextIdx >= orderedCities.length) return;
    const copy = [...orderedCities];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    onSaveCities(copy);
  };

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-10 space-y-8">
      {/* Header & Controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
            World Clock
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Live IANA time zones with automatic daylight-saving calculations and international comparison.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setActiveTab('clocks')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                activeTab === 'clocks'
                  ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              City Grid
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('compare')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                activeTab === 'compare'
                  ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Comparison Timeline
            </button>
          </div>

          <button
            type="button"
            onClick={() => onUpdateSettings({ use24Hour: !settings.use24Hour })}
            className="min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            {settings.use24Hour ? '24h' : '12h'}
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ showSeconds: !settings.showSeconds })}
            className="min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            {settings.showSeconds ? 'Seconds On' : 'Seconds Off'}
          </button>
        </div>
      </div>

      {/* Search & Add City */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search any city, country, or IANA zone (e.g. New Delhi, New York, Europe/London, Tokyo)..."
            aria-label="Search world cities and time zones"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-10 pr-4 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        {/* Suggested / Search Results */}
        {searchResults.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mr-1">
              {searchQuery.trim() ? 'Matching locations:' : 'Quick add:'}
            </span>
            {searchResults.map((loc) => (
              <button
                key={loc.id}
                type="button"
                onClick={() => addCity(loc)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-emerald-500 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{loc.city}</span>
                <span className="text-slate-400 font-mono">({loc.country})</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {activeTab === 'clocks' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {orderedCities.map((city, idx) => {
            const info = formatClockStrings(nowMs, city.timeZone, {
              use24Hour: settings.use24Hour,
              showSeconds: settings.showSeconds,
              dateFormat: 'medium',
            });
            const diffMin = info.offsetMinutes - refOffsetMinutes;
            const isRef = city.id === referenceCity.id;

            return (
              <article
                key={city.id}
                className={`flex flex-col justify-between rounded-xl border p-5 transition-colors ${
                  isRef
                    ? 'border-emerald-500/60 bg-emerald-50/40 dark:border-emerald-500/40 dark:bg-emerald-950/20'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
                        {city.city}
                      </h2>
                      {city.pinned && (
                        <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                          Pinned
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {city.country} · <span className="font-mono">{city.timeZone}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => togglePin(city.id)}
                      title={city.pinned ? 'Unpin city' : 'Pin city'}
                      aria-label={city.pinned ? `Unpin ${city.city}` : `Pin ${city.city}`}
                      className={`p-1.5 rounded-md transition-colors ${
                        city.pinned
                          ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'
                          : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                      }`}
                    >
                      <Pin className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveCity(city.id, -1)}
                      disabled={idx === 0}
                      aria-label={`Move ${city.city} up`}
                      className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-25"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveCity(city.id, 1)}
                      disabled={idx === orderedCities.length - 1}
                      aria-label={`Move ${city.city} down`}
                      className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-25"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeCity(city.id)}
                      disabled={cities.length <= 1}
                      aria-label={`Remove ${city.city}`}
                      className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 disabled:opacity-25"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-5 flex items-baseline justify-between gap-2">
                  <div className="font-mono text-3xl sm:text-4xl font-semibold tabular-nums tracking-tight text-slate-950 dark:text-white">
                    {info.timeText}
                    {info.period && (
                      <span className="ml-1.5 text-sm font-medium text-slate-500 dark:text-slate-400">
                        {info.period}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>{info.dateText}</span>
                  <div className="flex items-center gap-2 font-mono">
                    <span>{info.offsetLabel}</span>
                    {info.isDST && <span className="text-amber-600 dark:text-amber-400">DST</span>}
                  </div>
                </div>

                <div className="mt-2.5 flex items-center justify-between text-xs">
                  <span className="text-slate-600 dark:text-slate-300">
                    {isRef ? 'Reference city' : `${formatDiffFromRef(diffMin)} vs ${referenceCity.city}`}
                  </span>
                  {!isRef && (
                    <button
                      type="button"
                      onClick={() => onSelectReferenceCity(city.id)}
                      className="font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
                    >
                      Set Reference
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* Visual Comparison Timeline */
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 sm:p-6 space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-950 dark:text-white">
                Time Offset Comparison — Reference: {referenceCity.city}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Scrub hours ahead or behind to preview international meeting windows and day boundaries.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <label htmlFor="timeline-scrubber" className="text-xs font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">
                Offset: {timelineHourOffset >= 0 ? `+${timelineHourOffset}h` : `${timelineHourOffset}h`}
              </label>
              <input
                id="timeline-scrubber"
                type="range"
                min={-12}
                max={12}
                step={1}
                value={timelineHourOffset}
                onChange={(e) => setTimelineHourOffset(Number(e.target.value))}
                className="w-36 sm:w-44 accent-emerald-600"
              />
              {timelineHourOffset !== 0 && (
                <button
                  type="button"
                  onClick={() => setTimelineHourOffset(0)}
                  className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline whitespace-nowrap"
                >
                  Now
                </button>
              )}
            </div>
          </div>

          <div className="space-y-4">
            {orderedCities.map((city) => {
              const info = formatClockStrings(compareEpochMs, city.timeZone, {
                use24Hour: settings.use24Hour,
                showSeconds: false,
                dateFormat: 'medium',
              });
              const diffMin = info.offsetMinutes - refOffsetMinutes;
              const currentHour = info.parts.hour;
              const isDaytime = currentHour >= 7 && currentHour < 19;

              return (
                <div key={city.id} className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectReferenceCity(city.id)}
                        className={`font-semibold hover:underline ${
                          city.id === referenceCity.id
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {city.city}
                      </button>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {formatDiffFromRef(diffMin)} · {info.offsetLabel}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100">
                      <span>{info.timeText} {info.period ?? ''}</span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">{info.dateText}</span>
                      <span className={`text-xs ${isDaytime ? 'text-amber-600 dark:text-amber-400' : 'text-indigo-600 dark:text-indigo-400'}`}>
                        {isDaytime ? 'Day' : 'Night'}
                      </span>
                    </div>
                  </div>

                  {/* 24-hour visual bar showing local hour of each city aligned to the same instant */}
                  <div className="overflow-x-auto rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                    <div className="grid min-w-[520px] grid-cols-24 gap-0.5 p-0.5">
                      {Array.from({ length: 24 }, (_, slot) => {
                        const slotInstant = compareEpochMs + (slot - 12) * 3600_000;
                        const slotHour = formatClockStrings(slotInstant, city.timeZone, {
                          use24Hour: true,
                          showSeconds: false,
                        }).parts.hour;
                        const isWorkHour = slotHour >= 9 && slotHour < 18;
                        const isCurrentSlot = slot === 12;

                        return (
                          <div
                            key={slot}
                            title={`${city.city}: ${String(slotHour).padStart(2, '0')}:00`}
                            className={`h-6 flex items-center justify-center text-[10px] font-mono tabular-nums transition-colors ${
                              isCurrentSlot
                                ? 'bg-emerald-600 text-white font-bold'
                                : isWorkHour
                                  ? 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                                  : 'bg-slate-100/60 dark:bg-slate-900/60 text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            {slotHour}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
