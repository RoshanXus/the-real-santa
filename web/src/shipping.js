// Demo courier for handovers: quotes, pickup slots, tracking IDs and a parcel's journey.
// Nothing here books a real pickup. It behaves like a courier integration would (price up front,
// pickup slot, tracking timeline), so the whole flow can be tried end to end; only the courier is missing.

// Parcel sizes the sender picks from. Weights are the courier's limit for that size.
export const SIZES = [
  { id: 'small', label: 'Small', hint: 'up to 1 kg, fits a shoebox' },
  { id: 'medium', label: 'Medium', hint: 'up to 5 kg, a kettle or a lamp' },
  { id: 'large', label: 'Large', hint: 'up to 15 kg, a dinner set' },
];

// Estimated prices in rupees: [same city, anywhere else in India]. Roughly what doorstep pickup costs individuals.
const RATES = { small: [59, 99], medium: [119, 189], large: [249, 399] };
// Couriers people can book a doorstep pickup with as individuals (Amazon Shipping serves businesses only).
export const PICKUP_COURIERS = [
  { name: 'Delhivery', factor: 1, days: [[1, 2], [3, 5]] },
  { name: 'India Post', factor: 0.8, days: [[2, 3], [4, 7]] },
  { name: 'Blue Dart', factor: 1.4, days: [[1, 1], [2, 3]] },
];
export const SLOTS = ['10 am – 1 pm', '1 pm – 4 pm', '4 pm – 7 pm'];

const sameCity = (a, b) => Boolean(a && b) && a.trim().toLowerCase() === b.trim().toLowerCase();

// Price and delivery time for one parcel. Round to the nearest rupee.
// With PIN codes, "local" means the same first three digits (the same sorting district); otherwise the same city.
export function quote(courierName, sizeId, fromCity, toCity, fromPin, toPin) {
  const courier = PICKUP_COURIERS.find((c) => c.name === courierName) ?? PICKUP_COURIERS[0];
  const local = fromPin && toPin ? fromPin.slice(0, 3) === toPin.slice(0, 3) : sameCity(fromCity, toCity);
  const zone = local ? 0 : 1;
  return {
    price: Math.round(RATES[sizeId][zone] * courier.factor),
    days: courier.days[zone],
    local: zone === 0,
  };
}

// Who pays: in a swap each person pays to send their own gift; a free gift's receiver pays its shipping.
export const payerOf = (free) => (free ? 'receiver' : 'sender');

// The next three days a pickup can be booked for, as 'YYYY-MM-DD' (today only before 4 pm).
export function pickupDays(now = new Date()) {
  const days = [];
  const d = new Date(now);
  if (d.getHours() >= 16) d.setDate(d.getDate() + 1);
  for (let i = 0; i < 3; i++) {
    days.push(d.toLocaleDateString('en-CA'));
    d.setDate(d.getDate() + 1);
  }
  return days;
}

// A tracking ID that is clearly ours, not a real courier's: RS + 10 digits.
export const trackingId = () => `RS${String(Math.floor(Math.random() * 1e10)).padStart(10, '0')}`;

// The journey. In the demo each step takes STEP_MS (a day passes in seconds) so a whole delivery can be watched.
export const STEPS = ['Pickup scheduled', 'Picked up', 'In transit', 'Out for delivery', 'Delivered'];
export const STEP_MS = 15000;

// Where a parcel is now. The clock starts once shipping is paid (or at booking if the sender paid then).
export function stageOf(ship, now = Date.now()) {
  if (!ship?.paidAt) return -1; // booked, waiting for the receiver to pay shipping
  const elapsed = now - Date.parse(ship.paidAt);
  return Math.max(0, Math.min(STEPS.length - 1, Math.floor(elapsed / STEP_MS)));
}
// When each step happened (or will), for the timeline.
export const stepTimes = (ship) => STEPS.map((_, i) => (ship?.paidAt ? Date.parse(ship.paidAt) + i * STEP_MS : null));
export const delivered = (ship, now = Date.now()) => stageOf(ship, now) === STEPS.length - 1;

export const parseShip = (json) => {
  if (!json) return null;
  try { return JSON.parse(json); } catch { return null; }
};

// --- Swap protection. One request's whole handover as a phase, worked out from what each person has done and what
// the courier has reported (the courier bridge writes its signed webhook events to the request), so both people see
// the same state and nothing runs on a clock in the browser.
//   setup:          deposits (swaps), addresses, bookings and shipping payments still coming in. Either can cancel.
//   pickup:         all booked and paid (the lock): the app books the courier through our backend, which collects.
//   transit, door:  each parcel goes to its hub, the checkpoint: none moves on until all are collected. At the door
//                   the receiver opens the box with the courier (open-box) and tells them; the courier reports it
//                   delivered or refused. A code has no courier: its receiver says in the app whether it works.
//   done:           every receiver accepted. Deposits refunded.
//   pickup-failed:  the courier reported it couldn't collect a parcel (usually nobody home). The swap is called off and
//                   the other parcel goes back from the hub. Nobody loses a deposit for this; the person whose parcel
//                   wasn't collected loses only their shipping fee, which pays for the return.
//   refused:        a parcel was refused at the door (wrong item): the one real cheat. Every parcel goes back; the
//                   sender of the wrong item loses their deposit to the receiver. Both refused: a dispute, deposits held.
//   cancelled:      called off before pickup. Everything refunded.
export const COURIER_STEPS = ['picked_up', 'at_hub', 'in_transit', 'out_for_delivery', 'at_door'];
export const DOOR_STEPS = ['Picked up', 'At the hub', 'In transit', 'Out for delivery', 'At your door'];
export const DEPOSIT_CAP = 2000;
// Each person's deposit: the low end of their own gift's value, capped.
export const depositFor = (value) => Math.min(DEPOSIT_CAP, Math.max(0, Math.round(value?.[0] ?? 0)));

