import { randomUUID } from 'node:crypto';

// The payment gateway. In this demo it's a stand-in for Razorpay, like the stand-in courier: orders, payments and
// refunds behave the way Razorpay's do (an order first, the payment checked on the server, refunds to the payment),
// but no money moves and no keys are needed. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET (test keys only) on this
// function and the same calls go to Razorpay itself.
const keyId = process.env.RAZORPAY_KEY_ID ?? '';
const keySecret = process.env.RAZORPAY_KEY_SECRET ?? '';
export const razorpayOn = keyId.startsWith('rzp_test_') && keySecret.length > 8;
export const razorpayKey = razorpayOn ? keyId : null;

const auth = 'Basic ' + Buffer.from(`${keyId}:${keySecret}`).toString('base64');

async function call(path: string, method = 'GET', body?: unknown): Promise<any> {
  const res = await fetch(`https://api.razorpay.com/v1${path}`, {
    method,
    headers: { authorization: auth, 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const out: any = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out?.error?.description ?? `Razorpay said ${res.status}.`);
  return out;
}

const demo = (id: string) => id.startsWith('demo_');

// Amounts are in rupees here and in paise at Razorpay.
export const createOrder = async (rupees: number, receipt: string, notes: Record<string, string>): Promise<{ id: string }> =>
  razorpayOn
    ? call('/orders', 'POST', { amount: Math.round(rupees * 100), currency: 'INR', receipt: receipt.slice(0, 40), notes })
    : { id: `demo_order_${randomUUID().slice(0, 13)}` };

// The order's successful payment, if any. A payment that is only authorised is captured here (an account can be set
// to capture by hand), so the money is really taken before the swap goes ahead. The stand-in gateway's checkout only
// asks once its Pay button was pressed, so its order counts as paid.
export async function paidPayment(orderId: string): Promise<{ id: string } | null> {
  if (demo(orderId)) return { id: `demo_pay_${randomUUID().slice(0, 13)}` };
  const { items = [] } = await call(`/orders/${orderId}/payments`);
  const captured = items.find((p: any) => p.status === 'captured');
  if (captured) return { id: captured.id };
  const authorized = items.find((p: any) => p.status === 'authorized');
  if (!authorized) return null;
  await call(`/payments/${authorized.id}/capture`, 'POST', { amount: authorized.amount, currency: 'INR' });
  return { id: authorized.id };
}

// Refund up to `rupees` of one payment, counting what was already refunded: running it twice refunds once.
// Returns the rupees refunded now. (The caller records each side's refund once, so the stand-in needs no ledger.)
export async function refundUpTo(paymentId: string, rupees: number, notes: Record<string, string>) {
  if (demo(paymentId)) return rupees;
  const p = await call(`/payments/${paymentId}`);
  const left = Math.round(rupees * 100) - (p.amount_refunded ?? 0);
  const can = Math.min(left, p.amount - (p.amount_refunded ?? 0));
  if (can <= 0) return 0;
  await call(`/payments/${paymentId}/refund`, 'POST', { amount: can, notes });
  return can / 100;
}
