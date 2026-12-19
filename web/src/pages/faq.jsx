import { StrictMode, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ChevronDown, Coins, Gift, RotateCcw, Search, ShieldCheck, UserRound, X } from 'lucide-react';
import { gsap, reducedMotion, ScrollTrigger, useGSAP } from '../motion';
import Shell, { EMAIL, MailCard, usePop } from './Shell';
import '../styles.css';
import './pages.css';

// Questions and answers, short enough for a ten-year-old. Search and topic chips narrow the list; each answer
// opens in place; a link to /faq.html#<id> opens that one. Facts match the app's rules (shipping.js, swap.ts).

const TOPICS = [
  ['gifts', 'Gifts', Gift],
  ['money', 'Money', Coins],
  ['refunds', 'Refunds', RotateCcw],
  ['safety', 'Safety', ShieldCheck],
  ['account', 'Account', UserRound],
];

const QA = [
  ['gifts', 'what', 'What is The Real Santa?', 'A place to swap gifts you won’t use for ones you will. We match people by who will use a gift, not by its price.'],
  ['gifts', 'ask', 'How do I ask for a gift?', 'Tap “I want this”. The owner can offer a swap, give it free, or say no. Their answer shows in your Account.'],
  ['gifts', 'twice', 'Can I ask for the same gift twice?', 'No, just one request per gift. Tap “Asked” on the gift to cancel it.'],
  ['gifts', 'photo', 'What does “Fill in from the photo” do?', 'AI (Amazon Bedrock) names the gift in your photo and looks up its price and weight online. Check it, change anything, then list.'],
  ['gifts', 'free', 'Can I give a gift away for free?', 'Yes. Mark it as free when you list it. The person who gets it pays the courier.'],
  ['gifts', 'banned', 'What can’t I send?', 'Couriers won’t carry perfume, sprays, lighters, fireworks, gas or alcohol. Gadgets with batteries go by road. Liquids go only if sealed.'],
  ['gifts', 'digital', 'Can I swap gift cards or codes?', 'Not for now. A code can’t be checked before it’s used, so we can’t keep that swap safe.'],
  ['money', 'deposit', 'What is a deposit?', 'A promise in money. In a swap, each of you pays one before the gifts travel. It’s worth the gift you get, and never more than ₹10,000.'],
  ['money', 'fee', 'Is the deposit a fee?', 'No. If the swap goes well, it all comes back to you.'],
  ['money', 'freedeposit', 'Do free gifts need a deposit?', 'No. Only swaps have deposits. For a free gift you only pay the courier.'],
  ['money', 'shipping', 'Who pays the courier?', 'In a swap, each of you pays to send your own gift. For a free gift, the person getting it pays. You see the price (₹59 to ₹399) before you pay.'],
  ['money', 'how', 'How do I pay?', 'By UPI, card or netbanking, through Razorpay. In this demo the checkout is pretend: no real money moves.'],
  ['money', 'card', 'Do you see my card number?', 'No. You type it into the payment company’s own window. We never see it or keep it.'],
  ['money', 'extra', 'Can there be an extra charge?', 'If your parcel weighs more than the size you picked, the extra comes out of your refund.'],
  ['refunds', 'when', 'When do I get my deposit back?', 'When the swap ends: you both tap “It matches”, or 48 hours pass with no problem. If a parcel had to go back, it waits until it’s home. Banks then take 5–7 working days.'],
  ['refunds', 'where', 'Where does my money go back to?', 'To the same card or UPI you paid with. Money from the other person’s deposit goes to your UPI ID.'],
  ['refunds', 'cancel', 'What if we cancel before pickup?', 'Everything comes back: your deposit and your courier money.'],
  ['refunds', 'wrong', 'What if I get the wrong thing, or it’s broken?', 'Tap “Report a problem” within 48 hours. Both parcels go back. Their deposit pays for the trips, and you get the rest.'],
  ['refunds', 'kept', 'What if they keep my gift and send nothing?', 'Their deposit is paid to you. It’s worth your gift: the low end of its listed value, up to ₹10,000.'],
  ['refunds', 'missed', 'What if the courier can’t pick up a parcel?', 'The swap is off and any collected parcel comes home. If your pickup was missed, that return trip comes out of your courier money, and your deposit if that’s not enough.'],
  ['refunds', 'lost', 'What if the courier loses or breaks a parcel?', `Write to ${EMAIL} before you tap anything. Couriers are responsible for parcels they lose or break, and both deposits wait until it’s sorted.`],
  ['refunds', 'both', 'What if we both say there’s a problem?', 'The deposits wait, and nobody is paid, until we’ve looked into it.'],
  ['safety', 'address', 'Who sees my address?', 'Only the courier. The other person sees just your PIN code.'],
  ['safety', 'cheat', 'How do you stop cheaters?', 'Deposits, one courier collecting both gifts the same day, a packing photo of each gift, and our server checking every step.'],
  ['safety', 'fake', 'Can someone pretend they paid?', 'No. Our server asks the payment company itself whether the money arrived. A screenshot doesn’t count.'],
  ['safety', 'check', 'Why 48 hours?', 'Time to open the parcel and check it. Report nothing and it counts as OK. (2 minutes in this demo.)'],
  ['account', 'signup', 'How do I sign up?', 'With email or Google. Then add your name and city, so nearby gifts show first.'],
  ['account', 'remove', 'How do I remove a request?', 'Tap its × in your Account while it’s waiting for an answer.'],
].map(([topic, id, q, a]) => ({ topic, id, q, a }));

