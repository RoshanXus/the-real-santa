import { useEffect, useRef, useState } from 'react';
import { CheckCheck, CreditCard, Landmark, Lock, Smartphone, X } from 'lucide-react';

// The payment window of our stand-in payment gateway (a stand-in for Razorpay, like the stand-in courier). It looks
// and behaves like a gateway's checkout: pick how to pay, pay, wait for the bank, done. It takes no card or bank
// details and no money moves. The server still makes the order first and marks it paid only after this window's Pay.
let ask = null;
export class Closed extends Error {}

// Open the checkout. Resolves once "paid"; rejects with Closed if it's closed first.
export const openCheckout = ({ amount, label }) => new Promise((resolve, reject) => {
  window.dispatchEvent(new CustomEvent('mock-checkout', { detail: { amount, label, resolve, reject } }));
});

const METHODS = [
  { id: 'upi', label: 'UPI', Icon: Smartphone, hint: 'Any UPI app' },
  { id: 'card', label: 'Card', Icon: CreditCard, hint: 'Debit or credit' },
  { id: 'bank', label: 'Netbanking', Icon: Landmark, hint: 'All major banks' },
];
const rs = (n) => `₹${n.toLocaleString('en-IN')}`;

export default function MockCheckout() {
  const ref = useRef(null);
  const [job, setJob] = useState(null);
  const [method, setMethod] = useState('upi');
  const [stage, setStage] = useState('pick'); // pick → paying → paid
  useEffect(() => {
    const open = (e) => { ask = e.detail; setJob(e.detail); setStage('pick'); };
    window.addEventListener('mock-checkout', open);
    return () => window.removeEventListener('mock-checkout', open);
  }, []);
  useEffect(() => { if (job) ref.current?.showModal(); }, [job]);
  if (!job) return null;
  const close = () => ref.current?.close();
  const onClose = () => {
    if (ask && stage !== 'paid') ask.reject(new Closed('Payment window closed. Nothing was charged.'));
    ask = null;
    setJob(null);
  };
  const payNow = () => {
    setStage('paying');
    setTimeout(() => {
      setStage('paid');
      const done = ask;
      ask = null;
      setTimeout(() => { done?.resolve(); setJob(null); }, 800);
    }, 1400);
  };
  return (
    <dialog ref={ref} className="panel checkout" onClose={onClose} onCancel={(e) => stage !== 'pick' && e.preventDefault()}>
      <header className="co-head">
        <div>
          <b>The Real Santa</b>
          <span>{job.label}</span>
        </div>
        {stage === 'pick' && <button type="button" className="icon-btn" aria-label="Close" onClick={close}><X size={18} /></button>}
      </header>
      <p className="co-amount">{rs(job.amount)}</p>
      {stage === 'pick' && (
        <>
          <div className="co-methods" role="radiogroup" aria-label="Pay with">
            {METHODS.map(({ id, label, Icon, hint }) => (
              <button key={id} type="button" role="radio" aria-checked={method === id} className="co-method" onClick={() => setMethod(id)}>
                <Icon size={20} /><span><b>{label}</b><small>{hint}</small></span>
              </button>
            ))}
          </div>
          <button type="button" className="btn primary co-pay" onClick={payNow}>Pay {rs(job.amount)}</button>
        </>
      )}
      {stage === 'paying' && <p className="co-state" role="status"><span className="co-spin" aria-hidden="true" /> Waiting for your {METHODS.find((m) => m.id === method).label === 'UPI' ? 'UPI app' : 'bank'}…</p>}
      {stage === 'paid' && <p className="co-state ok" role="status"><CheckCheck size={22} /> Payment successful</p>}
      <p className="co-foot"><Lock size={12} /> Demo payment gateway, a stand-in for Razorpay. No real money moves.</p>
    </dialog>
  );
}
