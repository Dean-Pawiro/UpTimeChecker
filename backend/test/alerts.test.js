import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyCheckResult, MAX_SEND_ATTEMPTS, processAlerts } from '../src/services/alertService.js';

const START = new Date('2026-12-15T12:00:00Z').getTime();
const FIVE_MINUTES = 5 * 60 * 1000;

// Runs checks through the real alert logic, with the database and mail server faked.
function setup({ status = 'UP', threshold = 2, recipients = [{ id: 1, email: 'a@example.com' }] } = {}) {
  const monitor = {
    id: 7,
    name: 'Shop',
    url: 'https://shop.example/',
    currentStatus: status,
    currentStatusSinceAt: status === 'UNKNOWN' ? null : new Date(START - FIVE_MINUTES),
    consecutiveFailures: 0,
    alertThreshold: threshold,
    alertedStatus: null,
    alertIncidentAt: null,
    downAlertedAt: null,
  };
  const sim = { monitor, recipients, sent: [], log: [], mail: () => ({ sent: true }) };
  let now = new Date(START);

  const deps = {
    findRecipients: async () => sim.recipients,
    findAttempts: async (monitorId, incidentAt) => sim.log.filter((attempt) => (
      attempt.monitorId === monitorId && attempt.incidentAt.getTime() === incidentAt.getTime()
    )),
    recordAttempt: async (attempt) => { sim.log.push(attempt); },
    sendEmail: async (email) => {
      const outcome = await sim.mail(email);
      if (outcome.sent) sim.sent.push(`${email.currentStatus}:${email.to}`);
      return outcome;
    },
    now: () => now,
  };

  sim.check = async (...results) => {
    for (const result of results) {
      applyCheckResult(monitor, { status: result, checkedAt: now });
      await processAlerts(monitor, { error: result === 'DOWN' ? 'HTTP 500' : null }, deps);
      now = new Date(now.getTime() + FIVE_MINUTES);
    }
  };
  return sim;
}

test('UP to DOWN to DOWN sends one DOWN email, on the second failure', async () => {
  const sim = setup();
  await sim.check('DOWN');
  assert.deepEqual(sim.sent, []);
  await sim.check('DOWN');
  assert.deepEqual(sim.sent, ['DOWN:a@example.com']);
  await sim.check('DOWN', 'DOWN', 'DOWN');
  assert.deepEqual(sim.sent, ['DOWN:a@example.com']);
});

test('recovery after a DOWN email sends one UP email', async () => {
  const sim = setup();
  await sim.check('DOWN', 'DOWN', 'UP', 'UP', 'UP');
  assert.deepEqual(sim.sent, ['DOWN:a@example.com', 'UP:a@example.com']);
  assert.equal(sim.monitor.alertedStatus, 'UP');
});

test('a flapping site sends nothing', async () => {
  const sim = setup();
  await sim.check('DOWN', 'UP', 'DOWN', 'UP', 'DOWN', 'UP');
  assert.deepEqual(sim.sent, []);
});

test('a new monitor that is down alerts', async () => {
  const sim = setup({ status: 'UNKNOWN' });
  await sim.check('DOWN', 'DOWN');
  assert.deepEqual(sim.sent, ['DOWN:a@example.com']);
  assert.equal(sim.monitor.lastStatusChangeFrom, 'UNKNOWN');
});

test('a new monitor that is up stays quiet', async () => {
  const sim = setup({ status: 'UNKNOWN' });
  await sim.check('UP', 'UP');
  assert.deepEqual(sim.sent, []);
  assert.equal(sim.monitor.lastStatusChangeAt, undefined);
});

test('the threshold is per monitor', async () => {
  const eager = setup({ threshold: 1 });
  await eager.check('DOWN');
  assert.equal(eager.sent.length, 1);

  const patient = setup({ threshold: 4 });
  await patient.check('DOWN', 'DOWN', 'DOWN');
  assert.equal(patient.sent.length, 0);
  await patient.check('DOWN');
  assert.equal(patient.sent.length, 1);
});

