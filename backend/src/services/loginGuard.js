import { createHash } from 'node:crypto';
import { Op } from 'sequelize';
import LoginFailure from '../models/LoginFailure.js';

const HOUR_MS = 60 * 60 * 1000;
const WINDOW_MS = 24 * HOUR_MS;
export const BLOCK_MS = 12 * HOUR_MS;
export const MAX_FAILURES = 4;

// How long a visitor still has to wait, given their failures of the last 24 hours.
export function getBlockMs(failures, now = Date.now()) {
  if (failures.length < MAX_FAILURES) return 0;
  const latest = Math.max(...failures.map((failure) => new Date(failure.createdAt).getTime()));
  return Math.max(0, latest + BLOCK_MS - now);
}

// The visitor is part of the key, so a stranger who guesses wrong only blocks
// themselves and not the owner of the account.
export function attemptKeyFor(visitor, account) {
  return createHash('sha256').update(`${visitor}|${account}`).digest('hex');
}

/**
 * Call before checking the password. The attempt is saved as a failure right
 * away, so that many guesses at the same moment cannot slip past the limit.
 * Returns { blockMs } when blocked, and otherwise { attemptsLeft } in case this
 * password is wrong. After a correct one, call clearFailures.
 */
export async function startAttempt(attemptKey) {
  await LoginFailure.destroy({ where: { createdAt: { [Op.lt]: new Date(Date.now() - WINDOW_MS) } } });
  const attempt = await LoginFailure.create({ attemptKey });
  const earlier = await LoginFailure.findAll({ where: { attemptKey, id: { [Op.lt]: attempt.id } } });

  const blockMs = getBlockMs(earlier);
  if (blockMs > 0) {
    // Trying again during a block does not make it longer.
    await attempt.destroy();
    return { blockMs };
  }
  if (earlier.length >= MAX_FAILURES) {
    // The block is over: start counting again.
    await LoginFailure.destroy({ where: { id: earlier.map((failure) => failure.id) } });
    return { attemptsLeft: MAX_FAILURES - 1 };
  }
  return { attemptsLeft: MAX_FAILURES - 1 - earlier.length };
}

export const clearFailures = (attemptKey) => LoginFailure.destroy({ where: { attemptKey } });
