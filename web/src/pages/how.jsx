import { StrictMode, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowDown, Ban, BadgeCheck, CalendarX, Camera, Coins, DoorClosed, HandCoins, House, Lock, PackageCheck, PackageX,
  PartyPopper, RotateCcw, Scale, ShieldCheck, ThumbsUp, Truck, Undo2, XCircle,
} from 'lucide-react';
import { settle } from '../shipping';
import { gsap, reducedMotion, ScrollTrigger, useGSAP } from '../motion';
import Shell, { MailCard, usePop } from './Shell';
import { SceneAgree, SceneBack, SceneCheck, SceneCourier, SceneDeposit } from './art';
import '../styles.css';
import './pages.css';

// "How it works": gifts, money and refunds for someone who has never swapped anything. Few words, big pictures:
// a scroll story where the picture on the side acts out each step, then "what if it goes wrong?" with real numbers
// worked out by the same rules the app and the server use (settle in shipping.js), then what we promise.

const rs = (n) => `₹${Math.round(Math.abs(n)).toLocaleString('en-IN')}`;

const STEPS = [
  { Scene: SceneAgree, title: 'You both say yes', text: 'You want their lamp. They want your kurta. Tap yes, and it’s a swap.', small: 'Some gifts are free: then there’s no swap and no deposit.' },
  { Scene: SceneDeposit, title: 'Each of you puts a deposit in the safe', text: 'It’s a promise, not a fee. It waits while the gifts travel.', small: 'Your deposit is worth the gift you get (₹10,000 at most). You also pay the courier for your own parcel.' },
  { Scene: SceneCourier, title: 'One courier picks up both gifts', text: 'On the same day, from both doors. Nobody can grab a gift and run.', small: 'Your address goes to the courier only. The other person sees just your PIN code.' },
  { Scene: SceneCheck, title: 'Open it and check', text: 'You get 48 hours. Looks right? Tap OK. Not right? Tap Problem.', small: 'Say nothing for 48 hours and it counts as OK. (In this demo it’s 2 minutes, so you can watch a whole swap.)' },
  { Scene: SceneBack, title: 'Your deposit comes home', text: 'Both OK? All of it goes back to the card or UPI you paid with.', small: 'Banks take 5–7 working days to show it.' },
];

