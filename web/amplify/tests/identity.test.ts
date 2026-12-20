// Who is who on a request. Amplify stores owners as "<sub>::<username>" or the username alone, and a Google
// login's username ("google_…") is not its sub: the swap server must still recognise the gift's owner.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isMe, sideOf } from '../functions/courier-bridge/shape.ts';

test('a Google owner stored as its username is recognised', () => {
  const a = { giftOwner: 'google_1179', asker: 'b113' };
  assert.equal(sideOf(a, 'google_1179'), 'owner');
  assert.equal(sideOf(a, 'b113'), 'asker');
  assert.equal(sideOf(a, 'someone-else'), null);
});

test('"<sub>::<username>" values match either part, never a third person', () => {
  assert.ok(isMe('4193::google_1179', 'google_1179'));
  assert.ok(isMe('4193::google_1179', '4193'));
  assert.ok(!isMe('4193::google_1179', 'google_11'));
  assert.ok(!isMe(null, 'x') && !isMe('x', null));
});
