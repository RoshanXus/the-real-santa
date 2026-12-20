import { randomUUID } from 'node:crypto';
import { InvokeCommand, LambdaClient } from '@aws-sdk/client-lambda';
import { GetParameterCommand, SSMClient } from '@aws-sdk/client-ssm';
// @ts-ignore -- plain JS shared with the app
import { journey } from '../../../src/shipping.js';
import { loadSecret, makePickupId, STATUSES, verify, type CourierEvent } from '../courier-shared';
import { change, client, giftsOf, legsOf, now, parse, profileOf, releaseGifts, subOf, sideOf, type Side } from './store';
import { payBack, payCheck, payStart, pendingOrders } from './pay';
import { askFor, removeAsk, updateSwap } from './swap';
import { deliveredUpdate, demoUpdates, sendMail, tell, updatesFor } from './notify';

// Our server for requests and the courier. Ways in:
// - AppSync mutations from the apps: askFor, updateSwap, removeAsk (swap.ts), payStart and payCheck (pay.ts, Razorpay),
//   bookCourier and demoReport: the apps can only read requests, so every change is checked here first.
// - the webhook (POST /courier on API Gateway): the courier reports each parcel's progress, signed. Each report is written to
//   the request through AppSync, so both people's apps update live. The answer tells the courier when to stop.
// - a schedule, every 5 minutes: books any swap whose booking failed, checks payments made with the tab then closed,
//   and sends refunds that are due (see sweep).
// - a direct invoke by the developer (IAM only): removes a test request (see admin).
const lambda = new LambdaClient({});
const secret = await loadSecret();

type Courier = {
  pickupId: string; bookedAt: string; returnOrderedAt?: string;
  events: Partial<Record<Side, { s: string; at: string; reason?: string; charge?: number }[]>>;
};

// Over once the swap ends: cancelled, done, a missed pickup, or a problem reported by a receiver.
const over = (a: any) => ['cancelled', 'done'].includes(a.status) || ['done', 'pickup-failed', 'refused'].includes(journey(a, legsOf(a)).phase);
const calledOff = (a: any) => ['pickup-failed', 'refused'].includes(journey(a, legsOf(a)).phase);

// A called-off swap: ask the courier to send every collected parcel that isn't home yet back to its sender (return to
// origin). Once per swap; the courier's reports on the way back come to the webhook like the trip out.
async function orderReturns(askId: string) {
  const box: { send?: { pickupId: string; sides: Side[] } } = {};
  await change(askId, (a) => {
    box.send = undefined;
    const c: Courier | null = parse(a.courier);
    if (!c?.pickupId || c.returnOrderedAt || !calledOff(a)) return null;
    const sides = ((journey(a, legsOf(a)) as any).returns ?? []).filter((r: any) => r.state === 'waiting').map((r: any) => r.from as Side);
    if (!sides.length) return null;
    box.send = { pickupId: c.pickupId, sides };
    return { courier: JSON.stringify({ ...c, returnOrderedAt: now() }) };
  });
  if (box.send) {
    await lambda.send(new InvokeCommand({ FunctionName: process.env.MOCK_FN, InvocationType: 'Event', Payload: Buffer.from(JSON.stringify({ returnTo: box.send })) }));
  }
}

let callbackUrl: string | undefined;
const callback = async () => {
  // The API Gateway address the courier reports to (see backend.ts), read once per function instance.
  callbackUrl ??= (await new SSMClient({}).send(new GetParameterCommand({ Name: process.env.WEBHOOK_PARAM }))).Parameter?.Value;
  return callbackUrl ?? '';
};