// Each scene's little act, played when its step comes up. Explicit start values, so it replays cleanly.
const ACTS = [
  (q) => gsap.timeline()
    .fromTo(q('.s-box-l'), { x: -40, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.6, ease: 'back.out(1.6)' })
    .fromTo(q('.s-box-r'), { x: 40, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.6, ease: 'back.out(1.6)' }, '<0.1')
    .fromTo(q('.s-arrow, .s-arrow-head'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, '-=0.2')
    .fromTo(q('.s-check'), { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.5, ease: 'back.out(2.5)', stagger: 0.25 })
    .add(gsap.fromTo(q('.s-arrow'), { strokeDashoffset: 0 }, { strokeDashoffset: -56, duration: 1.4, ease: 'none', repeat: -1 }), 0),
  (q) => gsap.timeline()
    .set(q('.s-lock'), { scale: 0, transformOrigin: '50% 50%' })
    .fromTo(q('.s-coin-l'), { x: 0, y: 0, autoAlpha: 1 }, { keyframes: [{ x: 80, y: -46, duration: 0.35 }, { x: 153, y: 12, autoAlpha: 0, duration: 0.35 }], ease: 'power1.inOut', stagger: 0.22 })
    .fromTo(q('.s-coin-r'), { x: 0, y: 0, autoAlpha: 1 }, { keyframes: [{ x: -80, y: -46, duration: 0.35 }, { x: -153, y: 12, autoAlpha: 0, duration: 0.35 }], ease: 'power1.inOut', stagger: 0.22 }, 0.1)
    .fromTo(q('.s-dial'), { rotation: 0, transformOrigin: '50% 50%' }, { rotation: 270, duration: 0.8, ease: 'back.out(1.4)' })
    .to(q('.s-lock'), { scale: 1, duration: 0.45, ease: 'back.out(2.5)' }, '-=0.3'),
  (q) => gsap.timeline()
    .set(q('.s-parcel-l, .s-parcel-r'), { x: 0, y: 0, scale: 1, autoAlpha: 1, transformOrigin: '50% 50%' })
    .fromTo(q('.s-card'), { y: -16, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5, ease: 'power3.out' })
    .fromTo(q('.s-padlock'), { rotation: 0, transformOrigin: '50% 100%' }, { keyframes: { rotation: [-14, 12, -6, 0] }, duration: 0.6 }, '-=0.1')
    .fromTo(q('.s-truck'), { x: -260 }, { x: 0, duration: 1.1, ease: 'power2.out' }, 0.2)
    .to(q('.s-parcel-l'), { x: 82, y: -26, scale: 0.6, autoAlpha: 0, duration: 0.45, ease: 'power2.in' })
    .to(q('.s-parcel-r'), { x: -96, y: -26, scale: 0.6, autoAlpha: 0, duration: 0.45, ease: 'power2.in' }, '<0.1')
    .to(q('.s-truck'), { y: -4, duration: 0.12, yoyo: true, repeat: 3, ease: 'sine.inOut' }),
  (q) => gsap.timeline()
    .fromTo(q('.s-lid'), { rotation: 0, transformOrigin: '0% 100%' }, { rotation: -100, duration: 0.6, ease: 'back.out(1.4)' })
    .fromTo(q('.s-lamp'), { y: 70, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, ease: 'back.out(1.6)' }, '-=0.2')
    .fromTo(q('.s-glow'), { opacity: 0 }, { opacity: 1, duration: 0.3 })
    .fromTo(q('.s-btn'), { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.4, stagger: 0.12, ease: 'power3.out' }, '-=0.2')
    .fromTo(q('.s-ring'), { strokeDashoffset: 0 }, { strokeDashoffset: 72, duration: 2.2, ease: 'none' }, 0.3)
    .to(q('.s-btn-ok'), { scale: 1.06, transformOrigin: '50% 50%', duration: 0.3, yoyo: true, repeat: 1 }),
  (q) => gsap.timeline()
    .set(q('.s-plus'), { scale: 0, transformOrigin: '50% 50%' })
    .fromTo(q('.s-door'), { scaleX: 1, transformOrigin: '0% 50%' }, { scaleX: 0.15, duration: 0.6, ease: 'power2.inOut' })
    .fromTo(q('.s-coin-back'), { x: 0, y: 0, autoAlpha: 1 }, { keyframes: [{ x: 100, y: -70, duration: 0.4 }, { x: 200, y: -22, autoAlpha: 0, duration: 0.4 }], ease: 'power1.inOut', stagger: 0.18 })
    .to(q('.s-plus'), { scale: 1, duration: 0.5, ease: 'back.out(2.5)' }, '-=0.3')
    .fromTo(q('.s-cal'), { y: 16, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.4, ease: 'power3.out' }),
];

function Story() {
  const root = useRef(null);
  const [active, setActive] = useState(0);
  // Which step is in the middle of the screen.
  useGSAP(() => {
    gsap.utils.toArray('.story-step').forEach((el, i) => ScrollTrigger.create({
      trigger: el, start: 'top 60%', end: 'bottom 60%', onToggle: (self) => self.isActive && setActive(i),
    }));
  }, { scope: root });
  // The step's picture fades in by CSS (.is-on); here it plays its act. The last act is undone when the step changes.
  useGSAP(() => {
    if (reducedMotion()) return;
    ACTS[active](gsap.utils.selector(root.current.querySelectorAll('.stage-scene')[active]));
  }, { scope: root, dependencies: [active], revertOnUpdate: true });
  return (
    <section ref={root} className="wrap story" id="story" aria-label="How a swap works, step by step">
      <div className="story-stage">
        <div className="stage-card">
          {STEPS.map(({ Scene }, i) => <div key={i} className={`stage-scene ${i === active ? 'is-on' : ''}`} aria-hidden={i !== active}><Scene /></div>)}
        </div>
        <ol className="stage-dots" aria-label="Steps">
          {STEPS.map((s, i) => <li key={i} aria-current={i === active ? 'step' : undefined}><span className="sr-only">{s.title}</span></li>)}
        </ol>
      </div>
      <ol className="story-steps">
        {STEPS.map((s, i) => (
          <li key={i} className={`story-step ${i === active ? 'is-on' : ''}`}>
            <span className="step-num">{i + 1}</span>
            <h2>{s.title}</h2>
            <p className="step-text">{s.text}</p>
            <p className="step-small">{s.small}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

// One example swap: your ₹1,500 kurta for their ₹2,000 lamp. Your deposit ₹2,000 (worth what you get), theirs
// ₹1,500, ₹99 shipping each. "You" are the owner side in settle().
const paid = '2026-12-01T10:00:00Z';
const EXAMPLE = {
  ownerDeposit: JSON.stringify({ amount: 2000, paidAt: paid }),
  askerDeposit: JSON.stringify({ amount: 1500, paidAt: paid }),
  ownerShip: JSON.stringify({ price: 99, payer: 'sender', paidAt: paid }),
  askerShip: JSON.stringify({ price: 99, payer: 'sender', paidAt: paid }),
};
const YOU_PAID = 2000 + 99;
const LEGS = [{ from: 'owner', to: 'asker', kind: 'physical' }, { from: 'asker', to: 'owner', kind: 'physical' }];
const back = (from) => ({ from, price: 99, state: 'returned' });
const CASES = [
  {
    id: 'wrong', Icon: PackageX, label: 'They send the wrong thing', story: [[PackageX, 'You open it: not the lamp'], [RotateCcw, 'Tap Problem: both go back'], [Scale, 'Their deposit pays for it']],
    j: { phase: 'refused', swap: true, refused: ['asker'], dispute: false, returns: [back('owner'), back('asker')], returned: true },
  },
  {
    id: 'kept', Icon: Ban, label: 'They keep yours and send nothing', story: [[PackageCheck, 'Your kurta reaches them'], [Ban, 'The lamp never comes'], [HandCoins, 'Their deposit pays you']],
    j: { phase: 'pickup-failed', swap: true, failed: ['asker'], kept: ['asker'], returns: [], returned: true },
  },
  {
    id: 'missed', Icon: DoorClosed, label: 'Nobody’s home for their pickup', story: [[DoorClosed, 'Courier can’t collect theirs'], [RotateCcw, 'Your kurta comes back'], [Coins, 'All your money back']],
    j: { phase: 'pickup-failed', swap: true, failed: ['asker'], kept: [], returns: [back('owner')], returned: true },
  },
  { id: 'cancel', Icon: CalendarX, label: 'Someone cancels before pickup', story: [[XCircle, 'Swap called off'], [House, 'Gifts never left home'], [Coins, 'Every rupee comes back']], j: { phase: 'cancelled' } },
  { id: 'fine', Icon: PartyPopper, label: 'Everything goes well', story: [[Truck, 'Both gifts arrive'], [ThumbsUp, 'You both tap OK'], [Coins, 'Deposits go home']], j: { phase: 'done', swap: true } },
];

function WhatIf() {
  const root = useRef(null);
  const [pick, setPick] = useState('wrong');
  const c = CASES.find((x) => x.id === pick);
  const lines = settle(EXAMPLE, LEGS, 'owner', c.j);
  const got = lines.reduce((t, l) => t + (l.kind === 'back' || l.kind === 'them' ? l.amount : 0), 0);
  const diff = got - YOU_PAID;
  const top = Math.max(got, YOU_PAID);
  const verdict = diff === 0 ? 'Every rupee comes back.'
    : diff > 0 ? `${rs(diff)} more than you paid, from their deposit.`
      : `The ${rs(diff)} paid the courier that carried your gift. That’s all.`;
  // Count up the number and grow the bars each time you pick a story.
  useGSAP(() => {
    const n = root.current.querySelector('.got-num');
    if (reducedMotion()) { n.textContent = rs(got); return; }
    const o = { v: 0 };
    gsap.to(o, { v: got, duration: 0.9, ease: 'power2.out', onUpdate: () => { n.textContent = rs(o.v); } });
    gsap.fromTo('.bar-fill', { scaleX: 0 }, { scaleX: 1, duration: 0.8, ease: 'power3.out', stagger: 0.12, transformOrigin: '0% 50%' });
    gsap.fromTo('.tale li', { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.45, stagger: 0.12, ease: 'power3.out' });
  }, { scope: root, dependencies: [pick] });
  return (
    <section ref={root} className="wrap whatif" id="what-if">
      <h2 data-pop>What if something goes wrong?</h2>
      <p className="section-lead" data-pop>Tap a story. Same swap: your kurta for their lamp.</p>
      <div className="whatif-grid">
        <div className="case-list" role="radiogroup" aria-label="What happens" data-pop>
          {CASES.map((x) => (
            <button key={x.id} type="button" role="radio" aria-checked={x.id === pick} className="case-tile" onClick={(e) => { setPick(x.id); e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }); }}>
              <x.Icon size={22} aria-hidden="true" /><span>{x.label}</span>
            </button>
          ))}
        </div>
        <div className="case-result panel" aria-live="polite" data-pop>
          <ol className="tale">
            {c.story.map(([I, t], i) => <li key={`${pick}${i}`}><span className="tale-icon"><I size={22} aria-hidden="true" /></span>{t}</li>)}
          </ol>
          <div className="bars">
            <div className="bar"><span className="bar-label">You paid</span>
              <span className="bar-track"><span className="bar-fill paid" style={{ width: `${(YOU_PAID / top) * 100}%` }} /></span>
              <b>{rs(YOU_PAID)}</b></div>
            <div className="bar"><span className="bar-label">You get back</span>
              <span className="bar-track"><span className="bar-fill got" style={{ width: `${(got / top) * 100}%` }} /></span>
              <b className="got-num">{rs(got)}</b></div>
          </div>
          <p className="verdict"><ShieldCheck size={20} aria-hidden="true" /> {verdict}</p>
          <details className="sums">
            <summary>See the sums</summary>
            <ul>
              <li><span>Your deposit, paid</span><b>{rs(2000)}</b></li>
              <li><span>Courier for your kurta, paid</span><b>{rs(99)}</b></li>
              {lines.map((l) => <li key={l.text}><span>{l.text}</span><b className={l.amount < 0 ? 'neg' : ''}>{l.amount < 0 ? '−' : '+'}{rs(l.amount)}</b></li>)}
            </ul>
          </details>
        </div>
      </div>
    </section>
  );
}

const PROMISES = [
  [Lock, 'Your money waits safely', 'Deposits are held, not spent, until both of you say OK.'],
  [ShieldCheck, 'Your address stays secret', 'Only the courier sees it. The other person sees your PIN code.'],
  [BadgeCheck, 'Nobody can fake paying', 'Our server asks the payment company itself. A screenshot won’t do.'],
  [Camera, 'Photo of the real gift', 'Each sender adds a photo of the gift being packed.'],
  [Scale, 'Cheating costs the cheater', 'Wrong gift, or kept one? Their deposit pays you.'],
  [Undo2, 'Change your mind for free', 'Cancel before pickup and get every rupee back.'],
];

function Promises() {
  return (
    <section className="wrap promises" id="promises">
      <h2 data-pop>Our promises to you</h2>
      <ul className="promise-grid">
        {PROMISES.map(([I, t, d]) => (
          <li key={t} className="promise panel" data-pop>
            <span className="promise-icon"><I size={26} aria-hidden="true" /></span>
            <h3>{t}</h3>
            <p>{d}</p>
          </li>
        ))}
      </ul>
      <p className="demo-note" data-pop>This is a Winter Hacks demo: the checkout is pretend, so no real money moves. The rules on this page are the ones the app and our server really follow.</p>
    </section>
  );
}

function Hero() {
  const root = useRef(null);
  useGSAP(() => {
    if (reducedMotion()) return;
    gsap.timeline({ defaults: { ease: 'expo.out' } })
      .from('.how-title .ln > *', { yPercent: 110, duration: 1, stagger: 0.08 })
      .from('.how-lead, .how-hero .actions > *', { y: 16, autoAlpha: 0, duration: 0.6, stagger: 0.06 }, '-=0.6')
      .from('.how-santa', { y: 40, autoAlpha: 0, rotation: -6, duration: 1, ease: 'back.out(1.4)' }, '-=0.9')
      .from('.trust-chip', { scale: 0.6, autoAlpha: 0, duration: 0.6, stagger: 0.12, ease: 'back.out(2)' }, '-=0.6');
    gsap.to('.trust-chip', { y: -8, duration: 1.8, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: { each: 0.4 } });
    gsap.to('.how-santa', { y: 60, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: 0.5 } });
  }, { scope: root });
  const toStory = () => document.getElementById('story').scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' });
  return (
    <header ref={root} className="wrap how-hero">
      <div>
        <h1 className="how-title" aria-label="How swapping stays safe.">
          <span className="ln"><span>How swapping</span></span>
          <span className="ln"><span>stays <em>safe</em>.</span></span>
        </h1>
        <p className="how-lead">Gifts, money and refunds, in five pictures. No small print.</p>
        <div className="actions">
          <button type="button" className="btn primary" onClick={toStory}><ArrowDown size={18} /> Show me</button>
          <a className="btn" href="/faq.html">Questions? Read the FAQ</a>
        </div>
      </div>
      <div className="how-art">
        <img className="how-santa" src="/santa-wave.webp" alt="Santa waving" />
        <span className="trust-chip c1"><Lock size={16} /> Money held safely</span>
        <span className="trust-chip c2"><ShieldCheck size={16} /> Address kept private</span>
        <span className="trust-chip c3"><Undo2 size={16} /> Cancel = full refund</span>
      </div>
    </header>
  );
}

function How() {
  const root = useRef(null);
  usePop(root);
  useEffect(() => { ScrollTrigger.refresh(); }, []);
  return (
    <Shell page="how">
      <div ref={root}>
        <Hero />
        <Story />
        <WhatIf />
        <Promises />
        <div className="wrap end">
          <MailCard title="Still wondering about something?" text="Most answers are in the FAQ. If yours isn’t, write to us and a real person will reply." />
          <p className="end-links" data-pop><a className="btn" href="/faq.html">Read the FAQ</a><a className="btn primary" href="/">Start swapping</a></p>
        </div>
      </div>
    </Shell>
  );
}

createRoot(document.getElementById('root')).render(<StrictMode><How /></StrictMode>);
