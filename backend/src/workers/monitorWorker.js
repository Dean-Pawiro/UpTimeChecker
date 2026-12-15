import Monitor from '../models/Monitor.js';
import MonitorCheckLog from '../models/MonitorCheckLog.js';
import { applyCheckResult, processAlerts } from '../services/alertService.js';
import { checkSite } from '../services/siteCheck.js';

const WORKER_INTERVAL_MS = 60 * 1000;
// The scheduler ticks once a minute and never at the exact second. Without some
// slack a 5-minute monitor just misses its tick and is checked every 6 minutes.
const DUE_TOLERANCE_MS = 30 * 1000;
// A dead site takes up to a minute to check, so it must not hold up the others.
const CONCURRENT_CHECKS = 5;

let workerTimer = null;
let isRunning = false;

// The database stores whole seconds, so compare and store whole seconds.
function wholeSeconds(date) {
  return new Date(Math.floor(date.getTime() / 1000) * 1000);
}

export function isMonitorDue(monitor, nowMs) {
  if (!monitor.lastCheckedAt) {
    return true;
  }

  const lastCheckedMs = new Date(monitor.lastCheckedAt).getTime();
  const intervalMs = Number(monitor.intervalMinutes) * 60 * 1000;
  return nowMs - lastCheckedMs >= intervalMs - DUE_TOLERANCE_MS;
}

// Takes the check by moving lastCheckedAt forward. If another app process got
// there first no row matches, so a site is never checked or alerted on twice.
async function claimMonitor(monitor) {
  const [claimedRows] = await Monitor.update(
    { lastCheckedAt: wholeSeconds(new Date()) },
    { where: { id: monitor.id, lastCheckedAt: monitor.lastCheckedAt } },
  );
  return claimedRows === 1;
}

async function checkMonitor(id) {
  const claimed = await Monitor.findByPk(id);
  if (!claimed || !isMonitorDue(claimed, Date.now()) || !(await claimMonitor(claimed))) {
    return;
  }

  const { status, responseTimeMs, error } = await checkSite(claimed.url);
  const checkedAt = wholeSeconds(new Date());

  // The check can take a minute: pick up edits or a delete made meanwhile.
  const monitor = await Monitor.findByPk(id);
  if (!monitor) return;

  await MonitorCheckLog.create({
    monitorId: monitor.id,
    status,
    responseTimeMs,
    error,
    checkedAt,
  });

  applyCheckResult(monitor, { status, checkedAt });
  monitor.lastResponseTimeMs = responseTimeMs;
  monitor.lastError = error;
  await monitor.save();

  try {
    await processAlerts(monitor, { error });
  } catch (alertError) {
    monitor.lastAlertError = alertError.message || 'alert-failed';
    console.error(`Alerting failed for monitor ${monitor.id}:`, alertError);
  }
  await monitor.save();
}

export async function runMonitoringCycle() {
  if (isRunning) {
    return;
  }

  isRunning = true;
  try {
    const monitors = await Monitor.findAll({ attributes: ['id', 'lastCheckedAt', 'intervalMinutes'] });
    const nowMs = Date.now();
    const queue = monitors.filter((monitor) => isMonitorDue(monitor, nowMs)).map((monitor) => monitor.id);

    const workThroughQueue = async () => {
      while (queue.length > 0) {
        const id = queue.shift();
        try {
          await checkMonitor(id);
        } catch (error) {
          console.error(`Check failed for monitor ${id}:`, error);
        }
      }
    };
    await Promise.all(Array.from({ length: CONCURRENT_CHECKS }, workThroughQueue));
  } catch (error) {
    console.error('Monitoring cycle failed:', error.message);
  } finally {
    isRunning = false;
  }
}

export function startMonitoringWorker() {
  if (workerTimer) {
    return;
  }

  runMonitoringCycle();
  workerTimer = setInterval(runMonitoringCycle, WORKER_INTERVAL_MS);
  console.log('✓ Monitoring worker started (runs every minute)');
}