// Book the courier once every pickup is paid. Either app may ask, and a payment books it straight away: the booking is
// written first, conditionally, so only one of two callers at the same moment books, and the courier is called once.
export async function bookCourier(askId: string, sub: string | null) {
  const booked: { start?: { pickupId: string; shipments: unknown[] } } = {};
  const a = await change(askId, async (a) => {
    if (sub && !sideOf(a, sub)) throw new Error('That request is not yours.'); // no sub: the scheduled sweep
    if (parse(a.courier)?.pickupId) return null; // already booked
    const legs = legsOf(a);
    const parcels = legs.filter((l) => !l.digital);
    if (!parcels.length) return null;
    if (journey(a, legs).phase !== 'pickup') throw new Error('Both pickups must be booked and paid first.');
    // The private addresses, from each person's own profile row. They go to the courier, never to the other person.
    const party = { owner: subOf(a.giftOwner), asker: subOf(a.asker) };
    const shipments = await Promise.all(parcels.map(async (l) => {
      const [from, to] = await Promise.all([profileOf(party[l.from]), profileOf(party[l.to])]);
      if (!from?.address || !to?.address) throw new Error('An address is missing, so the courier can’t be booked yet.');
      return { side: l.from, from: { address: from.address, pin: from.pin }, to: { address: to.address, pin: to.pin }, booking: parse(a[`${l.from}Ship`]) };
    }));
    const pickupId = makePickupId(secret, { ref: a.id, sides: parcels.map((l) => l.from), callback: await callback(), n: randomUUID() });
    booked.start = { pickupId, shipments };
    const courier: Courier = { pickupId, bookedAt: now(), events: {} };
    return { courier: JSON.stringify(courier) };
  });
  if (booked.start) {
    const { pickupId, shipments } = booked.start;
    try {
      await lambda.send(new InvokeCommand({ FunctionName: process.env.MOCK_FN, InvocationType: 'Event', Payload: Buffer.from(JSON.stringify({ pickupId, shipments })) }));
    } catch (e) {
      // The courier never heard of it: take the booking back so the next try books again.
      await change(askId, (b) => (parse(b.courier)?.pickupId === pickupId ? { courier: null } : null)).catch(() => {});
      throw e;
    }
  }
  return parse(a.courier)?.pickupId ?? null;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Book now, trying three times. If it still fails (say the courier is down), the sweep tries again later.
async function bookSoon(askId: string, sub: string | null) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try { return await bookCourier(askId, sub); } catch (e: any) {
      if (attempt === 2) console.warn('Booking failed; the sweep will retry', askId, e?.message);
      else await sleep(500 * (attempt + 1));
    }
  }
  return null;
}

// Every 5 minutes: books any fully paid swap with no booking, finishes swaps whose check time passed without a
// problem, and makes sure called-off swaps have their returns ordered.
// Each step is tried for every request even when one fails; failures are counted, and the run then fails as a whole so
// it shows in the error alarm, is retried, and lands in the dead-letter queue if it keeps failing.
async function sweep() {
  let booked = 0;
  let failed = 0;
  const fail = (what: string, id: string) => (err: any) => { failed++; console.warn(what, id, err?.message); };
  let nextToken: string | null | undefined = null;
  do {
    const res: any = await client.models.Ask.list({ filter: { or: ['accepted', 'given', 'done', 'cancelled'].map((s) => ({ status: { eq: s } })) } as any, limit: 1000, nextToken });
    for (const a of res.data) {
      const phase = journey(a, legsOf(a)).phase;
      // Paid, then closed the tab before the app could check: ask Razorpay.
      for (const field of pendingOrders(a)) await payCheck(a.id, field, null).then(async (r) => { if (r === 'paid') await settleUp(a.id, null); }).catch(fail('Payment check failed', a.id));
      // Refunds due and not sent yet (say Razorpay was down when the swap ended).
      if (!(parse(a.ownerRefund)?.at && parse(a.askerRefund)?.at)) await payBack(a.id).catch(fail('Refund failed', a.id));
      // Nobody reported a problem in time: the swap is finished.
      if (phase === 'done') {
        await change(a.id, (b) => (b.status !== 'done' && journey(b, legsOf(b)).phase === 'done' ? { status: 'done' } : null)).catch(fail('Finishing failed', a.id));
        continue;
      }
      // Called off: make sure the courier was asked to send the collected parcels back.
      // Called off or cancelled: its gifts go back on the market.
      if (phase === 'pickup-failed' || phase === 'refused' || a.status === 'cancelled') await releaseGifts(giftsOf(a), a.id).catch(fail('Release failed', a.id));
      if (phase === 'pickup-failed' || phase === 'refused') { await orderReturns(a.id).catch(fail('Return order failed', a.id)); continue; }
      if (parse(a.courier)?.pickupId || phase !== 'pickup') continue;
      if (await bookSoon(a.id, null)) booked++;
    }
    nextToken = res.nextToken;
  } while (nextToken);
  if (failed) throw new Error(`Sweep: ${failed} step(s) failed, ${booked} booked`);
  return { booked };
}

