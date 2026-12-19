import { randomUUID } from 'node:crypto';
import { GetFunctionUrlConfigCommand, InvokeCommand, LambdaClient } from '@aws-sdk/client-lambda';
// @ts-ignore -- plain JS shared with the app
import { journey } from '../../../src/shipping.js';
import { makePickupId, STATUSES, verify, type CourierEvent } from '../courier-shared';
import { change, legsOf, now, parse, profileOf, subOf, sideOf, type Side } from './store';
import { askFor, removeAsk, updateSwap } from './swap';

// Our server for requests and the courier. Ways in:
// - AppSync mutations from the apps: askFor, updateSwap, removeAsk (swap.ts), and bookCourier: the apps can only read
//   requests, so every change is checked here first.
// - the webhook (this function's URL): the courier reports each parcel's progress, signed. Each report is written to
//   the request through AppSync, so both people's apps update live. The answer tells the courier when to stop.
const lambda = new LambdaClient({});
const secret = process.env.COURIER_SECRET ?? '';

type Courier = { pickupId: string; bookedAt: string; events: Partial<Record<Side, { s: string; at: string; reason?: string }[]>> };

// Over once the swap ends: cancelled, done, a missed pickup or a parcel refused at the door.
const over = (a: any, c: Courier | null) => ['cancelled', 'done'].includes(a.status)
  || Object.values(c?.events ?? {}).some((list) => list?.some((e) => e.s === 'pickup_failed' || e.s === 'refused'));

let callbackUrl: string | undefined;
const callback = async () => {
  callbackUrl ??= (await lambda.send(new GetFunctionUrlConfigCommand({ FunctionName: process.env.AWS_LAMBDA_FUNCTION_NAME }))).FunctionUrl;
  return callbackUrl ?? '';
};

// Book the courier once every pickup is paid. Either app may ask, and a payment books it straight away: the booking is
// written first, conditionally, so only one of two callers at the same moment books, and the courier is called once.
export async function bookCourier(askId: string, sub: string | null) {
  const booked: { start?: { pickupId: string; shipments: unknown[] } } = {};
  const a = await change(askId, async (a) => {
    if (!sideOf(a, sub)) throw new Error('That request is not yours.');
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

// Each parcel's steps in order. A report for a step the parcel has already passed (a late or repeated delivery of
// an older report) changes nothing.
const RANK: Record<string, number> = Object.fromEntries([...STATUSES, 'delivered'].map((s, i) => [s, i]));

async function webhook(event: any) {
  const reply = (statusCode: number, body: object) => ({ statusCode, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const body = event.isBase64Encoded ? Buffer.from(event.body ?? '', 'base64').toString() : event.body ?? '';
  if (!verify(secret, body, event.headers?.['x-courier-signature'])) return reply(401, { error: 'Bad signature' });
  const e: CourierEvent = JSON.parse(body);
  let answer = { statusCode: 200, body: { stop: false } as object };
  try {
    await change(e.ref, (a) => {
      const c: Courier = parse(a.courier) ?? { pickupId: '', bookedAt: '', events: {} };
      if (over(a, c)) { answer = { statusCode: 200, body: { stop: true } }; return null; }
      const list = c.events[e.side] ?? [];
      const has = (s: string) => list.some((x) => x.s === s);
      const reached = Math.max(-1, ...list.map((x) => RANK[x.s] ?? -1));
      if (e.status === 'pickup_failed' && has('picked_up')) { answer = { statusCode: 409, body: { error: 'Already collected' } }; return null; }
      if (e.status === 'refused' && (!has('at_door') || has('delivered'))) { answer = { statusCode: 409, body: { error: 'Not at the door' } }; return null; }
      if (has(e.status) || (e.status in RANK && RANK[e.status] <= reached)) { answer = { statusCode: 200, body: { stop: false } }; return null; }
      const events = { ...c.events, [e.side]: [...list, { s: e.status, at: e.at, ...(e.reason ? { reason: e.reason } : {}) }] };
      const next: Courier = { ...c, events };
      const to: Side = e.side === 'owner' ? 'asker' : 'owner';
      const fields: Record<string, unknown> = { courier: JSON.stringify(next) };
      if (e.status === 'delivered') fields[`${to}Got`] = 'ok';
      if (e.status === 'refused') {
        fields[`${to}Got`] = 'problem';
        fields[`${to}Issue`] = e.reason ?? 'Refused at the door';
      }
      const after = { ...a, ...fields };
      if (journey(after, legsOf(a)).phase === 'done') fields.status = 'done';
      answer = { statusCode: 200, body: { stop: over({ ...after, ...fields }, next) } };
      return fields;
    });
  } catch (err: any) {
    if (err?.message === 'No such request.') return reply(200, { stop: true });
    return reply(500, { error: err?.message ?? 'Failed' });
  }
  return reply(answer.statusCode, answer.body);
}

export const handler = async (event: any) => {
  if (event?.requestContext?.http) return webhook(event);
  const sub: string | null = event?.identity?.sub ?? event?.identity?.claims?.sub ?? null;
  if (!sub) throw new Error('Log in first.');
  const args = event?.arguments ?? {};
  switch (event?.info?.fieldName ?? event?.fieldName) {
    case 'askFor': return askFor(args.giftId, args.note, sub);
    case 'updateSwap': {
      const a = await updateSwap(args.askId, args.fields, sub);
      // The last payment books the courier straight away, even if both apps are closed.
      if (a && journey(a, legsOf(a)).phase === 'pickup' && !parse(a.courier)?.pickupId) await bookCourier(a.id, sub).catch(() => {});
      return 'ok';
    }
    case 'removeAsk': return removeAsk(args.askId, sub);
    default: return bookCourier(args.askId, sub);
  }
};
