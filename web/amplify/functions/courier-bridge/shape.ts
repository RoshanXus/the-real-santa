// The shape of a request, and the rules for taking gifts off the market. No AWS here, so the tests can use it.
// @ts-ignore -- plain JS shared with the app
import { journey } from '../../../src/shipping.js';

export type Side = 'owner' | 'asker';
export const other = (s: Side): Side => (s === 'owner' ? 'asker' : 'owner');
export const now = () => new Date().toISOString();
export const parse = (s?: string | null) => { try { return s ? JSON.parse(s) : null; } catch { return null; } };

// Owner values are "<sub>" or "<sub>::<username>"; the sub (the user's ID) alone is unique, so match on it.
export const subOf = (owner?: string | null) => owner?.split('::')[0] ?? null;
// Is this stored owner value the caller? Amplify stores either "<sub>::<username>" or the username alone, and for a
// Google login the username ("google_…") is not the sub: match the caller against every part, never just the first.
export const isMe = (stored?: string | null, who?: string | null) => Boolean(stored && who && stored.split('::').includes(who));
export const sideOf = (a: any, sub: string | null): Side | null => {
  if (!sub) return null;
  if (isMe(a.giftOwner, sub)) return 'owner';
  if (isMe(a.asker, sub)) return 'asker';
  return null;
};

// Each gift going one way: the owner's gift to the asker and, in a swap, the asker's offer to the owner.
export const legsOf = (a: any): { from: Side; to: Side; kind: string; digital: boolean }[] => {
  const leg = (from: Side, kind: string | null) => ({ from, to: other(from), kind: kind ?? 'physical', digital: kind === 'digital' });
  return [leg('owner', a.giftKind), ...(a.offerId && a.status !== 'given' ? [leg('asker', a.offerKind)] : [])];
};

// The gifts a request promises: the owner's, and in a swap the asker's offer.
export const giftsOf = (a: any, status = a.status) => [a.giftId, status === 'given' || !a.offerId ? null : a.offerId].filter(Boolean) as string[];
// Does this request hold the gift? Agreed, given or finished, and not called off. Requests are written only by the
// swap server, so unlike a gift's own "taken" flag (its owner can edit their listing), this can't be faked.
export const holdsGift = (a: any, giftId: string) => ['accepted', 'given', 'done'].includes(a.status)
  && giftsOf(a).includes(giftId)
  && !['pickup-failed', 'refused'].includes(journey(a, legsOf(a)).phase);

// A conditional write to one gift: true if written, false if its condition failed.
export type GiftWrite = (input: Record<string, unknown>, condition: Record<string, unknown>) => Promise<boolean>;

// Returns the gifts this call took (not ones already promised to this request), so a failed change undoes only those.
export async function takeWith(write: GiftWrite, ids: string[], askId: string) {
  const fresh: string[] = [];
  for (const id of ids) {
    const free = { or: [{ taken: { attributeExists: false } }, { taken: { eq: false } }] };
    if (await write({ id, taken: true, takenFor: askId }, free)) { fresh.push(id); continue; }
    if (await write({ id, taken: true }, { takenFor: { eq: askId } })) continue; // already ours
    await releaseWith(write, fresh, askId);
    throw new Error('That gift was just promised to someone else.');
  }
  return fresh;
}
export async function releaseWith(write: GiftWrite, ids: string[], askId: string) {
  for (const id of ids) await write({ id, taken: false, takenFor: null }, { takenFor: { eq: askId } });
}
