import express from 'express';
import { Op } from 'sequelize';
import { authMiddleware } from '../middleware/auth.js';
import { requireMonitorAccess } from '../middleware/monitorAccess.js';
import { validateBody } from '../middleware/validate.js';
import ContactInfo from '../models/ContactInfo.js';
import Monitor from '../models/Monitor.js';
import MonitorAlertLog from '../models/MonitorAlertLog.js';
import MonitorCheckLog from '../models/MonitorCheckLog.js';
import MonitorShare from '../models/MonitorShare.js';
import { getMonitorAccess, listAccessibleMonitors, toMonitorResponse } from '../services/monitorAccess.js';
import { averageResponseMs, build24hBars, summarizeLogs } from '../services/monitorStats.js';
import { monitorNameFor } from '../utils/monitorInput.js';
import { monitorChangesSchema, newMonitorSchema } from '../utils/schemas.js';
import monitorAlertRoutes from './monitorAlerts.js';
import monitorLogRoutes from './monitorLogs.js';
import monitorShareRoutes from './monitorShares.js';

const router = express.Router();

router.use(authMiddleware);
router.use('/:id/logs', monitorLogRoutes);
router.use('/:id/shares', monitorShareRoutes);
router.use('/:id', monitorAlertRoutes);

// GET /monitors/summary
router.get('/summary', async (req, res) => {
  const isAdmin = req.user.role === 'admin';
  const accessibleTotal = isAdmin
    ? await Monitor.count()
    : (await listAccessibleMonitors(req.user.userId)).length;

  res.json({ accessibleTotal, globalTotal: accessibleTotal, isAdmin });
});

// GET /monitors - with statistics for the last 24 hours
router.get('/', async (req, res) => {
  const entries = await listAccessibleMonitors(req.user.userId);
  const logs = entries.length > 0
    ? await MonitorCheckLog.findAll({
        where: {
          monitorId: entries.map((entry) => entry.monitor.id),
          checkedAt: { [Op.gte]: new Date(Date.now() - 24 * 60 * 60 * 1000) },
        },
        order: [['checkedAt', 'DESC']],
      })
    : [];
  const logsByMonitorId = Map.groupBy(logs, (log) => log.monitorId);

  res.json({
    monitors: entries.map((entry) => {
      const monitorLogs = logsByMonitorId.get(entry.monitor.id) || [];
      return {
        ...toMonitorResponse(entry),
        stats24h: {
          ...summarizeLogs(monitorLogs),
          bars: build24hBars(monitorLogs).bars,
          avgResponse: averageResponseMs(monitorLogs),
        },
      };
    }),
  });
});

// POST /monitors
router.post('/', validateBody(newMonitorSchema), async (req, res) => {
  const { contactName, contactEmail, ...fields } = req.body;
  const monitor = await Monitor.create({
    ...fields,
    name: monitorNameFor(fields.name, fields.url),
    userId: req.user.userId,
    currentStatus: 'UNKNOWN',
  });

  if (contactName && contactEmail) {
    await ContactInfo.upsert({ monitorId: monitor.id, name: contactName, email: contactEmail });
  }

  const access = await getMonitorAccess(monitor.id, req.user.userId);
  res.status(201).json({ monitor: toMonitorResponse(access) });
});

// GET /monitors/:id
router.get('/:id', requireMonitorAccess(), (req, res) => {
  res.json({ monitor: toMonitorResponse(req.access) });
});

// PUT /monitors/:id
router.put(
  '/:id',
  requireMonitorAccess('canEdit', 'You need admin access on this monitor to edit it'),
  validateBody(monitorChangesSchema),
  async (req, res) => {
    const { contactName, contactEmail, ...changes } = req.body;
    const { monitor } = req.access;
    monitor.set(changes);
    monitor.name = monitorNameFor(monitor.name, monitor.url);
    await monitor.save();

    // Both given: save the contact. One of them cleared: remove it.
    if (contactName && contactEmail) {
      await ContactInfo.upsert({ monitorId: monitor.id, name: contactName, email: contactEmail });
    } else if (contactName === null || contactEmail === null) {
      await ContactInfo.destroy({ where: { monitorId: monitor.id } });
    }

    res.json({ monitor: toMonitorResponse(req.access) });
  },
);

// DELETE /monitors/:id
router.delete(
  '/:id',
  requireMonitorAccess('canDelete', 'Only the owner can delete this monitor'),
  async (req, res) => {
    const { monitor } = req.access;
    await monitor.destroy();
    await MonitorShare.destroy({ where: { monitorId: monitor.id } });
    await MonitorAlertLog.destroy({ where: { monitorId: monitor.id } });
    await MonitorCheckLog.destroy({ where: { monitorId: monitor.id } });

    res.json({ message: 'Monitor deleted successfully' });
  },
);

export default router;
