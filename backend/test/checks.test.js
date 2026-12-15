import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildStatusChangeEmail } from '../src/services/emailService.js';
import { checkSite } from '../src/services/siteCheck.js';
import { formatDuration, formatSurinameTime } from '../src/utils/emailFormat.js';
import { isMonitorDue } from '../src/workers/monitorWorker.js';

function fakeSite(...replies) {
  const delays = [];
  let calls = 0;
  return {
    delays,
    calls: () => calls,
    options: {
      fetchImpl: async () => {
        const reply = replies[Math.min(calls, replies.length - 1)];
        calls += 1;
        if (reply instanceof Error) throw reply;
        return new Response('', { status: reply });
      },
      sleep: async (ms) => { delays.push(ms); },
    },
  };
}

test('a site that fails three times, 2s and 5s apart, is DOWN', async () => {
  const site = fakeSite(500);
  const result = await checkSite('https://x.example', site.options);
  assert.equal(result.status, 'DOWN');
  assert.match(result.error, /HTTP 500/);
  assert.deepEqual(site.delays, [2000, 5000]);
  assert.equal(site.calls(), 3);
});

test('a site that answers on a retry is UP', async () => {
  const site = fakeSite(503, 200);
  const result = await checkSite('https://x.example', site.options);
  assert.equal(result.status, 'UP');
  assert.equal(result.error, null);
  assert.deepEqual(site.delays, [2000]);
});

for (const status of [401, 403, 429]) {
  test(`HTTP ${status} means reachable, so UP with a note`, async () => {
    const site = fakeSite(status);
    const result = await checkSite('https://x.example', site.options);
    assert.equal(result.status, 'UP');
    assert.match(result.error, new RegExp(`HTTP ${status}`));
    assert.equal(site.calls(), 1);
  });
}

test('404 is still DOWN', async () => {
  assert.equal((await checkSite('https://x.example', fakeSite(404).options)).status, 'DOWN');
});

test('a network error names its cause', async () => {
  const error = new TypeError('fetch failed', { cause: { code: 'ENOTFOUND' } });
  const result = await checkSite('https://x.example', fakeSite(error).options);
  assert.equal(result.status, 'DOWN');
  assert.equal(result.error, 'fetch failed (ENOTFOUND)');
});

test('a 5-minute monitor is due on the fifth one-minute tick', () => {
  const monitor = { intervalMinutes: 5, lastCheckedAt: new Date(0) };
  assert.equal(isMonitorDue(monitor, 4 * 60000 + 5000), false);
  assert.equal(isMonitorDue(monitor, 5 * 60000 - 5000), true);
});

test('times are shown in Suriname time', () => {
  assert.equal(formatSurinameTime('2026-12-15T12:45:00Z'), '15 dec 2026, 09:45');
  assert.equal(formatSurinameTime('2026-09-01T03:05:00Z'), '1 sep 2026, 00:05');
});

test('durations are readable', () => {
  assert.equal(formatDuration(20000), 'less than a minute');
  assert.equal(formatDuration(((24 + 2) * 60 + 5) * 60000), '1d 2h 5m');
});

test('emails escape values and link to the monitor', (t) => {
  const previous = process.env.APP_URL;
  process.env.APP_URL = 'https://app.example/';
  t.after(() => {
    if (previous === undefined) delete process.env.APP_URL;
    else process.env.APP_URL = previous;
  });
  const email = buildStatusChangeEmail({
    monitorId: 7,
    monitorName: '<b>Shop</b>',
    monitorUrl: 'https://x.example/?a=1&b=2',
    currentStatus: 'DOWN',
    changedAt: '2026-12-15T12:45:00Z',
    error: '<script>bad</script>',
  });
  assert.doesNotMatch(email.html, /<b>Shop|<script>/);
  assert.match(email.html, /&lt;script&gt;/);
  assert.match(email.html, /href="https:\/\/app\.example\/\?monitor=7"/);
  assert.match(email.text, /15 dec 2026, 09:45/);
});

test('the UP email includes the outage duration', () => {
  const email = buildStatusChangeEmail({
    monitorId: 7,
    monitorName: 'Shop',
    monitorUrl: 'https://x.example',
    currentStatus: 'UP',
    changedAt: '2026-12-15T13:45:00Z',
    downAlertedAt: '2026-12-15T12:45:00Z',
  });
  assert.match(email.text, /from the DOWN alert: 1h/);
});
