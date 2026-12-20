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

import { CHECK_MS, couriersFor, depositFor, journey, moneyFinal, owed, settle, shippingRule } from './shipping.js';

const legsSwap = [{ from: 'owner', to: 'asker', kind: 'physical' }, { from: 'asker', to: 'owner', kind: 'physical' }];
const T = (ms) => new Date(ms).toISOString();
const booked = (paidAt, extra = {}) => JSON.stringify({ price: 99, payer: 'sender', paidAt: T(paidAt), ...extra });
const base = {
  status: 'accepted',
  ownerDeposit: JSON.stringify({ amount: 1500, paidAt: T(0) }), askerDeposit: JSON.stringify({ amount: 2000, paidAt: T(0) }),
  ownerShip: booked(10), askerShip: booked(20),
};
// What the courier has reported so far, per side.
const courier = (owner = [], asker = []) => JSON.stringify({
  pickupId: 'p1', events: { owner: owner.map((s) => ({ s, at: T(100) })), asker: asker.map((s) => ({ s, at: T(100) })) },
});
const upTo = (last) => ['picked_up', 'at_hub', 'in_transit', 'out_for_delivery', 'at_door', 'delivered'].slice(0, ['picked_up', 'at_hub', 'in_transit', 'out_for_delivery', 'at_door', 'delivered'].indexOf(last) + 1);

test('deposit is the approximate price of the gift, capped at 10000', () => {
  assert.equal(depositFor([1500, 1500]), 1500);
  assert.equal(depositFor([1200, 1800]), 1500); // an older range: its middle
  assert.equal(depositFor([8000, 12000]), 10000);
  assert.equal(depositFor([15000, 20000]), 10000);
});

test('no pickup until both deposits and both bookings are in (the lock), then the courier is booked', () => {
  assert.equal(journey({ ...base, askerShip: null }, legsSwap).phase, 'setup');
  assert.equal(journey({ ...base, askerDeposit: null }, legsSwap).phase, 'setup');
  const j = journey(base, legsSwap);
  assert.equal(j.phase, 'pickup');
  assert.equal(j.pickupId, null); // not booked with the courier yet
  assert.equal(journey({ ...base, courier: courier() }, legsSwap).pickupId, 'p1');
});

test('the phase follows what the courier reports, and waits until both parcels are collected', () => {
  assert.equal(journey({ ...base, courier: courier(['picked_up']) }, legsSwap).phase, 'pickup');
  const both = journey({ ...base, courier: courier(['picked_up', 'at_hub'], ['picked_up', 'at_hub']) }, legsSwap);
  assert.equal(both.phase, 'transit');
  assert.equal(both.stepOf(legsSwap[0]), 1);
  assert.equal(journey({ ...base, courier: courier(upTo('at_door'), upTo('at_door')) }, legsSwap).phase, 'door');
});

test('a missed pickup calls it off without touching deposits; the missed side pays for the return', () => {
  const a = { ...base, courier: courier(['picked_up'], ['pickup_failed']) };
  const j = journey(a, legsSwap);
  assert.equal(j.phase, 'pickup-failed');
  assert.deepEqual(j.failed, ['asker']);
  assert.deepEqual(settle(a, legsSwap, 'owner', j).map((l) => l.amount), [1500, 99]);
  assert.deepEqual(settle(a, legsSwap, 'asker', j).map((l) => l.amount), [2000, -99]);
});

