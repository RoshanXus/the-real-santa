import { Fragment, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight, BookOpen, CreditCard, Gamepad2, Ticket, Tv, Check, CheckCheck, Clock, CookingPot, Eye, EyeOff, Gift, Headphones, ImagePlus,
  Heart, Lamp, LogOut, MapPin, PartyPopper, Puzzle, Repeat, Search, Shirt, Trash2, Truck, Wind, X,
} from 'lucide-react';
import { CATEGORIES, CONDITIONS, DIGITAL_CATEGORIES, items as sampleItems, users } from './data';
import { communityActivity, findSwaps, wants as wantsItem } from './match';
import { edgeFill, shrink } from './image';
import Snow from './Snow';
import Santa from './Santa';
import { addGift, auth, authError, cloud, googleOn, load, onRedirect, removeGift, saveState } from './cloud';
import { gsap, reducedMotion, richMotion, ScrollTrigger, scrollToEl, useGSAP, useLenis } from './motion';

const HeroScene = lazy(() => import('./HeroScene'));

const ICONS = {
  kitchen: CookingPot, 'home decor': Lamp, electronics: Headphones, clothing: Shirt,
  books: BookOpen, toys: Puzzle, beauty: Wind, other: Gift,
  'gift card': CreditCard, subscription: Tv, 'game code': Gamepad2, 'other digital': Ticket,
};
const rupees = ([lo, hi]) =>
  `≈ ₹${lo.toLocaleString('en-IN')}${hi > lo ? `–${hi.toLocaleString('en-IN')}` : ''}`;
const nameOf = (id) => users.find((u) => u.id === id)?.name;
// Digital gifts (gift cards, vouchers, codes): exact balance, optional expiry month 'YYYY-MM'.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const thisMonth = () => new Date().toISOString().slice(0, 7);
const isDigital = (it) => it.kind === 'digital';
const expired = (it) => isDigital(it) && Boolean(it.expires) && it.expires < thisMonth();
const monthLabel = (ym) => `${MONTHS[Number(ym.slice(5)) - 1]} ${ym.slice(0, 4)}`;
const ownerOf = (item) => users.find((u) => u.id === item.ownerId);
const orList = (words) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} or ${words.at(-1)}` : words[0]);

const flash = (el) => {
  el.classList.remove('flash');
  void el.offsetWidth; // restart the highlight
  el.classList.add('flash');
};

// Local mode keeps your things in this browser. With AWS on, your account is the only copy: nothing is cached
// here, so photos can't fill the browser's storage and the last person's gifts never show for the next one.
function useStored(key, initial) {
  const [value, setValue] = useState(() => {
    if (cloud) { localStorage.removeItem(key); return initial; } // clear what older versions cached
    try { return JSON.parse(localStorage.getItem(key)) ?? initial; } catch { return initial; }
  });
  const [full, setFull] = useState(false);
  useEffect(() => {
    if (cloud) return;
    try { localStorage.setItem(key, JSON.stringify(value)); setFull(false); }
    catch { setFull(true); }
  }, [key, value]);
  useEffect(() => {
    if (full) console.warn(`Browser storage is full; "${key}" isn't saved on this device.`);
  }, [full, key]);
  return [value, setValue];
}

