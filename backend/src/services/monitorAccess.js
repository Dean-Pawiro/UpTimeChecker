import Monitor from '../models/Monitor.js';
import MonitorShare from '../models/MonitorShare.js';
import { parseAlertRecipientUserIds } from '../utils/alertRecipients.js';

const permissionsFor = (accessRole) => ({
  accessRole,
  canEdit: accessRole !== 'viewer',
  canDelete: accessRole === 'owner',
  canManageShares: accessRole !== 'viewer',
});

// What this user may do with this monitor, or null if they cannot see it.
export async function getMonitorAccess(monitorId, userId) {
  const monitor = await Monitor.findByPk(monitorId);
  if (!monitor) return null;
  if (monitor.userId === userId) return { monitor, ...permissionsFor('owner') };

  const share = await MonitorShare.findOne({ where: { monitorId: monitor.id, userId } });
  return share ? { monitor, ...permissionsFor(share.role) } : null;
}

// Every monitor this user owns, then those shared with them, newest first.
export async function listAccessibleMonitors(userId) {
  const owned = await Monitor.findAll({ where: { userId }, order: [['createdAt', 'DESC']] });
  const shares = await MonitorShare.findAll({ where: { userId } });
  const roles = new Map(shares.map((share) => [share.monitorId, share.role]));
  const shared = roles.size > 0
    ? await Monitor.findAll({ where: { id: [...roles.keys()] }, order: [['createdAt', 'DESC']] })
    : [];

  return [
    ...owned.map((monitor) => ({ monitor, ...permissionsFor('owner') })),
    ...shared.map((monitor) => ({ monitor, ...permissionsFor(roles.get(monitor.id)) })),
  ];
}

// The monitor as the API returns it, including what this user may do with it.
export function toMonitorResponse({ monitor, ...permissions }) {
  return {
    ...monitor.toJSON(),
    alertRecipientUserIds: parseAlertRecipientUserIds(
      monitor.alertRecipientUserIds,
      monitor.alertRecipientUserId,
    ),
    ...permissions,
  };
}
