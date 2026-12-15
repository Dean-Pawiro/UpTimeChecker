import { col, fn, Op } from 'sequelize';
import ClientEmailLog from '../models/ClientEmailLog.js';
import User from '../models/User.js';
import { buildClientUpdateEmail } from './clientUpdateEmail.js';
import { sendClientEmail } from './emailService.js';

const HISTORY_LENGTH = 50;

// The last update sent to each client, by client id.
export async function getLastUpdates(clientIds) {
  if (clientIds.length === 0) return new Map();
  const newest = await ClientEmailLog.findAll({
    attributes: [[fn('MAX', col('id')), 'id']],
    where: { clientId: clientIds, status: 'SENT' },
    group: ['clientId'],
    raw: true,
  });
  const logs = await ClientEmailLog.findAll({ where: { id: newest.map(({ id }) => id) } });
  return new Map(logs.map(({ clientId, month, sentAt }) => [clientId, { month, sentAt }]));
}

export async function listUpdates(clientId) {
  const logs = await ClientEmailLog.findAll({
    where: { clientId },
    order: [['id', 'DESC']],
    limit: HISTORY_LENGTH,
  });
  const users = await User.findAll({
    attributes: ['id', 'name'],
    where: { id: [...new Set(logs.map((log) => log.sentByUserId))] },
  });
  const names = new Map(users.map((user) => [user.id, user.name]));

  return logs.map((log) => ({
    id: log.id,
    to: log.to,
    cc: log.cc,
    subject: log.subject,
    month: log.month,
    attachmentNames: JSON.parse(log.attachmentNames || '[]'),
    status: log.status,
    error: log.error,
    sentAt: log.sentAt,
    sentBy: names.get(log.sentByUserId) || 'Deleted user',
  }));
}

export async function sendTestUpdate(update, attachments, to) {
  const email = buildClientUpdateEmail(update, { hasAttachments: attachments.length > 0 });
  await sendClientEmail({ ...email, subject: `[Test] ${email.subject}`, to, attachments });
}

/**
 * Sends the update and logs it. Returns { alreadySent } when this client already
 * got one for the same month, unless `sendAgain` is set. Returns { failed } with
 * the mail server's message, or { refused } with the addresses it did not accept.
 */
export async function sendUpdate({ to, cc, sendAgain, ...update }, attachments, { clientId, userId }) {
  const email = buildClientUpdateEmail(update, { hasAttachments: attachments.length > 0 });
  const log = await ClientEmailLog.create({
    clientId,
    sentByUserId: userId,
    to,
    cc,
    subject: email.subject,
    month: update.month,
    attachmentNames: JSON.stringify(attachments.map(({ filename }) => filename)),
    status: 'SENDING',
    sentAt: new Date(),
  });

  // Looking after adding our own row means a double click sends only once.
  const earlier = sendAgain ? null : await ClientEmailLog.findOne({
    where: { clientId, month: update.month, status: ['SENT', 'SENDING'], id: { [Op.lt]: log.id } },
    order: [['id', 'DESC']],
  });
  if (earlier) {
    await log.destroy();
    return { alreadySent: earlier };
  }

  let refused;
  try {
    refused = await sendClientEmail({ ...email, to, cc, attachments });
  } catch (error) {
    await log.update({ status: 'FAILED', error: error.message });
    return { failed: error.message };
  }
  await log.update({
    status: 'SENT',
    sentAt: new Date(),
    error: refused.length > 0 ? `Not accepted: ${refused.join(', ')}` : null,
  });
  return { refused };
}
