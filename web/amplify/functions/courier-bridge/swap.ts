// @ts-ignore -- plain JS shared with the app: the server judges a request with the same rules the app shows
import { depositFor, journey, PICKUP_COURIERS, quote, SIZES, SLOTS, trackingId } from '../../../src/shipping.js';
import { change, client, legsOf, now, other, parse, profileOf, sideOf, subOf, type Side } from './store';

// Everything a person does to a request, checked here before it's written. The apps can only read requests, so a
// payment, a delivery or a finished swap can't be faked from the browser: this is the only way in.

const fail = (message: string): never => { throw new Error(message); };
const clip = (s: unknown, n: number) => String(s ?? '').trim().slice(0, n);

// Ask for someone's gift. Who you are, your name and city, and the gift's details come from the server, not the app.
export async function askFor(giftId: string, note: string | null | undefined, sub: string | null) {
  const { data: g } = await client.models.Gift.get({ id: giftId });
  const owner = (g as any)?.owner as string | undefined;
  if (!g || !owner || g.taken) fail('That gift is no longer available.');
  if (subOf(owner) === sub) fail("That's your own gift.");
  const me = await profileOf(sub);
  if (!me?.owner) fail('Your profile is not set up yet. Reload and try again.');
  const { data, errors } = await client.models.Ask.create({
    giftId, giftTitle: g!.title, giftOwner: owner!, ownerName: g!.ownerName, giftKind: g!.kind ?? 'physical',
    asker: me.owner, askerName: me.name ?? null, askerCity: me.city ?? null, note: clip(note, 300) || null,
    status: 'sent', parties: [me.owner, owner!], rev: 0,
  } as any);
  if (errors?.length) fail(errors[0].message);
  return data?.id ?? null;
}

// Remove a request: the same moments the app offers it (before or instead of a handover, never during one).
export async function removeAsk(askId: string, sub: string | null) {
  const { data: a } = await client.models.Ask.get({ id: askId });
  if (!a) return null;
  const side = sideOf(a, sub) ?? fail('That request is not yours.');
  const allowed = side === 'owner' ? ['declined', 'cancelled'] : ['sent', 'seen', 'rejected', 'declined', 'cancelled'];
  if (!allowed.includes(a.status)) fail("This request can't be removed now.");
  await client.models.Ask.delete({ id: askId });
  return askId;
}

// Who may move a request to which status, and from where. Cancelling is checked separately (only before pickup).
const ANSWERS: Record<string, [Side, string[]]> = {
  seen: ['owner', ['sent']],
  given: ['owner', ['sent', 'seen', 'rejected']],
  declined: ['owner', ['sent', 'seen', 'rejected']],
  proposed: ['owner', ['sent', 'seen', 'rejected']],
  accepted: ['asker', ['proposed']],
  rejected: ['asker', ['proposed']],
};

