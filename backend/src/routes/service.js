import express from 'express';
import { adminMiddleware } from '../middleware/auth.js';
import { publicLimit } from '../middleware/rateLimits.js';
import { secretsMatch } from '../utils/secrets.js';
import { runMonitoringCycle } from '../workers/monitorWorker.js';

const router = express.Router();

function hasCronSecret(req) {
  const cronSecret = process.env.CRON_SECRET;
  return Boolean(cronSecret) && secretsMatch(req.get('x-cron-secret'), cronSecret);
}

async function runChecks(req, res) {
  await runMonitoringCycle();
  res.json({ ok: true, message: 'Monitoring cycle triggered' });
}

// POST /service/run-checks - trigger a single monitoring cycle.
// The scheduler sends its secret in `x-cron-secret`; anyone else must be an admin.
router.post(
  '/run-checks',
  (req, res, next) => (hasCronSecret(req) ? runChecks(req, res) : next()),
  publicLimit,
  adminMiddleware,
  runChecks,
);

export default router;
