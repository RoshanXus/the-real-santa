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
  { name: 'Blue Dart', factor: 1.4, days: [[1, 1], [2, 3]], air: true }, // air express: no batteries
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
// the same state.
//   setup:          deposits (swaps), addresses, bookings and shipping payments still coming in. Either can cancel.
//                   Both pickups are booked for the same day, so the parcels travel together.
//   pickup:         all booked and paid (the lock): our backend books the courier, which collects.
//   transit, door:  the parcels travel; the courier reports each step. Couriers don't open boxes at the door, so the
//                   receiver takes the parcel, opens it and has CHECK_MS to report a problem; after that it counts as
//                   accepted. A code has no courier: its receiver says in the app whether it works.
//   done:           every receiver accepted. Deposits refunded.
//   pickup-failed:  the courier couldn't collect a parcel. The swap is called off: collected parcels go back. If the
//                   other parcel had already reached the person who didn't hand theirs over, they keep it, and their
//                   deposit (worth the gift they received) goes to its sender.
//   refused:        a receiver reported a problem (wrong item, or a parcel turned away at the door). Every parcel goes
//                   back; the sender of the wrong item pays for that from their deposit, and the rest goes to the
//                   receiver. Both reporting problems: a dispute, deposits held.
//   cancelled:      called off before pickup. Everything refunded.
export const COURIER_STEPS = ['picked_up', 'at_hub', 'in_transit', 'out_for_delivery', 'at_door'];
export const DOOR_STEPS = ['Picked up', 'At the hub', 'In transit', 'Out for delivery', 'At your door'];
// How long a receiver has to open a delivered parcel and report a problem. 48 hours in real use; 2 minutes in the
// demo, so a whole swap can be watched.
export const CHECK_MS = 2 * 60 * 1000;
export const DEPOSIT_CAP = 10000;
// A gift's approximate price. Listings now give one price; older ones gave a range, so take its middle (to ₹50).
export const approx = (value) => {
  const lo = Math.max(0, Number(value?.[0]) || 0), hi = Math.max(lo, Number(value?.[1]) || 0);
  return hi > lo ? Math.round((lo + hi) / 2 / 50) * 50 : lo;
};
// Each person's deposit: the approximate price of the gift they RECEIVE, capped. Couriers can't hold one parcel
// until the other is collected, so if you get theirs and never send yours, your deposit is what makes them whole.
export const depositFor = (value) => Math.min(DEPOSIT_CAP, Math.round(approx(value)));

// What couriers won't carry, or carry only by road. Matched on the gift's title and category.
const BLOCKED = /\b(perfumes?|deo|deodorants?|aerosols?|sprays?|lighters?|matchbox(es)?|fireworks?|firecrackers?|crackers|alcohol|wine|whisk(e)?y|beer|vodka|rum|gin|gas|cylinders?|acid|nail polish|paints?)\b/i;
const BATTERY = /\b(smart ?watch|watch|phones?|laptops?|tablets?|headphones?|earbuds?|speakers?|controllers?|drones?|cameras?|headsets?|power ?banks?|batter(y|ies)|trimmers?|consoles?|kindle|e-?readers?)\b/i;
const LIQUID = /\b(honey|oils?|ghee|sauces?|pickles?|shampoos?|lotions?|syrups?|jams?)\b/i;
export function shippingRule(item) {
  const text = `${item?.title ?? ''} ${item?.category ?? ''}`;
  if (BLOCKED.test(text)) return { kind: 'blocked', note: "Couriers won't carry this (flammable, pressurised or alcohol), so it can't be posted." };
  if (BATTERY.test(text) || item?.category === 'electronics') return { kind: 'battery', note: 'It has a battery, so it goes by road: air couriers are off.' };
  if (LIQUID.test(text)) return { kind: 'liquid', note: 'Liquids go only if sealed and leak-proof: pack it in a sealed bag.' };
  return null;
}
export const couriersFor = (item) => PICKUP_COURIERS.filter((c) => !(shippingRule(item)?.kind === 'battery' && c.air));

const at = (iso) => (iso ? Date.parse(iso) : null);

