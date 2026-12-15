import Monitor from '../models/Monitor.js';
import MonitorAlertLog from '../models/MonitorAlertLog.js';
import MonitorCheckLog from '../models/MonitorCheckLog.js';
import MonitorShare from '../models/MonitorShare.js';

// Deletes monitors with everything that belongs to them.
export async function deleteMonitors(monitorIds, transaction) {
  if (monitorIds.length === 0) return;
  await Monitor.destroy({ where: { id: monitorIds }, transaction });
  const belongsToThem = { where: { monitorId: monitorIds }, transaction };
  await MonitorShare.destroy(belongsToThem);
  await MonitorAlertLog.destroy(belongsToThem);
  await MonitorCheckLog.destroy(belongsToThem);
}
