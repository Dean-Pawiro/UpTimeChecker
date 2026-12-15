import express from 'express';
import { requireMonitorAccess } from '../middleware/monitorAccess.js';
import { validateBody } from '../middleware/validate.js';
import MonitorAlertLog from '../models/MonitorAlertLog.js';
import MonitorShare from '../models/MonitorShare.js';
import User from '../models/User.js';
import { toMonitorResponse } from '../services/monitorAccess.js';
import { alertRecipientsSchema } from '../utils/schemas.js';

const router = express.Router({ mergeParams: true });

// GET /monitors/:id/alerts - latest alert attempts
router.get('/alerts', requireMonitorAccess(), async (req, res) => {
  const alerts = await MonitorAlertLog.findAll({
    where: { monitorId: req.access.monitor.id },
    order: [['id', 'DESC']],
    limit: 50,
  });

  res.json({
    alerts: alerts.map((alert) => ({
      id: alert.id,
      alertType: alert.alertType,
      result: alert.result,
      error: alert.error,
      attemptedAt: alert.createdAt,
      // Viewers cannot see who else has access, so not here either.
      recipientEmail: req.access.canManageShares ? alert.recipientEmail : null,
    })),
  });
});

// PUT /monitors/:id/alert-recipient
router.put(
  '/alert-recipient',
  requireMonitorAccess('canManageShares', 'You need admin access on this monitor to change alert recipient'),
  validateBody(alertRecipientsSchema),
  async (req, res) => {
    const { monitor } = req.access;
    const recipientIds = [...new Set(req.body.userIds)];

    const shares = await MonitorShare.findAll({
      where: { monitorId: monitor.id },
      attributes: ['userId'],
    });
    const allowedIds = new Set([monitor.userId, ...shares.map((share) => share.userId)]);
    if (!recipientIds.every((id) => allowedIds.has(id))) {
      return res.status(400).json({ error: 'Each recipient must be the owner or a shared user of this monitor' });
    }

    const recipients = await User.findAll({
      where: { id: recipientIds },
      attributes: ['id', 'email', 'name'],
    });
    if (recipients.length !== recipientIds.length) {
      return res.status(404).json({ error: 'One or more recipient users were not found' });
    }

    monitor.alertRecipientUserId = recipientIds[0];
    monitor.alertRecipientUserIds = JSON.stringify(recipientIds);
    await monitor.save();

    return res.json({
      message: 'Alert recipient updated successfully',
      monitor: toMonitorResponse(req.access),
      recipients,
    });
  },
);

export default router;
