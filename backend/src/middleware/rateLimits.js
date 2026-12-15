import { ipKeyGenerator, rateLimit } from 'express-rate-limit';

const WINDOW_MS = 15 * 60 * 1000;
const visitorKey = (req) => (req.ip ? ipKeyGenerator(req.ip) : 'unknown');

const createLimiter = (options) => rateLimit({
  windowMs: WINDOW_MS,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: visitorKey,
  message: { error: 'Too many attempts. Please wait 15 minutes and try again.' },
  ...options,
});

// Only failures count. The first limit protects one account. It includes the
// visitor, so a stranger's guesses cannot lock the real user out. The second one
// stops a visitor who tries many accounts.
export const loginLimits = [
  createLimiter({
    limit: 10,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => `${visitorKey(req)}|${String(req.body?.email ?? '').trim().toLowerCase()}`,
  }),
  createLimiter({ limit: 50, skipSuccessfulRequests: true }),
];

export const publicLimit = createLimiter({ limit: 300 });
