import assert from 'node:assert/strict';
import http from 'node:http';
import { afterEach, test } from 'node:test';
import { findEnvironmentProblems, getAllowedOrigins } from '../src/config/environment.js';
import { validateBody } from '../src/middleware/validate.js';
import { checkSite } from '../src/services/siteCheck.js';
import { isObviouslyPrivateHost, isPublicAddress, lookupPublic } from '../src/utils/publicAddress.js';
import { emailSettingsSchema, newMonitorSchema, newUserSchema } from '../src/utils/schemas.js';
import { decryptSecret, encryptSecret, secretsMatch } from '../src/utils/secrets.js';

const KEY = 'k'.repeat(32);
const noWait = async () => {};

afterEach(() => {
  delete process.env.ENCRYPTION_KEY;
  delete process.env.ALLOW_PRIVATE_ADDRESSES;
  delete process.env.NODE_ENV;
});
delete process.env.ENCRYPTION_KEY;
delete process.env.ALLOW_PRIVATE_ADDRESSES;

test('startup needs strong secrets, and a cron secret in production', () => {
  assert.equal(findEnvironmentProblems({ JWT_SECRET: KEY }).length, 0);
  assert.equal(findEnvironmentProblems({}).length, 1);
  assert.equal(findEnvironmentProblems({ JWT_SECRET: 'your_jwt_secret_key' }).length, 1);
  assert.equal(findEnvironmentProblems({ JWT_SECRET: KEY, ENCRYPTION_KEY: 'short' }).length, 1);
  assert.equal(findEnvironmentProblems({ JWT_SECRET: KEY, NODE_ENV: 'production' }).length, 1);
  assert.equal(findEnvironmentProblems({ JWT_SECRET: KEY, NODE_ENV: 'production', CRON_SECRET: 'x' }).length, 0);
});

test('allowed origins come from CORS_ORIGINS, else APP_URL', () => {
  assert.deepEqual(getAllowedOrigins({ CORS_ORIGINS: 'https://a.sr/, https://b.sr' }), ['https://a.sr', 'https://b.sr']);
  assert.deepEqual(getAllowedOrigins({ APP_URL: 'https://a.sr/' }), ['https://a.sr']);
});

test('secrets are compared whole', () => {
  assert.ok(secretsMatch('abc', 'abc'));
  for (const wrong of ['abd', 'ab', '', undefined]) assert.ok(!secretsMatch(wrong, 'abc'));
});

test('a password survives encryption, and needs the same key', () => {
  process.env.ENCRYPTION_KEY = KEY;
  const saved = encryptSecret('pässword');
  assert.notEqual(saved, encryptSecret('pässword'));
  assert.ok(!saved.includes('ssword'));
  assert.equal(decryptSecret(saved), 'pässword');
  assert.ok(encryptSecret('x'.repeat(128)).length <= 255);

  process.env.ENCRYPTION_KEY = 'other'.repeat(8);
  assert.throws(() => decryptSecret(saved), /ENCRYPTION_KEY/);
  delete process.env.ENCRYPTION_KEY;
  assert.throws(() => decryptSecret(saved), /ENCRYPTION_KEY/);
});

test('without a key, passwords stay readable', () => {
  assert.equal(decryptSecret(encryptSecret('plain')), 'plain');
});

test('tells public from private addresses', () => {
  for (const address of [
    '127.0.0.1', '10.1.2.3', '172.16.0.1', '172.31.255.255', '192.168.1.1', '169.254.169.254', '0.0.0.0',
    '100.64.0.1', '::1', '::', 'fe80::1', 'fd00::1', '::ffff:127.0.0.1', '::ffff:7f00:1',
  ]) assert.ok(!isPublicAddress(address), address);
  for (const address of ['185.214.133.247', '8.8.8.8', '172.32.0.1', '2606:4700::1111']) {
    assert.ok(isPublicAddress(address), address);
  }
  // The URL parser turns every other spelling of an address into the normal one.
  for (const url of ['http://2130706433/', 'http://0x7f.1/', 'http://[::1]/', 'http://localhost./', 'http://a.localhost/']) {
    assert.ok(isObviouslyPrivateHost(new URL(url).hostname), url);
  }
});

