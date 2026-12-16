import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildClientUpdateEmail, DEFAULT_TEXTS, formatMonth, outagesInEachLanguage } from '../src/services/clientUpdateEmail.js';
import { findOutages } from '../src/services/uptime.js';
import { toAttachment } from '../src/utils/attachments.js';
import { sendUpdateSchema, previewUpdateSchema } from '../src/utils/schemas.js';

const update = {
  greetingName: 'Simon',
  language: 'nl',
  month: '2026-11',
  visitors: '1.234',
  sslExpiry: '3 mei 2027',
  hours: 1,
  securityOk: true,
  backupOk: true,
  updatesOk: true,
  ...DEFAULT_TEXTS.nl,
};
const build = (changes = {}, hasAttachments = true) => buildClientUpdateEmail({ ...update, ...changes }, { hasAttachments });
const attach = (originalname, content) => toAttachment({ originalname, buffer: Buffer.from(content) });

test('the subject and month follow the language', () => {
  assert.equal(build().subject, 'Uw maandelijkse website update - november 2026');
  assert.equal(build({ language: 'en' }).subject, 'Your monthly website update - November 2026');
  assert.equal(formatMonth('2027-01', 'nl'), 'januari 2027');
});

test('every value is escaped in the HTML', () => {
  const fields = ['greetingName', 'visitors', 'sslExpiry', 'changes', 'recommendation', 'securityNote', 'backupNote', 'updatesNote', 'uptime', 'outages'];
  for (const field of fields) {
    const { html, text } = build({ uptime: '100%', [field]: '<img src=x>&"' });
    assert.ok(!html.includes('<img'), field);
    assert.ok(html.includes('&lt;img src=x&gt;&amp;&quot;'), field);
    assert.ok(text.includes('<img src=x>&"'), field);
  }
});

test('the email only mentions an attachment when there is one', () => {
  assert.match(build({}, true).html, /In de bijlage/);
  assert.doesNotMatch(build({}, false).html, /In de bijlage/);
  assert.doesNotMatch(build({}, false).text, /In de bijlage/);
});

test('a row that needs attention also changes the headline', () => {
  assert.match(build().html, /Alles werkt goed/);
  const { html, text } = build({ backupOk: false, backupNote: 'Mislukt' });
  assert.doesNotMatch(html, /Alles werkt goed/);
  assert.match(text, /Back-up: Aandacht nodig - Mislukt/);
});

test('outages next to the uptime', () => {
  const minutes = (value) => value * 60000;
  const text = (outageCount, duration) => outagesInEachLanguage({ outageCount, downtimeMs: minutes(duration) });
  assert.deepEqual(text(0, 0), { nl: 'geen storingen', en: 'no outages' });
  assert.deepEqual(text(1, 60), { nl: '1 storing van 1 uur', en: '1 outage of 1 hour' });
  assert.deepEqual(text(2, 125), { nl: '2 storingen, samen 2 uur en 5 minuten', en: '2 outages, 2 hours and 5 minutes in total' });
  assert.equal(text(3, 1501).en, '3 outages, 1 day and 1 hour in total');
  assert.match(build({ uptime: '99,9%', outages: 'geen storingen' }).text, /99,9% online deze maand \(geen storingen\)/);
});

test('an outage needs as many failures in a row as an alert', () => {
  const monitor = { alertThreshold: 2, intervalMinutes: 5 };
  // One letter per check: U is up, D is down.
  const outages = (pattern, stepMinutes = 5) => findOutages([...pattern].map((letter, i) => ({
    status: letter === 'U' ? 'UP' : 'DOWN',
    checkedAt: new Date(i * stepMinutes * 60000),
  })), monitor).map((ms) => ms / 60000);
  assert.deepEqual(outages('UUDUU'), []);
  assert.deepEqual(outages('UDDUDUDDDU'), [10, 15]);
  assert.deepEqual(outages('DDU'), [10]);
  assert.deepEqual(outages('UDD'), [10], 'still down at the end');
  assert.deepEqual(outages('DDU', 600), [120], 'long gaps between checks are not all downtime');
  assert.deepEqual(outages(''), []);
});

test('uptime and time spent', () => {
  assert.doesNotMatch(build().html, /Bereikbaarheid/);
  assert.match(build({ uptime: '99,9%' }).text, /Bereikbaarheid: OK - 99,9% online deze maand/);
  assert.match(build({ hours: 1.5 }).text, /Bestede tijd: 1,5 uur/);
  assert.match(build({ hours: 2, language: 'en' }).text, /Time spent: 2 hours/);
});

test('an update needs visitors and valid addresses', () => {
  const problem = (changes) => sendUpdateSchema.safeParse({ ...update, to: 'a@x.sr', cc: '', ...changes }).error?.issues[0].message;
  assert.equal(problem({}), undefined);
  assert.match(problem({ visitors: ' ' }), /Visitors is required/);
  assert.match(problem({ to: 'a@x.sr, b@x.sr' }), /valid email/);
  assert.match(problem({ to: 'a@x.sr\r\nBcc: b@x.sr' }), /valid email/);
  assert.match(problem({ cc: 'b@x.sr, nope' }), /"nope"/);
  assert.match(problem({ month: '2026-13' }), /month/);
  assert.equal(previewUpdateSchema.parse({ ...update, visitors: '', hasAttachments: false }).visitors, '...');
});

test('attachments are checked by content as well as name', () => {
  const zip = (part) => `PK\x03\x04....${part}....`;
  for (const [name, content] of [
    ['Statistiek é.PDF', '%PDF-1.7 x'],
    ['a.xlsx', zip('xl/workbook.xml')],
    ['a.docx', zip('word/document.xml')],
    ['a.csv', 'datum;bezoekers\r\n1 nov;12\r\n'],
    ['a.jpg', [0xff, 0xd8, 0xff, 0xe0]],
  ]) {
    assert.equal(attach(name, content).error, undefined, name);
  }
  assert.equal(attach('Statistiek é.PDF', '%PDF-1.7 x').filename, 'Statistiek é.pdf');
  for (const [name, content] of [
    ['a.exe', 'MZ'],
    ['a', '%PDF-'],
    ['a.pdf', 'MZ\x90'],
    ['a.pdf', ''],
    ['a.png', '%PDF-1.7'],
    ['a.docx', zip('xl/workbook.xml')],
    ['a.xlsx', zip('xl/workbook.xml xl/vbaProject.bin')],
    ['a.csv', 'MZ\x00\x01'],
  ]) {
    assert.ok(attach(name, content).error, `${name} ${content}`);
  }
  assert.doesNotMatch(attach('../a\r\nb".pdf', '%PDF-1').filename, /[/\r\n"]/);
});
