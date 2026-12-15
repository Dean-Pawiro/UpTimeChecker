import Monitor from '../models/Monitor.js';
import MonitorShare from '../models/MonitorShare.js';

// What this user may do with this monitor, or null if they cannot see it.
export async function getMonitorAccess(monitorId, userId) {
  const monitor = await Monitor.findByPk(monitorId);
  if (!monitor) {
    return null;
  }

  if (monitor.userId === userId) {
    return {
      monitor,
      accessRole: 'owner',
      canEdit: true,
      canDelete: true,
      canManageShares: true,
    };
  }

  const share = await MonitorShare.findOne({
    where: { monitorId: monitor.id, userId },
  });

  if (!share) {
    return null;
  }

  const isAdminShare = share.role === 'admin';
  return {
    monitor,
    accessRole: share.role,
    canEdit: isAdminShare,
    canDelete: false,
    canManageShares: isAdminShare,
  };
}