test('status changes are recorded even when no email goes out', async () => {
  const sim = setup();
  await sim.check('DOWN');
  assert.equal(sim.monitor.lastStatusChangeFrom, 'UP');
  assert.equal(sim.monitor.lastStatusChangeTo, 'DOWN');
  assert.equal(sim.monitor.lastStatusChangeAt.getTime(), START);
});

test('a failed DOWN email is logged and retried on the next check', async () => {
  const sim = setup();
  sim.mail = () => { throw new Error('connection refused'); };
  await sim.check('DOWN', 'DOWN');
  assert.equal(sim.monitor.alertedStatus, null);
  assert.equal(sim.log[0].result, 'failed');
  assert.match(sim.monitor.lastAlertError, /connection refused/);

  sim.mail = () => ({ sent: true });
  await sim.check('DOWN');
  assert.deepEqual(sim.sent, ['DOWN:a@example.com']);
  assert.equal(sim.monitor.lastAlertError, null);
});

test('no UP email when the DOWN email never got through', async () => {
  const sim = setup();
  sim.mail = () => { throw new Error('connection refused'); };
  await sim.check('DOWN', 'DOWN');
  sim.mail = () => ({ sent: true });
  await sim.check('UP');
  assert.deepEqual(sim.sent, []);
});

test('a failed UP email is retried', async () => {
  const sim = setup();
  await sim.check('DOWN', 'DOWN');
  sim.mail = () => { throw new Error('timeout'); };
  await sim.check('UP');
  assert.equal(sim.monitor.alertedStatus, 'DOWN');
  sim.mail = () => ({ sent: true });
  await sim.check('UP', 'UP');
  assert.deepEqual(sim.sent, ['DOWN:a@example.com', 'UP:a@example.com']);
});

test('one bad address does not stop or repeat the others', async () => {
  const sim = setup({ recipients: [{ id: 1, email: 'bad@example.com' }, { id: 2, email: 'b@example.com' }] });
  sim.mail = ({ to }) => {
    if (to === 'bad@example.com') throw new Error('mailbox unknown');
    return { sent: true };
  };
  await sim.check('DOWN', 'DOWN', 'DOWN', 'UP');
  assert.deepEqual(sim.sent, ['DOWN:b@example.com', 'UP:b@example.com']);
});

test('a bad address is given up on eventually', async () => {
  const sim = setup();
  sim.mail = () => { throw new Error('mailbox unknown'); };
  await sim.check(...Array(MAX_SEND_ATTEMPTS + 10).fill('DOWN'));
  assert.equal(sim.log.length, MAX_SEND_ATTEMPTS);
});

test('switched-off notifications are logged once and catch up when switched on', async () => {
  const sim = setup();
  sim.mail = () => ({ sent: false, skipped: true, reason: 'notifications-disabled' });
  await sim.check('DOWN', 'DOWN', 'DOWN', 'DOWN');
  assert.equal(sim.log.length, 1);
  assert.equal(sim.log[0].result, 'skipped');
  sim.mail = () => ({ sent: true });
  await sim.check('DOWN');
  assert.deepEqual(sim.sent, ['DOWN:a@example.com']);
});

test('a second outage alerts again', async () => {
  const sim = setup();
  await sim.check('DOWN', 'DOWN', 'UP', 'DOWN', 'DOWN', 'UP');
  assert.deepEqual(sim.sent, [
    'DOWN:a@example.com', 'UP:a@example.com', 'DOWN:a@example.com', 'UP:a@example.com',
  ]);
});

test('a new outage alerts people who already heard the last one ended', async () => {
  const sim = setup({ recipients: [{ id: 1, email: 'a@example.com' }, { id: 2, email: 'b@example.com' }] });
  await sim.check('DOWN', 'DOWN');
  sim.mail = ({ to }) => {
    if (to === 'b@example.com') throw new Error('timeout');
    return { sent: true };
  };
  await sim.check('UP');
  sim.mail = () => ({ sent: true });
  sim.sent.length = 0;
  await sim.check('DOWN', 'DOWN');
  assert.deepEqual(sim.sent, ['DOWN:a@example.com', 'DOWN:b@example.com']);
});
