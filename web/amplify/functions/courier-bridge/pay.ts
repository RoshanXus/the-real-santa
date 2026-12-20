// @ts-ignore -- plain JS shared with the app: the same money rules the app shows
import { depositFor, journey, moneyFinal, owed, settle } from '../../../src/shipping.js';
import { createOrder, paidPayment, razorpayKey, razorpayOn, refundUpTo } from './razorpay';
import { change, client, getAsk, legsOf, now, other, parse, sideOf, type Side } from './store';

// Paying for a swap: a deposit, your own parcel's shipping, or a free gift's shipping. The app asks for an order, the
// person pays in the gateway's checkout, then the app (or the 5-minute sweep, if the tab was closed) asks the gateway
// whether the order was paid. The gateway is a stand-in for Razorpay (see razorpay.ts): the same steps, no money.

const fail = (message: string): never => { throw new Error(message); };
const SHIP = /^(owner|asker)Ship$/;

// What `side` owes for `field`, while the handover is being set up. Throws if it's not theirs to pay, or paid.
async function bill(a: any, side: Side, field: string) {
  if (!['accepted', 'given'].includes(a.status)) fail('This request is not in a handover.');
  const legs = legsOf(a);
  if (journey(a, legs).phase !== 'setup') fail('The handover is already under way.');
  const rec = parse(a[field]);
  if (rec?.paidAt) fail('That is already paid.');
  if (field === `${side}Deposit`) {
    if (legs.length < 2) fail('Deposits are for swaps.');
    // Worth the gift you RECEIVE: if you got theirs and never sent yours, this is what makes them whole. The value is
    // the one written on the request when the swap was agreed, so editing a listing afterwards changes nothing.
    const fixed = side === 'owner' ? a.offerValue : a.giftValue;
    if (fixed != null) return { rec: rec ?? {}, amount: depositFor([fixed, fixed]) as number, label: 'Refundable deposit' };
    const { data: g } = await client.models.Gift.get({ id: side === 'owner' ? a.offerId : a.giftId }); // agreed before values were kept
    return { rec: rec ?? {}, amount: depositFor([g?.valueLo ?? 0, g?.valueHi ?? 0]) as number, label: 'Refundable deposit' };
  }
  const m = SHIP.exec(field);
  if (!m || !rec) fail('Nothing to pay there.');
  const from = m![1] as Side;
  if ((rec.payer === 'receiver' ? other(from) : from) !== side) fail('That shipping is not yours to pay.');
  return { rec, amount: Number(rec.price) || 0, label: 'Courier pickup' };
}

const markPaid = (field: string, orderId: string | null, paymentId: string | null) => (b: any) => {
  const r = parse(b[field]);
  if (!r || r.paidAt || (orderId && r.orderId !== orderId)) return null;
  return { [field]: JSON.stringify({ ...r, paidAt: now(), paymentId }) };
};

// Start paying. Returns JSON: { paid: true } if there's nothing to pay, or what the checkout needs (demo: the stand-in).
export async function payStart(askId: string, field: string, sub: string) {
  const a = await getAsk(askId);
  if (!a) fail('No such request.');
  const side = sideOf(a, sub) ?? fail('That request is not yours.');
  if (parse((a as any)[field])?.paidAt) return JSON.stringify({ paid: true });
  const { rec, amount, label } = await bill(a, side, field);
  // Nothing to pay (a gift listed at ₹0): done.
  if (amount <= 0) {
    await change(askId, async (b) => {
      const again = await bill(b, side, field);
      return { [field]: JSON.stringify({ ...again.rec, ...(field.endsWith('Deposit') ? { amount: 0 } : {}), paidAt: now() }) };
    });
    return JSON.stringify({ paid: true });
  }
  // The same amount waiting on an earlier order (the checkout was closed): pay that one, not a second.
  let orderId: string = rec.orderId && rec.orderAmount === amount ? rec.orderId : '';
  if (!orderId) {
    orderId = (await createOrder(amount, `${askId.slice(0, 8)}-${field}`, { askId, field, side })).id;
    await change(askId, async (b) => {
      const again = await bill(b, side, field);
      const extra = field.endsWith('Deposit') ? { amount } : {};
      return { [field]: JSON.stringify({ ...again.rec, ...extra, orderId, orderAmount: amount }) };
    });
  }
  return JSON.stringify({ key: razorpayKey, demo: !razorpayOn, orderId, amount: amount * 100, label });
}

