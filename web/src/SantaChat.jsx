import { useEffect, useRef, useState } from 'react';
import { ArrowUp, X } from 'lucide-react';
import { askOn, askSanta } from './ask';
import { QA } from './pages/faq-data';
import './santa-chat.css';

// "Chat with Santa": a floating button with Santa's face on every page. It opens a small chat that answers from our
// FAQ and swap rules (the santa-help agent: retrieval, then Amazon Bedrock writes the answer), with its sources.
const HELLO = 'Ho ho! Ask me anything about swaps, deposits, couriers or refunds.';
const IDEAS = ['When do I get my deposit back?', 'What if they send the wrong thing?', 'Who sees my address?'];

export default function SantaChat() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState([{ from: 'santa', text: HELLO }]);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const input = useRef(null);
  const list = useRef(null);
  const fab = useRef(null);
  const close = () => { setOpen(false); fab.current?.focus(); }; // focus goes back to the button that opened it

  useEffect(() => { if (open) input.current?.focus(); }, [open]);
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' }); }, [msgs, busy]);
  useEffect(() => {
    if (!open) return undefined;
    const esc = (e) => e.key === 'Escape' && close();
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, [open]);

  if (!askOn) return null;

  const ask = async (text) => {
    const question = text.trim();
    if (question.length < 3 || busy) return;
    setQ('');
    setMsgs((m) => [...m, { from: 'you', text: question }]);
    setBusy(true);
    try {
      const r = await askSanta(question);
      const sources = Array.isArray(r.sources) ? r.sources : [];
      setMsgs((m) => [...m, { from: 'santa', text: r.answer, sources: r.mode === 'ai' ? sources : sources.slice(0, 1), mode: r.mode }]);
    } catch (err) {
      setMsgs((m) => [...m, { from: 'santa', text: /Too many/.test(err.message) ? err.message : "Sorry, I couldn't answer just now. Try again, or see the FAQ." }]);
    }
    setBusy(false);
  };

  return (
    <div className={`santa-chat ${open ? 'is-open' : ''}`}>
      {open && (
        <section className="sc-panel" role="dialog" aria-label="Chat with Santa">
          <header className="sc-head">
            <div><b>Santa's helper</b><small>Answers from our FAQ and swap rules</small></div>
            <button type="button" className="sc-close" aria-label="Close chat" onClick={close}><X size={18} /></button>
          </header>
          <ol className="sc-list" ref={list} aria-live="polite">
            {msgs.map((m, i) => (
              <li key={i} className={`sc-msg ${m.from}`}>
                <p>{m.text}</p>
                {m.sources?.length > 0 && (
                  <small>
                    {m.mode === 'ai' ? 'From ' : 'From the FAQ: '}
                    {m.sources.map((s, j) => (
                      <span key={s.id}>{j > 0 && ', '}<a href={QA.some((x) => x.id === s.id) ? `/faq.html#${s.id}` : '/how.html#story'}>{s.q.replace(/^.*?: /, '')}</a></span>
                    ))}
                  </small>
                )}
              </li>
            ))}
            {busy && <li className="sc-msg santa sc-typing" aria-label="Santa is typing"><span /><span /><span /></li>}
          </ol>
          {msgs.length === 1 && (
            <p className="sc-ideas">{IDEAS.map((t) => <button key={t} type="button" className="chip ghost" onClick={() => ask(t)}>{t}</button>)}</p>
          )}
          <form className="sc-form" onSubmit={(e) => { e.preventDefault(); ask(q); }}>
            <label className="sc-pill">
              <input ref={input} value={q} maxLength={300} onChange={(e) => setQ(e.target.value)} placeholder="Ask Santa…" aria-label="Your question" />
              <button className="sc-send" aria-label="Send" disabled={busy || q.trim().length < 3}><ArrowUp size={16} /></button>
            </label>
          </form>
        </section>
      )}
      <button ref={fab} type="button" className="sc-fab" aria-expanded={open} aria-label={open ? 'Close chat with Santa' : 'Chat with Santa'} onClick={() => setOpen((o) => !o)}>
        <img src="/santa-face.webp" alt="" width="56" height="56" />
        {!open && <span className="sc-fab-label">Chat with Santa</span>}
      </button>
    </div>
  );
}
