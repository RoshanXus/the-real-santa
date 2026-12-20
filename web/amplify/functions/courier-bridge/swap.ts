// @ts-ignore -- plain JS shared with the app: the server judges a request with the same rules the app shows
import { approx, CHECK_MS, couriersFor, journey, moneyFinal, owed, PICKUP_COURIERS, quote, requestOver, settle, shippingRule, SIZES, SLOTS, trackingId } from '../../../src/shipping.js';
import { checkProof, proofExists } from './proof-check.ts';
import { change, client, giftsOf, heldElsewhere, isMe, legsOf, now, other, parse, profileOf, releaseGifts, sideOf, subOf, takeGifts, type Side } from './store.ts';

// Everything a person does to a request, checked here before it's written. The apps can only read requests, so a
// payment, a delivery or a finished swap can't be faked from the browser: this is the only way in.

const fail = (message: string): never => { throw new Error(message); };
const clip = (s: unknown, n: number) => String(s ?? '').trim().slice(0, n);
// Which side the caller is on. Not a party: logged with ids only (no names or emails), enough to tell which account
// a stale tab was really signed in as.
const partyOf = (a: any, sub: string | null) => {
  const side = sideOf(a, sub);
  if (!side) { console.warn('not a party', a.id, 'asker', subOf(a.asker), 'owner', subOf(a.giftOwner), 'caller', sub); fail('That request is not yours.'); }
  return side!;
};

// Ask for someone's gift. Who you are, your name and city, and the gift's details come from the server, not the app.
export async function askFor(giftId: string, note: string | null | undefined, sub: string | null) {
  const { data: g } = await client.models.Gift.get({ id: giftId });
  const owner = (g as any)?.owner as string | undefined;
  if (!g || !owner || g.taken || (await heldElsewhere(giftId, null))) fail('That gift is no longer available.');
  if (isMe(owner, sub)) fail("That's your own gift.");
  if (g!.kind === 'digital') fail('Gift cards and codes are no longer offered.');
  const me = await profileOf(sub);
  if (!me?.owner) fail('Your profile is not set up yet. Reload and try again.');
  // One request per person per gift. The id is made from both, so a double tap (or a second tab, or the dialog
  // reopening after login before your requests have loaded) can't create a second one: DynamoDB refuses an id that
  // already exists, and we hand back the request you already have.
  // After an ended request (no, cancelled, failed), asking again takes the next free id: .2, .3, ...
  let id = `${giftId}.${sub}`;
  for (let n = 2; ; n++) {
    const { data: had } = await client.models.Ask.get({ id });
    if (!had) break;
    if (!requestOver(had)) return had.id;
    if (n > 20) fail('Too many requests for this gift.');
    id = `${giftId}.${sub}.${n}`;
  }
  const { data, errors } = await client.models.Ask.create({
    id, giftId, giftTitle: g!.title, giftOwner: owner!, ownerName: g!.ownerName, giftKind: g!.kind ?? 'physical',
    asker: me.owner, askerName: me.name ?? null, askerCity: me.city ?? null, note: clip(note, 300) || null,
    status: 'sent', parties: [me.owner, owner!], rev: 0,
  } as any);
  if (errors?.length) {
    // Two taps at once: both passed the check above, DynamoDB let only one in. Same answer for both.
    if (/conditional/i.test(errors[0].message) && (await client.models.Ask.get({ id })).data) return id;
    fail(errors[0].message);
  }
  return data?.id ?? null;
}