// legs: [{ from, to, kind }], each one gift going one way (from/to are 'owner' | 'asker').
export function journey(a, legs, now = Date.now()) {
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
  const when = (l, s) => events(l).find((e) => e.s === s)?.at ?? null;
  const physical = legs.filter((l) => !digital(l));
  // A collected parcel on its way back to its sender (return to origin), tracked like the trip out.
  const backOf = (l) => ({
    from: l.from,
    state: has(l, 'returned') ? 'returned' : has(l, 'returning') ? 'returning' : 'waiting',
    returningAt: when(l, 'returning'),
    returnedAt: when(l, 'returned'),
    price: ship(l)?.price ?? 0, // the trip back costs what the trip out did: the same route, reversed
  });
  const failed = physical.filter((l) => has(l, 'pickup_failed')).map((l) => l.from);
  if (failed.length) {
    const returns = physical.filter((l) => has(l, 'picked_up') && !has(l, 'delivered')).map(backOf);
    // Theirs reached you, yours was never collected: you kept it.
    const kept = physical.filter((l) => has(l, 'delivered') && failed.includes(l.to)).map((l) => l.to);
    return { phase: 'pickup-failed', swap, lockAt, failed, returns, kept, returned: returns.every((r) => r.state === 'returned') };
  }
  const deliveredAt = (l) => when(l, 'delivered');
  const checkBy = (l) => (deliveredAt(l) ? at(deliveredAt(l)) + CHECK_MS : null);
  // What each receiver said. A code: they confirm it. A parcel: they check it after delivery; it counts as accepted
  // once the check time has passed without a problem. A parcel turned away at the door is a problem too.
  const gotOf = (l) => {
    if (digital(l)) return a[`${l.to}Got`] ?? null;
    if (has(l, 'refused') || a[`${l.to}Got`] === 'problem') return 'problem';
    if (!has(l, 'delivered')) return null;
    return a[`${l.to}Got`] === 'ok' || now >= checkBy(l) ? 'ok' : null;
  };
  const refused = legs.filter((l) => gotOf(l) === 'problem').map((l) => l.from);
  if (refused.length) {
    const returns = physical.filter((l) => has(l, 'picked_up')).map(backOf);
    return { phase: 'refused', swap, refused, dispute: refused.length > 1, returns, returned: returns.every((r) => r.state === 'returned') };
  }
  if (legs.every((l) => gotOf(l) === 'ok')) return { phase: 'done', swap };
  const stepOf = (l) => (digital(l) ? DOOR_STEPS.length - 1 : Math.max(-1, ...events(l).map((e) => COURIER_STEPS.indexOf(e.s))));
  const timeOf = (l, i) => when(l, COURIER_STEPS[i]);
  // Nobody home: the courier tries again (each attempt is reported).
  const attemptsOf = (l) => events(l).filter((e) => e.s === 'attempt_failed').map((e) => e.at);
  if (physical.some((l) => stepOf(l) < 0)) return { phase: 'pickup', swap, lockAt, pickupId, gotOf, stepOf };
  const atDoor = legs.some((l) => stepOf(l) === DOOR_STEPS.length - 1 && !gotOf(l));
  return { phase: atDoor ? 'door' : 'transit', swap, pickupId, stepOf, gotOf, timeOf, deliveredAt, checkBy, attemptsOf };
}

