import express from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { runMonitoringCycle } from '../workers/monitorWorker.js';

const router = express.Router();

// Lets the scheduler in with the `x-cron-secret` header, and otherwise asks for
// a login. Without a configured CRON_SECRET anyone may trigger a cycle.
function allowCron(req, res, next) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || req.get('x-cron-secret') === cronSecret) return next();
  return authMiddleware(req, res, next);
}

// POST /service/run-checks - trigger a single monitoring cycle
router.post('/run-checks', allowCron, async (req, res) => {
  await runMonitoringCycle();
  res.json({ ok: true, message: 'Monitoring cycle triggered' });
});

export default router;
