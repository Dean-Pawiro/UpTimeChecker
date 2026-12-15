import assert from 'node:assert/strict';
import { test } from 'node:test';
import { attemptKeyFor, getBlockMs } from '../src/services/loginGuard.js';

const HOUR = 60 * 60 * 1000;
const now = Date.parse('2026-12-15T12:00:00Z');
const failedHoursAgo = (...hours) => hours.map((h) => ({ createdAt: new Date(now - h * HOUR) }));

test('three failures do not block', () => {
  assert.equal(getBlockMs(failedHoursAgo(3, 2, 1), now), 0);
});

test('the fourth failure blocks for 12 hours from that moment', () => {
  assert.equal(getBlockMs(failedHoursAgo(23, 10, 5, 0), now), 12 * HOUR);
  assert.equal(getBlockMs(failedHoursAgo(20, 13, 12, 11), now), HOUR);
  assert.equal(getBlockMs(failedHoursAgo(15, 14, 13, 12), now), 0);
});

test('another visitor or account is counted apart', () => {
  const key = attemptKeyFor('1.2.3.4', 'user:1');
  assert.notEqual(key, attemptKeyFor('1.2.3.5', 'user:1'));
  assert.notEqual(key, attemptKeyFor('1.2.3.4', 'user:2'));
});