// The "Demo tools" buttons: what a driver would report. Checked like a real courier would: only your own parcel can
// go uncollected, nobody-home only for a parcel out for delivery to you, and a refusal only at your door.
// The courier then reports it to our webhook like any other step. There is no public way to call the courier.
async function demoReport(askId: string, kind: string, reason: string | null | undefined, sub: string) {
  const { data: a } = await client.models.Ask.get({ id: askId });
  if (!a) throw new Error('No such request.');
  const side = sideOf(a, sub);
  if (!side) throw new Error('That request is not yours.');
  const c: Courier | null = parse(a.courier);
  if (!c?.pickupId) throw new Error('The courier has not been booked yet.');
  if (over(a)) throw new Error('This swap is already over.');
  const legs = legsOf(a);
  const events = (s: Side) => c.events?.[s] ?? [];
  let target: Side;
  if (kind === 'not_collected') {
    if (!legs.some((l) => l.from === side && !l.digital)) throw new Error('You have no parcel to be collected.');
    if (events(side).some((e) => e.s === 'picked_up')) throw new Error('Your parcel has already been collected.');
    target = side;
  } else if (kind === 'not_home') {
    // Nobody home when the courier came: a failed delivery attempt. The courier tries again.
    const leg = legs.find((l) => l.to === side && !l.digital);
    if (!leg) throw new Error('No parcel is coming to you.');
    target = leg.from;
    if (!events(target).some((e) => e.s === 'out_for_delivery') || events(target).some((e) => e.s === 'delivered')) throw new Error('That parcel is not out for delivery.');
  } else if (kind === 'refused') {
    const leg = legs.find((l) => l.to === side && !l.digital);
    if (!leg) throw new Error('No parcel is coming to you.');
    target = leg.from;
    if (!events(target).some((e) => e.s === 'at_door') || events(target).some((e) => e.s === 'delivered')) throw new Error('That parcel is not at your door.');
    if (!String(reason ?? '').trim()) throw new Error("Say what's wrong.");
  } else {
    throw new Error('Unknown report.');
  }
  const res = await lambda.send(new InvokeCommand({
    FunctionName: process.env.MOCK_FN, Payload: Buffer.from(JSON.stringify({ driver: { pickupId: c.pickupId, side: target, kind, reason } })),
  }));
  const out = parse(Buffer.from(res.Payload ?? new Uint8Array()).toString()) ?? {};
  if (!out.ok) throw new Error(out.error ?? 'The courier did not accept the report.');
  return 'ok';
}

// Developer-only, for test data: read a request, or remove one and put its gifts back on the market. Needs IAM permission to
// invoke this function directly; the apps can't reach it (AppSync calls always name a mutation).
async function admin(event: any) {
  if (event.admin === 'getAsk') return (await client.models.Ask.get({ id: event.askId })).data;
  if (event.admin === 'webhookUrl') return callback(); // where bookings tell the courier to report
  if (event.admin === 'mailTest') return sendMail(process.env.MAIL_FROM ?? '', { subject: 'Test from The Real Santa', line: 'Swap emails through Amazon SES work.' });
  if (event.admin === 'mailDemo') { // one of each swap email, to the sender's own (verified) address
    const sent: string[] = [];
    for (const u of demoUpdates()) if (await sendMail(process.env.MAIL_FROM ?? '', u)) sent.push(u.subject);
    return sent;
  }
  if (event.admin === 'wipeAll') { // empties every table for a clean end-to-end test; needs the confirm phrase
    if (event.confirm !== 'wipe everything') return { error: 'Pass confirm: "wipe everything".' };
    const deleted: Record<string, number> = {};
    for (const name of ['Ask', 'Gift', 'UserState'] as const) {
      const model: any = client.models[name];
      deleted[name] = 0;
      let nextToken: string | null | undefined;
      do {
        const res: any = await model.list({ limit: 1000, nextToken });
        for (const row of res.data ?? []) { await model.delete({ id: row.id }); deleted[name]++; }
        nextToken = res.nextToken;
      } while (nextToken);
    }
    return deleted;
  }
  if (event.admin !== 'deleteAsk') return { error: 'Unknown admin action' };
  const { data: a } = await client.models.Ask.get({ id: event.askId });
  if (!a) return { deleted: false };
  const released = [a.giftId, a.offerId].filter((id): id is string => Boolean(id));
  for (const id of released) await client.models.Gift.update({ id, taken: false, takenFor: null });
  await client.models.Ask.delete({ id: a.id });
  return { deleted: true, released };
}

