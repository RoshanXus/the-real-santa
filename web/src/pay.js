import { payCheck, payStart } from './cloud';
import { Closed, openCheckout } from './MockCheckout';

export { Closed };

// Razorpay's own checkout, used only if the server has Razorpay test keys. Loaded only when someone pays.
let checkout = null;
const loadCheckout = () => (checkout ??= new Promise((resolve, reject) => {
  const s = document.createElement('script');
  s.src = 'https://checkout.razorpay.com/v1/checkout.js';
  s.onload = () => resolve(window.Razorpay);
  s.onerror = () => { checkout = null; reject(new Error("Couldn't reach the payment gateway. Check your connection and try again.")); };
  document.head.appendChild(s);
}));

const razorpayCheckout = async (start, { name, email }) => {
  const Razorpay = await loadCheckout();
  return new Promise((resolve, reject) => {
    new Razorpay({
      key: start.key, order_id: start.orderId, amount: start.amount, currency: 'INR',
      name: 'The Real Santa', description: start.label, prefill: { name: name ?? '', email: email ?? '' },
      theme: { color: '#1f4d3a' }, handler: resolve,
      modal: { ondismiss: () => reject(new Closed('Payment window closed. Nothing was charged.')) },
    }).open();
  });
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Pay for one thing on a request. The server sets the amount and makes the order; after the checkout, the server checks
// the order with the gateway before marking it paid. Resolves 'paid', or 'pending' if the gateway is still confirming
// (the server checks again every 5 minutes). Rejects with Closed if the window was closed before paying.
export async function pay(askId, field, who = {}) {
  const start = JSON.parse(await payStart(askId, field));
  if (start.paid) return 'paid'; // nothing to pay
  if (start.demo) await openCheckout({ amount: start.amount / 100, label: start.label });
  else await razorpayCheckout(start, who);
  for (let i = 0; i < 5; i++) {
    if ((await payCheck(askId, field)) === 'paid') return 'paid';
    await sleep(1500);
  }
  return 'pending';
}
