import type { SyncState } from '../types/clock';

const TIME_ENDPOINTS = [
  {
    label: 'TimeAPI.io (UTC Network)',
    url: 'https://timeapi.io/api/time/current/zone?timeZone=UTC',
    parseMs: (data: Record<string, unknown>): number | null => {
      if (typeof data.dateTime === 'string') {
        const iso = data.dateTime.endsWith('Z') ? data.dateTime : `${data.dateTime}Z`;
        const ms = Date.parse(iso);
        return Number.isFinite(ms) ? ms : null;
      }
      return null;
    },
  },
  {
    label: 'WorldTimeAPI (NTP-Backed UTC)',
    url: 'https://worldtimeapi.org/api/timezone/Etc/UTC',
    parseMs: (data: Record<string, unknown>): number | null => {
      if (typeof data.unixtime === 'number') {
        return data.unixtime * 1000;
      }
      if (typeof data.utc_datetime === 'string') {
        const ms = Date.parse(data.utc_datetime);
        return Number.isFinite(ms) ? ms : null;
      }
      return null;
    },
  },
];

export async function synchronizeNetworkTime(): Promise<SyncState> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      status: 'offline',
      offsetMs: 0,
      lastSyncedAt: null,
      roundTripMs: null,
      sourceLabel: 'Device Local Clock (Offline)',
      errorMessage: 'Network connection is offline. Using device system clock.',
    };
  }

  let lastError = 'Network time endpoints unreachable.';

  for (const endpoint of TIME_ENDPOINTS) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    try {
      const t0 = performance.now();
      const response = await fetch(endpoint.url, {
        method: 'GET',
        cache: 'no-store',
        signal: controller.signal,
      });
      const t1 = performance.now();
      const clientReceiveWallMs = Date.now();
      clearTimeout(timeoutId);

      if (!response.ok) {
        lastError = `HTTP ${response.status} from ${endpoint.label}`;
        continue;
      }

      const json = (await response.json()) as Record<string, unknown>;
      const serverUtcMs = endpoint.parseMs(json);
      if (serverUtcMs === null) {
        lastError = `Invalid timestamp payload from ${endpoint.label}`;
        continue;
      }

      const rtt = Math.max(0, Math.round(t1 - t0));
      const estimatedServerNowMs = serverUtcMs + Math.round(rtt / 2);
      const offsetMs = Math.round(estimatedServerNowMs - clientReceiveWallMs);

      return {
        status: 'synced',
        offsetMs,
        lastSyncedAt: clientReceiveWallMs,
        roundTripMs: rtt,
        sourceLabel: endpoint.label,
        errorMessage: null,
      };
    } catch (err) {
      clearTimeout(timeoutId);
      lastError = err instanceof Error ? err.message : 'Network request failed';
    }
  }

  return {
    status: 'unavailable',
    offsetMs: 0,
    lastSyncedAt: null,
    roundTripMs: null,
    sourceLabel: 'Device Local Clock (Sync Unavailable)',
    errorMessage: lastError,
  };
}
