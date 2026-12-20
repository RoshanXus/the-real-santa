import { lazy, Suspense, useRef, useState } from 'react';
import { Check, Copy, Mail } from 'lucide-react';
import Snow from '../Snow';
import { gsap, ScrollTrigger, useGSAP, useLenis } from '../motion';

// The frame the two guide pages share: the site's nav and snow, a thin bar that fills as you read, and a footer
// with the help address. The pages are plain links (/how.html, /faq.html), so they work without the app loaded.
export { EMAIL } from './faq-data';
import { EMAIL } from './faq-data';
// Only the FAQ shows the chat; loading it lazily keeps Amplify off the other guide pages.
const SantaChat = lazy(() => import('../SantaChat'));

export default function Shell({ page, children }) {
  const bar = useRef(null);
  useLenis();
  useGSAP(() => {
    gsap.fromTo(bar.current, { scaleX: 0 }, {
      scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 },
    });
    ScrollTrigger.refresh();
  });
  const links = [['how', '/how.html', 'How it works'], ['faq', '/faq.html', 'FAQ']];
  return (
    <>
      <Snow />
      <nav className="nav page-nav">
        <div className="wrap nav-inner">
          <a href="/" className="logo">The Real Santa</a>
          <div className="page-links">
            {links.map(([id, href, label]) => (
              <a key={id} href={href} aria-current={page === id ? 'page' : undefined}>{label}</a>
            ))}
            <a className="btn primary sm" href="/">Start swapping</a>
          </div>
        </div>
        <span ref={bar} className="read-bar" aria-hidden="true" />
      </nav>
      <main className="page">{children}</main>
      {page === 'faq' && <Suspense fallback={null}><SantaChat /></Suspense>}
      <footer className="footer">
        <div className="wrap footer-inner">
          <span className="logo">The Real Santa</span>
          <span>Questions? Write to <a className="footer-mail" href={`mailto:${EMAIL}`}>{EMAIL}</a></span>
          <span className="footer-links"><a href="/how.html">How it works</a><a href="/faq.html">FAQ</a><a href="/privacy.html">Privacy</a><a href="/">Back to swapping</a></span>
        </div>
      </footer>
    </>
  );
}

// "Write to us" with a copy button: on many laptops a mailto link opens nothing, so the address is easy to copy too.
export function MailCard({ title = 'Still have a question?', text = 'Write to us. We read every email.' }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(EMAIL); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* the address is on screen to select */ }
  };
  return (
    <section className="mail-card panel" data-pop>
      <img src="/santa-peek.webp" alt="" className="mail-santa" loading="lazy" decoding="async" />
      <div>
        <h2>{title}</h2>
        <p>{text}</p>
        <p className="mail-address">{EMAIL}</p>
        <div className="mail-actions">
          <a className="btn primary" href={`mailto:${EMAIL}?subject=${encodeURIComponent('Question about The Real Santa')}`}><Mail size={18} /> Email us</a>
          <button type="button" className="btn" onClick={copy} aria-live="polite">
            {copied ? <><Check size={18} /> Copied</> : <><Copy size={18} /> Copy address</>}
          </button>
        </div>
      </div>
    </section>
  );
}

// Anything marked data-pop rises in once as it scrolls into view (opacity only for people who prefer less motion).
export function usePop(scope) {
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const els = gsap.utils.toArray('[data-pop]');
      gsap.set(els, { y: 32, opacity: 0 });
      ScrollTrigger.batch(els, {
        start: 'top 90%', once: true,
        onEnter: (b) => gsap.to(b, { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out', stagger: 0.08 }),
      });
    });
  }, { scope });
}