// The search words, marked where they appear.
function Marked({ text, words }) {
  if (!words.length) return text;
  const re = new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
  return text.split(re).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part));
}

function Item({ qa, open, onToggle, words }) {
  return (
    <li id={qa.id} className={`faq-item ${open ? 'is-open' : ''}`}>
      <h3>
        <button type="button" aria-expanded={open} aria-controls={`${qa.id}-a`} onClick={onToggle}>
          <span><Marked text={qa.q} words={words} /></span>
          <ChevronDown size={20} className="faq-chev" aria-hidden="true" />
        </button>
      </h3>
      <div id={`${qa.id}-a`} className="faq-a" role="region" aria-label={qa.q}>
        <div><p><Marked text={qa.a} words={words} /></p></div>
      </div>
    </li>
  );
}

function Faq() {
  const root = useRef(null);
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState('all');
  const [open, setOpen] = useState(() => new Set([location.hash.slice(1) || 'deposit']));
  usePop(root);
  const words = query.trim().toLowerCase().split(/\s+/).filter((w) => w.length > 1);
  const shown = useMemo(() => QA.filter((x) => (topic === 'all' || x.topic === topic)
    && words.every((w) => `${x.q} ${x.a}`.toLowerCase().includes(w))), [topic, query]);
  const toggle = (id) => setOpen((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  // Searching opens what matches, so the answer is right there.
  const openAll = words.length > 0;

  // A link to one question scrolls to it.
  useEffect(() => {
    const id = location.hash.slice(1);
    const el = id && document.getElementById(id);
    if (el) setTimeout(() => el.scrollIntoView({ block: 'center' }), 300);
  }, []);
  // The list settles in when the filter changes; page height changes, so triggers below re-measure.
  useGSAP(() => {
    if (!reducedMotion()) gsap.fromTo('.faq-item', { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, stagger: 0.03, ease: 'power2.out' });
    ScrollTrigger.refresh();
  }, { scope: root, dependencies: [topic, shown.length] });
  useGSAP(() => {
    if (reducedMotion()) return;
    gsap.timeline({ defaults: { ease: 'expo.out' } })
      .from('.faq-title .ln > *', { yPercent: 110, duration: 1, stagger: 0.08 })
      .from('.faq-santa', { y: 30, autoAlpha: 0, rotation: 8, duration: 1, ease: 'back.out(1.5)' }, '-=0.8');
  }, { scope: root });

  const count = (t) => QA.filter((x) => t === 'all' || x.topic === t).length;
  return (
    <Shell page="faq">
      <div ref={root} className="wrap faq">
        <header className="faq-head">
          <div>
            <h1 className="faq-title" aria-label="Questions, answered.">
              <span className="ln"><span>Questions,</span></span>
              <span className="ln"><span><em>answered</em>.</span></span>
            </h1>
            <p className="how-lead">Short answers about gifts, money and refunds. Want pictures? See <a href="/how.html">how it works</a>.</p>
          </div>
          <img className="faq-santa" src="/santa-cheer.webp" alt="" />
        </header>

        <div className="faq-tools">
          <label className="faq-search">
            <Search size={20} aria-hidden="true" />
            <span className="sr-only">Search the questions</span>
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search: refund, deposit, address…" />
            {query && <button type="button" className="icon-btn" aria-label="Clear search" onClick={() => setQuery('')}><X size={18} /></button>}
          </label>
          <div className="faq-chips" role="radiogroup" aria-label="Topic">
            {[['all', 'All', null], ...TOPICS].map(([id, label, I]) => (
              <button key={id} type="button" role="radio" aria-checked={topic === id} className="mg-chip faq-chip" onClick={() => setTopic(id)}>
                {I && <I size={16} aria-hidden="true" />}{label}<span className="faq-n">{count(id)}</span>
              </button>
            ))}
          </div>
        </div>

        <p className="meta faq-count" aria-live="polite">{shown.length === QA.length ? `${QA.length} questions` : `${shown.length} of ${QA.length} questions`}</p>
        {shown.length > 0 ? (
          <ul className="faq-list">
            {shown.map((qa) => <Item key={qa.id} qa={qa} words={words} open={openAll || open.has(qa.id)} onToggle={() => toggle(qa.id)} />)}
          </ul>
        ) : (
          <div className="faq-empty panel">
            <p><b>No answer for “{query.trim()}” yet.</b></p>
            <p>Ask us at <a href={`mailto:${EMAIL}?subject=${encodeURIComponent(query.trim())}`}>{EMAIL}</a> and we’ll add it here.</p>
          </div>
        )}

        <MailCard />
      </div>
    </Shell>
  );
}

createRoot(document.getElementById('root')).render(<StrictMode><Faq /></StrictMode>);
