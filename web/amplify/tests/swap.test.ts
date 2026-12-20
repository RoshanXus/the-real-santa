// The swap server's rules (swap.ts), run against an in-memory stand-in for DynamoDB: who may make each move, that
// the app can't fake a payment or a finished swap, and that a gift can be promised to only one request at a time.
import { mock, test } from 'node:test';
import assert from 'node:assert/strict';
import type { GiftWrite } from '../functions/courier-bridge/shape.ts';

const shape = await import('../functions/courier-bridge/shape.ts');
const asks = new Map<string, any>();
const gifts = new Map<string, any>();
const profiles = new Map<string, any>();

// DynamoDB's conditional write, for the few conditions the server uses.
const holds = (g: any, c: any): boolean => {
  if (c.or) return c.or.some((x: any) => holds(g, x));
  return Object.entries(c).every(([k, v]: [string, any]) => ('attributeExists' in v ? (g[k] !== undefined) === v.attributeExists : g[k] === v.eq));
};
const write: GiftWrite = async (input, condition) => {
  const g = gifts.get(input.id as string);
  if (!g || !holds(g, condition)) return false;
  Object.assign(g, input);
  return true;
};
const client = {
  models: {
    Gift: { get: async ({ id }: any) => ({ data: gifts.get(id) ?? null }) },
    Ask: {
      get: async ({ id }: any) => ({ data: asks.has(id) ? { ...asks.get(id) } : null }),
      create: async (x: any) => { asks.set(x.id, { ...x }); return { data: x }; },
      delete: async ({ id }: any) => { asks.delete(id); return { data: null }; },
    },
  },
};
const change = async (id: string, fn: (a: any) => any) => {
  const a = asks.get(id);
  if (!a) throw new Error('No such request.');
  const fields = await fn({ ...a });
  if (fields) Object.assign(a, fields);
  return { ...a };
};
mock.module('../functions/courier-bridge/store.ts', {
  namedExports: {
    ...shape, client, change,
    profileOf: async (sub: string) => profiles.get(sub) ?? null,
    getAsk: async (id: string) => asks.get(id) ?? null,
    heldElsewhere: async (giftId: string, askId: string | null) => [...asks.values()].some((a) => a.id !== askId && shape.holdsGift(a, giftId)),
    takeGifts: (ids: string[], askId: string) => shape.takeWith(write, ids, askId),
    releaseGifts: (ids: string[], askId: string) => shape.releaseWith(write, ids, askId),
  },
});
mock.module('../functions/courier-bridge/proof-check.ts', { namedExports: { checkProof: async () => null, proofExists: async () => true } });
const { askFor, updateSwap } = await import('../functions/courier-bridge/swap.ts');

// Ana (o1) lists a kettle; Raj (a1) lists a lamp and a mug; Bea (b1) lists a scarf.
function reset() {
  asks.clear();
  gifts.clear();
  profiles.clear();
  const gift = (id: string, owner: string, title: string) => gifts.set(id, { id, owner, title, ownerName: owner.split('::')[1], kind: 'physical' });
  gift('kettle', 'o1::ana', 'Electric kettle');
  gift('lamp', 'a1::raj', 'Brass lamp');
  gift('mug', 'a1::raj', 'Coffee mug');
  gift('scarf', 'b1::bea', 'Wool scarf');
  for (const [sub, name] of [['o1', 'ana'], ['a1', 'raj'], ['b1', 'bea']]) profiles.set(sub, { owner: `${sub}::${name}`, name, city: 'Pune' });
}
const reject = (p: Promise<unknown>, message: RegExp) => assert.rejects(p, message);

test('asking: never your own gift, never a promised one, one request per person per gift', async () => {
  reset();
  await reject(askFor('kettle', null, 'o1'), /your own gift/);
  const id = (await askFor('kettle', 'Hi!', 'a1'))!;
  assert.equal(id, 'kettle.a1');
  assert.equal(await askFor('kettle', 'Hi again', 'a1'), id, 'a double tap returns the same request');
  assert.equal(asks.get(id).askerName, 'raj', 'who is asking comes from the server, not the app');
  gifts.get('scarf').taken = true;
  await reject(askFor('scarf', null, 'a1'), /no longer available/);
});

