import { test } from 'node:test';
import assert from 'node:assert/strict';
import { delivered, payerOf, pickupDays, quote, stageOf, STEP_MS, STEPS, trackingId } from './shipping.js';

test('same city is cheaper and faster than across India', () => {
  const local = quote('Delhivery', 'small', 'Hyderabad', ' hyderabad ');
  const far = quote('Delhivery', 'small', 'Hyderabad', 'Pune');
  assert.equal(local.local, true);
  assert.ok(local.price < far.price);
  assert.ok(local.days[1] <= far.days[0]);
});

test('bigger parcels cost more, and couriers price differently', () => {
  assert.ok(quote('Delhivery', 'large', 'A', 'B').price > quote('Delhivery', 'small', 'A', 'B').price);
  assert.ok(quote('India Post', 'medium', 'A', 'B').price < quote('Blue Dart', 'medium', 'A', 'B').price);
});

test('a free gift is shipped at the receiver\'s cost, a swap at each sender\'s', () => {
  assert.equal(payerOf(true), 'receiver');
  assert.equal(payerOf(false), 'sender');
});

test('the parcel moves one step per STEP_MS once paid, and stops at Delivered', () => {
  const paidAt = new Date(0).toISOString();
  assert.equal(stageOf({ paidAt: null }, 0), -1); // waiting for payment
  assert.equal(stageOf({ paidAt }, 0), 0);
  assert.equal(stageOf({ paidAt }, STEP_MS * 2 + 1), 2);
  assert.equal(stageOf({ paidAt }, STEP_MS * 99), STEPS.length - 1);
  assert.equal(delivered({ paidAt }, STEP_MS * 99), true);
  assert.equal(delivered({ paidAt }, STEP_MS), false);
});

test('pickup days skip today after 4 pm; tracking IDs look like ours', () => {
  assert.equal(pickupDays(new Date('2026-12-19T10:00:00'))[0], '2026-12-19');
  assert.equal(pickupDays(new Date('2026-12-19T17:00:00'))[0], '2026-12-20');
  assert.match(trackingId(), /^RS\d{10}$/);
});

import { DOOR_STEPS, depositFor, journey, PICKUP_MS, settle } from './shipping.js';

const legsSwap = [{ from: 'owner', to: 'asker', kind: 'physical' }, { from: 'asker', to: 'owner', kind: 'physical' }];
const T = (ms) => new Date(ms).toISOString();
const booked = (paidAt, extra = {}) => JSON.stringify({ price: 99, payer: 'sender', paidAt: T(paidAt), ...extra });
const base = {
  status: 'accepted',
  ownerDeposit: JSON.stringify({ amount: 1500, paidAt: T(0) }), askerDeposit: JSON.stringify({ amount: 2000, paidAt: T(0) }),
};

test('deposit is the low end of the value, capped at 2000', () => {
  assert.equal(depositFor([1200, 1800]), 1200);
  assert.equal(depositFor([8000, 12000]), 2000);
});

test('no pickup until both deposits and both bookings are in (the lock)', () => {
  assert.equal(journey({ ...base, ownerShip: booked(10) }, legsSwap, 50).phase, 'setup');
  assert.equal(journey({ ...base, askerDeposit: null, ownerShip: booked(10), askerShip: booked(20) }, legsSwap, 50).phase, 'setup');
  const j = journey({ ...base, ownerShip: booked(10), askerShip: booked(20) }, legsSwap, 50);
  assert.equal(j.phase, 'pickup');
  assert.equal(j.pickupAt, 20 + PICKUP_MS);
});

test('the courier collects both by itself at pickup time; they travel together', () => {
  const a = { ...base, ownerShip: booked(10), askerShip: booked(20) };
  assert.equal(journey(a, legsSwap, 20 + PICKUP_MS - 1).phase, 'pickup');
  assert.equal(journey(a, legsSwap, 20 + PICKUP_MS).phase, 'transit');
  assert.equal(journey(a, legsSwap, 20 + PICKUP_MS + (DOOR_STEPS.length - 1) * STEP_MS).phase, 'door');
});

test('a missed pickup calls it off without touching deposits; the missed side pays for the return', () => {
  const refused = { ...base, ownerShip: booked(10), askerShip: booked(20, { refusedAt: T(40) }) };
  const j = journey(refused, legsSwap, 50);
  assert.equal(j.phase, 'pickup-failed');
  assert.deepEqual(j.failed, ['asker']);
  assert.deepEqual(settle(refused, legsSwap, 'owner', j).map((l) => l.amount), [1500, 99]);
  assert.deepEqual(settle(refused, legsSwap, 'asker', j).map((l) => l.amount), [2000, -99]);
});

test('a wrong item refused at the door sends both back; its sender loses the deposit', () => {
  const a = { ...base, ownerShip: booked(10), askerShip: booked(20), askerGot: 'problem', ownerGot: 'ok' };
  const j = journey(a, legsSwap, 99999);
  assert.equal(j.phase, 'refused');
  assert.deepEqual(j.refused, ['owner']);
  assert.deepEqual(settle(a, legsSwap, 'owner', j).map((l) => l.amount), [-1500]);
  assert.deepEqual(settle(a, legsSwap, 'asker', j).map((l) => l.amount), [2000, 1500, 99]);
});

test('both accept: done, deposits refunded; cancelled refunds everything', () => {
  const a = { ...base, ownerShip: booked(10), askerShip: booked(20), askerGot: 'ok', ownerGot: 'ok' };
  const j = journey(a, legsSwap, 99999);
  assert.equal(j.phase, 'done');
  assert.deepEqual(settle(a, legsSwap, 'asker', j).map((l) => l.amount), [2000]);
  const c = { ...base, status: 'cancelled', ownerShip: booked(10) };
  assert.deepEqual(settle(c, legsSwap, 'owner', journey(c, legsSwap)).map((l) => l.amount), [1500, 99]);
});
