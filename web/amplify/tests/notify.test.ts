// Swap emails: who hears about which change, and that the email never repeats what the person did themself.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { demoUpdates, mailBody, updatesFor } from '../functions/courier-bridge/notify.ts';

const ask = { id: 'k.a1', giftTitle: 'Electric kettle', askerName: 'Raj Kumar', ownerName: 'Ana Rao', offerTitle: 'Brass lamp', status: 'sent' };

test('a new request tells the owner', () => {
  assert.deepEqual(updatesFor(null, ask).map((u) => [u.to, u.subject]), [['owner', 'Raj asked for your Electric kettle']]);
});

test('each answer tells the other person', () => {
  assert.deepEqual(updatesFor(ask, { ...ask, status: 'proposed' }).map((u) => u.to), ['asker']);
  assert.deepEqual(updatesFor({ ...ask, status: 'proposed' }, { ...ask, status: 'accepted' }).map((u) => u.to), ['owner']);
  assert.deepEqual(updatesFor(ask, { ...ask, status: 'given' }).map((u) => u.to), ['asker']);
  assert.deepEqual(updatesFor({ ...ask, status: 'accepted' }, { ...ask, status: 'cancelled' }).map((u) => u.to), ['owner', 'asker']);
  assert.deepEqual(updatesFor(ask, { ...ask, status: 'seen' }), [], 'being seen is not worth an email');
});

test('a problem report tells the parcel\'s sender, once', () => {
  const before = { ...ask, status: 'accepted' };
  const after = { ...before, askerGot: 'problem', askerIssue: 'Wrong colour' };
  const [u] = updatesFor(before, after);
  assert.equal(u.to, 'owner');
  assert.match(u.line, /Wrong colour/);
  assert.deepEqual(updatesFor(after, after), []);
});

test('the email escapes what people typed', () => {
  assert.ok(!mailBody({ subject: '<b>x</b>', line: '"><script>' }).html.includes('<script>'));
});

test('the demo set has one of each email, all different', () => {
  const subjects = demoUpdates().map((u) => u.subject);
  assert.equal(subjects.length, 10);
  assert.equal(new Set(subjects).size, 10);
});