test('the development exception does not work in production', () => {
  process.env.ALLOW_PRIVATE_ADDRESSES = 'true';
  assert.ok(isPublicAddress('127.0.0.1'));
  process.env.NODE_ENV = 'production';
  assert.ok(!isPublicAddress('127.0.0.1'));
});

test('a public name that points to a private address is refused', () => {
  const answer = (...list) => (_host, _options, callback) => callback(null, list);
  const lookup = (list) => new Promise((resolve) => {
    lookupPublic('x.sr', { all: true }, (error, result) => resolve(error?.message ?? result), answer(...list));
  });
  const local = { address: '127.0.0.1', family: 4 };
  const open = { address: '8.8.8.8', family: 4 };
  return Promise.all([
    lookup([local]).then((result) => assert.match(result, /not public/)),
    lookup([local, open]).then((result) => assert.deepEqual(result, [open])),
  ]);
});

test('a check never reaches a local server', async (t) => {
  let hits = 0;
  const server = http.createServer((_req, res) => { hits += 1; res.end('secret'); });
  await new Promise((resolve) => { server.listen(0, '127.0.0.1', resolve); });
  t.after(() => server.close());
  const { port } = server.address();

  for (const host of ['127.0.0.1', 'localhost', '[::ffff:127.0.0.1]']) {
    const result = await checkSite(`http://${host}:${port}/`, { sleep: noWait });
    assert.equal(result.status, 'DOWN');
    assert.match(result.error, /not public/, host);
  }
  assert.equal(hits, 0);
});

test('a redirect to a blocked address is refused', async (t) => {
  const server = http.createServer((_req, res) => {
    res.writeHead(302, { Location: 'http://169.254.169.254/latest/meta-data' });
    res.end();
  });
  await new Promise((resolve) => { server.listen(0, '127.0.0.1', resolve); });
  t.after(() => server.close());

  // Let the first request through, then turn the block on before the redirect.
  process.env.ALLOW_PRIVATE_ADDRESSES = 'true';
  server.on('request', () => { delete process.env.ALLOW_PRIVATE_ADDRESSES; });
  const result = await checkSite(`http://127.0.0.1:${server.address().port}/`, {
    sleep: async () => { process.env.ALLOW_PRIVATE_ADDRESSES = 'true'; },
  });
  assert.equal(result.status, 'DOWN');
  assert.match(result.error, /not public/);
});

const monitor = (fields) => newMonitorSchema.safeParse({ url: 'example.com', clientId: 1, ...fields });

test('monitor input is cleaned and checked', () => {
  assert.equal(monitor().data.url, 'https://example.com/');
  assert.equal(monitor().data.intervalMinutes, 5);
  for (const url of ['', 'not a url', 'ftp://example.com', 'javascript:alert(1)', 'file:///etc/passwd', 'localhost:3000', '10.0.0.1', {}, undefined]) {
    assert.ok(!newMonitorSchema.safeParse({ url, clientId: 1 }).success, String(url));
  }
  for (const fields of [{ intervalMinutes: 0 }, { intervalMinutes: 1.5 }, { alertThreshold: 11 }, { clientId: undefined }, { name: 'x'.repeat(256) }]) {
    assert.ok(!monitor(fields).success, JSON.stringify(fields));
  }
});

test('user input is checked', () => {
  const user = { email: 'a@b.sr', password: 'long enough', name: 'A' };
  assert.equal(newUserSchema.parse(user).role, 'user');
  for (const bad of [{ email: { $ne: null } }, { password: 'short' }, { role: 'owner' }, { name: ' ' }]) {
    assert.ok(!newUserSchema.safeParse({ ...user, ...bad }).success, JSON.stringify(bad));
  }
});

test('fields that were not sent are left out, emptied ones become null', () => {
  const req = { body: { fromName: '', smtpHost: 'mail.sr', unknown: 1 } };
  let passed = false;
  validateBody(emailSettingsSchema)(req, null, () => { passed = true; });
  assert.ok(passed);
  assert.deepEqual(req.body, { fromName: null, smtpHost: 'mail.sr' });
});
