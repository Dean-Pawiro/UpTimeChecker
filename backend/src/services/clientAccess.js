import { Op } from 'sequelize';
import Client from '../models/Client.js';
import Monitor from '../models/Monitor.js';
import { listAccessibleMonitors } from './monitorAccess.js';

const isAdmin = (user) => user.role === 'admin';

// Admins see every client. Others see the clients they added, and the clients of
// the monitors they own or have been given access to.
async function loadVisibleClients(user, where = {}) {
  const ownMonitors = (await listAccessibleMonitors(user.userId)).map((entry) => entry.monitor);
  const openIds = new Set(ownMonitors.map((monitor) => monitor.id));
  const monitors = isAdmin(user)
    ? await Monitor.findAll({ where: { clientId: { [Op.ne]: null } } })
    : ownMonitors.filter((monitor) => monitor.clientId);
  const monitorsByClientId = Map.groupBy(monitors, (monitor) => monitor.clientId);

  const visible = isAdmin(user)
    ? {}
    : { [Op.or]: [{ userId: user.userId }, { id: [...monitorsByClientId.keys()] }] };
  const clients = await Client.findAll({
    where: { [Op.and]: [visible, where] },
    order: [['name', 'ASC'], ['id', 'ASC']],
  });

  return clients.map((client) => ({
    client,
    canEdit: isAdmin(user) || client.userId === user.userId,
    monitors: (monitorsByClientId.get(client.id) || []).map((monitor) => ({
      monitor,
      canOpen: openIds.has(monitor.id),
    })),
  }));
}

export const listClients = (user) => loadVisibleClients(user);

// What this user may do with this client, or null if they cannot see it.
export async function getClientAccess(clientId, user) {
  const [access] = await loadVisibleClients(user, { id: clientId });
  return access || null;
}
