import { getMonitorAccess } from '../services/monitorAccess.js';

/**
 * Loads the monitor from the URL into `req.access`, or answers 404 when this
 * user cannot see it. With a permission (`canEdit`, `canDelete` or
 * `canManageShares`) it answers 403 with `message` when they do not have it.
 */
export function requireMonitorAccess(permission, message) {
  return async (req, res, next) => {
    const monitorId = Number(req.params.id ?? req.params.monitorId);
    const access = Number.isInteger(monitorId)
      ? await getMonitorAccess(monitorId, req.user.userId)
      : null;
    if (!access) {
      return res.status(404).json({ error: 'Monitor not found' });
    }
    if (permission && !access[permission]) {
      return res.status(403).json({ error: message });
    }
    req.access = access;
    return next();
  };
}