export default function App() {
  const [mine, setMine] = useStored('regift.items', []);
  const [wants, setWants] = useStored('regift.wants', []);
  const [requests, setRequests] = useStored('regift.requests', {}); // gifts you asked for: { [itemId]: { stage, at, ... } }
  const [deals, setDeals] = useStored('regift.deals', {}); // swaps you proposed: { [id]: { stage, gives } }
  const [account, setAccount] = useStored('regift.account', null); // { name, city }
  const [user, setUser] = useState(null); // Cognito user when signed in (cloud mode)
  const [who, setWho] = useState({}); // that user's email and (via Google) name
  const [stateId, setStateId] = useState(null); // your UserState row in DynamoDB
  const [syncError, setSyncError] = useState('');
  const lastSaved = useRef('');
  const [view, setView] = useState('browse');
  const [notice, setNotice] = useState(''); // why we sent you to sign up
  const [toast, setToast] = useState(null); // short confirmation after login, sign-up or log out
  const say = (text) => setToast({ text, id: Date.now() });
  const [gl, setGl] = useState(false);
  const [glReady, setGlReady] = useState(false);
  const hero = useRef(null);
  const main = useRef(null);
  const intro = useRef(null);
  useLenis();

  const people = useMemo(() => [{ id: 'me', name: 'You', wants }, ...users], [wants]);
  const allItems = useMemo(() => [...mine, ...sampleItems], [mine]);
  // Gifts in an accepted or finished swap are off the market: no new matches, gone from Browse.
  const locked = useMemo(() => new Set([
    ...Object.values(deals).filter((d) => d.stage !== 'proposed').flatMap((d) => d.gives.map((g) => g.item)),
    ...Object.entries(requests).filter(([, r]) => r.stage === 'accepted' || r.stage === 'received').map(([id]) => id), // free gifts given to you
  ]), [deals, requests]);
  const market = useMemo(() => allItems.filter((i) => !locked.has(i.id) && !expired(i)), [allItems, locked]);
  // Same city first: a ₹600 gift isn't worth a courier across India, so a hand-over nearby wins.
  const myCity = account?.city?.trim().toLowerCase();
  const near = (person) => Boolean(myCity) && person?.city?.toLowerCase() === myCity;
  const { swaps, free } = useMemo(() => {
    const found = findSwaps('me', people, market);
    const rank = (p) => (near(p) ? 0 : 1);
    return {
      swaps: [...found.swaps].sort((a, b) => rank(a.gives[1].from) - rank(b.gives[1].from)),
      free: [...found.free].sort((a, b) => rank(ownerOf(a)) - rank(ownerOf(b))),
    };
  }, [people, market, myCity]);
  const activity = useMemo(() => communityActivity(people, market), [people, market]);
  const itemById = useMemo(() => Object.fromEntries(allItems.map((i) => [i.id, i])), [allItems]);

  // Requests: tapping "I want this" or "Ask for it" sends one to the owner, tracked Sent → Seen → next step.
  const request = (item, note) => setRequests((r) => ({ ...r, [item.id]: { stage: 'sent', at: Date.now(), ...(note && { note }) } }));
  const stepRequest = (id, stage) => setRequests((r) => (r[id] ? { ...r, [id]: { ...r[id], stage, [`${stage}At`]: Date.now() } } : r));
  const cancelRequest = (id) => setRequests(({ [id]: _, ...rest }) => rest);
  const want = (item, note) => {
    setWants((w) => [...w, item.title.toLowerCase()]);
    request(item, note);
  };
  // Tapping "I want this" / "Ask for it" first opens a dialog for an optional note to the owner.
  const [asking, setAsking] = useState(null); // { item, send }
  const dropWant = (key) => {
    setWants((w) => w.filter((x) => x !== key));
    setRequests((r) => Object.fromEntries(Object.entries(r).filter(([id]) => itemById[id]?.title.toLowerCase() !== key)));
  };
  // Sample people react by themselves: they see a request, and say yes to giveaways.
  useEffect(() => {
    const timers = Object.entries(requests).flatMap(([id, r]) => (
      r.stage === 'sent' ? [setTimeout(() => stepRequest(id, 'seen'), 3000)]
        : r.stage === 'seen' && itemById[id]?.giveaway ? [setTimeout(() => stepRequest(id, 'accepted'), 3000)] : []
    ));
    return () => timers.forEach(clearTimeout);
  }, [requests, itemById]);

  // Your deals rebuilt from storage, then fresh swaps nobody has proposed yet; finished deals last.
  const dealSwaps = useMemo(() => {
    const item = Object.fromEntries(allItems.map((i) => [i.id, i]));
    const person = Object.fromEntries(people.map((u) => [u.id, u]));
    return Object.entries(deals)
      .map(([id, d]) => ({ id, stage: d.stage, gives: d.gives.map((g) => ({ from: person[g.from], to: person[g.to], item: item[g.item] })) }))
      .filter((d) => d.gives.every((g) => g.item && g.from && g.to)); // a gift you deleted ends its deal
  }, [deals, allItems, people]);
  const shownSwaps = [
    ...dealSwaps.filter((d) => d.stage !== 'done'),
    ...swaps.filter((s) => !deals[s.id]),
    ...dealSwaps.filter((d) => d.stage === 'done'),
  ];
  const dealOf = useMemo(() => {
    const m = new Map();
    for (const d of dealSwaps) for (const g of d.gives) m.set(g.item.id, d);
    return m;
  }, [dealSwaps]);
  const received = [
    ...dealSwaps.filter((d) => d.stage === 'done').map((d) => d.gives.find((g) => g.to.id === 'me')),
    ...Object.entries(requests).filter(([id, r]) => r.stage === 'received' && itemById[id])
      .map(([id]) => ({ item: itemById[id], from: ownerOf(itemById[id]), free: true })),
  ];
  // Newest first; each with the swap (if any) that would bring it to you.
  const requestRows = Object.entries(requests)
    .filter(([id]) => itemById[id])
    .map(([id, r]) => ({
      id, r, item: itemById[id], owner: ownerOf(itemById[id]),
      swap: shownSwaps.find((sw) => sw.gives.some((g) => g.item.id === id && g.to.id === 'me')),
    }))
    .sort((a, b) => b.r.at - a.r.at);

  // Gifts still with their owner: not swapped away, not already given to you.
  const available = sampleItems.filter((i) => dealOf.get(i.id)?.stage !== 'done' && requests[i.id]?.stage !== 'received' && !expired(i));
  const swapFor = new Map();
  for (const sw of shownSwaps) for (const g of sw.gives) if (g.to.id === 'me' && !swapFor.has(g.item.id)) swapFor.set(g.item.id, sw);
  const listed = mine.filter((i) => !i.giveaway);

  const propose = (sw) => setDeals((d) => ({
    ...d, [sw.id]: { stage: 'proposed', gives: sw.gives.map((g) => ({ from: g.from.id, to: g.to.id, item: g.item.id })) },
  }));
  const advance = (id, stage) => setDeals((d) => (d[id] ? { ...d, [id]: { ...d[id], stage } } : d));
  const withdraw = (id) => setDeals(({ [id]: _, ...rest }) => rest);
  // Sample people answer by themselves: they accept a proposal, and send their gift once you've sent yours.
  useEffect(() => {
    const timers = Object.entries(deals).flatMap(([id, d]) => (
      d.stage === 'proposed' ? [setTimeout(() => advance(id, 'accepted'), 2500)]
        : d.stage === 'sent' ? [setTimeout(() => advance(id, 'done'), 2500)] : []
    ));
    return () => timers.forEach(clearTimeout);
  }, [deals]);

  // --- Cloud: load your stuff after login, save changes back (debounced). Local mode skips all of this.
  const hydrate = async (profile) => {
    const s = await load();
    const acc = s.account ?? profile ?? null;
    if (!acc) setTimeout(() => go('account'), 400); // new Google login: straight to "your name and city"
    setStateId(s.stateId);
    setAccount(acc);
    setWants(s.wants);
    setRequests(s.requests);
    setDeals(s.deals);
    setMine(s.mine);
    lastSaved.current = s.account ? JSON.stringify({ account: acc, wants: s.wants, requests: s.requests, deals: s.deals }) : '';
    return acc;
  };
  useEffect(() => {
    if (!cloud) return;
    // Load once per login: back from Google, both the session check and the redirect event fire.
    let loading = null;
    // Back from Google, the session check usually wins the race against the redirect event,
    // so "this is a fresh Google login" is remembered in sessionStorage before leaving the site.
    const start = (u) => {
      setUser(u);
      auth.attributes().then(setWho);
      loading ??= hydrate().then((acc) => {
        if (!sessionStorage.getItem('regift.google')) return;
        sessionStorage.removeItem('regift.google');
        if (acc) setTimeout(() => go('account'), 400); // after the hero's first layout (new users already go there)
        say(acc ? `Signed in with Google. Welcome back, ${firstName(acc.name)}!` : 'Signed in with Google. Add your name and city to finish.');
      }, (e) => setSyncError(`Couldn't load your account: ${e.message}`));
    };
    // A failed Google login comes back as ?error_description=…; say so, then tidy the address bar.
    const back = new URLSearchParams(location.search).get('error_description');
    if (back) {
      sessionStorage.removeItem('regift.google');
      setSyncError(`Google login didn't finish: ${back}`);
      history.replaceState(null, '', location.pathname);
      setTimeout(() => go('account'), 400); // after the hero's first layout, or the scroll lands short
    }
    auth.current().then((u) => (u ? start(u) : setAccount(null))); // a cached local account isn't a login
    return onRedirect(async (err) => {
      if (err) { sessionStorage.removeItem('regift.google'); return setSyncError(`Google login didn't finish: ${authError(err)}`); }
      const u = await auth.current();
      if (u) start(u);
    });
  }, []);
  useEffect(() => {
    if (!cloud || !stateId) return;
    const snap = JSON.stringify({ account, wants, requests, deals });
    if (snap === lastSaved.current) return;
    const t = setTimeout(() => {
      saveState(stateId, { account, wants, requests, deals })
        .then(() => { lastSaved.current = snap; setSyncError(''); })
        .catch((e) => setSyncError(`Not saved to your account yet: ${e.message}`));
    }, 600);
    return () => clearTimeout(t);
  }, [account, wants, requests, deals, stateId]);
  const onSignedIn = async (created, email) => {
    setUser(await auth.current());
    auth.attributes().then(setWho);
    const acc = await hydrate();
    setNotice('');
    if (view !== 'list') go('account'); // land on your account; someone signing up to list a gift stays on that form
    say(created ? 'Account created. Add your name and city to finish.'
      : acc ? `Logged in as ${email}. Welcome back, ${firstName(acc.name)}!` : `Logged in as ${email}.`);
  };
  const logOut = async () => {
    await auth.signOut();
    setUser(null);
    setWho({});
    setStateId(null);
    setAccount(null);
    setMine([]);
    setWants([]);
    setRequests({});
    setDeals({});
    say('You’re logged out.');
    go('browse');
  };
  const listGift = (it) => {
    setMine([it, ...mine]);
    if (cloud) addGift(it).catch((e) => setSyncError(`"${it.title}" isn't saved to your account: ${e.message}`));
  };
  const removeMine = (id) => {
    setMine(mine.filter((i) => i.id !== id));
    if (cloud) removeGift(id).catch((e) => setSyncError(`Couldn't remove it from your account: ${e.message}`));
  };
  // Who you are: cloud needs a login and a profile; local mode just a profile.
  const signedUp = cloud ? Boolean(user && account) : Boolean(account);
  const signUpView = (why) => (cloud && !user
    ? <CloudAuth notice={why} onSignedIn={onSignedIn} />
    : <SignUp notice={cloud ? null : why} suggest={{ name: who.name }} onDone={(a) => { setAccount(a); setNotice(''); say(cloud ? `You’re all set, ${firstName(a.name)}!` : `Account created. Welcome, ${firstName(a.name)}!`); }} />);

  const pendingScroll = useRef(null);
  const go = (v, target) => {
    if (v === view && target && document.getElementById(target)) return scrollToEl(document.getElementById(target), -100);
    // Land the view's heading just under the nav (plus room for the art beside it on desktop).
    const room = document.querySelector('.nav').offsetHeight + (innerWidth >= 768 ? 48 : 16);
    scrollToEl(main.current, parseFloat(getComputedStyle(main.current).paddingTop) - room);
    pendingScroll.current = target ?? null;
    if (v === view) return;
    if (reducedMotion()) return setView(v);
    gsap.to(main.current.querySelectorAll('[data-reveal]'), {
      y: -12, autoAlpha: 0, duration: 0.22, ease: 'power2.in', stagger: { amount: 0.12 }, onComplete: () => setView(v),
    });
  };

  // A go(view, target) call scrolls on to the target once the new view has rendered, and flashes it.
  useEffect(() => {
    const el = pendingScroll.current && document.getElementById(pendingScroll.current);
    pendingScroll.current = null;
    if (el) setTimeout(() => { scrollToEl(el, -100); flash(el); }, 60);
  }, [view]);
  const showSwap = (id) => {
    go('account', `swap-${id}`);
    const el = view === 'account' && document.getElementById(`swap-${id}`);
    if (el) flash(el);
  };
  // Asking needs an account; without one, go sign up and say why.
  // Asking needs an account. The gift you tapped is remembered (in sessionStorage, so it survives the trip to
  // Google and back) and named on the sign-up screen; once you're in, its note dialog opens by itself.
  const askFor = (kind) => (item) => {
    if (signedUp) return setAsking({ item, send: kind === 'want' ? want : request });
    sessionStorage.setItem('regift.pending', JSON.stringify({ id: item.id, kind }));
    setNotice(`Create your account to ask ${ownerOf(item).name} for the ${isDigital(item) ? item.title : item.title.toLowerCase()}.`);
    go('account');
  };
  useEffect(() => {
    if (!signedUp) return;
    const pending = JSON.parse(sessionStorage.getItem('regift.pending') ?? 'null');
    sessionStorage.removeItem('regift.pending');
    const item = pending && itemById[pending.id];
    if (item && !requests[item.id]) setTimeout(() => setAsking({ item, send: pending.kind === 'want' ? want : request }), 900);
  }, [signedUp]);
  const card = {
    wants, requests, swapFor, me: people[0], onSwap: showSwap,
    req: { request: askFor('request'), want: askFor('want'), cancelRequest, dropWant },
  };

  // Mount the WebGL hero only on desktop with a mouse; it crossfades in once the intro is done.
  useEffect(() => setGl(richMotion()), []);
  const onGlReady = useCallback(() => {
    (intro.current ?? Promise.resolve()).then(() => setGlReady(true));
  }, []);

  // Hero: load timeline and scroll-out.
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
      tl.from('.hero-title .ln > *', { yPercent: 110, duration: 1, stagger: 0.08 })
        .from('.disc', { scale: 0.6, duration: 0.9, ease: 'back.out(1.4)' }, '-=0.8')
        // clearProps: a leftover clip-path cuts the stack's drop-shadow off at the image's rectangle, which shows as a pale box.
        .fromTo('.hero-img, .hero-lights', { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2, ease: 'power3.inOut', clearProps: 'clipPath' }, '-=0.7')
        .from('.hero .lead, .hero .actions > *', { y: 16, autoAlpha: 0, duration: 0.6, stagger: 0.06, ease: 'power3.out' }, '-=0.6');
      // The tag swings on its string on desktop; on phones it's a pill that just rises in.
      if (matchMedia('(min-width: 768px)').matches) {
        tl.from('.hero .status', { rotate: -14, duration: 1.1, ease: 'elastic.out(1, .5)', transformOrigin: '50% -48px' }, '-=0.5');
      } else {
        tl.from('.hero .status', { y: 16, autoAlpha: 0, duration: 0.5, ease: 'power3.out' }, '-=0.4');
      }
      intro.current = tl.then();

      gsap.timeline({ scrollTrigger: { trigger: hero.current, start: 'top top', end: 'bottom top', scrub: 0.6 } })
        .to('.hero-img, .hero-lights, .gl', { y: -90, ease: 'none' }, 0)
        .to('.hero-title', { yPercent: -20, ease: 'none' }, 0)
        // Explicit start: the intro grows the disc from 0.6, and a plain .to() would record a mid-intro size
        // if the page scrolls during the intro (restored scroll, the jump to Account after login), then shrink to it at the top.
        .fromTo('.disc', { scale: 1 }, { scale: 1.15, ease: 'none', immediateRender: false }, 0);
    });
  }, { scope: hero });

  // Views: everything marked data-reveal fades up as it scrolls into view, again on each view change.
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const els = gsap.utils.toArray('[data-reveal]');
      // Opacity only, never visibility: hidden content would drop out of the tab order and the accessibility tree.
      gsap.set(els, { y: 24, opacity: 0 });
      ScrollTrigger.batch(els, {
        start: 'top 88%',
        once: true,
        onEnter: (batch) => gsap.to(batch, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', stagger: 0.06 }),
      });
      // Tabbing onto something not yet revealed shows it at once.
      const onFocus = (e) => {
        const el = e.target.closest('[data-reveal]');
        if (el) gsap.to(el, { y: 0, opacity: 1, duration: 0.2, overwrite: true });
      };
      main.current.addEventListener('focusin', onFocus);
      return () => main.current?.removeEventListener('focusin', onFocus);
    });
    ScrollTrigger.refresh();
  }, { scope: main, dependencies: [view], revertOnUpdate: true });

  const tabs = [
    ['browse', 'Browse'],
    ['list', 'List a gift'],
    ['account', signedUp || user ? 'Account' : cloud ? 'Log in' : 'Sign up', swaps.length + free.length],
  ];

  return (
    <>
      <Snow />
      <nav className="nav">
        <div className="wrap nav-inner">
          <a href="#" className="logo">The Real Santa</a>
          <Tabs tabs={tabs} view={view} go={go} />
        </div>
      </nav>

      <header ref={hero} className="wrap hero">
        <div className="hero-copy">
          <h1 className="hero-title" aria-label="Be the real Santa.">
            <span className="ln"><span>Be the</span></span>
            <span className="ln"><em>real</em></span>
            <span className="ln"><span>Santa.</span></span>
          </h1>
          <p className="lead">Swap the gifts you won't use for ones you will. We match by who'll use it, not by price.</p>
          <div className="actions">
            <button className="btn primary" onClick={() => go('list')}>List a gift</button>
            <button className="btn" onClick={() => go('browse')}>Browse gifts</button>
          </div>
        </div>
        <div className={`hero-art ${glReady ? 'gl-ready' : ''}`}>
          <div className="disc" />
          <img className="hero-img" src="/hero.webp" alt="A stack of unwanted gifts tied with a red ribbon" />
          <img className="hero-lights" src="/lights.svg" alt="" />
          {gl && <Suspense fallback={null}><HeroScene onReady={onGlReady} /></Suspense>}
          <Live activity={activity} onSwaps={() => go('account', 'swaps')} />
        </div>
      </header>

      <main ref={main} id="app" className="wrap app">
        {view === 'browse' && <Browse available={available} card={card} city={account?.city} />}
        {syncError && <p className="notice sync-error" role="alert">{syncError}</p>}
        {view === 'list' && (signedUp
          ? <ListGift onAdd={(it) => { listGift(it); go('account'); }} />
          : signUpView('Create your account to list a gift.'))}
        {view === 'account' && (signedUp ? (
          <Account account={account} setAccount={setAccount} wants={wants} setWants={setWants} dropWant={dropWant}
            email={user?.signInDetails?.loginId ?? who.email} onLogOut={cloud ? logOut : null}
            stats={{ listed: mine.length, swaps: shownSwaps.length, received: received.length }}>
            {shownSwaps.length > 0 && <SwapList swaps={shownSwaps} deal={{ propose, advance, withdraw }} />}
            {requestRows.length > 0 && (
              <Requests rows={requestRows} req={{ stepRequest, cancelRequest, dropWant }} deal={{ propose }}
                listed={listed.length} onList={() => go('list')} onSwap={showSwap} />
            )}
            <MyGifts mine={mine} received={received} dealOf={dealOf} onSwap={showSwap} near={near}
              swapOf={new Map(swaps.filter((sw) => !deals[sw.id]).map((sw) => [sw.gives[0].item.id, sw]))}
              remove={removeMine} onList={() => go('list')} />
          </Account>
        ) : signUpView(notice))}
      </main>

      {asking && <AskDialog item={asking.item} onSend={(note) => asking.send(asking.item, note)} onClose={() => setAsking(null)} />}
      {toast && <Toast key={toast.id} text={toast.text} onDone={() => setToast(null)} />}
      <footer className="footer">
        <div className="wrap footer-inner">
          <span className="logo">The Real Santa</span>
          <span>Everyone except you is sample data for the demo.</span>
        </div>
      </footer>
    </>
  );
}

