import { getClientAccess } from '../services/clientAccess.js';

// Loads the client from the URL into `req.access`.
export function requireClient({ edit = false } = {}) {
  return async (req, res, next) => {
    const clientId = Number(req.params.id);
    const access = Number.isInteger(clientId) ? await getClientAccess(clientId, req.user) : null;
    if (!access) {
      return res.status(404).json({ error: 'Client not found' });
    }
    if (edit && !access.canEdit) {
      return res.status(403).json({ error: 'Only an admin or the user who added this client can do this' });
    }
    req.access = access;
    return next();
  };
}
