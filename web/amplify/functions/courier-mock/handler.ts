import { randomUUID } from 'node:crypto';
import { DOOR_S, PICKUP_S, readPickupId, sign, STATUSES, STEP_S, type CourierEvent, type Pickup } from '../courier-shared';

// The stand-in courier company. Two ways in:
// 1. Our bridge invokes it with a booking ({ pickupId }). It then plays out the journey, reporting every step to the
//    bridge's webhook, signed. The bridge answers each report with { stop } once the swap is over.
// 2. Its function URL is the driver's app: POST { pickupId, side, kind: 'not_collected' | 'refused', reason }
//    reports a missed pickup or a parcel refused at the door, straight to the webhook.
const secret = process.env.COURIER_SECRET ?? '';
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

// One booking's journey: collect, hubs, transit, out for delivery, the door, then delivered (unless refused).
async function run(pickupId: string) {
  const p = readPickupId(secret, pickupId);
  if (!p) return;
  const steps = [{ wait: PICKUP_S, status: STATUSES[0] }, ...STATUSES.slice(1).map((status) => ({ wait: STEP_S, status }))];
  for (const { wait, status } of steps) {
    await sleep(wait);
    for (const side of p.sides) if (finished(await report(p, side, status))) return;
  }
  await sleep(DOOR_S);
  for (const side of p.sides) if (finished(await report(p, side, 'delivered'))) return;
}

export const handler = async (event: any) => {
  // The driver's app, over HTTP.
  if (event?.requestContext?.http) {
    const reply = (statusCode: number, body: object) => ({ statusCode, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    let req: any;
    try { req = JSON.parse(event.isBase64Encoded ? Buffer.from(event.body ?? '', 'base64').toString() : event.body ?? '{}'); } catch { return reply(400, { error: 'Bad JSON' }); }
    const p = readPickupId(secret, req.pickupId);
    if (!p || !p.sides.includes(req.side)) return reply(404, { error: 'No such pickup' });
    const status = req.kind === 'not_collected' ? 'pickup_failed' : req.kind === 'refused' ? 'refused' : null;
    if (!status) return reply(400, { error: 'kind must be not_collected or refused' });
    const r = await report(p, req.side, status, String(req.reason ?? '').slice(0, 300) || undefined);
    if (!r.ok) return reply(r.status, { error: r.error ?? 'The report was not accepted.' });
    return reply(200, { ok: true, report: randomUUID() });
  }
  // A booking from our bridge (invoked asynchronously, so this can take its time).
  if (event?.pickupId) await run(event.pickupId);
  return { ok: true };
};
