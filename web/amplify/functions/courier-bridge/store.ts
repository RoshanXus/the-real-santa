import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';
import { getAmplifyDataClientConfig } from '@aws-amplify/backend/function/runtime';
import { env } from '$amplify/env/courier-bridge';
import type { Schema } from '../../data/resource';

// Reading and writing requests from the server. The two people in a request can only read it: every change goes
// through this function, which checks it first. Writes are conditional on the request's revision (rev), so two
// changes at the same moment (both apps, or two courier reports) can't overwrite each other: the later one reads
// the request again and redoes its change.
const { resourceConfig, libraryOptions } = await getAmplifyDataClientConfig(env);
Amplify.configure(resourceConfig, libraryOptions);
export const client = generateClient<Schema>();

export * from './shape.ts';
import { holdsGift, parse, subOf, releaseWith, takeWith } from './shape.ts';

// A person's private profile row (name, city, address, PIN). Pages through every row: a filtered list only filters
// one page at a time. If a first login left two rows, the filled one wins.
export async function profileOf(sub: string | null) {
  if (!sub) return null;
  const rows: any[] = [];
  let nextToken: string | null | undefined = null;
  do {
    const res: any = await client.models.UserState.list({ filter: { owner: { beginsWith: sub } } as any, limit: 1000, nextToken });
    rows.push(...res.data.filter((r: any) => subOf(r.owner) === sub));
    nextToken = res.nextToken;
  } while (nextToken);
  return rows.find((r) => r.address) ?? rows.find((r) => r.name) ?? rows[0] ?? null;
}

const FIELDS = `id giftId giftTitle giftOwner ownerName asker askerName askerCity note status offerId offerTitle giftKind offerKind giftValue offerValue
  ownerProof ownerProofCheck askerProofCheck ownerCourier ownerTracking ownerCode ownerSentAt askerProof askerCourier askerTracking
  askerCode askerSentAt askerGot askerIssue ownerGot ownerIssue ownerShip askerShip askerPin ownerPin askerDeposit ownerDeposit
  ownerRefund askerRefund ownerPayout askerPayout courier rev parties createdAt updatedAt`;
// Every field comes back: the apps' live updates carry exactly what the write selects, so nothing may be left out.
const UPDATE = `mutation SaveAsk($input: UpdateAskInput!, $condition: ModelAskConditionInput) {
  updateAsk(input: $input, condition: $condition) { ${FIELDS} }
}`;

// One request. A failed read says why (say, AppSync briefly unreachable) instead of looking like a missing request.
export async function getAsk(id: string) {
  const { data, errors } = await client.models.Ask.get({ id });
  if (errors?.length) throw new Error(errors[0].message);
  return data as any;
}

class Conflict extends Error {}

// Gifts promised in a swap leave the market, decided here and not by the apps. A gift is taken with a conditional
// write that only succeeds if it's free or already promised to this same request, so two requests accepted at the
// same moment can't both get it (the second is refused). Releasing only frees a gift promised to that request.
const GIFT = `mutation TakeGift($input: UpdateGiftInput!, $condition: ModelGiftConditionInput) {
  updateGift(input: $input, condition: $condition) { id taken takenFor }
}`;
async function giftWrite(input: Record<string, unknown>, condition: Record<string, unknown>) {
  let res: any;
  try { res = await client.graphql({ query: GIFT, variables: { input, condition } } as any); } catch (e: any) { res = e; }
  const errors: any[] = res?.errors ?? [];
  if (errors.some((x) => String(x?.errorType).includes('ConditionalCheckFailed'))) return false;
  if (errors.length) throw new Error(errors[0]?.message ?? 'Saving the gift failed.');
  return true;
}
// Is the gift held by another request? Reads every page: a filtered list filters one page at a time.
export async function heldElsewhere(giftId: string, askId: string | null) {
  let nextToken: string | null | undefined = null;
  do {
    const res: any = await client.models.Ask.list({ filter: { or: [{ giftId: { eq: giftId } }, { offerId: { eq: giftId } }] } as any, limit: 1000, nextToken });
    if (res.data.some((a: any) => a.id !== askId && holdsGift(a, giftId))) return true;
    nextToken = res.nextToken;
  } while (nextToken);
  return false;
}
export const takeGifts = (ids: string[], askId: string) => takeWith(giftWrite, ids, askId);
export const releaseGifts = (ids: string[], askId: string) => releaseWith(giftWrite, ids, askId);

async function save(a: any, fields: Record<string, unknown>) {
  const rev = a.rev ?? 0;
  const condition = a.rev == null ? { rev: { attributeExists: false } } : { rev: { eq: a.rev } };
  let res: any;
  try {
    res = await client.graphql({ query: UPDATE, variables: { input: { ...fields, id: a.id, rev: rev + 1 }, condition } } as any);
  } catch (e: any) {
    res = e;
  }
  const errors: any[] = res?.errors ?? [];
  if (errors.some((x) => String(x?.errorType).includes('ConditionalCheckFailed'))) throw new Conflict();
  if (errors.length) throw new Error(errors[0]?.message ?? 'Saving failed.');
  if (!res?.data?.updateAsk) throw new Error(res?.message ?? 'Saving failed.');
  return res.data.updateAsk;
}

// Read the request, work out the change, write it if nobody else wrote in between; otherwise start again.
// The change function returns the fields to write, or null for "nothing to do". It may throw to refuse.
export async function change(id: string, fn: (a: any) => Promise<Record<string, unknown> | null> | Record<string, unknown> | null) {
  for (let attempt = 0; attempt < 6; attempt++) {
    const { data: a } = await client.models.Ask.get({ id });
    if (!a) throw new Error('No such request.');
    const fields = await fn(a);
    if (!fields) return a as any;
    try {
      return await save(a, fields);
    } catch (e) {
      if (!(e instanceof Conflict)) throw e;
      await new Promise((r) => setTimeout(r, 50 + Math.random() * 150));
    }
  }
  throw new Error('The request is busy. Try again.');
}
