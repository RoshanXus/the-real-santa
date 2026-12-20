// The packing-photo check: what Amazon Rekognition saw in the listing photo and the packing photo, compared.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { proofVerdict } from '../functions/courier-bridge/proof-check.ts';

test('the same thing in both photos looks like the listing', () => {
  const v = proofVerdict(['Pressure Cooker', 'Appliance', 'Box'], ['Cardboard', 'Box', 'Pressure Cooker', 'Hand'], [], 'Pressure cooker, 3 litre');
  assert.equal(v.verdict, 'match');
  assert.ok(v.shared.includes('pressure cooker'));
});

test('clearly different things are flagged', () => {
  assert.equal(proofVerdict(['Lamp', 'Lampshade'], ['Shoe', 'Sneaker', 'Footwear'], [], 'Brass table lamp').verdict, 'differs');
});

test('the brand on the box counts, even without a listing photo', () => {
  const v = proofVerdict([], ['Box'], ['PRESTIGE', 'POPULAR PLUS'], 'Prestige pressure cooker');
  assert.deepEqual(v, { verdict: 'match', shared: ['prestige'] });
});

test('a photo of just a box and hands says nothing either way', () => {
  assert.equal(proofVerdict(['Lamp'], ['Box', 'Cardboard', 'Hand', 'Finger', 'Table'], [], 'Brass lamp').verdict, 'unsure');
});