// Optional note to the owner before a request goes out. Empty is fine: Send works either way.
function AskDialog({ item, onSend, onClose }) {
  const ref = useRef(null);
  const [note, setNote] = useState('');
  const owner = ownerOf(item);
  const what = isDigital(item) ? item.title : item.title.toLowerCase(); // keep brand names like Spotify as they are
  useEffect(() => { ref.current.showModal(); }, []);
  const submit = (e) => {
    e.preventDefault();
    onSend(note.trim() || null);
    ref.current.close();
  };
  return (
    <dialog ref={ref} className="panel ask-dialog" onClose={onClose} onClick={(e) => e.target === ref.current && ref.current.close()}>
      <form onSubmit={submit}>
        <h3>{item.giveaway ? `Ask ${owner.name} for the ${what}` : `Tell ${owner.name} you want the ${what}`}</h3>
        <label className="field">
          <span className="label">Add a note (optional)</span>
          <textarea autoFocus rows={3} maxLength={NOTE_MAX} value={note} onChange={(e) => setNote(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) submit(e); }}
            placeholder={`Hi ${owner.name}! I'd really use this. Happy to pick it up in ${owner.city}.`} />
          <small>{note.length}/{NOTE_MAX}</small>
        </label>
        <div className="ask-actions">
          <button type="button" className="btn" onClick={() => ref.current.close()}>Cancel</button>
          <button className="btn primary">{note.trim() ? 'Send with note' : 'Send request'}</button>
        </div>
      </form>
    </dialog>
  );
}

