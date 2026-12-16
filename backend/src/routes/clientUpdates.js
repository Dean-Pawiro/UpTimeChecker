import express from 'express';
import { readUpdateForm } from '../middleware/attachments.js';
import { requireClient } from '../middleware/clientAccess.js';
import { sendUpdateLimit } from '../middleware/rateLimits.js';
import { validateBody } from '../middleware/validate.js';
import { findFirstExpiringCertificate } from '../services/certificate.js';
import {
  buildClientUpdateEmail, dateInEachLanguage, DEFAULT_TEXTS, formatMonth, outagesInEachLanguage,
  percentageInEachLanguage,
} from '../services/clientUpdateEmail.js';
import { listUpdates, sendTestUpdate, sendUpdate } from '../services/clientUpdates.js';
import { getSenderSummary } from '../services/emailService.js';
import { getMonthReport } from '../services/uptime.js';
import { formatSurinameTime } from '../utils/emailFormat.js';
import { monthSchema, previewUpdateSchema, sendUpdateSchema, updateContentSchema } from '../utils/schemas.js';

// Mounted at /clients/:id/updates, behind the login check.
const router = express.Router({ mergeParams: true });

router.use(requireClient({ edit: true }));

async function requireMailServer(req, res, next) {
  if (!(await getSenderSummary()).configured) {
    return res.status(400).json({ error: 'Email is not set up yet. An admin can do this under Settings.' });
  }
  return next();
}

// GET /clients/:id/updates - what was sent before, and the texts to start with
router.get('/', async (req, res) => {
  res.json({ updates: await listUpdates(req.access.client.id), defaults: DEFAULT_TEXTS });
});

// GET /clients/:id/updates/ssl - until when the client's certificate is valid
router.get('/ssl', async (req, res) => {
  const certificate = await findFirstExpiringCertificate(req.access.monitors.map(({ monitor }) => monitor.url));
  res.json(certificate
    ? { host: certificate.host, expiry: dateInEachLanguage(certificate.expiresAt) }
    : { host: null, expiry: null });
});

// GET /clients/:id/updates/uptime?month=2026-11 - the uptime and outages in a month
router.get('/uptime', async (req, res) => {
  const month = monthSchema.safeParse(req.query.month);
  if (!month.success) {
    return res.status(400).json({ error: month.error.issues[0].message });
  }
  const report = await getMonthReport(req.access.monitors.map(({ monitor }) => monitor), month.data);
  return res.json(report
    ? { uptime: percentageInEachLanguage(report.uptime), outages: outagesInEachLanguage(report) }
    : { uptime: null, outages: null });
});

// POST /clients/:id/updates/preview
router.post('/preview', validateBody(previewUpdateSchema), (req, res) => {
  const { hasAttachments, ...update } = req.body;
  const { subject, html } = buildClientUpdateEmail(update, { hasAttachments });
  res.json({ subject, html });
});

const readEmail = (schema) => [sendUpdateLimit, requireMailServer, readUpdateForm, validateBody(schema)];

// POST /clients/:id/updates/test - to the logged-in user only
router.post('/test', readEmail(updateContentSchema), async (req, res) => {
  try {
    await sendTestUpdate(req.body, req.attachments, req.user.email);
  } catch (error) {
    return res.status(502).json({ error: `The email could not be sent: ${error.message}` });
  }
  return res.json({ message: `Test sent to ${req.user.email}` });
});

// POST /clients/:id/updates
router.post('/', readEmail(sendUpdateSchema), async (req, res) => {
  const { alreadySent, failed, refused } = await sendUpdate(req.body, req.attachments, {
    clientId: req.access.client.id,
    userId: req.user.userId,
  });
  if (alreadySent) {
    const month = formatMonth(alreadySent.month, 'en');
    return res.status(409).json({
      error: alreadySent.status === 'SENT'
        ? `This client already got the update for ${month}, on ${formatSurinameTime(alreadySent.sentAt)}.`
        : `The update for ${month} is being sent right now, or was stopped halfway and may have arrived.`,
    });
  }
  if (failed) {
    return res.status(502).json({ error: `The email could not be sent: ${failed}` });
  }
  return res.json({
    message: `Update sent to ${req.body.to}`,
    warning: refused.length > 0 ? `The mail server did not accept: ${refused.join(', ')}` : null,
  });
});

export default router;
