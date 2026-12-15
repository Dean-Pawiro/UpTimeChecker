const HOUR_MS = 60 * 60 * 1000;
const BAR_COUNT = 48;
const BAR_MS = HOUR_MS / 2;

// The last 24 hours as 48 half-hour bars, oldest first.
export function getBarRange(index, now = Date.now()) {
  const start = now - (BAR_COUNT - index) * BAR_MS;
  return { start: new Date(start), end: new Date(start + BAR_MS - 1) };
}

// A bar is DOWN if any check in it failed, and null without any checks.
export function build24hBars(logs, now = Date.now()) {
  const startMs = now - BAR_COUNT * BAR_MS;
  const buckets = Array.from({ length: BAR_COUNT }, () => []);

  for (const log of logs) {
    const index = Math.floor((new Date(log.checkedAt).getTime() - startMs) / BAR_MS);
    buckets[index]?.push(log);
  }

  const bars = buckets.map((bucket) => {
    if (bucket.length === 0) return null;
    return bucket.some((log) => log.status === 'DOWN') ? 'DOWN' : 'UP';
  });
  return { bars, buckets };
}

export function summarizeLogs(logs, now = Date.now()) {
  const upCount = logs.filter((log) => log.status === 'UP').length;
  const downCount = logs.filter((log) => log.status === 'DOWN').length;
  const totalChecks = upCount + downCount;

  // Each check counts until the next one, and the latest counts until now.
  const ordered = logs
    .map((log) => ({ status: log.status, at: new Date(log.checkedAt).getTime() }))
    .sort((a, b) => a.at - b.at);
  const durationMs = { UP: 0, DOWN: 0 };
  ordered.forEach((log, i) => {
    const until = ordered[i + 1]?.at ?? now;
    durationMs[log.status] += Math.max(0, until - log.at);
  });

  return {
    totalChecks,
    upCount,
    downCount,
    availability: totalChecks ? Math.round((upCount / totalChecks) * 10000) / 100 : 0,
    upDurationMs: durationMs.UP,
    downDurationMs: durationMs.DOWN,
  };
}

export function averageResponseMs(logs) {
  const times = logs.map((log) => log.responseTimeMs).filter((ms) => typeof ms === 'number' && ms >= 0);
  if (times.length === 0) return null;
  return Math.round(times.reduce((sum, ms) => sum + ms, 0) / times.length);
}
