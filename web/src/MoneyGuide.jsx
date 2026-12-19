import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { settle } from './shipping';

// "How your money works": a short picture walk-through of a swap's money, then "What if…" with real numbers worked
// out by the same rules the app and the server use (settle in shipping.js). Opened from anywhere with openGuide().
export const openGuide = () => window.dispatchEvent(new Event('money-guide'));

const rs = (n) => `₹${Math.abs(n).toLocaleString('en-IN')}`;

// Small pictures in the site's colours. Motion is transform-only and stops for people who prefer less motion.
const Pay = () => (
  <svg viewBox="0 0 220 120" aria-hidden="true">
    <rect x="28" y="10" width="54" height="100" rx="10" fill="var(--ink)" />
    <rect x="34" y="20" width="42" height="74" rx="4" fill="var(--card)" />
    <text x="55" y="58" textAnchor="middle" fontSize="22" fontWeight="700" fill="var(--pine)">₹</text>
    <rect x="40" y="70" width="30" height="12" rx="6" fill="var(--pine)" />
    <path d="M92 60 H140" stroke="var(--ink-soft)" strokeWidth="2" strokeDasharray="4 5" />
    <g className="mg-coins">
      <circle cx="98" cy="60" r="7" fill="var(--marigold)" stroke="var(--ink)" strokeWidth="1.5" />
      <circle cx="118" cy="60" r="7" fill="var(--marigold)" stroke="var(--ink)" strokeWidth="1.5" />
    </g>
    <rect x="148" y="46" width="52" height="46" rx="6" fill="var(--kraft)" stroke="var(--ink)" strokeWidth="2" />
    <path d="M164 46 v-10 a10 10 0 0 1 20 0 v10" fill="none" stroke="var(--pine)" strokeWidth="5" />
    <circle cx="174" cy="66" r="5" fill="var(--pine)" />
    <rect x="172" y="68" width="4" height="12" rx="2" fill="var(--pine)" />
  </svg>
);
const Hold = () => (
  <svg viewBox="0 0 220 120" aria-hidden="true">
    <rect x="70" y="16" width="80" height="88" rx="10" fill="var(--pine)" />
    <rect x="78" y="24" width="64" height="72" rx="6" fill="var(--pine-dark)" />
    <g className="mg-dial">
      <circle cx="110" cy="60" r="16" fill="var(--marigold)" stroke="var(--ink)" strokeWidth="2" />
      <path d="M110 46 V54 M110 66 V74 M96 60 H104 M116 60 H124" stroke="var(--ink)" strokeWidth="2" />
    </g>
    <rect x="16" y="62" width="38" height="34" rx="4" fill="var(--kraft)" stroke="var(--ink)" strokeWidth="2" />
    <path d="M35 62 V96 M16 76 H54" stroke="var(--sindoor)" strokeWidth="4" />
    <rect x="166" y="62" width="38" height="34" rx="4" fill="var(--kraft)" stroke="var(--ink)" strokeWidth="2" />
    <path d="M185 62 V96 M166 76 H204" stroke="var(--sindoor)" strokeWidth="4" />
  </svg>
);
const Travel = () => (
  <svg viewBox="0 0 220 120" aria-hidden="true">
    <path d="M8 100 H212" stroke="var(--ink-soft)" strokeWidth="2" strokeDasharray="10 8" />
    <g className="mg-truck">
      <rect x="40" y="40" width="96" height="48" rx="6" fill="var(--card)" stroke="var(--ink)" strokeWidth="2" />
      <path d="M136 54 H160 L176 70 V88 H136 Z" fill="var(--pine)" stroke="var(--ink)" strokeWidth="2" />
      <rect x="146" y="58" width="14" height="12" rx="2" fill="var(--card)" />
      <rect x="52" y="52" width="32" height="28" rx="3" fill="var(--kraft)" stroke="var(--ink)" strokeWidth="1.5" />
      <path d="M68 52 V80" stroke="var(--sindoor)" strokeWidth="3" />
      <rect x="92" y="52" width="32" height="28" rx="3" fill="var(--kraft)" stroke="var(--ink)" strokeWidth="1.5" />
      <path d="M108 52 V80" stroke="var(--sindoor)" strokeWidth="3" />
      <circle cx="66" cy="92" r="9" fill="var(--ink)" /><circle cx="156" cy="92" r="9" fill="var(--ink)" />
    </g>
  </svg>
);

const STEPS = [
  {
    pic: <Pay />,
    title: 'You pay a deposit, and your own shipping',
    text: 'Before anything ships, you each pay a deposit worth the gift you are getting, plus the courier for your own parcel. Pay by UPI, card or netbanking through the payment gateway (Razorpay in a real launch; a demo one here).',
  },
  {
    pic: <Hold />,
    title: 'The deposit waits',
    text: 'It is not a fee. It waits with us while the parcels travel, so nobody can keep a gift without sending theirs.',
  },
  {
    pic: <Travel />,
    title: 'Both parcels travel',
    text: 'One courier picks up both parcels on the same day. Open yours when it comes: you have 48 hours to say if something is wrong.',
  },
  {
    pic: <img src="/santa-cheer.webp" alt="" />,
    title: 'You get it all back',
    text: 'All good? Your deposit goes back to the same card or UPI account you paid with. Banks take 5–7 working days to show it.',
  },
];

