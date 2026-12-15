import { col, fn, literal, Op } from 'sequelize';
import MonitorCheckLog from '../models/MonitorCheckLog.js';

const DAY_MS = 24 * 60 * 60 * 1000;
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

// Percentage of successful checks of these monitors together in a month like
// "2026-11", or null without checks.
export async function getUptimeInMonth(monitorIds, month) {
  const [year, monthNumber] = month.split('-').map(Number);
  const rows = await countChecks(monitorIds, {
    [Op.gte]: new Date(Date.UTC(year, monthNumber - 1, 1, SURINAME_MIDNIGHT_UTC)),
    [Op.lt]: new Date(Date.UTC(year, monthNumber, 1, SURINAME_MIDNIGHT_UTC)),
  });
  const sum = (key) => rows.reduce((total, row) => total + row[key], 0);
  return rows.length === 0 ? null : toPercentage(sum('up'), sum('total'));
}
