import { randomUUID } from 'node:crypto';
import { DOOR_S, loadSecret, PICKUP_S, readPickupId, RETURN_S, sign, STATUSES, STEP_S, type CourierEvent, type Pickup } from '../courier-shared';

// The stand-in courier company. Only our bridge invokes it, three ways:
// 1. A booking ({ pickupId }). It then plays out the journey, reporting every step to the bridge's webhook, signed.
//    The bridge answers each report with { stop } once the swap is over.
// 2. The driver's app ({ driver: { pickupId, side, kind: 'not_collected' | 'not_home' | 'refused', reason } }):
//    reports a missed pickup, nobody home (it tries again), or a parcel turned away at the door, to the webhook.
// 3. A return ({ returnTo: { pickupId, sides } }): collected parcels go back to their senders.
const secret = await loadSecret();
const sleep = (s: number) => new Promise((r) => setTimeout(r, s * 1000));

// Send one signed report. Like a real courier, keep trying when our side is down or busy (no answer, 5xx, 429):
// 1, 2, 4, 8 and 16 seconds apart. Any other answer is final.
async function report(p: Pickup, side: Pickup['sides'][number], status: CourierEvent['status'], reason?: string) {
  const event: CourierEvent = { ref: p.ref, side, status, at: new Date().toISOString(), ...(reason ? { reason } : {}) };
  const body = JSON.stringify(event);
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const res = await fetch(p.callback, { method: 'POST', headers: { 'content-type': 'application/json', 'x-courier-signature': sign(secret, body) }, body });
      if (res.status < 500 && res.status !== 429) {
        const answer = (await res.json().catch(() => ({}))) as { stop?: boolean; error?: string };
        return { ok: res.ok, status: res.status, stop: Boolean(answer.stop), error: answer.error };
      }
    } catch { /* no answer: try again */ }
    await sleep(2 ** attempt);
  }
  return { ok: false, status: 503, stop: false, error: 'Webhook unreachable' };
}

// Stop when our side says the swap is over, or rejects the signature (retrying can't fix that). A report that still
// failed after the retries doesn't end the journey: the parcel keeps moving and the next report may get through.
const finished = (r: Awaited<ReturnType<typeof report>>) => r.stop || r.status === 401;

// One booking's journey. Parcels are collected one at a time, a step apart, as a driver's route would: the first
// waits at the hub for the second. Then hubs, transit, out for delivery, the door, then delivered (unless refused).
async function run(pickupId: string) {
  const p = readPickupId(secret, pickupId);
  if (!p) return;
  for (const side of p.sides) {
    await sleep(PICKUP_S);
    if (finished(await report(p, side, 'picked_up'))) return;
  }
  for (const status of STATUSES.slice(1)) {
    await sleep(STEP_S);
    for (const side of p.sides) if (finished(await report(p, side, status))) return;
  }
  await sleep(DOOR_S);
  for (const side of p.sides) if (finished(await report(p, side, 'delivered'))) return;
}

// Return to sender: our bridge calls off a collected parcel (the other one wasn't collected), and it goes back from
// the hub to whoever sent it, reported like the trip out.
async function sendBack(pickupId: string, sides: Pickup['sides']) {
  const p = readPickupId(secret, pickupId);
  if (!p) return;
  const back = sides.filter((s) => p.sides.includes(s));
  for (const status of ['returning', 'returned'] as const) {
    await sleep(RETURN_S);
    for (const side of back) await report(p, side, status);
  }
}

export const handler = async (event: any) => {
  // The driver's app: a missed pickup or a parcel refused at the door. Only our bridge can invoke this function (no
  // public URL), and in the demo it passes on the "Demo tools" buttons after checking who pressed them.
  if (event?.driver) {
    const { pickupId, side, kind, reason } = event.driver;
    const p = readPickupId(secret, pickupId);
    if (!p || !p.sides.includes(side)) return { ok: false, error: 'No such pickup' };
    const status = ({ not_collected: 'pickup_failed', not_home: 'attempt_failed', refused: 'refused' } as const)[kind as 'not_collected'] ?? null;
    if (!status) return { ok: false, error: 'kind must be not_collected, not_home or refused' };
    const r = await report(p, side, status, String(reason ?? '').slice(0, 300) || undefined);
    return r.ok ? { ok: true, report: randomUUID() } : { ok: false, error: r.error ?? 'The report was not accepted.' };
  }
  // A booking, or a return, from our bridge (invoked asynchronously, so these can take their time).
  if (event?.returnTo) await sendBack(event.returnTo.pickupId, event.returnTo.sides ?? []);
  else if (event?.pickupId) await run(event.pickupId);
  return { ok: true };
};