// One example swap: you send a kurta worth ₹1,500 and get their lamp worth ₹2,000. Each deposit is worth the gift
// that person gets; shipping is ₹99 each way.
const paid = '2026-12-01T10:00:00Z';
const EXAMPLE = {
  ownerDeposit: JSON.stringify({ amount: 2000, paidAt: paid }),
  askerDeposit: JSON.stringify({ amount: 1500, paidAt: paid }),
  ownerShip: JSON.stringify({ price: 99, payer: 'sender', paidAt: paid }),
  askerShip: JSON.stringify({ price: 99, payer: 'sender', paidAt: paid }),
};
const LEGS = [{ from: 'owner', to: 'asker', kind: 'physical' }, { from: 'asker', to: 'owner', kind: 'physical' }];
const back = (from) => ({ from, price: 99, state: 'returned' });
const CASES = [
  { id: 'fine', label: 'All goes well', say: 'You both accept. Each deposit goes back.', j: { phase: 'done', swap: true } },
  { id: 'cancel', label: 'Cancelled before pickup', say: 'Nothing was collected, so everything you paid comes back.', j: { phase: 'cancelled' } },
  {
    id: 'wrong', label: 'They send the wrong thing', say: 'You report it. Both parcels go back. Their deposit pays for the returns and your shipping, and you get the rest.',
    j: { phase: 'refused', swap: true, refused: ['asker'], dispute: false, returns: [back('owner'), back('asker')], returned: true },
  },
  {
    id: 'kept', label: 'They keep yours, send nothing', say: 'Your kurta reached them but they never handed over the lamp. Their deposit pays you for the kurta.',
    j: { phase: 'pickup-failed', swap: true, failed: ['asker'], kept: ['asker'], returns: [], returned: true },
  },
  {
    id: 'missed', label: 'Their pickup is missed', say: 'The swap is off and your parcel comes back. They pay for that return from their shipping.',
    j: { phase: 'pickup-failed', swap: true, failed: ['asker'], kept: [], returns: [back('owner')], returned: true },
  },
];
const WHERE = { back: 'to your card or UPI', them: 'to your UPI ID', cost: 'not returned', charge: 'taken off', hold: 'held' };

function Side({ who, lines }) {
  const total = lines.reduce((t, l) => t + (l.kind === 'back' || l.kind === 'them' ? l.amount : 0), 0);
  return (
    <div className="mg-side">
      <h5>{who}</h5>
      <ul className="money">
        {lines.map((l) => (
          <li key={l.text}><span>{l.text}<small>{WHERE[l.kind]}</small></span>
            <b className={l.amount < 0 ? 'neg' : ''}>{l.amount < 0 ? '−' : '+'}{rs(l.amount)}</b></li>
        ))}
      </ul>
      <p className="mg-total">Total <b>{rs(total)}</b></p>
    </div>
  );
}

export default function MoneyGuide() {
  const ref = useRef(null);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [pick, setPick] = useState('wrong');
  useEffect(() => {
    const show = () => { setStep(0); setOpen(true); };
    window.addEventListener('money-guide', show);
    return () => window.removeEventListener('money-guide', show);
  }, []);
  useEffect(() => { if (open) ref.current?.showModal(); }, [open]);
  if (!open) return null;
  const last = step === STEPS.length;
  const c = CASES.find((x) => x.id === pick);
  const s = STEPS[step];
  return (
    <dialog ref={ref} className="panel money-guide" onClose={() => setOpen(false)} onClick={(e) => e.target === ref.current && ref.current.close()}>
      <header className="mg-head">
        <h3>How your money works</h3>
        <button type="button" className="icon-btn" aria-label="Close" onClick={() => ref.current.close()}><X size={18} /></button>
      </header>
      <ol className="mg-dots" aria-label="Steps">
        {[...STEPS, null].map((_, i) => (
          <li key={i}><button type="button" aria-current={i === step} aria-label={i < STEPS.length ? STEPS[i].title : 'What if it goes wrong?'} onClick={() => setStep(i)} /></li>
        ))}
      </ol>
      {!last ? (
        <div className="mg-step" key={step}>
          <div className="mg-pic">{s.pic}</div>
          <h4>{step + 1}. {s.title}</h4>
          <p>{s.text}</p>
        </div>
      ) : (
        <div className="mg-step mg-cases" key="cases">
          <h4>What if it goes wrong?</h4>
          <p className="meta">Example: your ₹1,500 kurta for their ₹2,000 lamp. Deposits: ₹2,000 yours, ₹1,500 theirs. Shipping ₹99 each.</p>
          <div className="mg-chips" role="radiogroup" aria-label="What happens">
            {CASES.map((x) => (
              <button key={x.id} type="button" role="radio" aria-checked={x.id === pick} className="mg-chip" onClick={(e) => { setPick(x.id); e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }}>{x.label}</button>
            ))}
          </div>
          <p className="mg-say">{c.say} <a href="/how.html#what-if">See it in pictures</a></p>
          <div className="mg-sides">
            <Side who="You" lines={settle(EXAMPLE, LEGS, 'owner', c.j)} />
            <Side who="Them (as they see it)" lines={settle(EXAMPLE, LEGS, 'asker', c.j)} />
          </div>
        </div>
      )}
      <footer className="mg-nav">
        <button type="button" className="btn sm" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</button>
        {last
          ? <button type="button" className="btn primary sm" onClick={() => ref.current.close()}>Got it</button>
          : <button type="button" className="btn primary sm" onClick={() => setStep(step + 1)}>{step === STEPS.length - 1 ? 'What if it goes wrong?' : 'Next'}</button>}
      </footer>
    </dialog>
  );
}