test('a missed pickup: the collected parcel is tracked home, and its return is paid from the missed side', () => {
  // Their shipping (₹349) is more than the return (₹99): the rest comes back once the parcel is home.
  const pricey = { ...base, askerShip: booked(20, { price: 349 }) };
  const away = journey({ ...pricey, courier: courier(['picked_up', 'returning'], ['pickup_failed']) }, legsSwap);
  assert.deepEqual(away.returns.map((r) => [r.from, r.state]), [['owner', 'returning']]);
  assert.equal(away.returned, false);
  assert.deepEqual(settle(pricey, legsSwap, 'asker', away).map((l) => [l.amount, /once it is back/.test(l.text)]), [[2000, false], [-99, false], [250, true]]);
  const home = journey({ ...pricey, courier: courier(['picked_up', 'returning', 'returned'], ['pickup_failed']) }, legsSwap);
  assert.equal(home.returned, true);
  assert.equal(settle(pricey, legsSwap, 'asker', home).at(-1).text, 'The rest of your shipping, refunded');
  // Their shipping (₹59) is less than the return (₹99): only the ₹40 difference comes from their deposit.
  const cheap = { ...base, askerShip: booked(20, { price: 59 }) };
  const j = journey({ ...cheap, courier: courier(['picked_up'], ['pickup_failed']) }, legsSwap);
  assert.deepEqual(settle(cheap, legsSwap, 'asker', j).map((l) => l.amount), [1960, -59]);
  assert.deepEqual(settle(cheap, legsSwap, 'owner', j).map((l) => l.amount), [1500, 99]);
  // Nothing was collected yet: nothing to send back, so their shipping is refunded too.
  const none = journey({ ...cheap, courier: courier([], ['pickup_failed']) }, legsSwap);
  assert.deepEqual(settle(cheap, legsSwap, 'asker', none).map((l) => l.amount), [2000, 59]);
});

test('a parcel refused at the door sends both back; its sender pays for that from their deposit', () => {
  const a = { ...base, courier: courier([...upTo('at_door'), 'refused'], upTo('delivered')) };
  const j = journey(a, legsSwap);
  assert.equal(j.phase, 'refused');
  assert.deepEqual(j.refused, ['owner']);
  assert.deepEqual(j.returns.map((r) => r.from), ['owner', 'asker']); // both parcels go back
  assert.deepEqual(settle(a, legsSwap, 'owner', j).map((l) => l.amount), [-1500]);
  // The receiver: deposit and shipping back; the wrong item's sender's deposit pays both returns (₹198) and that
  // shipping (₹99), and the rest (₹1,203) goes to the receiver.
  assert.deepEqual(settle(a, legsSwap, 'asker', j).map((l) => l.amount), [2000, 99, 1203]);
});

test('refunds go to how you paid, money from their deposit to your UPI ID, and only once everything is home', () => {
  const a = { ...base, courier: courier([...upTo('at_door'), 'refused'], upTo('delivered')) };
  const j = journey(a, legsSwap);
  assert.equal(moneyFinal(j), false); // parcels still on their way back
  const home = { ...j, returned: true };
  assert.equal(moneyFinal(home), true);
  assert.deepEqual(owed(settle(a, legsSwap, 'asker', home)), { refund: 2099, payout: 1203 });
  assert.deepEqual(owed(settle(a, legsSwap, 'owner', home)), { refund: 0, payout: 0 });
  assert.equal(moneyFinal({ ...home, dispute: true }), false); // a dispute holds everything
  // A deposit with an order but no payment yet counts as nothing.
  const unpaid = { ...a, ownerDeposit: JSON.stringify({ amount: 2000, orderId: 'order_x' }) };
  assert.deepEqual(owed(settle(unpaid, legsSwap, 'owner', { phase: 'cancelled' })), { refund: 99, payout: 0 });
});

test('a delivered parcel is checked by its receiver: accepted, reported, or accepted by itself in time', () => {
  const a = { ...base, courier: courier(upTo('delivered'), upTo('delivered')) };
  const soon = 100 + 1000; // a second after delivery
  assert.equal(journey(a, legsSwap, soon).phase, 'door');
  assert.equal(journey(a, legsSwap, soon).checkBy(legsSwap[0]), 100 + CHECK_MS);
  assert.equal(journey({ ...a, askerGot: 'ok', ownerGot: 'ok' }, legsSwap, soon).phase, 'done');
  assert.equal(journey(a, legsSwap, 100 + CHECK_MS).phase, 'done'); // nobody reported in time
  const reported = journey({ ...a, askerGot: 'problem', askerIssue: 'Different lamp' }, legsSwap, soon);
  assert.equal(reported.phase, 'refused');
  assert.deepEqual(reported.refused, ['owner']);
  assert.deepEqual(reported.returns.map((r) => [r.from, r.state]), [['owner', 'waiting'], ['asker', 'waiting']]);
});

