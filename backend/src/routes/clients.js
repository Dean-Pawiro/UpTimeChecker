import express from 'express';
import sequelize from '../config/database.js';
import { authMiddleware } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import Client from '../models/Client.js';
import Monitor from '../models/Monitor.js';
import { getClientAccess, listClients } from '../services/clientAccess.js';
import { deleteMonitors } from '../services/deleteMonitors.js';
import { getUptimeByMonitorId } from '../services/uptime.js';
import { clientChangesSchema, newClientSchema } from '../utils/schemas.js';

const router = express.Router();

router.use(authMiddleware);

async function toClientResponses(entries) {
  const monitorIds = entries.flatMap((entry) => entry.monitors.map(({ monitor }) => monitor.id));
  const uptime = await getUptimeByMonitorId(monitorIds);

  return entries.map(({ client, canEdit, monitors }) => ({
    id: client.id,
    name: client.name,
    email: client.email,
    website: client.website,
    cc: client.cc,
    language: client.language,
    // Notes are for whoever manages the client, not for people a monitor is shared with.
    notes: canEdit ? client.notes : null,
    canEdit,
    monitors: monitors.map(({ monitor, canOpen }) => ({
      id: monitor.id,
      name: monitor.name,
      url: monitor.url,
      currentStatus: monitor.currentStatus,
      uptime30d: uptime.get(monitor.id) ?? null,
      canOpen,
    })),
  }));
}

// Loads the client from the URL into `req.access`.
function requireClient({ edit = false } = {}) {
  return async (req, res, next) => {
    const clientId = Number(req.params.id);
    const access = Number.isInteger(clientId) ? await getClientAccess(clientId, req.user) : null;
    if (!access) {
      return res.status(404).json({ error: 'Client not found' });
    }
    if (edit && !access.canEdit) {
      return res.status(403).json({ error: 'Only an admin or the user who added this client can change it' });
    }
    req.access = access;
    return next();
  };
}

async function sendClient(req, res, clientId, status = 200) {
  const [client] = await toClientResponses([await getClientAccess(clientId, req.user)]);
  res.status(status).json({ client });
}

// GET /clients - with their monitors and uptime of the last 30 days
router.get('/', async (req, res) => {
  res.json({ clients: await toClientResponses(await listClients(req.user)) });
});

// POST /clients
router.post('/', validateBody(newClientSchema), async (req, res) => {
  const client = await Client.create({ ...req.body, userId: req.user.userId });
  await sendClient(req, res, client.id, 201);
});

// GET /clients/:id
router.get('/:id', requireClient(), async (req, res) => {
  const [client] = await toClientResponses([req.access]);
  res.json({ client });
});

// PUT /clients/:id
router.put('/:id', requireClient({ edit: true }), validateBody(clientChangesSchema), async (req, res) => {
  const { client } = req.access;
  await client.update(req.body);
  await sendClient(req, res, client.id);
});

// DELETE /clients/:id - keeps the monitors, unless ?deleteMonitors=true
router.delete('/:id', requireClient({ edit: true }), async (req, res) => {
  const { client } = req.access;
  const withMonitors = req.query.deleteMonitors === 'true';
  const monitors = await Monitor.findAll({ where: { clientId: client.id } });

  const mayDeleteAll = req.user.role === 'admin'
    || monitors.every((monitor) => monitor.userId === req.user.userId);
  if (withMonitors && !mayDeleteAll) {
    return res.status(403).json({ error: 'This client has monitors of another user. Delete the client only, and keep the monitors.' });
  }

  await sequelize.transaction(async (transaction) => {
    if (withMonitors) {
      await deleteMonitors(monitors.map((monitor) => monitor.id), transaction);
    } else {
      await Monitor.update({ clientId: null }, { where: { clientId: client.id }, transaction });
    }
    await client.destroy({ transaction });
  });
  return res.json({ message: 'Client deleted successfully' });
});

export default router;
