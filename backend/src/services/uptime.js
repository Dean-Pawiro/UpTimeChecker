import { col, fn, literal, Op } from 'sequelize';
import MonitorCheckLog from '../models/MonitorCheckLog.js';

const DAY_MS = 24 * 60 * 60 * 1000;

// Percentage of successful checks per monitor id. Without checks it has no entry.
export async function getUptimeByMonitorId(monitorIds, days = 30) {
  if (monitorIds.length === 0) return new Map();
  const rows = await MonitorCheckLog.findAll({
    attributes: [
      'monitorId',
      [fn('COUNT', col('monitorId')), 'total'],
      [fn('SUM', literal("status = 'UP'")), 'up'],
    ],
    where: {
      monitorId: monitorIds,
      checkedAt: { [Op.gte]: new Date(Date.now() - days * DAY_MS) },
    },
    group: ['monitorId'],
    raw: true,
  });
  return new Map(rows.map(({ monitorId, total, up }) => [
    monitorId,
    Math.round((Number(up) / Number(total)) * 10000) / 100,
  ]));
}
