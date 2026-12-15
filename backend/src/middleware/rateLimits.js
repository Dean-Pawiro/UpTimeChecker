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

// Enough for a test and the real email to every client. Counted per user.
export const sendUpdateLimit = createLimiter({
  limit: 100,
  keyGenerator: (req) => `user-${req.user.userId}`,
  message: { error: 'You sent a lot of emails. Please wait 15 minutes and try again.' },
});

export const publicLimit = createLimiter({ limit: 300 });
