import express from 'express';
import { Op } from 'sequelize';
import sequelize from '../config/database.js';
import { authMiddleware } from '../middleware/auth.js';
import { requireMonitorAccess } from '../middleware/monitorAccess.js';
import { validateBody } from '../middleware/validate.js';
import Client from '../models/Client.js';
import Monitor from '../models/Monitor.js';
import MonitorCheckLog from '../models/MonitorCheckLog.js';
import { getClientAccess } from '../services/clientAccess.js';
import { deleteMonitors } from '../services/deleteMonitors.js';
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

const CLIENT_NOT_FOUND = 'Client not found';

// Only whoever manages a client can give it more monitors.
async function canUseClient(clientId, user) {
  return Boolean((await getClientAccess(clientId, user))?.canEdit);
}

// Saves the monitor, together with its new client if there is one: both or neither.
function saveWithNewClient(monitor, newClient, user) {
  return sequelize.transaction(async (transaction) => {
    if (newClient) {
      const client = await Client.create({ ...newClient, userId: user.userId }, { transaction });
      monitor.clientId = client.id;
    }
    await monitor.save({ transaction });
  });
}

// POST /monitors
router.post('/', validateBody(newMonitorSchema), async (req, res) => {
  const { client: newClient, ...fields } = req.body;
  if (fields.clientId && !(await canUseClient(fields.clientId, req.user))) {
    return res.status(400).json({ error: CLIENT_NOT_FOUND });
  }

  const monitor = Monitor.build({
    ...fields,
    name: monitorNameFor(fields.name, fields.url),
    userId: req.user.userId,
    currentStatus: 'UNKNOWN',
  });
  await saveWithNewClient(monitor, newClient, req.user);

  const access = await getMonitorAccess(monitor.id, req.user.userId);
  return res.status(201).json({ monitor: toMonitorResponse(access) });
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
    const { client: newClient, ...changes } = req.body;
    const { monitor } = req.access;
    const movesToOtherClient = changes.clientId && changes.clientId !== monitor.clientId;
    if (movesToOtherClient && !(await canUseClient(changes.clientId, req.user))) {
      return res.status(400).json({ error: CLIENT_NOT_FOUND });
    }

    monitor.set(changes);
    monitor.name = monitorNameFor(monitor.name, monitor.url);
    await saveWithNewClient(monitor, newClient, req.user);

    return res.json({ monitor: toMonitorResponse(req.access) });
  },
);

// DELETE /monitors/:id
router.delete(
  '/:id',
  requireMonitorAccess('canDelete', 'Only the owner can delete this monitor'),
  async (req, res) => {
    await deleteMonitors([req.access.monitor.id]);
    res.json({ message: 'Monitor deleted successfully' });
  },
);

export default router;
