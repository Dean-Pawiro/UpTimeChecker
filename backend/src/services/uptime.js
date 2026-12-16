import { col, fn, literal, Op } from 'sequelize';
import MonitorCheckLog from '../models/MonitorCheckLog.js';

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;
// Suriname is always three hours behind UTC.
const SURINAME_MIDNIGHT_UTC = 3;

const toPercentage = (up, total) => Math.round((up / total) * 10000) / 100;

// Counts the checks of each monitor as { monitorId, total, up }.
async function countChecks(monitorIds, checkedAt) {
  if (monitorIds.length === 0) return [];
  const rows = await MonitorCheckLog.findAll({
    attributes: [
      'monitorId',
      [fn('COUNT', col('monitorId')), 'total'],
      [fn('SUM', literal("status = 'UP'")), 'up'],
    ],
    where: { monitorId: monitorIds, checkedAt },
    group: ['monitorId'],
    raw: true,
  });
  return rows.map(({ monitorId, total, up }) => ({ monitorId, total: Number(total), up: Number(up) }));
}

// Percentage of successful checks per monitor id. Without checks it has no entry.
export async function getUptimeByMonitorId(monitorIds, days = 30) {
  const rows = await countChecks(monitorIds, { [Op.gte]: new Date(Date.now() - days * DAY_MS) });
  return new Map(rows.map(({ monitorId, total, up }) => [monitorId, toPercentage(up, total)]));
}

/**
 * The outages in the checks of one monitor, oldest check first, as a list of
 * durations in milliseconds. Fewer failures in a row than the alert threshold are
 * no outage: nobody got an alert for them either.
 */
export function findOutages(checks, { alertThreshold, intervalMinutes }) {
  const intervalMs = intervalMinutes * MINUTE_MS;
  // A failed check counts until the next check. When checking stopped for longer
  // than this, we do not know if the website was down all that time.
  const longestGapMs = Math.max(60 * MINUTE_MS, 2 * intervalMs);
  const outages = [];
  let failures = 0;
  let durationMs = 0;

  checks.forEach((check, i) => {
    if (check.status === 'DOWN') {
      const next = checks[i + 1];
      failures += 1;
      durationMs += next ? Math.min(next.checkedAt - check.checkedAt, longestGapMs) : intervalMs;
    }
    if (check.status === 'UP' || i === checks.length - 1) {
      if (failures >= alertThreshold) outages.push(durationMs);
      failures = 0;
      durationMs = 0;
    }
  });
  return outages;
}

// How these monitors together did in a month like "2026-11": the percentage of
// successful checks, the number of outages and their total duration. Null without checks.
export async function getMonthReport(monitors, month) {
  const [year, monthNumber] = month.split('-').map(Number);
  const checks = monitors.length === 0 ? [] : await MonitorCheckLog.findAll({
    attributes: ['monitorId', 'status', 'checkedAt'],
    where: {
      monitorId: monitors.map((monitor) => monitor.id),
      checkedAt: {
        [Op.gte]: new Date(Date.UTC(year, monthNumber - 1, 1, SURINAME_MIDNIGHT_UTC)),
        [Op.lt]: new Date(Date.UTC(year, monthNumber, 1, SURINAME_MIDNIGHT_UTC)),
      },
    },
    order: [['monitorId', 'ASC'], ['checkedAt', 'ASC']],
    raw: true,
  });
  if (checks.length === 0) return null;

  const outages = monitors.flatMap((monitor) => (
    findOutages(checks.filter((check) => check.monitorId === monitor.id), monitor)
  ));
  return {
    uptime: toPercentage(checks.filter((check) => check.status === 'UP').length, checks.length),
    outageCount: outages.length,
    downtimeMs: outages.reduce((total, durationMs) => total + durationMs, 0),
  };
}