// Who gets what back, for one side, once it's over. Amounts in rupees; positive means money to you.
// kind says where the money goes: 'back' is refunded to the card or UPI account you paid with; 'them' comes from the
// other person's deposit and is sent to your UPI ID; 'cost' is kept (it paid for something); 'charge' is taken from
// your refund; 'hold' waits for a dispute.
export function settle(a, legs, side, j) {
  const other = side === 'owner' ? 'asker' : 'owner';
  // A deposit counts once it's paid (an order can be waiting on it before then).
  const dep = (s) => { const d = parseShip(a[`${s}Deposit`]); return d?.paidAt ? d.amount ?? 0 : 0; };
  const shipping = (s) => {
    // Shipping this side paid: their own parcel's (sender pays) or the one sent to them (receiver pays).
    return legs.reduce((sum, l) => {
      const sh = parseShip(a[`${l.from}Ship`]);
      if (!sh?.paidAt) return sum;
      const payer = sh.payer === 'receiver' ? l.to : l.from;
      return payer === s ? sum + (sh.price ?? 0) : sum;
    }, 0);
  };
  // Extra the courier charged after re-weighing this side's parcel: always the sender's to pay.
  const reweigh = (s) => (parseShip(a.courier)?.events?.[s] ?? []).filter((e) => e.s === 'reweighed').reduce((sum, e) => sum + (e.charge ?? 0), 0);
  const returnCost = (j.returns ?? []).reduce((sum, r) => sum + r.price, 0);
  const lines = [];
  if (j.phase === 'done') {
    if (j.swap) lines.push({ text: 'Your deposit, refunded', amount: dep(side), kind: 'back' });
  } else if (j.phase === 'cancelled') {
    if (dep(side)) lines.push({ text: 'Your deposit, refunded', amount: dep(side), kind: 'back' });
    if (shipping(side)) lines.push({ text: 'Your shipping, refunded', amount: shipping(side), kind: 'back' });
  } else if (j.phase === 'pickup-failed') {
    const kept = j.kept ?? [];
    if (kept.includes(side)) {
      // You got their gift and never handed yours over: your deposit pays them for it.
      if (dep(side)) lines.push({ text: 'Your deposit, paid to them for the gift you kept', amount: -dep(side), kind: 'cost' });
    } else if (kept.length) {
      if (dep(side)) lines.push({ text: 'Your deposit, refunded', amount: dep(side), kind: 'back' });
      if (dep(other)) lines.push({ text: 'Their deposit, paid to you for your gift they kept', amount: dep(other), kind: 'them' });
    } else if (!j.failed.includes(side)) {
      // Not cheating, just a missed pickup: deposits come back.
      if (dep(side)) lines.push({ text: 'Your deposit, refunded', amount: dep(side), kind: 'back' });
      if (shipping(side)) lines.push({ text: 'Your shipping, refunded', amount: shipping(side), kind: 'back' });
    } else {
      // Whoever's parcel wasn't collected pays to send the collected one back, out of the shipping they paid; the rest
      // is refunded once that parcel is home. Only a shortfall comes from their deposit.
      const cost = j.failed.length > 1 ? 0 : returnCost;
      const paid = shipping(side);
      const covered = Math.min(paid, cost);
      const gap = cost - covered;
      const rest = paid - covered;
      if (dep(side)) lines.push({ text: gap ? `Your deposit, less ₹${gap.toLocaleString('en-IN')} toward the return` : 'Your deposit, refunded', amount: dep(side) - gap, kind: 'back' });
      if (covered) lines.push({ text: 'Your shipping, used to send their parcel back', amount: -covered, kind: 'cost' });
      if (rest) lines.push({ text: j.returned ? 'The rest of your shipping, refunded' : 'The rest of your shipping, refunded once it is back', amount: rest, kind: 'back' });
    }
  } else if (j.phase === 'refused') {
    if (j.dispute) {
      lines.push({ text: 'Deposits held while the dispute is reviewed', amount: 0, kind: 'hold' });
    } else if (j.refused.includes(side)) { // you sent something that didn't match
      if (dep(side)) lines.push({ text: 'Your deposit: pays for the returns, the rest goes to them', amount: -dep(side), kind: 'cost' });
    } else {
      // The wrong item's sender pays for every return trip and your shipping, from their deposit; you get the rest.
      if (dep(side)) lines.push({ text: 'Your deposit, refunded', amount: dep(side), kind: 'back' });
      if (shipping(side)) lines.push({ text: 'Your shipping, refunded', amount: shipping(side), kind: 'back' });
      const rest = dep(other) - returnCost - shipping(side);
      if (rest > 0) lines.push({ text: 'Their deposit, after the returns and your shipping', amount: rest, kind: 'them' });
    }
  }
  if (lines.length || j.phase === 'done') {
    const extra = reweigh(side);
    if (extra) lines.push({ text: 'Extra weight charge from the courier', amount: -extra, kind: 'charge' });
  }
  return lines;
}

// The money side is final, so refunds can go out: everything is back home (or nothing moved), and no dispute is open.
export const moneyFinal = (j) => j.phase === 'done' || j.phase === 'cancelled'
  || (j.phase === 'pickup-failed' && j.returned) || (j.phase === 'refused' && j.returned && !j.dispute);

// What one side is owed, split by where it goes: refund (to how they paid) and payout (to their UPI ID).
export function owed(lines) {
  const sum = (k) => lines.filter((l) => l.kind === k).reduce((t, l) => t + l.amount, 0);
  return { refund: Math.max(0, sum('back') + sum('charge')), payout: sum('them') };
}

// A request that has ended: said no, called off, finished, or failed and sent back. Asking for the same gift again
// then starts a fresh request, instead of finding the old one and showing "Asked" forever.
export function requestOver(a) {
  if (['cancelled', 'declined', 'done'].includes(a.status)) return true;
  const leg = (from, kind) => ({ from, to: from === 'owner' ? 'asker' : 'owner', kind: kind ?? 'physical', digital: kind === 'digital' });
  const legs = [leg('owner', a.giftKind), ...(a.offerId && a.status !== 'given' ? [leg('asker', a.offerKind)] : [])];
  return ['done', 'pickup-failed', 'refused', 'cancelled'].includes(journey(a, legs).phase);
}