const firstName = (name = '') => name.trim().split(/\s+/)[0];

// A short "it worked" message pinned to the bottom of the screen; fades out after a few seconds.
function Toast({ text, onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 6000);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="toast" role="status">
      <PartyPopper size={18} />
      <span>{text}</span>
      <button type="button" aria-label="Dismiss" onClick={onDone}><X size={16} /></button>
    </div>
  );
}

function Tabs({ tabs, view, go }) {
  const track = useRef(null);
  const pill = useRef(null);
  const counts = tabs.map((t) => t[2]).join();
  useLayoutEffect(() => {
    const move = (instant) => {
      const b = track.current.querySelector('[aria-selected="true"]');
      gsap.to(pill.current, { x: b.offsetLeft, width: b.offsetWidth, duration: instant || reducedMotion() ? 0 : 0.5, ease: 'expo.out' });
    };
    move(!pill.current.style.width);
    const onResize = () => move(true);
    addEventListener('resize', onResize);
    return () => removeEventListener('resize', onResize);
  }, [view, counts]);
  return (
    <div className="tabs" role="tablist" ref={track}>
      <span className="tab-pill" ref={pill} aria-hidden="true" />
      {tabs.map(([id, label, n]) => (
        <button key={id} role="tab" aria-selected={view === id} onClick={() => go(id)}>
          {label}{n > 0 && <span className="count">{n}</span>}
        </button>
      ))}
    </div>
  );
}