// One change from the app, as fields. Returns the fields actually written (the server sets times, prices, amounts).
async function judge(a: any, side: Side, f: Record<string, any>) {
  if (f.status === 'done') delete f.status; // finished is worked out here, never taken from the app
  const keys = Object.keys(f);
  if (!keys.length) fail('Nothing to change.');
  const only = (...allowed: string[]) => {
    const bad = keys.filter((k) => !allowed.includes(k));
    if (bad.length) fail(`Not allowed: ${bad.join(', ')}.`);
  };
  const legs = legsOf(a);
  const j: any = journey(a, legs);
  const o = other(side);

  // Answers to a request, and cancelling.
  if ('status' in f) {
    if (f.status === 'cancelled') {
      only('status');
      if (!['accepted', 'given'].includes(a.status) || j.phase !== 'setup') fail("It can't be cancelled now: the handover has started.");
      return { status: 'cancelled' };
    }
    const rule = ANSWERS[f.status];
    if (!rule || rule[0] !== side || !rule[1].includes(a.status)) fail(`You can't change this request to "${f.status}" now.`);
    if (f.status === 'proposed') {
      only('status', 'offerId', 'offerTitle', 'offerKind');
      const { data: g } = await client.models.Gift.get({ id: f.offerId });
      if (!g || subOf((g as any).owner) !== subOf(a.asker) || g.taken) fail("That isn't one of their gifts on the market.");
      return { status: 'proposed', offerId: g!.id, offerTitle: g!.title, offerKind: g!.kind ?? 'physical' };
    }
    only('status');
    return { status: f.status };
  }

  if (!['accepted', 'given'].includes(a.status)) fail('This request is not in a handover.');
  const sending = legs.find((l) => l.from === side);
  const getting = legs.find((l) => l.to === side);

  // The receiver of a code says whether it works. Parcels are the courier's to report, never the app's.
  if (keys.some((k) => /(Got|Issue)$/.test(k))) {
    only(`${side}Got`, `${side}Issue`);
    const legacy = getting && !getting.digital && a[`${getting.from}SentAt`] && !a[`${getting.from}Ship`];
    if (!getting || !(getting.digital || legacy)) fail('Parcels are confirmed by the courier at the door.');
    if (getting!.digital && !['door', 'transit'].includes(j.phase)) fail('The code has not been handed over yet.');
    if (a[`${side}Got`]) fail('You already answered.');
    const got = f[`${side}Got`];
    if (got !== 'ok' && got !== 'problem') fail('Say whether it works.');
    const fields: Record<string, unknown> = { [`${side}Got`]: got };
    if (got === 'problem') fields[`${side}Issue`] = clip(f[`${side}Issue`], 300) || fail("Say what's wrong.");
    const next = { ...a, ...fields };
    if (legs.every((l) => next[`${l.to}Got`] === 'ok')) fields.status = 'done';
    return fields;
  }

  // Everything below is setting up the handover: only until the courier is booked.
  if (j.phase !== 'setup') fail('The handover is already under way.');

  // Your deposit, in a swap: the low end of your own gift's value, capped. The amount is worked out here.
  if (keys.includes(`${side}Deposit`)) {
    only(`${side}Deposit`);
    if (legs.length < 2) fail('Deposits are for swaps.');
    if (parse(a[`${side}Deposit`])?.paidAt) fail('Your deposit is already paid.');
    const { data: g } = await client.models.Gift.get({ id: side === 'owner' ? a.giftId : a.offerId });
    const amount = depositFor([g?.valueLo ?? 0]);
    return { [`${side}Deposit`]: JSON.stringify({ amount, paidAt: now() }) };
  }

  // Where your parcel is delivered: your saved address. Only its PIN code goes on the request.
  if (keys.includes(`${side}Pin`)) {
    only(`${side}Pin`);
    if (!getting || getting.digital) fail('Nothing is being posted to you.');
    const me = await profileOf(subOf(side === 'owner' ? a.giftOwner : a.asker));
    if (!me?.address || !me?.pin) fail('Save your address first.');
    return { [`${side}Pin`]: me.pin };
  }

  // A free gift's shipping, paid by its receiver.
  if (keys.includes(`${o}Ship`)) {
    only(`${o}Ship`);
    const ship = parse(a[`${o}Ship`]);
    if (!getting || getting.digital || !ship || ship.payer !== 'receiver') fail('That shipping is not yours to pay.');
    if (ship.paidAt) fail('That shipping is already paid.');
    return { [`${o}Ship`]: JSON.stringify({ ...ship, paidAt: now() }) };
  }

  // What you send: a code, or a parcel's pickup (packing photo, courier, size, slot). Price and payer set here.
  if (!sending) fail('You are not sending anything in this request.');
  if (a[`${side}SentAt`]) fail('Already handed over.');
  if (sending!.digital) {
    only(`${side}Code`, `${side}SentAt`);
    const code = clip(f[`${side}Code`], 120) || fail('Enter the code.');
    return { [`${side}Code`]: code, [`${side}SentAt`]: now() };
  }
  only(`${side}Proof`, `${side}Courier`, `${side}Tracking`, `${side}SentAt`, `${side}Ship`);
  const proof = String(f[`${side}Proof`] ?? '');
  if (!new RegExp(`^gifts/[^/]+/proof-${a.id}-${side}\\.jpg$`).test(proof)) fail('Add a photo of the item you are packing.');
  const want = parse(f[`${side}Ship`]) ?? {};
  const courier = PICKUP_COURIERS.find((c: any) => c.name === want.courier)?.name ?? fail('Pick a courier.');
  const size = SIZES.find((s: any) => s.id === want.size)?.id ?? fail('Pick a parcel size.');
  const slot = SLOTS.includes(want.slot) ? want.slot : fail('Pick a pickup slot.');
  const day = /^\d{4}-\d{2}-\d{2}$/.test(want.day ?? '') ? want.day : fail('Pick a pickup day.');
  const toPin = a[`${o}Pin`] ?? fail('They have not chosen a delivery address yet.');
  const [from, to] = await Promise.all([profileOf(subOf(a[side === 'owner' ? 'giftOwner' : 'asker'])), profileOf(subOf(a[o === 'owner' ? 'giftOwner' : 'asker']))]);
  if (!from?.address || !from?.pin) fail('Save your pickup address first.');
  const q = quote(courier, size, from!.city, to?.city, from!.pin, toPin);
  const payer = a.status === 'given' ? 'receiver' : 'sender';
  const at = now();
  const ship = { courier, size, day, slot, price: q.price, days: q.days, payer, bookedAt: at, paidAt: payer === 'sender' ? at : null };
  return {
    [`${side}Proof`]: proof, [`${side}Courier`]: courier, [`${side}Tracking`]: trackingId(), [`${side}SentAt`]: at,
    [`${side}Ship`]: JSON.stringify(ship),
  };
}

// Apply one change from the app. Returns the request as written.
export async function updateSwap(askId: string, fieldsJson: string, sub: string | null) {
  const asked = parse(fieldsJson);
  if (!asked || typeof asked !== 'object') fail('Bad change.');
  return change(askId, async (a) => {
    const side = sideOf(a, sub) ?? fail('That request is not yours.');
    return judge(a, side, { ...asked });
  });
}