test('only the right person can make each move', async () => {
  reset();
  const id = (await askFor('kettle', null, 'a1'))!;
  await reject(updateSwap(id, JSON.stringify({ status: 'seen' }), 'b1'), /not yours/);
  await reject(updateSwap(id, JSON.stringify({ status: 'seen' }), 'a1'), /can't change/);
  await reject(updateSwap(id, JSON.stringify({ status: 'accepted' }), 'o1'), /can't change/);
  await reject(updateSwap(id, JSON.stringify({ status: 'done' }), 'o1'), /Nothing to change/);
  assert.equal((await updateSwap(id, JSON.stringify({ status: 'seen' }), 'o1')).status, 'seen');
  await reject(updateSwap(id, JSON.stringify({ status: 'declined', note: 'edited' }), 'o1'), /Not allowed: note/);
});

test('a swap can only be for one of the asker\'s own gifts, named by the server', async () => {
  reset();
  const id = (await askFor('kettle', null, 'a1'))!;
  await reject(updateSwap(id, JSON.stringify({ status: 'proposed', offerId: 'scarf', offerTitle: 'Scarf' }), 'o1'), /isn't one of their gifts/);
  const a = await updateSwap(id, JSON.stringify({ status: 'proposed', offerId: 'lamp', offerTitle: 'Gold bar' }), 'o1');
  assert.equal(a.offerTitle, 'Brass lamp');
});

test('agreeing takes both gifts off the market; a second request cannot take them; cancelling puts them back', async () => {
  reset();
  const id = (await askFor('kettle', null, 'a1'))!;
  await updateSwap(id, JSON.stringify({ status: 'proposed', offerId: 'lamp' }), 'o1');
  await updateSwap(id, JSON.stringify({ status: 'accepted' }), 'a1');
  assert.deepEqual([gifts.get('kettle').takenFor, gifts.get('lamp').takenFor], [id, id]);
  // Bea's request had Raj's lamp offered too: accepting it now must fail, and leave her scarf on the market.
  asks.set('scarf.a1', { id: 'scarf.a1', giftId: 'scarf', giftOwner: 'b1::bea', asker: 'a1::raj', offerId: 'lamp', status: 'proposed', giftKind: 'physical', offerKind: 'physical' });
  await reject(updateSwap('scarf.a1', JSON.stringify({ status: 'accepted' }), 'a1'), /just promised to someone else/);
  assert.ok(!gifts.get('scarf').taken, 'the gift taken before the clash was put back');
  assert.equal(asks.get('scarf.a1').status, 'proposed');
  // Accepting twice (a double tap) keeps the gifts with this swap.
  await reject(updateSwap(id, JSON.stringify({ status: 'accepted' }), 'a1'), /can't change/);
  assert.equal(gifts.get('kettle').takenFor, id);
  // Even if Raj resets his lamp's "taken" flag from the browser (he owns the listing), the requests table still holds it.
  Object.assign(gifts.get('lamp'), { taken: false, takenFor: null });
  await reject(updateSwap('scarf.a1', JSON.stringify({ status: 'accepted' }), 'a1'), /just promised to someone else/);
  Object.assign(gifts.get('lamp'), { taken: true, takenFor: id });
  await updateSwap(id, JSON.stringify({ status: 'cancelled' }), 'o1');
  assert.deepEqual([gifts.get('kettle').taken, gifts.get('lamp').taken], [false, false]);
});

test('deposits are fixed when the swap is agreed: editing a listing later changes nothing', async () => {
  reset();
  Object.assign(gifts.get('kettle'), { valueLo: 1500, valueHi: 1500 });
  Object.assign(gifts.get('lamp'), { valueLo: 800, valueHi: 1200 });
  const id = (await askFor('kettle', null, 'a1'))!;
  await updateSwap(id, JSON.stringify({ status: 'proposed', offerId: 'lamp' }), 'o1');
  const a = await updateSwap(id, JSON.stringify({ status: 'accepted' }), 'a1');
  assert.deepEqual([a.giftValue, a.offerValue], [1500, 1000]);
});

test('the app cannot mark a deposit paid or skip the handover', async () => {
  reset();
  const id = (await askFor('kettle', null, 'a1'))!;
  await reject(updateSwap(id, JSON.stringify({ ownerDeposit: JSON.stringify({ paidAt: 'now' }) }), 'o1'), /not in a handover/);
  await updateSwap(id, JSON.stringify({ status: 'given' }), 'o1');
  assert.equal(gifts.get('kettle').takenFor, id, 'a giveaway takes the gift too');
  await reject(updateSwap(id, JSON.stringify({ ownerDeposit: JSON.stringify({ paidAt: 'now' }) }), 'o1'), /Pay the deposit with the Pay button/);
  await reject(updateSwap(id, JSON.stringify({ askerGot: 'ok' }), 'a1'), /once it has been delivered/);
  await reject(updateSwap(id, JSON.stringify({ ownerProof: 'gifts/someone/else.jpg' }), 'o1'), /Not allowed|photo of the item/);
});
