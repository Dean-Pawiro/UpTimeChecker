import express from 'express';
import { requireMonitorAccess } from '../middleware/monitorAccess.js';
import MonitorShare from '../models/MonitorShare.js';
import User from '../models/User.js';

const router = express.Router({ mergeParams: true });

const ROLES = ['admin', 'viewer'];
const normalize = (value) => String(value || '').trim().toLowerCase();

router.use(requireMonitorAccess('canManageShares', 'You need admin access on this monitor to manage who has access'));

const findShare = (req) => MonitorShare.findOne({
  where: { id: req.params.shareId, monitorId: req.access.monitor.id },
});

// GET /monitors/:id/shares
router.get('/', async (req, res) => {
  const { monitor } = req.access;
  const shares = await MonitorShare.findAll({
    where: { monitorId: monitor.id },
    order: [['createdAt', 'ASC']],
  });
  const users = await User.findAll({
    where: { id: [monitor.userId, ...shares.map((share) => share.userId)] },
    attributes: ['id', 'email', 'name'],
  });
  const usersById = new Map(users.map((user) => [user.id, user]));

  res.json({
    owner: usersById.get(monitor.userId) || null,
    shares: shares.map((share) => ({
      id: share.id,
      userId: share.userId,
      role: share.role,
      invitedByUserId: share.invitedByUserId,
      createdAt: share.createdAt,
      user: usersById.get(share.userId) || null,
    })),
  });
});

// POST /monitors/:id/shares
router.post('/', async (req, res) => {
  const { monitor } = req.access;
  const email = normalize(req.body?.email);
  const role = normalize(req.body?.role || 'viewer');
  if (!email) {
    return res.status(400).json({ error: 'Email is required' });
  }
  if (!ROLES.includes(role)) {
    return res.status(400).json({ error: 'Role must be admin or viewer' });
  }

  const invitedUser = await User.findOne({ where: { email } });
  if (!invitedUser) {
    return res.status(404).json({ error: 'User not found. An admin has to add them under Users first.' });
  }
  if (invitedUser.id === monitor.userId) {
    return res.status(400).json({ error: 'Owner already has full access' });
  }

  const [share, created] = await MonitorShare.findOrCreate({
    where: { monitorId: monitor.id, userId: invitedUser.id },
    defaults: { role, invitedByUserId: req.user.userId },
  });
  if (!created) {
    await share.update({ role, invitedByUserId: req.user.userId });
    return res.json({ message: 'Share updated successfully', share });
  }
  return res.status(201).json({ message: 'User invited and monitor shared successfully', share });
});

// PUT /monitors/:id/shares/:shareId
router.put('/:shareId', async (req, res) => {
  const role = normalize(req.body?.role);
  if (!ROLES.includes(role)) {
    return res.status(400).json({ error: 'Role must be admin or viewer' });
  }

  const share = await findShare(req);
  if (!share) {
    return res.status(404).json({ error: 'Share not found' });
  }

  await share.update({ role });
  return res.json({ message: 'Share role updated successfully', share });
});

// DELETE /monitors/:id/shares/:shareId
router.delete('/:shareId', async (req, res) => {
  const share = await findShare(req);
  if (!share) {
    return res.status(404).json({ error: 'Share not found' });
  }

  await share.destroy();
  return res.json({ message: 'Shared access removed successfully' });
});

export default router;