// Live view of the whole (sample) community: counters re-count whenever matches change,
// and the feed rotates through every gift that would move.
function Live({ activity, onSwaps }) {
  const { cycles, moves } = activity;
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (reducedMotion() || moves.length < 2) return;
    const id = setInterval(() => setTick((t) => t + 1), 3200);
    return () => clearInterval(id);
  }, [moves.length]);
  const at = (n) => moves[((n % moves.length) + moves.length) % moves.length];
  const rows = Array.from({ length: Math.min(2, moves.length) }, (_, i) => ({ key: tick - i, m: at(tick - i) }));
  return (
    <aside className="tag status">
      <p className="status-line">
        <i className="dot live" />
        <span className="live-label">Live</span>
        <span className="live-sub">Sample community</span>
        <span className="pill-count"><Counter value={cycles} /> swaps in motion</span>
      </p>
      <dl className="stats">
        <div><dt>Swaps in motion</dt><dd><Counter value={cycles} /></dd></div>
        <div><dt>Gifts on the move</dt><dd><Counter value={moves.length} /></dd></div>
      </dl>
      {rows.length > 0 && (
        <ul className="feed">
          {rows.map(({ key, m }) => (
            <li key={key}>
              <Thumb item={m.item} tiny />
              <div>
                <strong>{m.item.title}</strong>
                <span>{m.from.name} → {m.to.name}{m.free ? ' · free' : ''}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
      <button className="btn primary wide" onClick={onSwaps}>View swaps</button>
    </aside>
  );
}

function Counter({ value }) {
  const ref = useRef(null);
  const shown = useRef(0);
  useEffect(() => {
    const el = ref.current;
    if (reducedMotion()) {
      el.textContent = shown.current = value;
      return;
    }
    const o = { v: shown.current };
    const tween = gsap.to(o, {
      v: value, duration: 1.4, ease: 'power2.out', snap: { v: 1 },
      onUpdate: () => (el.textContent = shown.current = o.v),
    });
    return () => tween.kill();
  }, [value]);
  return <span ref={ref}>0</span>;
}

const blank = {
  kind: 'physical', title: '', category: 'kitchen', lo: '', hi: '', condition: 'Unopened', giftedBy: '', giveaway: false, note: '',
  balance: '', expMonth: '', expYear: '',
};
const NOTE_MAX = 200;

function ListGift({ onAdd }) {
  const [form, setForm] = useState(blank);
  const [photo, setPhoto] = useState(null);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  async function pick(file) {
    if (!file?.type.startsWith('image/')) return setError('Choose an image file.');
    try {
      setPhoto(await shrink(file));
      setError('');
    } catch {
      setError("Couldn't read that photo. Try a JPG or PNG.");
    }
  }
  const digital = form.kind === 'digital';
  const setKind = (kind) => setForm({ ...form, kind, category: kind === 'digital' ? DIGITAL_CATEGORIES[0] : CATEGORIES[0] });
  const years = Array.from({ length: 6 }, (_, i) => String(new Date().getFullYear() + i));
  function submit(e) {
    e.preventDefault();
    const expires = digital && form.expMonth ? `${form.expYear || years[0]}-${form.expMonth}` : null;
    if (expires && expires < thisMonth()) return setError('That one has already expired, so nobody could use it.');
    const lo = Number(digital ? form.balance : form.lo), hi = Number(digital ? form.balance : form.hi || form.lo);
    onAdd({
      id: crypto.randomUUID(), ownerId: 'me', photo, title: form.title.trim(), category: form.category,
      value: [Math.min(lo, hi), Math.max(lo, hi)], condition: digital ? null : form.condition,
      giftedBy: form.giftedBy || null, giveaway: form.giveaway, note: form.note.trim() || null,
      kind: form.kind, expires,
    });
    setForm(blank);
    setPhoto(null);
    setError('');
  }

  return (
    <section>
      <div className="section-head" data-reveal>
        <h2>List a gift</h2>
        <img className="head-art" src="/watch.webp" alt="" />
        {/* In the heading row, so switching kinds never makes the form taller. */}
        <div className="seg kind-seg" role="group" aria-label="What kind of gift">
          <button type="button" aria-pressed={!digital} onClick={() => setKind('physical')}>Physical</button>
          <button type="button" aria-pressed={digital} onClick={() => setKind('digital')}><span className="wide-only">Gift card / </span>Digital</button>
        </div>
      </div>
      <form className="panel list-form" onSubmit={submit} data-reveal>
        {/* Desktop: photo and note share the left column so the fields stay three rows and the form fits one screen. */}
        <div className="photo-col">
        <label
          className={`drop ${dragging ? 'over' : ''} ${photo ? 'has-photo' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); pick(e.dataTransfer.files[0]); }}
        >
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => pick(e.target.files[0])} />
          {photo ? <><Photo src={photo} alt="Your gift" /><span className="drop-change"><ImagePlus size={16} /> Change photo</span></> : (
            <span><ImagePlus size={36} strokeWidth={1.5} /><br />Drop a photo or <u>browse</u></span>
          )}
        </label>
        <label className="field list-note">
          <span className="label">A note for whoever gets it (optional)</span>
          <textarea rows={2} maxLength={NOTE_MAX} value={form.note} onChange={set('note')} aria-label="A note for whoever gets it (optional)"
            placeholder="Note (optional), e.g. still in the box" />
          <small>{form.note.length}/{NOTE_MAX}</small>
        </label>
        </div>
        <div className="fields">
          {error && <p className="error" role="alert">{error}</p>}
          <Field label="What is it?" span={4}>
            <input required value={form.title} onChange={set('title')} placeholder={digital ? 'Amazon gift card' : 'Pressure cooker, 3 litre'} />
          </Field>
          <Field label="Category" span={2}>
            <select value={form.category} onChange={set('category')} data-lenis-prevent>
              {(digital ? DIGITAL_CATEGORIES : CATEGORIES).map((c) => <option key={c} value={c}>{c[0].toUpperCase() + c.slice(1)}</option>)}
            </select>
          </Field>
          {digital ? (<>
          <Field label="Balance (₹)" span={2}>
            <input required type="number" min="1" inputMode="numeric" value={form.balance} onChange={set('balance')} />
          </Field>
          <Field label="Expires" span={4}>
            <span className="pair-inline">
              <select aria-label="Expiry month" value={form.expMonth} onChange={set('expMonth')} data-lenis-prevent>
                <option value="">No expiry</option>
                {MONTHS.map((m, i) => <option key={m} value={String(i + 1).padStart(2, '0')}>{m}</option>)}
              </select>
              <select aria-label="Expiry year" value={form.expYear || years[0]} onChange={set('expYear')} disabled={!form.expMonth} data-lenis-prevent>
                {years.map((y) => <option key={y}>{y}</option>)}
              </select>
            </span>
          </Field>
          </>) : (<>
          <Field label="Condition" span={2}>
            <select value={form.condition} onChange={set('condition')} data-lenis-prevent>
              {CONDITIONS.map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Value from (₹)" span={2}>
            <input required type="number" min="0" inputMode="numeric" value={form.lo} onChange={set('lo')} />
          </Field>
          <Field label="Value to (₹)" span={2}>
            <input type="number" min="0" inputMode="numeric" value={form.hi} onChange={set('hi')} />
          </Field>
          </>)}
          <Field label="Who gave it to you?" hint={<><EyeOff size={14} /> They won't see this listing.</>} span={6}>
            <select value={form.giftedBy} onChange={set('giftedBy')} data-lenis-prevent>
              <option value="">Someone not on The Real Santa</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </Field>
        </div>
        <div className="list-foot">
          <label className="check">
            <input type="checkbox" checked={form.giveaway} onChange={set('giveaway')} />
            Give it away free
          </label>
          <button className="btn primary">List gift</button>
        </div>
      </form>
    </section>
  );
}

function Field({ label, hint, span, children }) {
  return (
    <label className={`field span-${span}`}>
      <span className="label">{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

const ago = (t) => {
  const m = Math.round((Date.now() - t) / 60000);
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`;
};

// Message-style receipt: one tick when sent, two pine ticks once the owner has seen (or said yes).
function Seen({ r, owner }) {
  const seen = r.stage !== 'sent';
  const text = r.stage === 'sent' ? `Sent to ${owner.name}` : r.stage === 'accepted' ? `${owner.name} said yes` : `Seen by ${owner.name}`;
  return (
    <p key={r.stage} className={`receipt ${seen ? 'seen' : ''}`}>
      {seen ? <CheckCheck size={15} /> : <Check size={15} />} {text}
    </p>
  );
}

function Requests({ rows, req, deal, listed, onList, onSwap }) {
  const [, tick] = useState(0);
  useEffect(() => { // keep "2 min ago" fresh
    const id = setInterval(() => tick((n) => n + 1), 30000);
    return () => clearInterval(id);
  }, []);
  const dealText = { proposed: 'Swap proposed', accepted: 'Swap agreed: send your gift', sent: 'Your gift is on its way', done: 'Swapped' };
  return (
    <>
      <h2 data-reveal>Your requests</h2>
      <ul className="requests">
        {rows.map(({ id, r, item, owner, swap }) => {
          const free = item.giveaway;
          const steps = free
            ? [['Sent', r.at], ['Seen', r.seenAt], ['Accepted', r.acceptedAt], ['Received', r.receivedAt]]
            : [['Sent', r.at], ['Seen', r.seenAt], ['Swap', swap?.stage === 'done' ? 1 : 0]];
          let next;
          if (r.stage === 'sent') next = <span>Delivered to {owner.name}. Waiting for them to see it…</span>;
          else if (free && r.stage === 'seen') next = <span>{owner.name} saw it and is deciding…</span>;
          else if (free && r.stage === 'accepted') next = (
            <><span>{owner.name} said yes. {isDigital(item) ? "They'll share the code with you directly." : "Collect it, or they'll send it to you."}</span>
              <button className="btn primary sm" onClick={() => req.stepRequest(id, 'received')}>Mark received</button></>
          );
          else if (free) next = <span>Received from {owner.name}.</span>;
          else if (swap?.stage) next = (
            <><span>{dealText[swap.stage]}.</span>
              <button className="btn sm" onClick={() => onSwap(swap.id)}>View swap</button></>
          );
          else if (swap) next = (
            <><span>{owner.name} wants your {swap.gives.find((g) => g.from.id === 'me').item.title}.</span>
              <button className="btn primary sm" onClick={() => deal.propose(swap)}>Propose swap</button></>
          );
          else next = (
            <><span>{listed ? `${owner.name} isn't after what you've listed. ` : ''}{owner.name} is looking for <b>{orList(owner.wants)}</b>.</span>
              <button className="btn sm" onClick={onList}>List a gift</button></>
          );
          return (
            <li key={id} className="panel request" data-reveal>
              <Thumb item={item} tiny />
              <div className="request-body">
                <div className="request-head">
                  <strong>{item.title}</strong>
                  <span>{owner.name} · {owner.city}{free ? ' · free' : ''}</span>
                </div>
                {r.note && <p className="request-note"><span>You wrote</span> “{r.note}”</p>}
                <ol className="tracker">
                  {steps.map(([label, at]) => (
                    <li key={label} className={at ? 'on' : ''}>
                      {label}{at > 1 && <small>{ago(at)}</small>}
                    </li>
                  ))}
                </ol>
                <div key={r.stage + (swap?.stage ?? '')} className="request-next">{next}</div>
              </div>
              {r.stage !== 'received' && (
                <button className="icon-btn" aria-label={`Cancel request for ${item.title}`}
                  onClick={() => (free ? req.cancelRequest(id) : req.dropWant(item.title.toLowerCase()))}>
                  <X size={18} />
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <p className="demo-note left">Demo: sample people see and answer requests automatically.</p>
    </>
  );
}

function MyGifts({ mine, received, dealOf, swapOf, onSwap, near, remove, onList }) {
  const status = { proposed: 'Swap proposed', accepted: 'Swapping', sent: 'On its way', done: 'Swapped' };
  return (
    <section>
      <h2 data-reveal>Your gifts</h2>
      {mine.length === 0 ? (
        <Empty img="/controller.webp" text="Nothing listed yet." action="List a gift" onClick={onList} />
      ) : (
        <div className="grid">
          {mine.map((it) => {
            const d = dealOf.get(it.id);
            const other = d?.gives.find((g) => g.from.id === 'me' && g.item.id === it.id)?.to.name;
            const busy = d && d.stage !== 'proposed';
            // Who'd use it: a swap you could propose, or else everyone whose wants match it.
            const gone = expired(it);
            const sw = !other && !gone && swapOf.get(it.id);
            const fans = other || sw || gone ? [] : users.filter((u) => wantsItem(u, it)).sort((a, b) => near(b) - near(a)).map((u) => u.name);
            return (
              <article key={it.id} className={`tag item ${d?.stage === 'done' ? 'gone' : ''}`} data-reveal>
                <Thumb item={it} />
                <h3>{it.title}</h3>
                <ItemMeta it={it} />
                {it.note && <p className="note" title={it.note}>“{it.note}”</p>}
                {(it.giftedBy || other || sw || gone || fans.length > 0) && (
                  <p className="pills">
                    {gone && <span className="pill expired"><Clock size={14} /> Expired: nobody can use it now</span>}
                    {other && <span className="pill ready"><Repeat size={14} /> {d.stage === 'sent' && isDigital(it) ? 'Code shared' : status[d.stage]} · {other}</span>}
                    {sw && (
                      <button type="button" className="pill ready" onClick={() => onSwap(sw.id)}>
                        <Repeat size={14} /> Swap possible with {sw.gives[0].to.name}
                      </button>
                    )}
                    {fans.length > 0 && <span className="pill"><Heart size={14} /> Wanted by {orList(fans).replace(' or ', ' and ')}</span>}
                    {it.giftedBy && <span className="pill"><EyeOff size={14} /> Hidden from {nameOf(it.giftedBy)}</span>}
                  </p>
                )}
                {it.giveaway && <span className="sticker">Free</span>}
                {!busy && (
                  <button className="icon-btn" aria-label={`Remove ${it.title}`} onClick={() => remove(it.id)}>
                    <Trash2 size={18} />
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}

      {received.length > 0 && (
        <>
          <h2 data-reveal>Received</h2>
          <div className="grid">
            {received.map((g) => (
              <article key={g.item.id} className="tag item received" data-reveal>
                <Thumb item={g.item} />
                <h3>{g.item.title}</h3>
                <p className="pills"><span className="pill ready"><Gift size={14} /> From {g.from.name} · {g.from.city}</span></p>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

// One gift, the same everywhere (Browse, a person's profile). It never grows or shifts:
// only its button changes. Statuses live in your Account.
function GiftCard({ it, card }) {
  const { wants, requests, swapFor, me, onSwap, req } = card;
  const o = ownerOf(it);
  const sw = swapFor.get(it.id);
  const key = it.title.toLowerCase();
  const exact = wants.includes(key);
  const wanted = exact || wantsItem(me, it);
  const sent = requests[it.id];
  let button;
  if (it.giveaway) {
    button = (
      <button className={`btn wide want ${sent ? 'is-wanted' : 'primary'}`} onClick={() => (sent ? req.cancelRequest(it.id) : req.request(it))}>
        <span key={sent ? 'on' : 'off'} className="btn-label">{sent ? <><Check size={16} className="tick" /> Asked</> : 'Ask for it'}</span>
      </button>
    );
  } else if (sw) {
    button = (
      <button className="btn wide primary" onClick={() => onSwap(sw.id)}>
        <span key="swap" className="btn-label">View swap</span>
      </button>
    );
  } else {
    button = (
      <button className={`btn wide want ${wanted ? 'is-wanted' : 'primary'}`} disabled={wanted && !exact}
        title={wanted && !exact ? 'Already matches something on your wants list' : undefined}
        onClick={() => (exact ? req.dropWant(key) : req.want(it))}>
        <span key={wanted ? 'on' : 'off'} className="btn-label">
          {wanted ? <><Check size={16} className="tick" /> Wanted</> : 'I want this'}
        </span>
      </button>
    );
  }
  return (
    <article className="tag item" data-reveal>
      {it.giveaway && <span className="sticker">Free</span>}
      <Thumb item={it} />
      <h3>{it.title}</h3>
      <p className="meta">{o.name} · {o.city}</p>
      <ItemMeta it={it} />
      {it.note && <p className="note" title={it.note}>“{it.note}”</p>}
      {button}
    </article>
  );
}

// Every gift other people have listed, searchable.
function Browse({ available, card, city }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [freeOnly, setFreeOnly] = useState(false);
  const [nearOnly, setNearOnly] = useState(false);
  // Filtering moves cards up the page; re-measure so ones not yet revealed fade in where they now are.
  useEffect(() => { ScrollTrigger.refresh(); }, [q, cat, freeOnly, nearOnly]);
  const inCity = (i) => Boolean(city) && ownerOf(i).city.toLowerCase() === city.trim().toLowerCase();
  const cats = ['all', ...new Set(sampleItems.filter((i) => !isDigital(i)).map((i) => i.category)), 'digital'];
  const query = q.trim().toLowerCase();
  const shown = available.filter((i) => {
    const o = ownerOf(i);
    return i.giftedBy !== 'me' // never show you a gift you gave
      && (cat === 'all' || (cat === 'digital' ? isDigital(i) : i.category === cat))
      && (!freeOnly || i.giveaway)
      && (!nearOnly || inCity(i))
      && (!query || `${i.title} ${i.category} ${o.name} ${o.city}`.toLowerCase().includes(query));
  }).sort((a, b) => inCity(b) - inCity(a)); // your city first
  const clear = () => { setQ(''); setCat('all'); setFreeOnly(false); setNearOnly(false); };
  return (
    <section>
      <h2 data-reveal>Browse gifts</h2>
      <div className="browse-bar" data-reveal>
        <label className="search">
          <Search size={18} />
          <input type="search" aria-label="Search gifts" placeholder="Search headphones, lamp, Pune…"
            value={q} onChange={(e) => setQ(e.target.value)} />
          {q && <button type="button" className="search-clear" aria-label="Clear search" onClick={() => setQ('')}><X size={16} /></button>}
        </label>
        <div className="filters" role="group" aria-label="Filter gifts">
          {/* "Free only" right after "All", so it's never off-screen at the end of the row on phones. */}
          {cats.map((c, n) => (<Fragment key={c}>
            <button type="button" className="filter" aria-pressed={cat === c} onClick={() => setCat(c)}>
              {c === 'all' ? 'All' : c === 'digital' ? 'Gift cards and digital' : c[0].toUpperCase() + c.slice(1)}
            </button>
            {n === 0 && (
              <><button type="button" className="filter free" aria-pressed={freeOnly} onClick={() => setFreeOnly(!freeOnly)}>
                Free only
              </button>
              {city && (
                <button type="button" className="filter near" aria-pressed={nearOnly} onClick={() => setNearOnly(!nearOnly)}>
                  <MapPin size={14} /> In {city}
                </button>
              )}</>
            )}
          </Fragment>))}
        </div>
      </div>
      <p className="result-count" aria-live="polite">{shown.length} {shown.length === 1 ? 'gift' : 'gifts'}</p>
      {shown.length === 0 ? (
        <Empty img="/gift.webp" text="Nothing matches that." action="Clear filters" onClick={clear} />
      ) : (
        <div className="grid">{shown.map((it) => <GiftCard key={it.id} it={it} card={card} />)}</div>
      )}
    </section>
  );
}

const AVATAR_COLORS = ['var(--marigold)', 'var(--pine)', 'var(--sindoor)', 'var(--kraft)'];
function Avatar({ name, i = 0, big }) {
  const bg = AVATAR_COLORS[i % AVATAR_COLORS.length];
  const dark = i % 4 === 1 || i % 4 === 2;
  return <span className={`avatar ${big ? 'big' : ''}`} style={{ background: bg, color: dark ? 'var(--card)' : 'var(--ink)' }} aria-hidden="true">{name[0]}</span>;
}

// Everyone in the community: what they want and what they have.
// Sign-up and login share one stage: the form on the left, Santa on the right reacting to it.
function AuthShell({ title, santa, children }) {
  return (
    <section className="auth">
      <div className="auth-main">
        <h2 data-reveal>{title}</h2>
        {children}
      </div>
      <div className="auth-stage" data-reveal><Santa {...santa} /></div>
    </section>
  );
}

// Cognito's default password rules, shown live so nobody meets them as an error.
const PW_RULES = [
  ['8+ characters', (p) => p.length >= 8],
  ['upper case', (p) => /[A-Z]/.test(p)],
  ['lower case', (p) => /[a-z]/.test(p)],
  ['a number', (p) => /\d/.test(p)],
  ['a symbol', (p) => /[^A-Za-z0-9]/.test(p)],
];
const wait = (ms) => new Promise((r) => setTimeout(r, reducedMotion() ? 0 : ms));

// Real accounts (Cognito): sign up with email + password (or Google), confirm the emailed code, log in on any device.
function CloudAuth({ notice, onSignedIn }) {
  // Someone who has logged in on this device before most likely wants to log in again.
  const [mode, setMode] = useState(() => (localStorage.getItem('regift.returning') ? 'login' : 'signup')); // signup | confirm | login | forgot | reset
  const [f, setF] = useState({ email: '', password: '', code: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [fromSignup, setFromSignup] = useState(false);
  const [pwFocus, setPwFocus] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [shake, setShake] = useState(0);
  const [done, setDone] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const form = useRef(null);
  useEffect(() => {
    if (!cooldown) return;
    const t = setTimeout(() => setCooldown(cooldown - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const email = f.email.trim().toLowerCase();
  const to = (m, msg = '') => { setMode(m); setError(''); setInfo(msg); };
  const fail = (msg) => { setError(msg); setShake((n) => n + 1); };
  const resend = () => auth.resend(email).then(() => { setInfo(`New code sent to ${email}.`); setCooldown(30); }, (err) => fail(authError(err)));
  // Santa cheers for a moment, then the account opens.
  const finish = async (created) => {
    localStorage.setItem('regift.returning', '1');
    setDone(true);
    await wait(1200);
    await onSignedIn(created, email);
  };

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      if (mode === 'signup') {
        if (!PW_RULES.every(([, ok]) => ok(f.password))) return fail('Your password needs everything on the list below it.');
        await auth.signUp(email, f.password);
        setFromSignup(true);
        to('confirm', `We emailed a 6-digit code to ${email}.`);
        setCooldown(30);
      } else if (mode === 'confirm') {
        await auth.confirm(email, f.code.trim());
        await auth.signIn(email, f.password);
        await finish(true);
      } else if (mode === 'login') {
        const r = await auth.signIn(email, f.password);
        if (r.nextStep?.signInStep === 'CONFIRM_SIGN_UP') {
          await auth.resend(email);
          setCooldown(30);
          return to('confirm', `Confirm your email first. We sent a new code to ${email}.`);
        }
        await finish(false);
      } else if (mode === 'forgot') {
        await auth.forgot(email);
        to('reset', `We emailed a code to ${email}. Pick a new password.`);
      } else if (mode === 'reset') {
        await auth.reset(email, f.code.trim(), f.password);
        await auth.signIn(email, f.password);
        await finish(false);
      }
    } catch (err) {
      fail(authError(err));
    } finally {
      setBusy(false);
    }
  }

  const title = { signup: 'Join the swap', confirm: 'Check your email', login: 'Welcome back', forgot: 'Reset your password', reset: 'New password' }[mode];
  const button = { signup: 'Create account', confirm: 'Confirm', login: 'Log in', forgot: 'Send code', reset: 'Save and log in' }[mode];
  const santa = done
    ? { pose: 'cheer', line: fromSignup ? "You're on the nice list!" : 'Welcome back! Ho ho ho!' }
    : pwFocus ? { pose: 'peek', line: showPw ? 'Okay, I peeked. Nice one.' : "I'm not looking!" }
      : error ? { pose: 'wave', line: "Hmm, that didn't work. Try again?" }
        : {
          signup: { pose: 'wave', line: 'Let me put you on my list.' },
          login: { pose: 'wave', line: 'Ho ho! Good to see you again.' },
          confirm: { pose: 'sack', line: 'Your code is on its way. Check your inbox.' },
          forgot: { pose: 'wave', line: 'Happens to the best elves.' },
          reset: { pose: 'sack', line: 'Pick a new one. I won’t peek.' },
        }[mode];
  const step = { signup: 1, confirm: 2 }[mode];
  const pwField = ['signup', 'login', 'reset'].includes(mode);
  return (
    <AuthShell title={title} santa={{ ...santa, shake }}>
      <form ref={form} className="panel signup auth-card" onSubmit={submit} data-reveal>
        {(mode === 'signup' || mode === 'login') && (
          <div className="seg" role="tablist" aria-label="Log in or sign up">
            {[['login', 'Log in'], ['signup', 'Sign up']].map(([m, label]) => (
              <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => to(m)}>{label}</button>
            ))}
          </div>
        )}
        {fromSignup && step && (
          <p className="steps" aria-label={`Step ${step} of 3`}>
            {[1, 2, 3].map((n) => <span key={n} className={n <= step ? 'on' : ''} />)}
            Step {step} of 3 · {step === 1 ? 'Your account' : 'Confirm email'}
          </p>
        )}
        {notice && mode !== 'confirm' && <p className="notice" role="status">{notice}</p>}
        {info && <p className="info" role="status">{info}</p>}
        {googleOn && (mode === 'signup' || mode === 'login') && (
          <>
            <button type="button" className="btn google" disabled={busy}
              onClick={() => { setBusy(true); sessionStorage.setItem('regift.google', '1'); auth.google().catch((err) => { fail(authError(err)); setBusy(false); }); }}>
              <GoogleMark /> Continue with Google
            </button>
            <p className="or"><span>or with email</span></p>
          </>
        )}
        {(mode === 'confirm' || mode === 'reset') && (
          <label className="field"><span className="label">Code from the email</span>
            <input required className="code-input" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={f.code}
              onChange={(e) => {
                const code = e.target.value.replace(/\D/g, '');
                setF({ ...f, code });
                if (mode === 'confirm' && code.length === 6) setTimeout(() => form.current?.requestSubmit()); // all six digits: go
              }} />
          </label>
        )}
        {mode !== 'confirm' && (
        <div className="creds">
          <label className="field"><span className="label">Email</span>
            <input required type="email" value={f.email} onChange={set('email')} autoComplete="email" readOnly={mode === 'reset'} />
          </label>
        {pwField && (
          <div className="field">
            <span className="label-row">
              <label className="label" htmlFor="pw">{mode === 'reset' ? 'New password' : 'Password'}</label>
              {mode === 'login' && <button type="button" className="link" onClick={() => to('forgot')}>Forgot password?</button>}
            </span>
            <span className="pw">
              <input id="pw" required type={showPw ? 'text' : 'password'} minLength={8} value={f.password} onChange={set('password')}
                onFocus={() => setPwFocus(true)} onBlur={() => setPwFocus(false)}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
              <button type="button" className="pw-eye" aria-label={showPw ? 'Hide password' : 'Show password'}
                onMouseDown={(e) => e.preventDefault()} onClick={() => setShowPw(!showPw)}>
                {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </span>
          </div>
        )}
        </div>
        )}
        {pwField && mode !== 'login' && (
          <ul className={`pw-rules ${f.password || pwFocus ? '' : 'quiet'}`} aria-label="Password needs">
            {PW_RULES.map(([t, ok]) => <li key={t} className={ok(f.password) ? 'ok' : ''}><Check size={14} /> {t}</li>)}
          </ul>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary" disabled={busy || done}>{done ? 'You’re in!' : busy ? 'One moment…' : button}</button>
        {(mode === 'forgot' || mode === 'reset' || mode === 'confirm') && <p className="auth-links">
          {mode === 'confirm' && <>No email? Check spam, or{' '}
            {cooldown ? <span>send again in {cooldown}s</span> : <button type="button" className="link" onClick={resend}>send it again</button>}</>}
          {(mode === 'forgot' || mode === 'reset' || mode === 'confirm') && <>{mode === 'confirm' && ' · '}
            <button type="button" className="link" onClick={() => to('login')}>Back to log in</button></>}
        </p>}
      </form>
    </AuthShell>
  );
}

// Google's four-colour G, as its brand rules ask for on sign-in buttons.
const GoogleMark = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.7 17.7 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 7l7.4 5.7c4.3-4 6.9-9.9 6.9-17.2z" />
    <path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.9-6.1z" />
    <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z" />
  </svg>
);

// Your name and city: the whole account in local mode, the profile half of it with Cognito
// (the last step after Google). `suggest` pre-fills the name Google gave us.
function SignUp({ notice, initial, suggest, onDone }) {
  const [name, setName] = useState(initial?.name ?? suggest?.name ?? '');
  const [city, setCity] = useState(initial?.city ?? '');
  const [done, setDone] = useState(false);
  const cities = [...new Set(users.map((u) => u.city))];
  const typed = city.trim().toLowerCase();
  const cityIdeas = cities.some((c) => c.toLowerCase() === typed) ? [] : cities.filter((c) => c.toLowerCase().startsWith(typed)).slice(0, 5);
  const first = name.trim().split(/\s+/)[0];
  const submit = async (e) => {
    e.preventDefault();
    const a = { name: name.trim(), city: city.trim() };
    if (initial) return onDone(a);
    setDone(true);
    await wait(1100);
    onDone(a);
  };
  const body = (
    <form className="panel signup auth-card" data-reveal onSubmit={submit}>
      {notice && <p className="notice" role="status">{notice}</p>}
      <label className="field"><span className="label">Your name</span>
        <input required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
      </label>
      <label className="field"><span className="label">City</span>
        <input required value={city} onChange={(e) => setCity(e.target.value)} autoComplete="address-level2" />
      </label>
      {/* Our own city suggestions: a native <datalist> popup can't be styled. */}
      {cityIdeas.length > 0 && (
        <p className="want-ideas city-ideas">
          {cityIdeas.map((c) => <button key={c} type="button" className="chip ghost" onClick={() => setCity(c)}>{c}</button>)}
        </p>
      )}
      <button className="btn primary" disabled={done}>{done ? 'You’re in!' : initial ? 'Save' : cloud ? 'Continue' : 'Create account'}</button>
      {!cloud && <p className="demo-note left">Saved on this device only until AWS sign-in is connected.</p>}
    </form>
  );
  if (initial) return <section><h2 data-reveal>Edit your profile</h2>{body}</section>;
  const santa = done
    ? { pose: 'cheer', line: `You're on the nice list${first ? `, ${first}` : ''}!` }
    : { pose: 'sack', line: first ? `Nice to meet you, ${first}! Where do I deliver?` : 'Who are you, and where do I deliver?' };
  return <AuthShell title={cloud ? 'Almost there' : 'Join the swap'} santa={santa}>{body}</AuthShell>;
}

// Quick picks for an empty wants list: words that match real listings.
const WANT_IDEAS = ['headphones', 'books', 'board game', 'kettle', 'watch', 'candles', 'speaker', 'mug'];

function Account({ account, setAccount, wants, setWants, dropWant, email, onLogOut, stats, children }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState('');
  if (editing) return <SignUp initial={account} onDone={(a) => { setAccount(a); setEditing(false); }} />;
  const add = (w) => { if (w && !wants.includes(w)) setWants([...wants, w]); };
  const addWant = (e) => {
    e.preventDefault();
    add(text.trim().toLowerCase());
    setText('');
  };
  const first = account.name.split(/\s+/)[0];
  const line = stats.swaps ? `${stats.swaps} swap${stats.swaps > 1 ? 's' : ''} waiting for you, ${first}!`
    : !wants.length ? "Tell me what you're after. I'll watch Browse for it."
      : !stats.listed ? "List a gift and I'll find who'll love it."
        : `Your list looks great, ${first}.`;
  const ideas = WANT_IDEAS.filter((w) => !wants.includes(w)).slice(0, 5);
  return (
    <section>
      <header className="panel profile-card" data-reveal>
        <div className="profile-who">
          <Avatar name={account.name} i={1} big />
          <div>
            <h2>{account.name}</h2>
            <p className="meta">{account.city}{email && ` · ${email}`}</p>
            <p className="profile-actions">
              <button type="button" className="btn sm" onClick={() => setEditing(true)}>Edit profile</button>
              {onLogOut && <button type="button" className="btn sm quiet" onClick={onLogOut}><LogOut size={16} /> Log out</button>}
            </p>
          </div>
        </div>
        <dl className="stats profile-stats">
          <div><dt>Gifts listed</dt><dd><Counter value={stats.listed} /></dd></div>
          <div><dt>Swaps</dt><dd><Counter value={stats.swaps} /></dd></div>
          <div><dt>Wants</dt><dd><Counter value={wants.length} /></dd></div>
          <div><dt>Received</dt><dd><Counter value={stats.received} /></dd></div>
        </dl>
        <div className="profile-santa"><Santa pose="sack" line={line} small /></div>
      </header>
      {children[0]}
      {children[1]}
      <h2 data-reveal>You're looking for</h2>
      <form className="panel wants-row" onSubmit={addWant} data-reveal>
        {wants.map((w) => (
          <span key={w} className="chip">
            {w}
            <button type="button" aria-label={`Remove ${w}`} onClick={() => dropWant(w)}><X size={14} /></button>
          </span>
        ))}
        <input className="want-input" aria-label="Add something you want" placeholder="+ add a want"
          value={text} onChange={(e) => setText(e.target.value)} />
        {wants.length < 3 && ideas.length > 0 && (
          <p className="want-ideas">Ideas:{' '}
            {ideas.map((w) => <button key={w} type="button" className="chip ghost" onClick={() => add(w)}>+ {w}</button>)}
          </p>
        )}
      </form>
      {children[2]}
    </section>
  );
}

const STAGES = ['proposed', 'accepted', 'sent', 'done'];
const STAGE_LABELS = ['Proposed', 'Accepted', 'Sent', 'Done'];

function SwapList({ swaps, deal }) {
  const scope = useRef(null);
  // Each swap draws itself: both gifts rise in, then the swap arrow spins into place.
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.utils.toArray('.swap').forEach((card) => {
        const tl = gsap.timeline({ scrollTrigger: { trigger: card, start: 'top 80%', once: true } });
        tl.from(card.querySelectorAll('.step'), { opacity: 0, y: 12, duration: 0.5, stagger: 0.12, ease: 'power3.out' })
          .from(card.querySelectorAll('.arrow svg'), { rotate: -180, scale: 0, duration: 0.6, ease: 'back.out(2)' }, '-=0.25');
      });
    });
  }, { scope, dependencies: [swaps.length] });

  return (
    <div id="swaps" ref={scope} className="swaps">
      <h2 data-reveal>Your swaps</h2>
      <div className="swap-list">
        {swaps.map((sw) => {
          const [yours, theirs] = sw.gives; // you give first, they give back
          const other = theirs.from;
          const at = STAGES.indexOf(sw.stage);
          const status = {
            proposed: <><Clock size={16} /> Waiting for {other.name} to accept…</>,
            accepted: isDigital(yours.item)
              ? <><Check size={16} /> {other.name} accepted. Share your {yours.item.title} code with {other.name} directly. We never store codes.</>
              : <><Check size={16} /> {other.name} accepted. Send your {yours.item.title} to {other.name} in {other.city}.</>,
            sent: <><Truck size={16} /> {isDigital(yours.item) ? 'Code shared' : 'Sent'}. Waiting for {other.name}'s {theirs.item.title}…</>,
            done: <><Gift size={16} /> Swap complete. You got {other.name}'s {theirs.item.title}.</>,
          }[sw.stage];
          return (
            <article key={sw.id} id={`swap-${sw.id}`} className={`panel swap stage-${sw.stage ?? 'new'}`} data-reveal>
              <header className="swap-head">
                <h3>Swap with {other.name}</h3>
                {sw.stage && (
                  <ol className="progress" aria-label={`Stage: ${STAGE_LABELS[at]}`}>
                    {STAGE_LABELS.map((label, n) => <li key={label} className={n <= at ? 'on' : ''}>{label}</li>)}
                  </ol>
                )}
              </header>
              <div className="cycle">
                <ol className="flow">
                  {sw.gives.map((g, n) => (
                    <li key={g.item.id} className="step-wrap">
                      {n > 0 && <span className="arrow" aria-hidden="true"><ArrowLeftRight size={20} /></span>}
                      <div className="step">
                        <Thumb item={g.item} small />
                        <strong>{g.item.title}</strong>
                        <span>{g.from.name} → {g.to.name}{g.from.city && ` · ${g.from.city}`}</span>
                        <span className="value">{rupees(g.item.value)}</span>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
              <footer className="swap-foot">
                {status && <p key={sw.stage} className="swap-status" aria-live="polite">{status}</p>}
                {!sw.stage && <button className="btn primary" onClick={() => deal.propose(sw)}>Propose swap</button>}
                {sw.stage === 'proposed' && <button className="btn" onClick={() => deal.withdraw(sw.id)}>Withdraw</button>}
                {sw.stage === 'accepted' && <button className="btn primary" onClick={() => deal.advance(sw.id, 'sent')}>{isDigital(sw.gives[0].item) ? "I've shared the code" : "I've sent it"}</button>}
              </footer>
              {sw.stage && sw.stage !== 'done' && <p className="demo-note">Demo: sample people reply automatically.</p>}
            </article>
          );
        })}
      </div>
    </div>
  );
}

function Empty({ img, text, action, onClick }) {
  return (
    <div className="empty" data-reveal>
      <img src={img} alt="" />
      <p>{text}</p>
      <button className="btn primary" onClick={onClick}>{action}</button>
    </div>
  );
}

function Thumb({ item, small, tiny }) {
  const Icon = ICONS[item.category] ?? Gift;
  return (
    <div className={`thumb ${small ? 'small' : ''} ${tiny ? 'tiny' : ''}`}>
      {item.photo ? <Photo src={item.photo} /> : <Icon size={tiny ? 18 : small ? 28 : 40} strokeWidth={1.5} />}
      {isDigital(item) && !small && !tiny && <span className="kind-tag">Digital</span>}
    </div>
  );
}

// A photo shown whole, never cropped. The space around it takes the photo's own backdrop colour,
// or a blurred copy of the photo when the backdrop is busy, so there are no empty bars.
function Photo({ src, alt = '' }) {
  const [fill, setFill] = useState(null);
  useEffect(() => {
    let live = true;
    edgeFill(src).then((f) => live && setFill(f));
    return () => { live = false; };
  }, [src]);
  return (
    <span className="photo" style={fill?.color ? { background: fill.color } : undefined}>
      {fill?.blur && <img className="photo-blur" src={src} alt="" aria-hidden="true" />}
      <img className="photo-main" src={src} alt={alt} />
    </span>
  );
}

// Physical: condition and a value range. Digital: the exact balance and when it runs out.
function ItemMeta({ it }) {
  if (!isDigital(it)) return <p className="meta">{it.condition} · <span className="nowrap">{rupees(it.value)}</span></p>;
  return (
    <p className="meta">
      <span className="nowrap">₹{it.value[0].toLocaleString('en-IN')} balance</span>
      {' · '}{it.expires ? <span className={`nowrap ${expired(it) ? 'expired' : ''}`}>{expired(it) ? 'expired' : 'until'} {monthLabel(it.expires)}</span> : 'no expiry'}
    </p>
  );
}