test('yours reached them but theirs was never collected: they kept it, so their deposit pays you', () => {
  const a = { ...base, courier: courier(upTo('delivered'), ['pickup_failed']) };
  const j = journey(a, legsSwap);
  assert.equal(j.phase, 'pickup-failed');
  assert.deepEqual(j.kept, ['asker']);
  assert.deepEqual(j.returns, []); // nothing to send back: it was delivered
  assert.deepEqual(settle(a, legsSwap, 'asker', j).map((l) => l.amount), [-2000]);
  assert.deepEqual(settle(a, legsSwap, 'owner', j).map((l) => l.amount), [1500, 2000]);
});

test("a re-weighing charge from the courier is paid by the parcel's sender", () => {
  const ev = (s, extra = {}) => ({ s, at: T(100), ...extra });
  const c = JSON.stringify({ pickupId: 'p1', events: { owner: [...upTo('delivered').map((s) => ev(s)), ev('reweighed', { charge: 40 })], asker: upTo('delivered').map((s) => ev(s)) } });
  const a = { ...base, courier: c };
  const j = journey(a, legsSwap);
  assert.equal(j.phase, 'done');
  assert.deepEqual(settle(a, legsSwap, 'owner', j).map((l) => l.amount), [1500, -40]);
  assert.deepEqual(settle(a, legsSwap, 'asker', j).map((l) => l.amount), [2000]);
});

test('what couriers will carry: blocked, road only (batteries), or sealed liquids', () => {
  assert.equal(shippingRule({ title: 'Perfume gift set', category: 'beauty' }).kind, 'blocked');
  assert.equal(shippingRule({ title: 'Smartwatch', category: 'electronics' }).kind, 'battery');
  assert.equal(shippingRule({ title: 'Wireless game controller', category: 'toys' }).kind, 'battery');
  assert.equal(shippingRule({ title: 'Wild honey jar', category: 'kitchen' }).kind, 'liquid');
  assert.equal(shippingRule({ title: 'Brass table lamp', category: 'home decor' }), null);
  assert.deepEqual(couriersFor({ title: 'Smartwatch' }).map((c) => c.name), ['Delhivery', 'India Post']);
  assert.equal(couriersFor({ title: 'Brass table lamp' }).length, 3);
});

test('both delivered: done, deposits refunded; cancelled refunds everything', () => {
  const a = { ...base, courier: courier(upTo('delivered'), upTo('delivered')) };
  const j = journey(a, legsSwap);
  assert.equal(j.phase, 'done');
  assert.deepEqual(settle(a, legsSwap, 'asker', j).map((l) => l.amount), [2000]);
  const c = { ...base, status: 'cancelled', askerShip: null };
  assert.deepEqual(settle(c, legsSwap, 'owner', journey(c, legsSwap)).map((l) => l.amount), [1500, 99]);
});

test('a code needs no courier: its receiver says whether it works', () => {
  const legs = [{ from: 'owner', to: 'asker', kind: 'digital' }];
  const a = { status: 'given', ownerSentAt: T(5), ownerCode: 'X' };
  assert.equal(journey(a, legs).phase, 'door');
  assert.equal(journey({ ...a, askerGot: 'ok' }, legs).phase, 'done');
});

test('a failed or ended request lets the person ask again; an open one does not', async () => {
  const { requestOver } = await import('./shipping.js');
  assert.equal(requestOver({ status: 'cancelled' }), true);
  assert.equal(requestOver({ status: 'declined' }), true);
  assert.equal(requestOver({ status: 'sent' }), false);
  assert.equal(requestOver({ status: 'proposed', offerId: 'x' }), false);
});
