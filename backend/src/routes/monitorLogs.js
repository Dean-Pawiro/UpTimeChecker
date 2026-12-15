import express from 'express';
import { Op } from 'sequelize';
import { requireMonitorAccess } from '../middleware/monitorAccess.js';
import MonitorCheckLog from '../models/MonitorCheckLog.js';
import { toMonitorResponse } from '../services/monitorAccess.js';
import { build24hBars, getBarRange, summarizeLogs } from '../services/monitorStats.js';
import { parseDay } from '../utils/monitorInput.js';

const router = express.Router({ mergeParams: true });

const HOUR_MS = 60 * 60 * 1000;
const MAX_LOOKBACK_HOURS = 24 * 62;

// Which period the query asks for. Returns { error } or { start, end }.
function readPeriod({ hours, fromDate, toDate, barBucketIndex }) {
  const barIndex = Number(barBucketIndex);
  if (barBucketIndex !== undefined && !Number.isNaN(barIndex)) {
    return getBarRange(barIndex);
  }

  const requestedHours = Number(hours || 24);
  const lookbackHours = requestedHours > 0 ? Math.min(requestedHours, MAX_LOOKBACK_HOURS) : 24;
  let start = new Date(Date.now() - lookbackHours * HOUR_MS);
  let end = new Date();

  if (fromDate) {
    start = parseDay(fromDate, '00:00:00.000');
    if (!start) return { error: 'Invalid fromDate, expected YYYY-MM-DD' };
  }
  if (toDate) {
    end = parseDay(toDate, '23:59:59.999');
    if (!end) return { error: 'Invalid toDate, expected YYYY-MM-DD' };
  }
  if (start > end) return { error: 'fromDate must be before or equal to toDate' };
  return { start, end };
}

// GET /monitors/:id/logs
router.get('/', requireMonitorAccess(), async (req, res) => {
  const { error, start, end } = readPeriod(req.query);
  if (error) {
    return res.status(400).json({ error });
  }

  const logs = await MonitorCheckLog.findAll({
    where: {
      monitorId: req.access.monitor.id,
      checkedAt: { [Op.gte]: start, [Op.lte]: end },
    },
    order: [['checkedAt', 'DESC']],
  });

  return res.json({
    monitor: toMonitorResponse(req.access),
    summary: summarizeLogs(logs),
    bars24h: build24hBars(logs).bars,
    logs,
  });
});

// DELETE /monitors/:id/logs
router.delete(
  '/',
  requireMonitorAccess('canEdit', 'You need admin access on this monitor to clear its logs'),
  async (req, res) => {
    await MonitorCheckLog.destroy({ where: { monitorId: req.access.monitor.id } });
    res.json({ message: 'Logs cleared' });
  },
);

export default router;