const at = (iso) => (iso ? Date.parse(iso) : null);

// legs: [{ from, to, kind }], each one gift going one way (from/to are 'owner' | 'asker').
export function journey(a, legs) {
  if (a.status === 'cancelled') return { phase: 'cancelled' };
  const swap = legs.length > 1;
  const digital = (l) => l.kind === 'digital';
  const ship = (l) => parseShip(a[`${l.from}Ship`]);
  // A code is "booked, paid and handed over" the moment it's entered.
  const readyAt = (l) => at(digital(l) ? a[`${l.from}SentAt`] : ship(l)?.paidAt);
  const depositsIn = !swap || legs.every((l) => parseShip(a[`${l.from}Deposit`])?.paidAt);
  const ready = legs.map(readyAt);
  if (!depositsIn || ready.some((r) => !r)) return { phase: 'setup', swap };

  const lockAt = Math.max(...ready);
  const courier = parseShip(a.courier);
  const pickupId = courier?.pickupId ?? null;
  const events = (l) => courier?.events?.[l.from] ?? [];
  const has = (l, s) => events(l).some((e) => e.s === s);
  const physical = legs.filter((l) => !digital(l));
  const failed = physical.filter((l) => has(l, 'pickup_failed')).map((l) => l.from);
  if (failed.length) return { phase: 'pickup-failed', swap, lockAt, failed };
  // What each receiver told the courier at the door (or, for a code, the app).
  const gotOf = (l) => (digital(l) ? a[`${l.to}Got`] ?? null : has(l, 'delivered') ? 'ok' : has(l, 'refused') ? 'problem' : null);
  const refused = legs.filter((l) => gotOf(l) === 'problem').map((l) => l.from);
  if (refused.length) return { phase: 'refused', swap, refused, dispute: refused.length > 1 };
  if (legs.every((l) => gotOf(l) === 'ok')) return { phase: 'done', swap };
  const stepOf = (l) => (digital(l) ? DOOR_STEPS.length - 1 : Math.max(-1, ...events(l).map((e) => COURIER_STEPS.indexOf(e.s))));
  const timeOf = (l, i) => events(l).find((e) => e.s === COURIER_STEPS[i])?.at ?? null;
  if (physical.some((l) => stepOf(l) < 0)) return { phase: 'pickup', swap, lockAt, pickupId, gotOf, stepOf };
  const atDoor = legs.some((l) => stepOf(l) === DOOR_STEPS.length - 1 && !gotOf(l));
  return { phase: atDoor ? 'door' : 'transit', swap, pickupId, stepOf, gotOf, timeOf };
}

// Who gets what back, for one side, once it's over. Amounts in rupees; positive means money to you.
export function settle(a, legs, side, j) {
  const other = side === 'owner' ? 'asker' : 'owner';
  const dep = (s) => parseShip(a[`${s}Deposit`])?.amount ?? 0;
  const shipping = (s) => {
    // Shipping this side paid: their own parcel's (sender pays) or the one sent to them (receiver pays).
    return legs.reduce((sum, l) => {
      const sh = parseShip(a[`${l.from}Ship`]);
      if (!sh?.paidAt) return sum;
      const payer = sh.payer === 'receiver' ? l.to : l.from;
      return payer === s ? sum + (sh.price ?? 0) : sum;
    }, 0);
  };
  const lines = [];
  if (j.phase === 'done') {
    if (j.swap) lines.push({ text: 'Your deposit, refunded', amount: dep(side) });
  } else if (j.phase === 'cancelled') {
    if (dep(side)) lines.push({ text: 'Your deposit, refunded', amount: dep(side) });
    if (shipping(side)) lines.push({ text: 'Your shipping, refunded', amount: shipping(side) });
  } else if (j.phase === 'pickup-failed') {
    // Not cheating, just a missed pickup: deposits come back. The missed side's shipping pays for the return.
    if (dep(side)) lines.push({ text: 'Your deposit, refunded', amount: dep(side) });
    if (shipping(side)) {
      lines.push(j.failed.includes(side)
        ? { text: 'Your shipping, used to send their parcel back', amount: -shipping(side) }
        : { text: 'Your shipping, refunded', amount: shipping(side) });
    }
  } else if (j.phase === 'refused') {
    if (j.dispute) {
      lines.push({ text: 'Deposits held while the dispute is reviewed', amount: 0 });
    } else if (j.refused.includes(side)) { // you sent the wrong item
      if (dep(side)) lines.push({ text: 'Your deposit, paid to them', amount: -dep(side) });
    } else {
      if (dep(side)) lines.push({ text: 'Your deposit, refunded', amount: dep(side) });
      if (dep(other)) lines.push({ text: 'Their deposit, paid to you', amount: dep(other) });
      if (shipping(side)) lines.push({ text: 'Your shipping, refunded', amount: shipping(side) });
    }
  }
  return lines;
}
