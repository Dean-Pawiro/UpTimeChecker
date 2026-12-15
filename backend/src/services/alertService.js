import { Op } from 'sequelize';
import MonitorAlertLog from '../models/MonitorAlertLog.js';
import MonitorShare from '../models/MonitorShare.js';
import User from '../models/User.js';
import { sendStatusChangeEmail } from './emailService.js';
import { parseAlertRecipientUserIds } from '../utils/alertRecipients.js';

export const DEFAULT_ALERT_THRESHOLD = 2;

// A failed email is tried again on the next check, up to this many times per
// recipient, so one bad address is not retried forever.
export const MAX_SEND_ATTEMPTS = 12;

// Records a check result on the monitor, whether or not an email follows.
export function applyCheckResult(monitor, { status, checkedAt }) {
  const previousStatus = monitor.currentStatus;

  monitor.consecutiveFailures = status === 'DOWN' ? (monitor.consecutiveFailures || 0) + 1 : 0;
  monitor.currentStatus = status;

  if (previousStatus !== status || !monitor.currentStatusSinceAt) {
    monitor.currentStatusSinceAt = checkedAt;
  }

  // The first successful check of a new monitor is not a change worth reporting.
  const isFirstSuccess = previousStatus === 'UNKNOWN' && status === 'UP';
  if (previousStatus !== status && !isFirstSuccess) {
    monitor.lastStatusChangeAt = checkedAt;
    monitor.lastStatusChangeFrom = previousStatus;
    monitor.lastStatusChangeTo = status;
  }
}

async function findRecipients(monitor) {
  const shares = await MonitorShare.findAll({
    where: { monitorId: monitor.id },
    attributes: ['userId'],
  });
  const allowedIds = new Set([monitor.userId, ...shares.map((share) => share.userId)]);
  const selectedIds = parseAlertRecipientUserIds(monitor.alertRecipientUserIds, monitor.alertRecipientUserId)
    .filter((id) => allowedIds.has(id));

  return User.findAll({
    where: { id: { [Op.in]: selectedIds.length > 0 ? selectedIds : [monitor.userId] } },
    attributes: ['id', 'email'],
  });
}

const defaultDeps = {
  findRecipients,
  findAttempts: (monitorId, incidentAt) => MonitorAlertLog.findAll({ where: { monitorId, incidentAt } }),
  recordAttempt: (attempt) => MonitorAlertLog.create(attempt),
  sendEmail: sendStatusChangeEmail,
  now: () => new Date(),
};

const wasSent = (attempts, alertType, userId) => attempts.some((attempt) => (
  attempt.alertType === alertType
  && attempt.result === 'sent'
  && (userId === undefined || attempt.recipientUserId === userId)
));

const canStillTry = (attempts, alertType, userId) => attempts.filter((attempt) => (
  attempt.alertType === alertType
  && attempt.recipientUserId === userId
  && attempt.result === 'failed'
)).length < MAX_SEND_ATTEMPTS;

// Emails each recipient separately, so one failure does not stop the rest.
// Adds every attempt to `attempts` and returns how many emails went out.
async function notify({ monitor, alertType, recipients, attempts, error, deps }) {
  const problems = [];
  let sentCount = 0;

  for (const recipient of recipients) {
    let outcome;
    try {
      outcome = await deps.sendEmail({
        to: recipient.email,
        monitorId: monitor.id,
        monitorName: monitor.name || monitor.url,
        monitorUrl: monitor.url,
        currentStatus: alertType,
        changedAt: monitor.currentStatusSinceAt,
        downAlertedAt: monitor.downAlertedAt,
        error,
      });
    } catch (err) {
      outcome = { sent: false, reason: err.message };
    }

    const reason = outcome.sent ? null : (outcome.reason || 'email-not-sent');
    let result = 'sent';
    if (outcome.sent) {
      sentCount += 1;
    } else {
      result = outcome.skipped ? 'skipped' : 'failed';
      problems.push(`${recipient.email}: ${reason}`);
      if (result === 'failed') {
        console.error(`${alertType} alert for monitor ${monitor.id} failed:`, reason);
      }
    }

    // While notifications are off this repeats on every check, so log it once.
    const alreadyLogged = result === 'skipped' && attempts.some((attempt) => (
      attempt.alertType === alertType
      && attempt.recipientUserId === recipient.id
      && attempt.result === 'skipped'
      && attempt.error === reason
    ));
    if (!alreadyLogged) {
      const attempt = {
        monitorId: monitor.id,
        incidentAt: monitor.alertIncidentAt,
        alertType,
        recipientUserId: recipient.id,
        recipientEmail: recipient.email,
        result,
        error: reason,
      };
      attempts.push(attempt);
      await deps.recordAttempt(attempt);
    }
  }

  if (sentCount > 0) {
    monitor.lastAlertSentAt = deps.now();
    monitor.lastAlertStatus = alertType;
  }
  if (recipients.length > 0) {
    monitor.lastAlertError = problems.length > 0 ? problems.join(' | ') : null;
  }
  return sentCount;
}

