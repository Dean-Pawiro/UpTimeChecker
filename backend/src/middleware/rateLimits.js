import { ipKeyGenerator, rateLimit } from 'express-rate-limit';

const WINDOW_MS = 15 * 60 * 1000;
export const visitorKey = (req) => (req.ip ? ipKeyGenerator(req.ip) : 'unknown');

const createLimiter = (options) => rateLimit({
  windowMs: WINDOW_MS,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: visitorKey,
  message: { error: 'Too many attempts. Please wait 15 minutes and try again.' },
  ...options,
});

// Stops a visitor who tries many accounts. Only failures count. Guessing the
// password of one account is limited by services/loginGuard.js.
export const loginLimit = createLimiter({ limit: 50, skipSuccessfulRequests: true });

export const publicLimit = createLimiter({ limit: 300 });
