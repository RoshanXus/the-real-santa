import { StrictMode, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ChevronDown, Coins, Gift, RotateCcw, Search, ShieldCheck, UserRound, X } from 'lucide-react';
import { gsap, reducedMotion, ScrollTrigger, useGSAP } from '../motion';
import Shell, { MailCard, usePop } from './Shell';
import { EMAIL, QA } from './faq-data';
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
  // The topic counts too, so "refund" finds every question filed under Refunds.
  const shown = useMemo(() => QA.filter((x) => (topic === 'all' || x.topic === topic)
    && words.every((w) => `${x.q} ${x.a} ${x.topic}`.toLowerCase().includes(w))), [topic, query]);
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
          <img className="faq-santa" src="/santa-cheer.webp" alt="" decoding="async" />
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