// Each parcel's steps in order. A report for a step the parcel has already passed (a late or repeated delivery of
// an older report) changes nothing.
const REPLAY_MS = 60 * 60 * 1000;
const MAX_CHARGE = 2000; // a re-weigh surcharge above this is a mistake, not a parcel
const RANK: Record<string, number> = Object.fromEntries([...STATUSES, 'delivered'].map((s, i) => [s, i]));

async function webhook(event: any) {
  const reply = (statusCode: number, body: object) => ({ statusCode, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const body = event.isBase64Encoded ? Buffer.from(event.body ?? '', 'base64').toString() : event.body ?? '';
  if (!verify(secret, body, event.headers?.['x-courier-signature'])) return reply(401, { error: 'Bad signature' });
  let e: CourierEvent;
  try { e = JSON.parse(body); } catch { return reply(400, { error: 'Bad body' }); }
  // A signed report is only good for an hour: an old one captured and sent again is turned away. (Repeats inside the
  // hour change nothing either: each step counts once.)
  if (!(Math.abs(Date.now() - Date.parse(e.at)) < REPLAY_MS)) return reply(400, { error: 'Report too old' });
  let answer = { statusCode: 200, body: { stop: false } as object };
  let delivered: any = null; // the request, when this report is the parcel's first delivery
  try {
    await change(e.ref, (a) => {
      delivered = null;
      const c: Courier = parse(a.courier) ?? { pickupId: '', bookedAt: '', events: {} };
      const list = c.events[e.side] ?? [];
      const has = (s: string) => list.some((x) => x.s === s);
      const add = (extra: object = {}): Courier => ({ ...c, events: { ...c.events, [e.side]: [...list, { s: e.status, at: e.at, ...extra }] } });
      const ok = (stop: boolean) => { answer = { statusCode: 200, body: { stop } }; };
      // A collected parcel on its way back after the swap was called off. Recorded even though the swap is over.
      if (e.status === 'returning' || e.status === 'returned') {
        if (!calledOff(a) || !has('picked_up') || has(e.status)) { ok(true); return null; }
        ok(e.status === 'returned');
        return { courier: JSON.stringify(add()) };
      }
      if (over(a)) { ok(true); return null; }
      // The courier re-weighed the parcel and charged extra: the sender pays it when the swap settles.
      if (e.status === 'reweighed') {
        const charge = Math.round(Number(e.charge));
        if (has('reweighed') || !(charge > 0) || charge > MAX_CHARGE) { ok(false); return null; }
        ok(false);
        return { courier: JSON.stringify(add({ charge })) };
      }
      // Nobody home: a failed delivery attempt. The courier tries again; it isn't the end of anything.
      if (e.status === 'attempt_failed') {
        if (!has('out_for_delivery') || has('delivered') || list.some((x) => x.s === e.status && x.at === e.at)) { ok(false); return null; }
        ok(false);
        return { courier: JSON.stringify(add()) };
      }
      const reached = Math.max(-1, ...list.map((x) => RANK[x.s] ?? -1));
      if (e.status === 'pickup_failed' && has('picked_up')) { answer = { statusCode: 409, body: { error: 'Already collected' } }; return null; }
      if (e.status === 'refused' && (!has('at_door') || has('delivered'))) { answer = { statusCode: 409, body: { error: 'Not at the door' } }; return null; }
      if (has(e.status) || (e.status in RANK && RANK[e.status] <= reached)) { ok(false); return null; }
      const fields: Record<string, unknown> = { courier: JSON.stringify(add(e.reason ? { reason: e.reason } : {})) };
      // Delivered: the receiver now opens it and has the check time to report a problem (see journey in shipping.js).
      // Turned away at the door, unopened: a problem, and the parcel goes back.
      if (e.status === 'refused') {
        const to: Side = e.side === 'owner' ? 'asker' : 'owner';
        fields[`${to}Got`] = 'problem';
        fields[`${to}Issue`] = e.reason ?? 'Refused at the door';
      }
      const after = { ...a, ...fields };
      if (journey(after, legsOf(a)).phase === 'done') fields.status = 'done';
      ok(over({ ...after, ...fields }));
      if (e.status === 'delivered') delivered = a;
      return fields;
    });
  } catch (err: any) {
    if (err?.message === 'No such request.') return reply(200, { stop: true });
    return reply(500, { error: err?.message ?? 'Failed' });
  }
  if (delivered) await tell(delivered, [deliveredUpdate(delivered, e.side)]); // the receiver: time to open it and check
  // A missed pickup or a refusal calls the swap off: send the collected parcels back.
  if (e.status === 'pickup_failed' || e.status === 'refused') await orderReturns(e.ref).catch((err) => console.warn('Return not ordered', e.ref, err?.message));
  // Finished, or every parcel is back home: refunds go out.
  await payBack(e.ref).catch((err) => console.warn('Refund failed', e.ref, err?.message));
  return reply(answer.statusCode, answer.body);
}

// After a change: the last payment books the courier straight away (even if both apps are closed), a problem sends
// both parcels back, and a finished or cancelled swap gets its refunds.
async function settleUp(askId: string, sub: string | null) {
  const { data: a } = await client.models.Ask.get({ id: askId });
  if (!a) return;
  if (journey(a, legsOf(a)).phase === 'pickup' && !parse(a.courier)?.pickupId) await bookSoon(a.id, sub);
  if (calledOff(a)) {
    await releaseGifts(giftsOf(a), a.id).catch((err) => console.warn('Gifts not released', a.id, err?.message));
    await orderReturns(a.id).catch((err) => console.warn('Return not ordered', a.id, err?.message));
  }
  await payBack(a.id).catch((err) => console.warn('Refund failed', a.id, err?.message));
}

export const handler = async (event: any) => {
  if (event?.requestContext?.http) return webhook(event);
  if (event?.sweep === true) return sweep();
  if (event?.admin) return admin(event);
  // Who is calling, as Amplify writes it into owner fields: the username (for email logins it equals the sub; for a
  // Google login it is "google_…"). isMe() also matches the sub part of "<sub>::<username>" values.
  const sub: string | null = event?.identity?.username ?? event?.identity?.claims?.username ?? event?.identity?.sub ?? event?.identity?.claims?.sub ?? null;
  if (!sub) throw new Error('Log in first.');
  const args = event?.arguments ?? {};
  switch (event?.info?.fieldName ?? event?.fieldName) {
    case 'askFor': {
      const had = (await client.models.Ask.get({ id: `${args.giftId}.${sub}` })).data;
      const id = await askFor(args.giftId, args.note, sub);
      const a = !had && id ? (await client.models.Ask.get({ id })).data : null;
      if (a) await tell(a, updatesFor(null, a)); // the owner hears about a new request by email
      return id;
    }
    case 'updateSwap': {
      const before = (await client.models.Ask.get({ id: args.askId })).data;
      const a = await updateSwap(args.askId, args.fields, sub);
      if (a) await settleUp(a.id, sub);
      if (a && before) await tell(a, updatesFor(before, a));
      return 'ok';
    }
    case 'payStart': return payStart(args.askId, args.field, sub);
    case 'payCheck': {
      const paid = await payCheck(args.askId, args.field, sub);
      if (paid === 'paid') await settleUp(args.askId, sub);
      return paid;
    }
    case 'demoReport': return demoReport(args.askId, args.kind, args.reason, sub);
    case 'removeAsk': return removeAsk(args.askId, sub);
    default: return bookCourier(args.askId, sub);
  }
};