// Remove a request: the same moments the app offers it (before or instead of a handover, never during one).
export async function removeAsk(askId: string, sub: string | null) {
  const { data: a } = await client.models.Ask.get({ id: askId });
  if (!a) return null;
  const side = partyOf(a, sub);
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
    if (f.status === 'accepted') {
      // The deposits are fixed now, from what both gifts are listed at: a listing edited later can't raise them.
      const [{ data: gift }, { data: offer }] = await Promise.all([client.models.Gift.get({ id: a.giftId }), client.models.Gift.get({ id: a.offerId })]);
      const worth = (g: any) => Math.round(approx([g?.valueLo ?? 0, g?.valueHi ?? 0]));
      return { status: 'accepted', giftValue: worth(gift), offerValue: worth(offer) };
    }
    return { status: f.status };
  }

  // Where to send money owed to you from the other person's deposit (a UPI ID), once the swap is settled.
  if (keys.includes(`${side}Upi`)) {
    only(`${side}Upi`);
    if (!moneyFinal(j)) fail('Wait until the swap is settled.');
    const { payout } = owed(settle(a, legs, side, j));
    if (payout <= 0) fail('Nothing is owed to you.');
    if (a[`${side}Payout`]) fail('Already on its way.');
    const upi = clip(f[`${side}Upi`], 80);
    if (!/^[\w.-]{2,}@[a-zA-Z]{2,}$/.test(upi)) fail('Enter a UPI ID like name@okbank.');
    return { [`${side}Payout`]: JSON.stringify({ amount: payout, upi, at: now() }) };
  }

  if (!['accepted', 'given'].includes(a.status)) fail('This request is not in a handover.');
  const sending = legs.find((l) => l.from === side);
  const getting = legs.find((l) => l.to === side);

  // The receiver's check: once the courier has delivered the parcel, within the check time (couriers don't open boxes
  // at the door, so the receiver opens it and reports).
  if (keys.some((k) => /(Got|Issue)$/.test(k))) {
    only(`${side}Got`, `${side}Issue`);
    if (!getting) fail('Nothing is coming to you.');
    // Reported first doesn't mean right: in a swap, the person whose parcel was reported can dispute it until the
    // parcels are back home. Two problem reports make a dispute, and every deposit waits for a review.
    const dispute = j.phase === 'refused' && j.swap && !j.dispute && !j.returned && j.refused.includes(side);
    if (dispute) {
      only(`${side}Got`, `${side}Issue`);
      if (f[`${side}Got`] !== 'problem') fail('Say what you disagree with.');
      return { [`${side}Got`]: 'problem', [`${side}Issue`]: clip(f[`${side}Issue`], 300) || fail('Say what you disagree with.') };
    }
    if (['done', 'pickup-failed', 'refused'].includes(j.phase)) fail('This swap is already settled.');
    const legacy = a[`${getting!.from}SentAt`] && !a[`${getting!.from}Ship`];
    if (!legacy) {
      const deliveredAt = (parse(a.courier)?.events?.[getting!.from] ?? []).find((e: any) => e.s === 'delivered')?.at;
      if (!deliveredAt) fail('Check it once it has been delivered.');
      if (Date.now() > Date.parse(deliveredAt) + CHECK_MS) fail('The time to report a problem has passed, so it counts as accepted.');
    }
    if (a[`${side}Got`]) fail('You already answered.');
    const got = f[`${side}Got`];
    if (got !== 'ok' && got !== 'problem') fail('Say whether it matches.');
    const fields: Record<string, unknown> = { [`${side}Got`]: got };
    if (got === 'problem') fields[`${side}Issue`] = clip(f[`${side}Issue`], 300) || fail("Say what's wrong.");
    if (journey({ ...a, ...fields }, legs).phase === 'done') fields.status = 'done';
    return fields;
  }

  // Everything below is setting up the handover: only until the courier is booked.
  if (j.phase !== 'setup') fail('The handover is already under way.');

  // Deposits and shipping are paid through payStart / payCheck (pay.ts), never marked paid from here.
  if (keys.some((k) => /Deposit$/.test(k))) fail('Pay the deposit with the Pay button.');

  // Where your parcel is delivered: your saved address. Only its PIN code goes on the request.
  if (keys.includes(`${side}Pin`)) {
    only(`${side}Pin`);
    if (!getting) fail('Nothing is being posted to you.');
    const me = await profileOf(subOf(side === 'owner' ? a.giftOwner : a.asker));
    if (!me?.address || !me?.pin) fail('Save your address first.');
    return { [`${side}Pin`]: me.pin };
  }

  // What you send: a parcel's pickup (packing photo, courier, size, slot). Price and payer set here.
  if (!sending) fail('You are not sending anything in this request.');
  if (a[`${side}SentAt`]) fail('Already handed over.');
  only(`${side}Proof`, `${side}Courier`, `${side}Tracking`, `${side}SentAt`, `${side}Ship`);
  const proof = String(f[`${side}Proof`] ?? '');
  if (!new RegExp(`^gifts/[^/]+/proof-${a.id}-${side}\\.jpg$`).test(proof) || !(await proofExists(proof))) fail('Add a photo of the item you are packing.');
  const want = parse(f[`${side}Ship`]) ?? {};
  // What couriers will carry: nothing flammable or pressurised; batteries by road only.
  const { data: gift } = await client.models.Gift.get({ id: side === 'owner' ? a.giftId : a.offerId });
  const rule = shippingRule(gift);
  if (rule?.kind === 'blocked') fail(rule.note);
  if (!PICKUP_COURIERS.some((c: any) => c.name === want.courier)) fail('Pick a courier.');
  const courier = couriersFor(gift).find((c: any) => c.name === want.courier)?.name ?? fail(rule?.note ?? 'Pick a courier.');
  const size = SIZES.find((s: any) => s.id === want.size)?.id ?? fail('Pick a parcel size.');
  const slot = SLOTS.includes(want.slot) ? want.slot : fail('Pick a pickup slot.');
  const day = /^\d{4}-\d{2}-\d{2}$/.test(want.day ?? '') ? want.day : fail('Pick a pickup day.');
  // Both pickups on the same day, so the parcels travel together (couriers can't hold one back for the other).
  const theirDay = parse(a[`${o}Ship`])?.day;
  if (theirDay && theirDay !== day) fail('Pick the same day as their pickup, so both parcels travel together.');
  const toPin = a[`${o}Pin`] ?? fail('They have not chosen a delivery address yet.');
  const [from, to] = await Promise.all([profileOf(subOf(a[side === 'owner' ? 'giftOwner' : 'asker'])), profileOf(subOf(a[o === 'owner' ? 'giftOwner' : 'asker']))]);
  if (!from?.address || !from?.pin) fail('Save your pickup address first.');
  const q = quote(courier, size, from!.city, to?.city, from!.pin, toPin);
  const payer = a.status === 'given' ? 'receiver' : 'sender';
  const at = now();
  const ship = { courier, size, day, slot, price: q.price, days: q.days, payer, bookedAt: at, paidAt: null };
  // Amazon Rekognition compares the packing photo with the listing photo; the receiver sees what it found.
  const check = await checkProof(proof, (gift as any)?.photoPath, gift?.title ?? (side === 'owner' ? a.giftTitle : a.offerTitle) ?? '');
  // The booking waits for its payment, through the payment gateway (pay.ts).
  return {
    [`${side}ProofCheck`]: check ? JSON.stringify(check) : null,
    [`${side}Proof`]: proof, [`${side}Courier`]: courier, [`${side}Tracking`]: trackingId(), [`${side}SentAt`]: at,
    [`${side}Ship`]: JSON.stringify(ship),
  };
}

// Apply one change from the app. Returns the request as written.
export async function updateSwap(askId: string, fieldsJson: string, sub: string | null) {
  const asked = parse(fieldsJson);
  if (!asked || typeof asked !== 'object') fail('Bad change.');
  // Agreeing takes the gifts off the market first, on the server: if one was just promised to someone else, this
  // agreement is refused. If the agreement itself then fails, they go back.
  const promising = asked.status === 'accepted' || asked.status === 'given';
  let gifts: string[] = [];
  if (promising) {
    const { data: a } = await client.models.Ask.get({ id: askId });
    if (!a) fail('No such request.');
    partyOf(a, sub);
    for (const id of giftsOf(a, asked.status)) if (await heldElsewhere(id, askId)) fail('That gift was just promised to someone else.');
    gifts = await takeGifts(giftsOf(a, asked.status), askId);
  }
  try {
    const written = await change(askId, async (a) => {
      const side = partyOf(a, sub);
      return judge(a, side, { ...asked });
    });
    if (asked.status === 'cancelled') await releaseGifts(giftsOf(written), askId);
    return written;
  } catch (e) {
    if (promising) await releaseGifts(gifts, askId).catch(() => {});
    throw e;
  }
}
