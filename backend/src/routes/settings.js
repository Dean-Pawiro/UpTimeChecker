import express from 'express';
import { adminMiddleware } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { getOrCreateEmailSettings, sendTestEmail } from '../services/emailService.js';
import { emailSettingsSchema, testEmailSchema } from '../utils/schemas.js';
import { encryptSecret } from '../utils/secrets.js';

const router = express.Router();

function toSafeResponse(settings) {
  return {
    id: settings.id,
    smtpHost: settings.smtpHost,
    smtpPort: settings.smtpPort,
    smtpUser: settings.smtpUser,
    smtpPassword: settings.smtpPassword ? '********' : '',
    smtpFrom: settings.smtpFrom,
    fromName: settings.fromName,
    replyTo: settings.replyTo,
    smtpSecure: settings.smtpSecure,
    notificationsEnabled: settings.notificationsEnabled,
    hasPassword: Boolean(settings.smtpPassword),
  };
}

// GET /settings/email
router.get('/email', adminMiddleware, async (_req, res) => {
  const settings = await getOrCreateEmailSettings();
  res.json({ settings: toSafeResponse(settings) });
});

// PUT /settings/email - changes only the fields that are sent
router.put('/email', adminMiddleware, validateBody(emailSettingsSchema), async (req, res) => {
  const { smtpPassword, ...changes } = req.body;
  const settings = await getOrCreateEmailSettings();
  settings.set(changes);

  // The browser never gets the saved password, so an empty field means unchanged.
  if (smtpPassword) {
    settings.smtpPassword = encryptSecret(smtpPassword);
  }
  await settings.save();

  res.json({ message: 'Email settings updated', settings: toSafeResponse(settings) });
});

// POST /settings/email/test
router.post('/email/test', adminMiddleware, validateBody(testEmailSchema), async (req, res) => {
  try {
    const result = await sendTestEmail({ to: req.body.to || req.user.email });

    if (!result.sent) {
      return res.status(400).json({ error: result.reason || 'Failed to send test email' });
    }

    res.json({ message: `Test email sent to ${result.recipient}` });
  } catch (error) {
    // The admin needs the mail server's own message to fix the settings.
    res.status(502).json({ error: error.message });
  }
});

export default router;
