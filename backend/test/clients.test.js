import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clientChangesSchema, monitorChangesSchema, newClientSchema, newMonitorSchema } from '../src/utils/schemas.js';

const client = { name: 'Simon', email: 'simon@example.com' };
const problem = (schema, value) => schema.safeParse(value).error?.issues[0].message;

test('a client needs a name and a valid email', () => {
  assert.equal(newClientSchema.parse(client).language, 'nl');
  assert.match(problem(newClientSchema, { email: client.email }), /name is required/);
  assert.match(problem(newClientSchema, { ...client, email: 'nope' }), /valid email/);
  assert.match(problem(newClientSchema, { ...client, language: 'de' }), /Language/);
});

test('CC addresses are checked and tidied up', () => {
  const cc = (value) => newClientSchema.parse({ ...client, cc: value }).cc;
  assert.equal(cc('a@x.sr;b@x.sr , a@x.sr,'), 'a@x.sr, b@x.sr');
  assert.equal(cc(''), null);
  assert.equal(cc(' , '), null);
  assert.match(problem(newClientSchema, { ...client, cc: 'a@x.sr, oops' }), /"oops"/);
});

test('changing one field leaves the others alone', () => {
  assert.equal(clientChangesSchema.parse({ name: 'Piet' }).language, undefined);
});

test('a new monitor needs an existing or a new client, not both', () => {
  const url = 'example.com';
  assert.ok(newMonitorSchema.safeParse({ url, clientId: 1 }).success);
  assert.ok(newMonitorSchema.safeParse({ url, client }).success);
  for (const value of [{ url }, { url, clientId: null }, { url, clientId: 1, client }]) {
    assert.ok(!newMonitorSchema.safeParse(value).success, JSON.stringify(value));
  }
  assert.match(problem(newMonitorSchema, { url }), /Choose a client/);
  assert.match(problem(newMonitorSchema, { url, client: { name: 'x', email: 'bad' } }), /valid email/);
});

test('an existing monitor may have no client', () => {
  assert.ok(monitorChangesSchema.safeParse({ name: 'x' }).success);
  assert.equal(monitorChangesSchema.parse({ clientId: null }).clientId, null);
  assert.ok(!monitorChangesSchema.safeParse({ clientId: null, client }).success);
});
