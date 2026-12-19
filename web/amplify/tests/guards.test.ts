// The checks that keep strangers out: the courier's signature, signed pickup IDs, and the photo lookup's guards.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makePickupId, readPickupId, sign, verify } from '../functions/courier-shared.ts';
import { kindOfImage, throttle } from '../functions/gift-scout/handler.ts';

const secret = 'test-secret-not-real';

test('a courier report verifies only with the right signature', () => {
  const body = JSON.stringify({ ref: 'a1', side: 'owner', status: 'delivered', at: new Date().toISOString() });
  assert.ok(verify(secret, body, sign(secret, body)));
  assert.ok(!verify(secret, body.replace('delivered', 'refused'), sign(secret, body)), 'a changed report fails');
  assert.ok(!verify('another-secret', body, sign(secret, body)), 'a signature made with another secret fails');
  assert.ok(!verify(secret, body, undefined), 'an unsigned report fails');
  assert.ok(!verify(secret, body, 'abcd'), 'a short signature fails');
});

test('a pickup ID can be read back, and a forged one cannot', () => {
  const id = makePickupId(secret, { ref: 'ask-1', sides: ['owner', 'asker'], callback: 'https://example.test/hook', n: 'x' });
  assert.deepEqual(readPickupId(secret, id)?.sides, ['owner', 'asker']);
  const [body, sig] = id.split('.');
  const forged = Buffer.from(JSON.stringify({ ref: 'ask-2', sides: ['owner'], callback: 'https://evil.test', n: 'x' })).toString('base64url');
  assert.equal(readPickupId(secret, `${forged}.${sig}`), null);
  assert.equal(readPickupId('another-secret', `${body}.${sig}`), null);
});

test('only real JPEG and PNG bytes count as a photo', () => {
  assert.equal(kindOfImage(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), 'jpeg');
  assert.equal(kindOfImage(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a])), 'png');
  assert.equal(kindOfImage(Buffer.from('<svg onload="x">')), null);
  assert.equal(kindOfImage(Buffer.from('GIF89a')), null);
});

test('one person gets 6 photo lookups a minute, then is told to wait', () => {
  const who = `tester-${Math.random()}`;
  for (let i = 0; i < 6; i++) throttle(who);
  assert.throws(() => throttle(who), /Too many photos/);
  throttle(`someone-else-${Math.random()}`); // other people are not affected
});