// Was it paid? Asks the gateway about the order on file. Returns 'paid', 'pending' or 'unpaid'.
export async function payCheck(askId: string, field: string, sub: string | null) {
  const a = await getAsk(askId);
  if (!a) fail('No such request.');
  if (sub && !sideOf(a, sub)) fail('That request is not yours.');
  const rec = parse((a as any)[field]);
  if (rec?.paidAt) return 'paid';
  if (!rec?.orderId) return 'unpaid';
  const p = await paidPayment(rec.orderId);
  if (!p) return 'pending';
  await change(askId, markPaid(field, rec.orderId, p.id));
  return 'paid';
}

// Every Razorpay order still waiting on a request: the sweep checks them, for people who paid and closed the tab.
// (A stand-in order is paid only from its checkout's Pay button, so the sweep leaves those alone.)
export const pendingOrders = (a: any) =>
  ['ownerDeposit', 'askerDeposit', 'ownerShip', 'askerShip'].filter((f) => { const r = parse(a[f]); return r?.orderId && !r.paidAt && !String(r.orderId).startsWith('demo_'); });

// The gateway payments one side made on this request, largest first: their deposit, and any shipping they paid.
function paymentsOf(a: any, legs: any[], side: Side) {
  const out: { id: string; amount: number }[] = [];
  const dep = parse(a[`${side}Deposit`]);
  if (dep?.paymentId) out.push({ id: dep.paymentId, amount: dep.amount });
  for (const l of legs) {
    const sh = parse(a[`${l.from}Ship`]);
    if (sh?.paymentId && (sh.payer === 'receiver' ? l.to : l.from) === side) out.push({ id: sh.paymentId, amount: sh.price });
  }
  return out.sort((x, y) => y.amount - x.amount);
}

// Once the money side is final, refund each person what's theirs to the card or UPI account they paid with (the same
// rules the app shows, see settle in shipping.js). Safe to run again: each payment is refunded only up to its share,
// counting what was already refunded, and a side is marked done once its refunds went through.
// A run first claims a side on the request (a conditional write), so a webhook and the 5-minute sweep arriving at the
// same moment can't both send the same refund. A claim left by a run that crashed can be taken over after 10 minutes.
const CLAIM_MS = 10 * 60_000;
export async function payBack(askId: string) {
  const a = await getAsk(askId);
  if (!a) return;
  const legs = legsOf(a);
  const j = journey(a, legs);
  if (!moneyFinal(j)) return;
  // Requests paid only with demo payments have nothing to refund: leave them as they are.
  if (!paymentsOf(a, legs, 'owner').length && !paymentsOf(a, legs, 'asker').length) return;
  for (const side of ['owner', 'asker'] as Side[]) {
    if (parse((a as any)[`${side}Refund`])?.at) continue;
    const token = crypto.randomUUID();
    const claimed = await change(askId, (b) => {
      const r = parse(b[`${side}Refund`]);
      if (r?.at || (r?.claim && Date.now() - r.claimedAt < CLAIM_MS)) return null;
      return { [`${side}Refund`]: JSON.stringify({ claim: token, claimedAt: Date.now() }) };
    });
    if (parse(claimed[`${side}Refund`])?.claim !== token) continue; // another run has it
    const { refund } = owed(settle(a, legs, side, j));
    const payments = paymentsOf(a, legs, side);
    let left = refund;
    let sent = 0;
    for (const p of payments) {
      const share = Math.min(left, p.amount);
      if (share <= 0) break;
      sent += await refundUpTo(p.id, share, { askId, side });
      left -= share;
    }
    const via = razorpayOn ? 'razorpay' : 'demo';
    await change(askId, (b) => (parse(b[`${side}Refund`])?.claim !== token ? null : { [`${side}Refund`]: JSON.stringify({ amount: refund, sent, via, at: now() }) }));
  }
}
