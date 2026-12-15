import express from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { requireMonitorAccess } from '../middleware/monitorAccess.js';
import { validateBody } from '../middleware/validate.js';
import ContactInfo from '../models/ContactInfo.js';
import { contactSchema } from '../utils/schemas.js';

const router = express.Router();

router.use(authMiddleware);

// GET /contact-info/:monitorId
router.get('/:monitorId', requireMonitorAccess(), async (req, res) => {
  const contact = await ContactInfo.findOne({ where: { monitorId: req.access.monitor.id } });
  if (!contact) {
    return res.status(404).json({ error: 'Contact info not found' });
  }
  return res.json(contact);
});

// POST /contact-info/:monitorId - set or update
router.post(
  '/:monitorId',
  requireMonitorAccess('canEdit', 'You need admin access on this monitor to edit its contact'),
  validateBody(contactSchema),
  async (req, res) => {
    const { name, email } = req.body;

    const monitorId = req.access.monitor.id;
    const contact = await ContactInfo.findOne({ where: { monitorId } });
    if (contact) {
      return res.json(await contact.update({ name, email }));
    }
    return res.json(await ContactInfo.create({ monitorId, name, email }));
  },
);

export default router;