function closeIncident(monitor) {
  if (monitor.alertedStatus === 'DOWN') monitor.alertedStatus = 'UP';
  monitor.alertIncidentAt = null;
  monitor.downAlertedAt = null;
}

async function alertDown(monitor, error, deps) {
  let attempts = monitor.alertIncidentAt
    ? await deps.findAttempts(monitor.id, monitor.alertIncidentAt)
    : [];

  // Somebody was already told the last outage ended, so this is a new one.
  if (monitor.alertIncidentAt && wasSent(attempts, 'UP')) {
    closeIncident(monitor);
    attempts = [];
  }

  const threshold = monitor.alertThreshold || DEFAULT_ALERT_THRESHOLD;
  if (monitor.consecutiveFailures < threshold) return;

  if (!monitor.alertIncidentAt) {
    monitor.alertIncidentAt = monitor.currentStatusSinceAt;
  }

  const everyone = (await deps.findRecipients(monitor)).filter((recipient) => recipient.email);
  if (everyone.length === 0) {
    monitor.lastAlertError = 'recipient-missing';
    return;
  }

  const recipients = everyone.filter((recipient) => (
    !wasSent(attempts, 'DOWN', recipient.id) && canStillTry(attempts, 'DOWN', recipient.id)
  ));
  const sentCount = await notify({ monitor, alertType: 'DOWN', recipients, attempts, error, deps });
  if (sentCount > 0 && monitor.alertedStatus !== 'DOWN') {
    monitor.alertedStatus = 'DOWN';
    monitor.downAlertedAt = deps.now();
  }
}

async function alertUp(monitor, deps) {
  if (monitor.alertedStatus !== 'DOWN' || !monitor.alertIncidentAt) {
    closeIncident(monitor);
    return;
  }

  // Only people who got the DOWN email hear that the site is back.
  const attempts = await deps.findAttempts(monitor.id, monitor.alertIncidentAt);
  const toldDown = (await deps.findRecipients(monitor)).filter((recipient) => (
    recipient.email && wasSent(attempts, 'DOWN', recipient.id)
  ));
  const pending = () => toldDown.filter((recipient) => (
    !wasSent(attempts, 'UP', recipient.id) && canStillTry(attempts, 'UP', recipient.id)
  ));

  await notify({ monitor, alertType: 'UP', recipients: pending(), attempts, error: null, deps });
  if (pending().length === 0) closeIncident(monitor);
}

/**
 * Sends whatever alerts the monitor's current state calls for. Call it after
 * applyCheckResult. It changes the monitor but does not save it.
 *
 * `alertedStatus` is what users were last told, kept apart from the check status:
 * no DOWN email before the threshold, and no UP email without a DOWN email first.
 */
export async function processAlerts(monitor, { error = null } = {}, overrides = {}) {
  const deps = { ...defaultDeps, ...overrides };
  if (monitor.currentStatus === 'DOWN') await alertDown(monitor, error, deps);
  if (monitor.currentStatus === 'UP') await alertUp(monitor, deps);
}
