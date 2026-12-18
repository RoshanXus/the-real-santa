import test from 'node:test';
import assert from 'node:assert/strict';
import { communityActivity, findSwaps, wants } from './match.js';

const users = [
  { id: 'me', wants: ['headphones', 'lamp'] },
  { id: 'rohan', wants: ['kitchen'] },
  { id: 'kabir', wants: ['kitchen'] },
  { id: 'meera', wants: ['scarf'] },
  { id: 'priya', wants: [] },
];
const item = (id, ownerId, title, category, extra = {}) => ({ id, ownerId, title, category, ...extra });

test('finds direct swaps only, ignoring price', () => {
  const items = [
    item('cooker', 'me', 'Pressure cooker', 'kitchen'),
    item('phones', 'rohan', 'Headphones', 'electronics'),
    item('scarf', 'kabir', 'Pashmina scarf', 'clothing'),
    item('lamp', 'meera', 'Brass lamp', 'home decor'),
  ];
  const ids = findSwaps('me', users, items).swaps.map((s) => s.id);
  assert.deepEqual(ids, ['cooker>phones']); // no chains: kabir→meera→me isn't offered
});

test('hides a gift from the person who gave it', () => {
  const items = [
    item('cooker', 'me', 'Pressure cooker', 'kitchen', { giftedBy: 'rohan' }),
    item('phones', 'rohan', 'Headphones', 'electronics'),
  ];
  assert.equal(findSwaps('me', users, items).swaps.length, 0);
});

test('giveaways are free picks, never part of a swap', () => {
  const items = [
    item('cooker', 'me', 'Pressure cooker', 'kitchen'),
    item('phones', 'rohan', 'Headphones', 'electronics', { giveaway: true }),
  ];
  const { swaps, free } = findSwaps('me', users, items);
  assert.equal(swaps.length, 0);
  assert.deepEqual(free.map((i) => i.id), ['phones']);
});

test('community activity counts each cycle once and gives a giveaway to one person', () => {
  const items = [
    item('cooker', 'me', 'Pressure cooker', 'kitchen'),
    item('phones', 'rohan', 'Headphones', 'electronics'),
    item('scarf', 'kabir', 'Pashmina scarf', 'clothing'),
    item('lamp', 'meera', 'Brass lamp', 'home decor'),
    item('pan', 'priya', 'Kitchen pan', 'kitchen', { giveaway: true }),
  ];
  const { cycles, moves } = communityActivity(users, items);
  assert.equal(cycles, 1); // me⇄rohan, seen from both sides, counted once
  assert.equal(moves.filter((m) => m.free).length, 1); // rohan and kabir both want the pan; only one gets it
  assert.equal(moves.length, 2 + 1);
});

test('wants match whole words, not pieces of words', () => {
  const u = (w) => ({ id: 'x', wants: [w] });
  assert.equal(wants(u('car'), item('s', 'a', 'Pashmina scarf', 'clothing')), false);
  assert.equal(wants(u('art'), item('w', 'a', 'Smartwatch', 'electronics')), false);
  assert.equal(wants(u('scarf'), item('s', 'a', 'Pashmina scarf', 'clothing')), true);
});

test('wants understand plurals and related words', () => {
  const u = (w) => ({ id: 'x', wants: [w] });
  assert.equal(wants(u('candles'), item('c', 'a', 'Scented candle set', 'home decor')), true);
  assert.equal(wants(u('watch'), item('w', 'a', 'Smartwatch', 'electronics')), true);
  assert.equal(wants(u('kitchen'), item('k', 'a', 'Pressure cooker', 'kitchen')), true);
  assert.equal(wants(u('clothes'), item('k', 'a', 'Silk kurta', 'clothing')), true);
  assert.equal(wants(u('gift card'), item('g', 'a', 'Amazon gift card', 'gift card')), true);
  assert.equal(wants(u('decor'), item('l', 'a', 'Brass table lamp', 'home decor')), true);
});
