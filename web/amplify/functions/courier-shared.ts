import { createHmac, timingSafeEqual } from 'node:crypto';
import { GetSecretValueCommand, SecretsManagerClient } from '@aws-sdk/client-secrets-manager';

// What the courier and our bridge agree on, including one shared secret, kept in Secrets Manager.

// The signing secret, read once per function instance. It stays the same across deploys.
export async function loadSecret() {
  const res = await new SecretsManagerClient({}).send(new GetSecretValueCommand({ SecretId: process.env.COURIER_SECRET_ARN }));
  if (!res.SecretString) throw new Error('Courier secret missing');
  return res.SecretString;
}

// A parcel's statuses, in order. Then one of: delivered | refused (at the door) | pickup_failed (before pickup).
// A collected parcel whose swap was called off (the other one wasn't collected) is sent back: returning, returned.
export const STATUSES = ['picked_up', 'at_hub', 'in_transit', 'out_for_delivery', 'at_door'] as const;
// Also: attempt_failed (nobody home; the courier tries again) and reweighed (an extra charge, with its amount).
export type Status = (typeof STATUSES)[number] | 'delivered' | 'refused' | 'pickup_failed' | 'returning' | 'returned' | 'attempt_failed' | 'reweighed';

export type CourierEvent = { ref: string; side: 'owner' | 'asker'; status: Status; at: string; reason?: string; charge?: number };

// The demo clock: seconds, not days.
export const PICKUP_S = 15; // after booking, the courier collects
export const STEP_S = 15; // each step of the journey
export const DOOR_S = 15; // the courier waits at the door while the box is opened
export const RETURN_S = 15; // each step of a parcel's trip back to its sender

export const sign = (secret: string, body: string) => createHmac('sha256', secret).update(body).digest('hex');

export function verify(secret: string, body: string, signature: string | undefined) {
  if (!signature) return false;
  const expected = Buffer.from(sign(secret, body), 'hex');
  const given = Buffer.from(signature, 'hex');
  return expected.length === given.length && timingSafeEqual(expected, given);
}

// The pickup ID carries the booking it belongs to (request id, sides, where to send updates), signed, so the
// courier needs no database of its own and nobody can forge one.
export type Pickup = { ref: string; sides: ('owner' | 'asker')[]; callback: string; n: string };

export function makePickupId(secret: string, p: Pickup) {
  const body = Buffer.from(JSON.stringify(p)).toString('base64url');
  return `${body}.${sign(secret, body)}`;
}

export function readPickupId(secret: string, id: string): Pickup | null {
  const [body, sig] = String(id).split('.');
  if (!body || !verify(secret, body, sig)) return null;
  return JSON.parse(Buffer.from(body, 'base64url').toString());
}
