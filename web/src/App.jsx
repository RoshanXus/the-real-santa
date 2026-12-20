import { Fragment, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight, BookOpen, Check, CheckCheck, Clock, CookingPot, Eye, EyeOff, Gift, Headphones, ImagePlus,
  ExternalLink, Lamp, LogOut, MapPin, PackageCheck, PartyPopper, Puzzle, Repeat, ScanSearch, Search, ShieldCheck, Shirt, Trash2, TriangleAlert, Truck, Wind, X,
} from 'lucide-react';
import { CATEGORIES, CONDITIONS, items as sampleItems, users } from './data';
import { communityActivity, findSwaps, wants as wantsItem } from './match';
import { edgeFill, shrink } from './image';
import {
  approx, CHECK_MS, couriersFor, depositFor, DOOR_STEPS, journey, moneyFinal, owed, parseShip, payerOf, pickupDays, quote, requestOver, settle, shippingRule, SIZES, SLOTS, trackingId,
} from './shipping';
import { Closed, pay } from './pay';
import MoneyGuide, { openGuide } from './MoneyGuide';
import MockCheckout from './MockCheckout';
import Snow from './Snow';
import Santa from './Santa';
import {
  addGift, auth, authError, bookCourier, cloud, deleteAsk, demoReport, describeGift, googleOn, load, loadCommunity, onRedirect, photoUrl, putProof, removeGift, renameGifts, saveState, sendAsk,
  updateAsk, saveAddress, watchAsks,
} from './cloud';
import { gsap, reducedMotion, richMotion, ScrollTrigger, scrollToEl, useGSAP, useLenis } from './motion';

const HeroScene = lazy(() => import('./HeroScene'));

const ICONS = {
  kitchen: CookingPot, 'home decor': Lamp, electronics: Headphones, clothing: Shirt,
  books: BookOpen, toys: Puzzle, beauty: Wind, other: Gift,
};
const rupees = (value) => `≈ ₹${approx(value).toLocaleString('en-IN')}`;
const nameOf = (id) => users.find((u) => u.id === id)?.name;
// The "For testing only" courier tools (a missed pickup, nobody home) show only with ?demo in the address.
const DEMO = typeof location !== 'undefined' && new URLSearchParams(location.search).has('demo');

// Gift cards and codes were taken off the site (a code can't be checked before it's used): hide any old ones.
const oldCard = (it) => it.kind === 'digital';
// A real user's gift carries its owner (person); a sample gift points at the sample community.
const ownerOf = (item) => item.person ?? users.find((u) => u.id === item.ownerId);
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
  const [me, setMe] = useState(null); // your owner identity in AWS, to tell your side of a request from theirs
  const [community, setCommunity] = useState([]); // other real users' gifts on offer
  const [asks, setAsks] = useState([]); // requests between you and other real users, both ways
  const [place, setPlace] = useState({ address: '', pin: '' }); // your private address, for deliveries and pickups
  const [syncError, setSyncError] = useState('');
  const lastSaved = useRef('');
  const [view, setView] = useState('browse');
  const [notice, setNotice] = useState(''); // why we sent you to sign up
  // A gift filled in before signing up: kept in sessionStorage (it survives the trip to Google) and listed once you're in.
  const [draft, setDraft] = useState(() => { try { return JSON.parse(sessionStorage.getItem('regift.draft')); } catch { return null; } });
  const keepDraft = (it) => {
    try { if (it) sessionStorage.setItem('regift.draft', JSON.stringify(it)); else sessionStorage.removeItem('regift.draft'); } catch { /* too big to keep: it stays for this visit */ }
    setDraft(it);
  };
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
  // A gift of yours promised to a real person (taken) can't also go in a practice swap.
  const market = useMemo(() => allItems.filter((i) => !locked.has(i.id) && !oldCard(i) && !i.taken), [allItems, locked]);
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
  const itemById = useMemo(() => Object.fromEntries([...allItems, ...community].map((i) => [i.id, i])), [allItems, community]);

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
  // Your gifts agreed away in a practice swap: real people's requests for them can only be turned down.
  const practiceGone = new Set(Object.values(deals).filter((d) => d.stage !== 'proposed')
    .flatMap((d) => d.gives.filter((g) => g.from === 'me').map((g) => g.item)));
  const received = [
    ...dealSwaps.filter((d) => d.stage === 'done').map((d) => d.gives.find((g) => g.to.id === 'me')),
    ...Object.entries(requests).filter(([id, r]) => r.stage === 'received' && itemById[id])
      .map(([id]) => ({ item: itemById[id], from: ownerOf(itemById[id]), free: true })),
    // Real swaps and giveaways that finished with the gift accepted on your side.
    ...asks.filter((a) => a.status === 'done' && legs(a, me).receive && !['pickup-failed', 'refused'].includes(journey(a, legs(a, me).all).phase)).map((a) => {
      const leg = legs(a, me).receive;
      const item = itemById[leg.id] ?? { id: leg.id, title: leg.title, category: 'other' };
      const fromOwner = leg.from === 'owner';
      return { item, from: { name: firstName(fromOwner ? a.ownerName : a.askerName) || 'Someone', city: fromOwner ? item.person?.city ?? '' : a.askerCity ?? '' } };
    }),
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
  // Real users' gifts come first, then the sample community's.
  const available = [
    ...community.filter((i) => !i.taken && !oldCard(i)),
    ...sampleItems.filter((i) => dealOf.get(i.id)?.stage !== 'done' && requests[i.id]?.stage !== 'received'),
  ];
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
  // Loading can fail (a network blip, AWS refusing for a moment). Then say so and offer Try again: showing the
  // name-and-city form instead would look like the account had been lost, and invite you to type it all again.
  const [loadState, setLoadState] = useState({ state: 'idle' }); // idle | loading | failed | done
  const hydrate = async (profile) => {
    setLoadState({ state: 'loading' });
    let s;
    try { s = await load(); } catch (e) { setLoadState({ state: 'failed', why: e.message }); throw e; }
    const acc = s.account ?? profile ?? null;
    setStateId(s.stateId);
    setMe(s.me);
    setCommunity(s.community);
    setPlace(s.place);
    setAccount(acc);
    setWants(s.wants);
    setRequests(s.requests);
    setDeals(s.deals);
    setMine(s.mine.filter((i) => !oldCard(i)));
    lastSaved.current = s.account ? JSON.stringify({ account: acc, wants: s.wants, requests: s.requests, deals: s.deals }) : '';
    setLoadState({ state: 'done' });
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
        // Only a fresh login jumps to Account (new users to "your name and city"); a later visit stays on the home page.
        setTimeout(() => go('account'), 400); // after the hero's first layout
        say(acc ? `Signed in with Google. Welcome back, ${firstName(acc.name)}!` : 'Signed in with Google. Add your name and city to finish.');
      }, () => {}); // shown on the Account page, with Try again (see AccountStatus)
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
    let acc;
    try { acc = await hydrate(); } catch { return go('account'); } // the Account page says it failed and offers Try again
    setNotice('');
    if (view !== 'list') go('account'); // land on your account; someone signing up to list a gift stays on that form
    say(created ? 'Account created. Add your name and city to finish.'
      : acc ? `Logged in as ${email}. Welcome back, ${firstName(acc.name)}!` : `Logged in as ${email}.`);
  };
  // Tabs share one login. If another tab signs in as someone else (or out), this tab would keep showing the old
  // account while acting as the new one ("That request is not yours"): reload, so it shows who is really signed in.
  useEffect(() => {
    if (!cloud) return;
    const changed = (e) => { if (e.key?.startsWith('CognitoIdentityServiceProvider.') && e.key.endsWith('.LastAuthUser')) location.reload(); };
    addEventListener('storage', changed);
    return () => removeEventListener('storage', changed);
  }, []);
  const logOut = async () => {
    await auth.signOut();
    setSyncError(''); // an old "not saved" banner belongs to the account that just left
    setUser(null);
    setLoadState({ state: 'idle' });
    setWho({});
    setStateId(null);
    setMe(null);
    setCommunity([]);
    setAsks([]);
    setPlace({ address: '', pin: '' });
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
    if (cloud) addGift(it, account).catch((e) => setSyncError(`"${it.title}" isn't saved to your account: ${e.message}`));
  };
  // A listed gift carries its owner's name and city (copied when it was listed): a profile edit updates them.
  const saveProfile = (a) => {
    setAccount(a);
    if (cloud && mine.length && (a.name !== account?.name || a.city !== account?.city)) {
      renameGifts(mine.map((i) => i.id), a).catch((e) => setSyncError(`Your gifts still show your old name or city: ${e.message}`));
    }
  };
  const removeMine = (id) => {
    setMine(mine.filter((i) => i.id !== id));
    if (cloud) removeGift(id).catch((e) => setSyncError(`Couldn't remove it from your account: ${e.message}`));
  };
  // --- Requests with other real users (cloud mode). Live: either person's change shows up for both.
  useEffect(() => {
    if (!cloud || !me) return;
    return watchAsks(setAsks, (e) => setSyncError(`Couldn't load requests: ${e.message}`));
  }, [me]);
  // New gifts from other people: check when you come back to the tab, and every 30 seconds.
  useEffect(() => {
    if (!cloud || !me) return;
    const refresh = () => loadCommunity().then(setCommunity).catch(() => {});
    const id = setInterval(refresh, 30000);
    addEventListener('focus', refresh);
    return () => { clearInterval(id); removeEventListener('focus', refresh); };
  }, [me]);
  // Alerts: what the other person just did. Nothing for old news on load, or for your own moves.
  const askStatus = useRef(null);
  const watchFrom = useRef('');
  useEffect(() => { watchFrom.current = new Date().toISOString(); }, [me]);
  useEffect(() => {
    if (!me) return;
    const before = askStatus.current;
    askStatus.current = new Map(asks.map((a) => [a.id, a]));
    if (!before) return;
    for (const a of asks) {
      // The list can arrive in pieces on load: only changes made since you opened the page are news.
      const was = before.get(a.id);
      if ((a.updatedAt ?? '') < watchFrom.current || was?.updatedAt === a.updatedAt) continue;
      const them = firstName(a.giftOwner === me ? a.askerName : a.ownerName) || 'Someone';
      let text = was?.status === a.status ? null : a.giftOwner === me
        ? { sent: `${them} wants your ${a.giftTitle}.`, accepted: `${them} accepted the swap!`, rejected: `${them} said no to the swap.` }[a.status]
        : { proposed: `${them} offered a swap for the ${a.giftTitle}.`, given: `${them} is giving you the ${a.giftTitle}!`, declined: `${them} can't give away the ${a.giftTitle}.` }[a.status];
      // Handover: what the other person just did.
      const mySide = a.giftOwner === me ? 'owner' : 'asker';
      const other = mySide === 'owner' ? 'asker' : 'owner';
      const { send, receive } = legs(a, me);
      const fresh = (k) => a[k] && !was?.[k];
      const json = (o, k) => parseShip(o?.[k]);
      const newly = (k, field) => json(a, k)?.[field] && !json(was, k)?.[field];
      if (a.status === 'cancelled' && was?.status !== 'cancelled') text = `${them} cancelled the ${a.offerId ? 'swap' : 'giveaway'} before pickup. Everything paid is refunded.`;
      if (newly(`${other}Deposit`, 'paidAt')) text = `${them} paid their deposit.`;
      if (fresh(`${other}Pin`) && send) text = `${them} chose a delivery address. You can book the pickup of the ${send.title}.`;
      if (fresh(`${other}SentAt`) && receive) {
        const booked = json(a, `${other}Ship`);
        text = booked ? `${them} booked a ${booked.courier} pickup for the ${receive.title}.${booked.paidAt ? '' : ` Pay ₹${booked.price} shipping to confirm it.`}`
            : `${them} sent the ${receive.title}.`;
      }
      const mine = send && json(a, `${mySide}Ship`);
      if (mine?.payer === 'receiver' && newly(`${mySide}Ship`, 'paidAt')) text = `${them} paid the shipping. Your pickup is on.`;
      // The courier's reports (through our webhook).
      const courierEvents = (o, side) => json(o, 'courier')?.events?.[side] ?? [];
      const reported = (side, st) => courierEvents(a, side).some((e) => e.s === st) && !courierEvents(was, side).some((e) => e.s === st);
      if (receive && reported(receive.from, 'at_door')) text = `The courier is at your door with the ${receive.title}.`;
      if (receive && reported(receive.from, 'attempt_failed')) text = `Nobody was home for the ${receive.title}. The courier will try again.`;
      if (receive && reported(receive.from, 'delivered')) text = `The ${receive.title} was delivered. Open it and check it against the listing.`;
      if (receive && reported(receive.from, 'pickup_failed')) text = `The courier couldn't collect ${them}'s ${receive.title}. The swap is called off and your deposit is refunded.`;
      if (send && reported(send.from, 'pickup_failed')) text = `The courier couldn't collect your ${send.title}. The swap is called off.`;
      if (send && reported(send.from, 'returned')) text = `Your ${send.title} is back with you. Everything you paid is refunded.`;
      if (receive && reported(receive.from, 'returned')) text = `${them}'s ${receive.title} is back with them, so the swap is settled.`;
      if (fresh(`${other}Got`) && send) {
        text = a[`${other}Got`] === 'ok' ? `${them} accepted the ${send.title}.` : `${them} reported a problem with the ${send.title}. Both parcels go back.`;
      }
      if (text) say(text);
    }
  }, [asks, me]);
  // Opening your Account means you've seen new requests: the asker gets the second tick.
  useEffect(() => {
    if (view !== 'account' || !me) return;
    asks.filter((a) => a.giftOwner === me && a.status === 'sent').forEach((a) => updateAsk(a.id, { status: 'seen' }).catch(() => {}));
  }, [view, asks, me]);
  // A gift promised in an agreed swap or giveaway leaves the market. The swap server takes it off (and puts it back if
  // the swap falls through); this only keeps your own list in step without a reload.
  useEffect(() => {
    if (!me) return;
    // Not if the swap fell through: those gifts come back to the market.
    const alive = (a) => !['pickup-failed', 'refused'].includes(journey(a, legs(a, me).all).phase);
    const promised = new Set(asks.filter(alive).flatMap((a) => (
      a.giftOwner === me && ['accepted', 'given', 'done'].includes(a.status) ? [a.giftId]
        : a.asker === me && (a.status === 'accepted' || (a.status === 'done' && a.offerId)) ? [a.offerId] : [])));
    // Back on the market: your gifts from swaps that fell through (cancelled, failed pickup, refused at the door).
    const fellThrough = new Set(asks.filter((a) => !alive(a) || a.status === 'cancelled').flatMap((a) => (a.giftOwner === me ? [a.giftId] : [a.offerId])));
    const take = mine.filter((i) => promised.has(i.id) && !i.taken);
    const release = mine.filter((i) => i.taken && fellThrough.has(i.id) && !promised.has(i.id));
    if (!take.length && !release.length) return;
    setMine((m) => m.map((i) => (promised.has(i.id) ? { ...i, taken: true } : release.includes(i) ? { ...i, taken: false } : i)));
  }, [asks, me, mine]);
  // Asks on their way: the card says "Asked" at once, not when the live update arrives a moment (or, when live
  // updates are down, 15 s) later. Before this, a second tap in that gap sent a second request for the same gift.
  const [sending, setSending] = useState(() => new Set());
  const askReal = (item, note) => {
    setSending((s) => new Set(s).add(item.id));
    return sendAsk({
      giftId: item.id, giftTitle: item.title, giftOwner: item.ownerId, ownerName: item.person.name,
      askerName: account?.name ?? null, askerCity: account?.city ?? null, note, giftKind: item.kind ?? 'physical',
    }).catch((e) => {
      setSending((s) => { const n = new Set(s); n.delete(item.id); return n; });
      setSyncError(`Your request didn't send: ${e.message}`);
    });
  };
  // One change per request at a time: a double tap on "Accept swap" sent it twice, and the second, refused by the
  // server (it was already accepted), showed a stale error. A tap while one is on its way is ignored.
  const answering = useRef(new Set());
  // "Not yours" means this page is showing another account's requests (another tab signed in as someone else, or an
  // old page). Say so, then reload to show the account that is really signed in.
  const staleOr = (e) => {
    if (!/not yours/i.test(e?.message ?? '')) return false;
    setSyncError('This page was out of date: you may be signed in as someone else in another tab. Reloading…');
    setTimeout(() => location.reload(), 2000);
    return true;
  };
  const answer = (a, fields, text) => {
    if (answering.current.has(a.id)) return Promise.resolve(false);
    answering.current.add(a.id);
    return updateAsk(a.id, fields)
      .then(() => { setSyncError(''); if (text) say(text); return true; }) // a retry that works clears the last failure
      .catch((e) => { staleOr(e) || setSyncError(`That didn't go through: ${e.message}`); return false; })
      .finally(() => answering.current.delete(a.id));
  };
  // Pay through the payment gateway's checkout; the server confirms it with the gateway before anything moves on.
  const payFor = (a, field, text) => pay(a.id, field, { name: account?.name, email: user?.signInDetails?.loginId ?? who.email })
    .then((r) => { setSyncError(''); say(r === 'paid' ? text : 'Payment received. It is being confirmed: this updates by itself.'); })
    .catch((e) => { if (e instanceof Closed) say(e.message); else staleOr(e) || setSyncError(`Payment didn't go through: ${e.message}`); });
  const savePlace = (p) => { setPlace(p); return saveAddress(stateId, p).catch((e) => setSyncError(`Address not saved: ${e.message}`)); };
  const dropAsk = (a) => deleteAsk(a.id).catch((e) => setSyncError(`Couldn't remove that request: ${e.message}`));
  // Your open request per gift: an ended one (no, cancelled, failed) lets you ask again.
  const myAsks = new Map(asks.filter((a) => a.asker === me && !requestOver(a)).map((a) => [a.giftId, a]));
  // Once a sent ask shows up in the list, the list speaks for it.
  useEffect(() => {
    if ([...sending].some((id) => myAsks.has(id))) setSending((s) => new Set([...s].filter((id) => !myAsks.has(id))));
  }, [asks]);
  // Waiting on you: people asking for your gifts, and swaps offered to you.
  const inbox = asks.filter((a) => (a.giftOwner === me ? ['sent', 'seen', 'rejected'].includes(a.status) : a.status === 'proposed')
    || handoverTodo(a, me)).length;
  // Your gifts promised to someone: what the gift card in "Your gifts" says about each.
  const promised = new Map(asks.filter((a) => ['accepted', 'given', 'done'].includes(a.status)).flatMap((a) => {
    const { send, all } = legs(a, me);
    if (!send) return [];
    const phase = journey(a, all).phase;
    if (phase === 'pickup-failed' || phase === 'refused') return [[send.id, { text: 'Swap failed: back with you', problem: true, over: true }]];
    const them = firstName(a.giftOwner === me ? a.askerName : a.ownerName);
    const text = a[`${send.to}Got`] === 'ok' ? `${a.status === 'given' || (a.status === 'done' && !a.offerId) ? 'Given to' : 'Swapped with'} ${them}`
      : a[`${send.to}Got`] === 'problem' ? `Problem reported by ${them}`
        : a[`${send.from}SentAt`] ? `Sent to ${them}` : `Promised to ${them}`;
    return [[send.id, { text, problem: a[`${send.to}Got`] === 'problem' }]];
  }));

  // Who you are: cloud needs a login and a profile; local mode just a profile.
  const signedUp = cloud ? Boolean(user && account) : Boolean(account);
  const signUpView = (why) => (cloud && !user
    ? <CloudAuth notice={why} onSignedIn={onSignedIn} />
    : cloud && loadState.state !== 'done'
      ? <AccountStatus load={loadState} onRetry={() => hydrate().catch(() => {})} />
      : <SignUp notice={cloud ? null : why} suggest={{ name: who.name }} onDone={(a) => { setAccount(a); setNotice(''); say(cloud ? `You’re all set, ${firstName(a.name)}!` : `Account created. Welcome, ${firstName(a.name)}!`); }} />);

  const pendingScroll = useRef(null);
  // Land the view's heading just under the nav (plus room for the art beside it on desktop).
  // Browse has no art beside its heading, and needs the room for a whole first row of cards.
  const toTop = (v) => {
    const room = document.querySelector('.nav').offsetHeight + (innerWidth >= 768 && v !== 'browse' ? 48 : 16);
    scrollToEl(main.current, parseFloat(getComputedStyle(main.current).paddingTop) - room);
  };
  // focus: picked from the nav, so keyboard focus moves into the view (Tab then continues into its content).
  const go = (v, target, focus = false) => {
    if (v === view && target && document.getElementById(target)) return scrollToEl(document.getElementById(target), -100);
    if (v === view) {
      toTop(v);
      if (focus) main.current.focus({ preventScroll: true });
      return;
    }
    // The scroll waits for the new view: scrolling first, from low on a long Browse page, the page shrank under
    // the scroll and it landed at the bottom of the shorter view, its heading and notice off-screen.
    pendingScroll.current = { target: target ?? null, focus };
    if (reducedMotion()) return setView(v);
    gsap.to(main.current.querySelectorAll('[data-reveal]'), {
      y: -12, autoAlpha: 0, duration: 0.22, ease: 'power2.in', stagger: { amount: 0.12 }, onComplete: () => setView(v),
    });
  };

  // Once the new view has rendered: up to its heading, then on to the target (flashed) if there is one.
  useEffect(() => {
    const p = pendingScroll.current;
    pendingScroll.current = null;
    if (!p) return;
    toTop(view);
    if (p.focus) main.current.focus({ preventScroll: true });
    const el = p.target && document.getElementById(p.target);
    if (el) setTimeout(() => { scrollToEl(el, -100); flash(el); }, 60);
  }, [view]);
  // Picking a tab in the nav: an old "create your account to ask…" note no longer applies.
  const pickTab = (v, focus) => {
    setSyncError(''); // a new section starts without the last section's error
    if (v !== view) { setNotice(''); sessionStorage.removeItem('regift.pending'); }
    go(v, undefined, focus);
  };
  const showSwap = (id) => {
    go('account', `swap-${id}`);
    const el = view === 'account' && document.getElementById(`swap-${id}`);
    if (el) flash(el);
  };
  // Asking needs an account; without one, go sign up and say why.
  // Asking needs an account. The gift you tapped is remembered (in sessionStorage, so it survives the trip to
  // Google and back) and named on the sign-up screen; once you're in, its note dialog opens by itself.
  const askFor = (kind) => (item) => {
    if (signedUp) return setAsking({ item, send: item.real ? askReal : kind === 'want' ? want : request });
    sessionStorage.setItem('regift.pending', JSON.stringify({ id: item.id, kind }));
    setNotice(`Create your account to ask ${ownerOf(item).name} for the ${item.title}.`);
    go('account');
  };
  useEffect(() => {
    if (!signedUp) return;
    const pending = JSON.parse(sessionStorage.getItem('regift.pending') ?? 'null');
    sessionStorage.removeItem('regift.pending');
    const item = pending && itemById[pending.id];
    const already = item && (item.real ? myAsks.has(item.id) || sending.has(item.id) : requests[item.id]);
    if (item && !already) setTimeout(() => setAsking({ item, send: item.real ? askReal : pending.kind === 'want' ? want : request }), 900);
  }, [signedUp]);
  useEffect(() => {
    if (!signedUp || !draft) return;
    listGift(draft);
    say(`Your ${draft.title} is listed.`);
    keepDraft(null);
    go('account');
  }, [signedUp]);
  const card = {
    wants, requests, swapFor, me: people[0], onSwap: showSwap, asked: myAsks, sending, unask: dropAsk,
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
        // Starts at 0 and stays short: the photo is the page's largest paint, so a late reveal delays it.
        .fromTo('.hero-img, .hero-lights', { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.7, ease: 'power3.out', clearProps: 'clipPath' }, 0)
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
    // Named for the form it opens: log in on a device that has logged in before, sign up on a new one.
    ['account', signedUp || user ? 'Account' : cloud && localStorage.getItem('regift.returning') ? 'Log in' : 'Sign up', swaps.length + free.length + inbox],
  ];

  return (
    <>
      <Snow />
      <nav className="nav">
        <div className="wrap nav-inner">
          <a href="#" className="logo">The Real Santa</a>
          <div className="nav-end">
            <a className="nav-link" href="/how.html">How it works</a>
            <Tabs tabs={tabs} view={view} go={pickTab} />
          </div>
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
          <img className="hero-img" src="/hero.webp" fetchPriority="high" alt="A stack of unwanted gifts tied with a red ribbon" />
          <img className="hero-lights" src="/lights.svg" alt="" />
          {gl && <Suspense fallback={null}><HeroScene onReady={onGlReady} /></Suspense>}
          <Live activity={activity} label={signedUp ? 'View swaps' : 'Log in to swap'} onSwaps={() => go('account', signedUp ? 'swaps' : undefined)} />
        </div>
      </header>

      <main ref={main} id="app" className="wrap app" role="tabpanel" tabIndex={-1} aria-labelledby={`tab-${view}`}>
        {view === 'browse' && <Browse available={available} card={card} city={account?.city} />}
        {view === 'list' && (signedUp
          ? <ListGift onAdd={(it) => { listGift(it); go('account'); }} />
          : draft ? <>
            {signUpView(`Your ${draft.title} is ready. Create your account to list it.`)}
            <p className="draft-back"><button type="button" className="btn quiet sm" onClick={() => setDraft(null)}>Change the gift first</button></p>
          </>
          : <ListGift guest start={JSON.parse(sessionStorage.getItem('regift.draft') ?? 'null')} onAdd={(it) => { keepDraft(it); go('list'); }} />)}
        {view === 'account' && (signedUp ? (
          <Account account={account} setAccount={saveProfile} wants={wants} setWants={setWants} dropWant={dropWant}
            email={user?.signInDetails?.loginId ?? who.email} onLogOut={cloud ? logOut : null}
            stats={{ listed: mine.length, swaps: shownSwaps.length, open: shownSwaps.filter((s) => s.stage !== 'done').length, received: received.length }}>
            <>
              {asks.length > 0 && <AskLists asks={asks} me={me} myCity={account?.city} place={place} savePlace={savePlace} mine={mine} itemById={itemById} community={community} answer={answer} pay={payFor} drop={dropAsk} practiceGone={practiceGone} />}
              {shownSwaps.length > 0 && <SwapList swaps={shownSwaps} deal={{ propose, advance, withdraw }} />}
            </>
            {requestRows.length > 0 && (
              <Requests title={asks.some((a) => a.asker === me) ? 'Practice requests (sample people)' : 'Your requests'}
                rows={requestRows} req={{ stepRequest, cancelRequest, dropWant }} deal={{ propose }}
                listed={listed.length} onList={() => go('list')} onSwap={showSwap} />
            )}
            <MyGifts mine={mine} received={received} dealOf={dealOf} onSwap={showSwap} promised={promised}
              swapOf={new Map(swaps.filter((sw) => !deals[sw.id]).map((sw) => [sw.gives[0].item.id, sw]))}
              remove={removeMine} onList={() => go('list')} />
          </Account>
        ) : signUpView(notice))}
      </main>

      {asking && <AskDialog item={asking.item} onSend={(note) => asking.send(asking.item, note)} onClose={() => setAsking(null)} />}
      {toast && <Toast key={toast.id} text={toast.text} onDone={() => setToast(null)} />}
      {/* A failure pops up under the top bar, wherever you have scrolled: inline it was easy to miss. */}
      {syncError && (
        <div key={syncError} className="toast toast-error" role="alert">
          <TriangleAlert size={18} aria-hidden="true" /><span>{syncError}</span>
          <button type="button" onClick={() => setSyncError('')} aria-label="Close"><X size={16} /></button>
        </div>
      )}
      <footer className="footer">
        <div className="wrap footer-inner">
          <span className="logo">The Real Santa</span>
          <span>A Winter Hacks demo, built on AWS. Real people’s gifts show first, then sample ones.</span>
          <span className="footer-links">
            <a href="/how.html">How it works</a>
            <a href="/faq.html">FAQ</a>
            <a href="/privacy.html">Privacy</a>
            <button type="button" className="link-btn" onClick={openGuide}>Money in 1 minute</button>
          </span>
        </div>
      </footer>
      <MoneyGuide />
      <MockCheckout />
    </>
  );
}

// Logged in, but your account isn't here yet: still loading, or loading failed (then say so and offer Try again).
function AccountStatus({ load, onRetry }) {
  if (load.state !== 'failed') return <section className="panel load-panel" aria-busy="true"><p className="meta">Loading your account…</p></section>;
  return (
    <section className="panel load-panel" role="alert">
      <h2>Couldn't load your account</h2>
      <p>AWS didn't answer. Your profile and gifts are safe.</p>
      <p className="meta load-why">{load.why}</p>
      <button type="button" className="btn primary" onClick={onRetry}>Try again</button>
    </section>
  );
}

// Optional note to the owner before a request goes out. Empty is fine: Send works either way.
function AskDialog({ item, onSend, onClose }) {
  const ref = useRef(null);
  const [note, setNote] = useState('');
  const owner = ownerOf(item);
  const what = item.title;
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
            placeholder={`Hi ${owner.name}! I'd use this.`} />
          <small>{note.length}/{NOTE_MAX}</small>
        </label>
        {item.real && (
          <p className="meta ship-note"><Truck size={14} /> {item.giveaway
            ? 'Free gift: if they say yes, you pay the shipping (shown before you pay).'
            : 'In a swap, you each pay to ship your own gift, plus a deposit that comes back when the swap ends.'}</p>
        )}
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
// A button for something that can't be undone or that tells someone else: the first tap asks "Sure?" and the
// question goes away by itself after a few seconds.
function SureButton({ className, sure, onYes, children, ...rest }) {
  const [asking, setAsking] = useState(false);
  const yes = useRef(null);
  useEffect(() => {
    if (!asking) return undefined;
    yes.current?.focus();
    const t = setTimeout(() => setAsking(false), 6000);
    return () => clearTimeout(t);
  }, [asking]);
  if (asking) {
    return (
      <span className="sure" role="group" aria-label="Are you sure?">
        <button ref={yes} type="button" className="btn sm danger" onClick={() => { setAsking(false); onYes(); }}>{sure}</button>
        <button type="button" className="btn sm quiet" onClick={() => setAsking(false)}>Keep it</button>
      </span>
    );
  }
  return <button type="button" className={className} onClick={() => setAsking(true)} {...rest}>{children}</button>;
}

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

// Arrow keys (and Home/End) move between tabs and open the one they land on; Tab leaves the row.
const tabKeys = (e) => {
  const all = [...e.currentTarget.querySelectorAll('[role="tab"]')];
  const i = all.indexOf(document.activeElement);
  const j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: all.length - 1 }[e.key];
  if (i < 0 || j === undefined) return;
  e.preventDefault();
  const next = all[(j + all.length) % all.length];
  next.focus();
  next.click();
};

function Tabs({ tabs, view, go }) {
  const track = useRef(null);
  const pill = useRef(null);
  const counts = tabs.map((t) => t[2]).join();
  // Arrow keys open a tab but keep focus in the row; a click or Enter moves focus into the view it opened.
  const arrowed = useRef(false);
  const keys = (e) => { arrowed.current = true; tabKeys(e); arrowed.current = false; };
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
    <div className="tabs" role="tablist" aria-label="Sections" ref={track} onKeyDown={keys}>
      <span className="tab-pill" ref={pill} aria-hidden="true" />
      {tabs.map(([id, label, n]) => (
        <button key={id} id={`tab-${id}`} role="tab" aria-controls="app" aria-selected={view === id} tabIndex={view === id ? 0 : -1}
          onClick={() => go(id, !arrowed.current)}>
          {label}{n > 0 && <span className="count"><span className="sr-only">, </span>{n}<span className="sr-only"> waiting</span></span>}
        </button>
      ))}
    </div>
  );
}

// Live view of the whole (sample) community: counters re-count whenever matches change,
// and the feed rotates through every gift that would move.
function Live({ activity, onSwaps, label }) {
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
        <span className="live-sub">Example swaps</span>
        <span className="pill-count"><Counter value={cycles} /> example swaps</span>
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
      <button className="btn primary wide" onClick={onSwaps}>{label}</button>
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
  title: '', category: 'kitchen', price: '', condition: 'Unopened', giveaway: false, note: '', weightKg: null,
};
const NOTE_MAX = 200;

// A guest can fill it all in: the gift is kept while they sign up. The photo lookup needs an account, so it waits.
function ListGift({ onAdd, guest = false, start = null }) {
  const [form, setForm] = useState(() => (start ? {
    ...blank, title: start.title, category: start.category, condition: start.condition, price: String(start.value?.[0] ?? ''),
    giveaway: start.giveaway, note: start.note ?? '', weightKg: start.weightKg,
  } : blank));
  const [photo, setPhoto] = useState(start?.photo ?? null);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [scout, setScout] = useState({ busy: false, found: null, error: '' });
  // Fields the photo lookup filled in. Typing in one makes it yours: a later lookup never overwrites it.
  const filled = useRef(new Set());
  const asked = useRef(0); // the newest lookup; a slower answer for an older photo is dropped
  const set = (k) => (e) => {
    filled.current.delete(k);
    setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  };

  async function pick(file) {
    if (!file?.type.startsWith('image/')) return setError('Choose an image file.');
    try {
      const small = await shrink(file);
      // A sharper copy only for the lookup (small print on a box needs it), kept under what AppSync accepts.
      let big = await shrink(file, 1280);
      if (big.length > 950_000) big = await shrink(file, 1024);
      if (big.length > 950_000) big = small;
      setPhoto(small);
      setError('');
      if (cloud && !guest) lookUp(big); // straight away: the form fills itself in while the person looks at the photo
    } catch {
      setError("Couldn't read that photo. Try a JPG or PNG.");
    }
  }
  // AI on AWS names the gift in the photo (Amazon Bedrock, or Amazon Rekognition while Bedrock is unavailable) and,
  // with Bedrock, looks up its price in India and its weight. It fills only empty fields or ones it filled before.
  async function lookUp(image) {
    const mine = ++asked.current;
    setScout({ busy: true, found: null, error: '' });
    try {
      const r = await describeGift(image);
      if (mine !== asked.current) return;
      const price = r.lo || r.hi ? String(approx([r.lo || r.hi, r.hi || r.lo])) : '';
      setForm((f) => {
        const next = { ...f, weightKg: r.weightKg ?? f.weightKg };
        const fill = (k, v, empty) => {
          if (!v || !(empty || filled.current.has(k))) return;
          next[k] = v;
          filled.current.add(k);
        };
        // The name is never typed in for you: AI names can be vague or wrong, so they're offered as suggestions to tap.
        fill('category', CATEGORIES.includes(r.category) ? r.category : '', f.category === blank.category);
        fill('condition', CONDITIONS.includes(r.condition) ? r.condition : '', f.condition === blank.condition);
        fill('price', price, !f.price);
        return next;
      });
      setScout({ busy: false, found: r, error: '' });
    } catch (err) {
      if (mine !== asked.current) return;
      // What it filled in from an earlier photo is wrong for this one: clear it (what the person typed stays).
      setForm((f) => { const next = { ...f }; for (const k of filled.current) next[k] = blank[k]; return next; });
      filled.current.clear();
      const said = (err?.message ?? '').replace(/^.*?(This photo can't|Too many photos|That photo is too big|That file is not)/, '$1');
      const refused = /^This photo can't/.test(said);
      if (refused) setPhoto(null); // an unsafe photo can't be listed
      setScout({ busy: false, found: null, error: /^(This photo can't|Too many photos|That photo is too big|That file is not)/.test(said) ? said : "Couldn't read this photo. Fill it in yourself." });
    }
  }
  function submit(e) {
    e.preventDefault();
    const price = Math.round(Number(form.price));
    // The form checks these too; the photo lookup can fill in a title longer than the field allows.
    const title = form.title.trim().slice(0, 80);
    if (!title) return setError('Say what the gift is.');
    if (!form.giveaway && price < 1) return setError('Add about what it cost. Only a free gift can be ₹0.');
    onAdd({
      id: crypto.randomUUID(), ownerId: 'me', photo, title, category: form.category,
      value: [price, price], condition: form.condition,
      giftedBy: null, giveaway: form.giveaway, note: form.note.trim() || null,
      kind: 'physical', expires: null, weightKg: form.weightKg ?? null,
    });
    setForm(blank);
    setPhoto(null);
    setError('');
    asked.current++;
    filled.current.clear();
    setScout({ busy: false, found: null, error: '' });
  }

  return (
    <section>
      <div className="section-head" data-reveal>
        <h2>List a gift</h2>
        <img className="head-art" src="/watch.webp" alt="" />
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
          <textarea rows={2} maxLength={NOTE_MAX} value={form.note} onChange={set('note')}
            placeholder="Note (optional), e.g. still in the box" />
          <small>{form.note.length}/{NOTE_MAX}</small>
        </label>
        </div>
        <div className="fields">
          {error && <p className="error" role="alert">{error}</p>}
          <Field label="What is it?" span={4}>
            {/* The pattern refuses a title of only spaces. */}
            <input required maxLength={80} pattern=".*\S.*" title="Say what the gift is" value={form.title} onChange={set('title')} placeholder="Pressure cooker, 3 litre" />
          </Field>
          <Field label="Category" span={2}>
            <select value={form.category} onChange={set('category')} data-lenis-prevent>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c[0].toUpperCase() + c.slice(1)}</option>)}
            </select>
          </Field>
          <Field label="Condition" span={3}>
            <select value={form.condition} onChange={set('condition')} data-lenis-prevent>
              {CONDITIONS.map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="About what it cost (₹)" span={3}>
            <input required type="number" min={form.giveaway ? 0 : 1} inputMode="numeric" value={form.price} onChange={set('price')} placeholder="e.g. 1500" />
          </Field>
          {cloud && <Scout photo={photo} scout={scout} guest={guest} title={form.title}
            onPick={(w) => { filled.current.delete('title'); setForm((f) => ({ ...f, title: (f.title.trim() && !f.title.toLowerCase().includes(w.toLowerCase()) ? `${f.title.trim()} ${w}` : f.title.trim() ? f.title : w).slice(0, 80) })); }} />}
        </div>
        <div className="list-foot">
          <label className="check">
            <input type="checkbox" checked={form.giveaway} onChange={set('giveaway')} />
            Give it away free
          </label>
          <button className="btn primary">{guest ? 'Next: create account' : 'List gift'}</button>
        </div>
      </form>
    </section>
  );
}

// What the photo lookup did, and that it can be wrong. It runs by itself as soon as a photo is added.
function Scout({ photo, scout, guest, title, onPick }) {
  const f = scout.found;
  // Tap-to-use name ideas: the best guess, other things the photo looked like, words read off the box.
  const ideas = f ? [...new Map([f.title, ...(f.labels ?? []), ...(f.words ?? [])].filter(Boolean).map((w) => [w.toLowerCase(), w])).values()].slice(0, 6) : [];
  const by = f?.via === 'bedrock' ? 'Amazon Bedrock' : 'Amazon Rekognition';
  return (
    <div className="field span-6 scout">
      <small className={`meta ${scout.error ? 'error' : ''} ${!f && !scout.error && !scout.busy ? 'idle' : ''}`} role="status">
        <ScanSearch size={14} />{' '}
        {scout.error || (f
          ? <>AI suggestions from {by}: they can be wrong, so check before you use them. Tap a name to use it.
            {f.priced !== 'none' && f.lo > 0 && <> Price new {f.priced === 'web' ? 'online' : '(rough)'}: {rupees([f.lo, f.hi])}{f.weightKg ? `, about ${f.weightKg} kg` : ''}
              {f.sources?.length > 0 && <>, from {f.sources.map((src, i) => <Fragment key={src.url}>{i > 0 && ', '}<a href={src.url} target="_blank" rel="noreferrer">{src.title}</a></Fragment>)}</>}.</>}</>
          : scout.busy ? 'Reading your photo…'
          : guest ? 'Fill it in, then create your account to list it. With an account, AI fills this in from your photo.'
          : photo ? 'Add another photo to fill this in again.' : 'Add a photo of the front of the box, close up: AI fills in the rest.')}
      </small>
      {ideas.length > 0 && (
        <div className="scout-ideas" role="group" aria-label="Name suggestions">
          {ideas.map((w) => (
            <button key={w} type="button" className="chip" aria-pressed={title.toLowerCase().includes(w.toLowerCase())} onClick={() => onPick(w)}>{w}</button>
          ))}
        </div>
      )}
    </div>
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

// Requests between you and other real users. Theirs for your gifts: you open their gifts and ask for one in return,
// give yours free, or say no. Yours for their gifts: you see their answer and accept or decline a swap they offer.
function AskLists({ asks, me, myCity, place, savePlace, mine, itemById, community, answer, pay, drop, practiceGone }) {
  const [picking, setPicking] = useState(null); // the request you're choosing a swap for
  const newest = (a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '');
  const incoming = asks.filter((a) => a.giftOwner === me).sort(newest);
  const outgoing = asks.filter((a) => a.asker === me).sort(newest);
  // The gift itself, or a plain stand-in once it has left the market.
  const giftOf = (id, title) => itemById[id] ?? mine.find((i) => i.id === id) ?? { id, title, category: 'other', kind: 'physical' };

  const incomingNext = (a) => {
    const name = firstName(a.askerName) || 'They';
    switch (a.status) {
      case 'proposed': return <span>You asked for their <b>{a.offerTitle}</b> in return. Waiting for {name} to decide…</span>;
      case 'accepted': return <span className="ask-done"><ArrowLeftRight size={16} /> Swap agreed: your {a.giftTitle} for {name}'s <b>{a.offerTitle}</b>.</span>;
      case 'given': return <span className="ask-done"><Gift size={16} /> You're giving it to {name} free.</span>;
      case 'done': return <span className="ask-done"><PackageCheck size={16} /> {a.offerId ? 'Swap complete' : `Given to ${name}`}. Both sides confirmed.</span>;
      case 'declined': return <span>You said no.</span>;
      case 'cancelled': return <span>{a.offerId ? 'Swap' : 'Giveaway'} cancelled before pickup.</span>;
      default: return practiceGone.has(a.giftId) ? (
        // Already agreed away in a practice swap: it can't be given or swapped again.
        <>
          <span>You swapped this in a practice swap, so it can't go to {name}.</span>
          <SureButton className="btn sm quiet" sure="Yes, say no" onYes={() => answer(a, { status: 'declined' })}>Say no</SureButton>
        </>
      ) : (
        <>
          {a.status === 'rejected' && <span>{name} said no to swapping their {a.offerTitle}. Pick something else?</span>}
          <button className="btn primary sm" onClick={() => setPicking(a)}>See {name}'s gifts</button>
          <button className="btn sm" onClick={() => answer(a, { status: 'given' }, `You're giving the ${a.giftTitle} to ${name}.`)}>Give it free</button>
          <SureButton className="btn sm quiet" sure="Yes, say no" onYes={() => answer(a, { status: 'declined' })}>Say no</SureButton>
        </>
      );
    }
  };
  const outgoingNext = (a) => {
    const name = firstName(a.ownerName) || 'They';
    switch (a.status) {
      case 'sent': return <p className="receipt"><Check size={15} /> Sent to {name}</p>;
      case 'seen': return <p className="receipt seen"><CheckCheck size={15} /> Seen by {name}. They're deciding…</p>;
      case 'proposed': return practiceGone.has(a.offerId) ? (
        <>
          <span>{name} would swap it for your <b>{a.offerTitle}</b>, but you swapped that in a practice swap.</span>
          <button className="btn sm quiet" onClick={() => answer(a, { status: 'rejected' })}>No thanks</button>
        </>
      ) : (
        <>
          <span>{name} would swap it for your <b>{a.offerTitle}</b>.</span>
          <button className="btn primary sm" onClick={() => answer(a, { status: 'accepted' }, `Swap agreed with ${name}!`)}>Accept swap</button>
          <button className="btn sm quiet" onClick={() => answer(a, { status: 'rejected' })}>No thanks</button>
        </>
      );
      case 'accepted': return <span className="ask-done"><ArrowLeftRight size={16} /> Swap agreed: your {a.offerTitle} for their {a.giftTitle}.</span>;
      case 'done': return <span className="ask-done"><PackageCheck size={16} /> {a.offerId ? 'Swap complete' : 'Received'}. Both sides confirmed.</span>;
      case 'rejected': return <span>You said no to their offer. {name} may suggest something else.</span>;
      case 'given': return <span className="ask-done"><Gift size={16} /> {name} is giving it to you free!</span>;
      // "Give away" only fits a free gift; a swap request was simply turned down.
      case 'declined': return <span>{giftOf(a.giftId, a.giftTitle)?.giveaway ? `${name} can't give this one away.` : `${name} said no to this request. You can ask again later.`}</span>;
      case 'cancelled': return <span>Cancelled before pickup.</span>;
      default: return null;
    }
  };
  const row = (a, mineSide) => {
    const closable = mineSide ? ['declined', 'cancelled'].includes(a.status) : ['sent', 'seen', 'rejected', 'declined', 'cancelled'].includes(a.status);
    return (
      <li key={a.id} id={`ask-${a.id}`} className="panel request" data-reveal>
        <Thumb item={giftOf(a.giftId, a.giftTitle)} tiny />
        <div className="request-body">
          <div className="request-head">
            <strong>{mineSide ? `${firstName(a.askerName) || 'Someone'} wants your ${a.giftTitle}` : a.giftTitle}</strong>
            <span>{mineSide ? a.askerCity : firstName(a.ownerName ?? '')}<span className="verified" title="Signed in with a confirmed email or Google account"><ShieldCheck size={14} /> verified</span></span>
          </div>
          {a.note && <p className="request-note"><span>{mineSide ? `${firstName(a.askerName)} wrote` : 'You wrote'}</span> “{a.note}”</p>}
          <div key={a.status} className="request-next">{mineSide ? incomingNext(a) : outgoingNext(a)}</div>
          {['accepted', 'given', 'done', 'cancelled'].includes(a.status) && (
            <Handover a={a} me={me} myCity={myCity} place={place} savePlace={savePlace} itemOf={(id) => itemById[id] ?? mine.find((i) => i.id === id)} answer={answer} pay={pay} />
          )}
        </div>
        {closable && (
          <SureButton className="icon-btn" aria-label={mineSide ? `Remove ${firstName(a.askerName ?? '') || 'Someone'}'s request` : `Cancel request for ${a.giftTitle}`} sure="Remove" onYes={() => drop(a)}>
            <X size={18} />
          </SureButton>
        )}
      </li>
    );
  };
  // Everything waiting on you, on one short list at the top, each with a jump to its request.
  const waiting = asks.filter((a) => (a.giftOwner === me ? ['sent', 'seen', 'rejected'].includes(a.status) : a.status === 'proposed')
    || handoverTodo(a, me)).sort(newest);
  const what = (a) => (a.giftOwner === me && ['sent', 'seen', 'rejected'].includes(a.status) ? `${firstName(a.askerName) || 'Someone'} asked for your ${a.giftTitle}`
    : a.status === 'proposed' ? `${firstName(a.ownerName) || 'They'} offered a swap for the ${a.giftTitle}`
      : `Your next step in the ${a.giftTitle} ${a.status === 'given' ? 'giveaway' : 'swap'}`);
  return (
    <>
      {waiting.length > 0 && (
        <section className="panel waiting" aria-label="Waiting on you" data-reveal>
          <h3>Waiting on you</h3>
          <ul>
            {waiting.slice(0, 4).map((a) => (
              <li key={a.id}>
                <span>{what(a)}</span>
                <button type="button" className="btn sm" onClick={() => scrollToEl(document.getElementById(`ask-${a.id}`), -100)}>Open</button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {incoming.length > 0 && (
        <>
          <h2 data-reveal>Asked for your gifts</h2>
          <ul className="requests">{incoming.map((a) => row(a, true))}</ul>
        </>
      )}
      {outgoing.length > 0 && (
        <>
          <h2 data-reveal>Your requests</h2>
          <ul className="requests">{outgoing.map((a) => row(a, false))}</ul>
        </>
      )}
      {picking && (
        <PickDialog ask={picking} gifts={community.filter((i) => i.ownerId === picking.asker && !i.taken && !oldCard(i))} onClose={() => setPicking(null)}
          onPick={(g) => answer(picking, { status: 'proposed', offerId: g.id, offerTitle: g.title, offerKind: g.kind ?? 'physical' }, `Swap offered to ${firstName(picking.askerName)}.`)} />
      )}
    </>
  );
}

// Couriers for the handover. Amazon Shipping's tracker takes the number in its address (checked on track.amazon.in),
// so it gets a one-click link. The others show results on their own page without a link to it (Delhivery), or ask for
// a captcha (India Post): for those, copy the number and open their tracker.
const COURIERS = [
  { name: 'Amazon Shipping', link: (id) => `https://track.amazon.in/tracking/${encodeURIComponent(id)}` },
  { name: 'Delhivery', page: 'https://www.delhivery.com/tracking' },
  { name: 'Blue Dart', page: 'https://www.bluedart.com/tracking' },
  { name: 'India Post', page: 'https://www.indiapost.gov.in/' },
];

// "Track on Amazon" opens the parcel's page; for the rest, copy the number and open the courier's tracker.
function TrackLink({ courier, tracking }) {
  const [copied, setCopied] = useState(false);
  const c = COURIERS.find((x) => x.name === courier);
  if (!c || !tracking) return null;
  if (c.link) {
    return <a className="track-link" href={c.link(tracking)} target="_blank" rel="noopener noreferrer">Track on {c.name} <ExternalLink size={14} /></a>;
  }
  const open = () => {
    navigator.clipboard?.writeText(tracking).then(() => setCopied(true), () => {});
    window.open(c.page, '_blank', 'noopener');
  };
  return (
    <button type="button" className="track-link" onClick={open}>
      {copied ? 'Number copied: paste it there' : `Copy number and open ${c.name}`} <ExternalLink size={14} />
    </button>
  );
}

// --- Handover: agreed gifts are sent, not met for. Each leg is one gift going one way:
// the owner sends the gift to the asker; in a swap the asker also sends their offer to the owner.
// Field names follow the sender's side (ownerSentAt, askerProof…) and the receiver's (askerGot, ownerIssue…).
function legs(a, me) {
  const gift = { from: 'owner', to: 'asker', id: a.giftId, title: a.giftTitle, kind: a.giftKind };
  const offer = { from: 'asker', to: 'owner', id: a.offerId, title: a.offerTitle, kind: a.offerKind };
  const all = a.offerId && a.status !== 'given' ? [gift, offer] : [gift];
  const mine = a.giftOwner === me ? 'owner' : 'asker';
  const free = all.length === 1; // a giveaway: one gift, nothing back
  return { all, free, send: all.find((l) => l.from === mine), receive: all.find((l) => l.to === mine) };
}
const shipOf = (a, leg) => parseShip(a[`${leg.from}Ship`]);
// --- Handover: what each person still has to do, and what's waiting on you (for the Account badge).
// Requests made before the kind was stored on them fall back to 'physical' here; the panel checks the gift itself.
function handoverTodo(a, me) {
  if (!['accepted', 'given'].includes(a.status)) return false;
  const { all, send, receive } = legs(a, me);
  const mySide = a.giftOwner === me ? 'owner' : 'asker';
  const j = journey(a, all);
  const ship = send && shipOf(a, send);
  const theirs = receive && shipOf(a, receive);
  if (j.phase === 'setup') {
    return Boolean(
      (j.swap && !parseShip(a[`${mySide}Deposit`])?.paidAt)
      || (receive && !a[`${mySide}Pin`])
      || (send && !ship && a[`${send.to}Pin`])
      || (ship && ship.payer === 'sender' && !ship.paidAt) // booked, but the pickup isn't paid yet
      || (theirs && theirs.payer === 'receiver' && !theirs.paidAt),
    );
  }
  // From pickup on, the courier records every step by itself.
  return false;
}

// A signed link for a photo in S3 (proof of dispatch).
function useSigned(path) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    if (!path) return undefined;
    let live = true;
    photoUrl(path).then((u) => live && setUrl(u));
    return () => { live = false; };
  }, [path]);
  return url;
}

const dayLabel = (d) => new Date(`${d}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
const rs = (n) => `₹${Math.abs(n).toLocaleString('en-IN')}`;
const clock = (ms) => new Date(ms).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
// The receiver's check time, said plainly: 48 hours for real; minutes in the demo.
const checkTime = CHECK_MS >= 3600000 ? `${Math.round(CHECK_MS / 3600000)} hours` : `${Math.round(CHECK_MS / 60000)} minutes in this demo (48 hours for real)`;

// One agreed request's handover, from your side. Driven by journey(): set up (deposits, addresses, bookings),
// then the lock, pickup with the hub hold, travel, open-box at the door, and the outcome with who gets what back.
function Handover({ a, me, myCity, place, savePlace, itemOf, answer, pay }) {
  const parts = legs(a, me);
  const withKind = (l) => l && (l.kind ? l : { ...l, kind: itemOf(l.id)?.kind ?? 'physical' });
  const all = parts.all.map(withKind);
  const send = withKind(parts.send);
  const receive = withKind(parts.receive);
  const mySide = a.giftOwner === me ? 'owner' : 'asker';
  const other = mySide === 'owner' ? 'asker' : 'owner';
  const them = firstName(a.giftOwner === me ? a.askerName : a.ownerName) || 'They';
  const legacy = all.some((l) => a[`${l.from}SentAt`] && !a[`${l.from}Ship`]);
  const j = journey(a, all);
  // The last payment books the courier on the server. If that didn't go through, whichever app is open asks again:
  // the server books only once, however many ask at the same moment.
  const [bookError, setBookError] = useState('');
  const needsBooking = !legacy && j.phase === 'pickup' && !j.pickupId;
  useEffect(() => {
    if (!needsBooking) return;
    bookCourier(a.id).then(() => setBookError(''), (e) => setBookError(e.message));
  }, [needsBooking]);
  if (legacy) return <LegacyHandover a={a} all={all} send={send} receive={receive} them={them} itemOf={itemOf} answer={answer} />;

  const city = { asker: a.askerCity, owner: a.giftOwner === me ? myCity : itemOf(a.giftId)?.person?.city };
  const done = (text) => <p className="leg-state ok"><PackageCheck size={16} /> {text}</p>;
  // Mark the request finished once it's settled, so it stops ticking and leaves your to-do count.
  const over = ['done', 'pickup-failed', 'refused'].includes(j.phase);
  return (
    <div className="handover">
      <HandoverHead a={a} j={j} them={them} mySide={mySide} other={other} all={all} answer={answer} />
      {j.phase === 'setup' && (
        <>
          {j.swap && <DepositStep a={a} side={mySide} other={other} them={them} gift={itemOf(receive.id)} getting={receive} pay={pay} />}
          {receive && (
            <AddressStep a={a} side={mySide} them={them} place={place} savePlace={savePlace} answer={answer} purpose="deliver" />
          )}
          {receive && <IncomingStep a={a} leg={receive} them={them} pay={pay} />}
          {send && (
            <SendStep a={a} leg={send} them={them} item={itemOf(send.id)} answer={answer} pay={pay} free={parts.free}
              place={place} savePlace={savePlace} from={{ city: city[send.from], pin: place.pin }} to={{ city: city[send.to], pin: a[`${send.to}Pin`] }} />
          )}
          <p className="demo-note left">Nothing is picked up until {j.swap ? 'both deposits and pickups are paid' : 'the pickup is booked and paid'}. Until then, either of you can cancel for a full refund. <button type="button" className="link-btn" onClick={openGuide}>How your money works</button></p>
        </>
      )}
      {j.phase === 'pickup' && (
        <PickupStep a={a} j={j} send={send} receive={receive} them={them} bookError={bookError} />
      )}
      {(j.phase === 'transit' || j.phase === 'door') && (
        <>
          <Journey j={j} legs={all} a={a} mySide={mySide} />
          {receive && <DoorStep a={a} j={j} leg={receive} them={them} item={itemOf(receive.id)} answer={answer} />}
          {send && j.gotOf(send) === 'ok' && j.phase !== 'done' && done(`${them} accepted your ${send.title}.`)}
          {send && j.deliveredAt(send) && !j.gotOf(send) && (
            <p className="meta">Delivered to {them}. They can report a problem until {clock(j.checkBy(send))}; after that it counts as accepted.</p>
          )}
        </>
      )}
      {(over || j.phase === 'cancelled') && <Outcome a={a} j={j} all={all} mySide={mySide} other={other} them={them} send={send} receive={receive} answer={answer} />}
    </div>
  );
}

// The phase in one line, and Cancel while nothing has been picked up.
function HandoverHead({ a, j, them, answer }) {
  const text = {
    setup: j.swap ? 'Getting ready: deposits, addresses and pickups.' : 'Getting ready: address and pickup.',
    pickup: 'The courier is collecting the parcels.',
    transit: 'On the way.',
    door: 'Delivered or at the door: time to check.',
  }[j.phase];
  if (!text) return null;
  return (
    <p className="handover-head">
      <span>{text}</span>
      {j.phase === 'setup' && (
        <SureButton className="link-btn" sure="Yes, cancel it" onYes={() => answer(a, { status: 'cancelled' }, `Cancelled. ${them} is told, and everything paid is refunded.`)}>
          {j.swap ? 'Cancel the swap' : 'Cancel the giveaway'}
        </SureButton>
      )}
    </p>
  );
}

// One payment through the payment gateway. Busy while the checkout is open and the server checks it.
function PayButton({ a, field, pay, done, children }) {
  const [busy, setBusy] = useState(false);
  const go = async () => { setBusy(true); await pay(a, field, done); setBusy(false); };
  return <button type="button" className="btn primary sm" disabled={busy} onClick={go}>{busy ? 'Paying…' : children}</button>;
}

// Swaps: each person pays a refundable deposit, worth the gift they receive (capped).
function DepositStep({ a, side, other, them, gift, getting, pay }) {
  const mine = parseShip(a[`${side}Deposit`]);
  const theirs = parseShip(a[`${other}Deposit`]);
  const fixed = side === 'owner' ? a.offerValue : a.giftValue; // set by the server when the swap was agreed
  const amount = depositFor(fixed != null ? [fixed, fixed] : gift?.value);
  return (
    <section className="leg">
      <h4>Deposit</h4>
      {mine?.paidAt ? (
        <p className="leg-state ok"><PackageCheck size={16} /> You paid {rs(mine.amount)}. It comes back when the swap ends.</p>
      ) : (
        // A div, not a p: a <details> can't sit inside a paragraph.
        <div className="request-next">
          <div className="deposit-lines">
            <b>Pay a {rs(amount)} deposit, held by Razorpay (never by {them}). It comes back when the swap ends; banks take 5–7 working days.</b>
            <span>You lose it only if you send the wrong thing, or keep theirs and send nothing. Paying means you agree to that.</span>
            <details className="deposit-why">
              <summary>Why {rs(amount)}?</summary>
              <span>It's what the {getting?.title} you're getting is worth: if {them} sends theirs and gets nothing back, your deposit pays them for it. If the courier misses your pickup, the return trip can take a little of it. If {them} reports a problem you disagree with, you can dispute it, and both deposits wait for a review.</span>
            </details>
          </div>
          <PayButton a={a} field={`${side}Deposit`} pay={pay} done={`Deposit of ${rs(amount)} paid.`}>Pay {rs(amount)}</PayButton>
        </div>
      )}
      <p className="meta">{them}: {theirs?.paidAt ? `paid ${rs(theirs.amount)}` : 'not paid yet'}.</p>
      {!mine?.paidAt && <p className="demo-note left"><button type="button" className="link-btn" onClick={openGuide}>How your money works</button></p>}
    </section>
  );
}

// Your address lives in your private profile. The request gets only the PIN code (it prices the parcel).
function AddressStep({ a, side, them, place, savePlace, answer, purpose }) {
  const [editing, setEditing] = useState(!place.address);
  const [address, setAddress] = useState(place.address);
  const [pin, setPin] = useState(place.pin);
  const shared = a[`${side}Pin`];
  const use = async (p) => {
    if (p !== place) await savePlace(p);
    if (purpose === 'deliver') answer(a, { [`${side}Pin`]: p.pin }, `Delivery address saved. ${them} sees only the PIN code.`);
    setEditing(false);
  };
  if (purpose === 'deliver' && shared) {
    return (
      <section className="leg">
        <h4>Delivery address</h4>
        <p className="leg-state ok"><PackageCheck size={16} /> Your saved address, PIN {shared}. {them} sees only the PIN code.</p>
      </section>
    );
  }
  return (
    <section className="leg">
      <h4>{purpose === 'deliver' ? 'Where should it be delivered?' : 'Where should the courier pick it up?'}</h4>
      {!editing ? (
        <p className="request-next">
          <span>Your saved address: <span className="addr">{place.address}</span> ({place.pin})</span>
          <button type="button" className="btn primary sm" onClick={() => use(place)}>Use it</button>
          <button type="button" className="link-btn" onClick={() => setEditing(true)}>Change</button>
        </p>
      ) : (
        <form className="leg-form" onSubmit={(e) => { e.preventDefault(); use({ address: address.trim(), pin: pin.trim() }); }}>
          <div className="addr-row">
            <label className="field"><span className="label">Address</span>
              <textarea rows={2} required maxLength={300} value={address}
                onChange={(e) => { setAddress(e.target.value); e.target.setCustomValidity(e.target.value.trim() ? '' : 'Type your address.'); }}
                placeholder="Name, house and street, area, city, phone for the courier" /></label>
            <label className="field"><span className="label">PIN code</span>
              <input required inputMode="numeric" pattern="[1-9][0-9]{5}" title="6 digits" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value)} /></label>
          </div>
          <small className="meta">Private: only the courier gets it, never {them}.</small>
          <button className="btn primary sm">Save address</button>
        </form>
      )}
    </section>
  );
}

// What's coming to you, before pickup: a free gift's shipping is yours to pay.
function IncomingStep({ a, leg, them, pay }) {
  const ship = shipOf(a, leg);
  if (!ship) return <p className="meta">Waiting for {them} to book the pickup of the {leg.title}.</p>;
  if (ship.payer === 'receiver' && !ship.paidAt) {
    return (
      <section className="leg">
        <h4>Shipping for the {leg.title}</h4>
        <p className="request-next">
          <span>{them} booked a {ship.courier} pickup. Free gifts ship at the receiver's cost.</span>
          <PayButton a={a} field={`${leg.from}Ship`} pay={pay} done={`Shipping paid. ${them}'s pickup is on.`}>Pay {rs(ship.price)}</PayButton>
        </p>
      </section>
    );
  }
  return <p className="meta">{them} booked a {ship.courier} pickup for the {leg.title}, {dayLabel(ship.day)}, {ship.slot}.</p>;
}

// Book the pickup of what you're sending: packing photo (required), courier, size, slot. Price and payer up front.
function SendStep({ a, leg, them, item, answer, pay, free, place, savePlace, from, to }) {
  // What couriers will carry (batteries by road only), and the same pickup day as the other parcel.
  const rule = shippingRule(item);
  const couriers = couriersFor(item);
  const theirDay = parseShip(a[`${leg.to}Ship`])?.day ?? null;
  const [photo, setPhoto] = useState(null);
  const [picked, setCourier] = useState(couriers[0].name);
  const courier = couriers.some((c) => c.name === picked) ? picked : couriers[0].name;
  // The weight found from the photo picks the size; the sender can still change it.
  const [size, setSize] = useState(() => (item?.weightKg > 5 ? 'large' : item?.weightKg > 1 ? 'medium' : 'small'));
  const days = theirDay ? [theirDay] : pickupDays();
  const [chosenDay, setDay] = useState(days[0]);
  const day = theirDay ?? chosenDay;
  const [slot, setSlot] = useState(SLOTS[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const ship = shipOf(a, leg);
  const payer = payerOf(free);
  const q = quote(courier, size, from.city, to.city, from.pin, to.pin);
  if (ship) {
    return (
      <section className="leg">
        <h4>You send: {leg.title}</h4>
        <p className="leg-state ok"><Truck size={16} /> {ship.courier} pickup booked, {dayLabel(ship.day)}, {ship.slot} · tracking {a[`${leg.from}Tracking`]}</p>
        {ship.payer === 'sender' && !ship.paidAt ? (
          <p className="request-next">
            <span>Pay {rs(ship.price)} to confirm the pickup.</span>
            <PayButton a={a} field={`${leg.from}Ship`} pay={pay} done={`Paid ${rs(ship.price)}. ${ship.courier} pickup confirmed.`}>Pay {rs(ship.price)}</PayButton>
          </p>
        ) : (
          <p className="meta">{rs(ship.price)} · {ship.payer === 'sender' ? 'paid by you' : ship.paidAt ? `paid by ${them}` : `waiting for ${them} to pay`}.</p>
        )}
      </section>
    );
  }
  if (!to.pin) return <section className="leg"><h4>You send: {leg.title}</h4><p className="leg-state">Waiting for {them} to choose a delivery address.</p></section>;
  if (!place.address) {
    return <AddressStep a={a} side={leg.from} them={them} place={place} savePlace={savePlace} answer={answer} purpose="pickup" />;
  }
  if (rule?.kind === 'blocked') {
    return (
      <section className="leg">
        <h4>You send: {leg.title}</h4>
        <p className="leg-state bad"><TriangleAlert size={16} /> {rule.note} Cancel the swap above to get everything back.</p>
      </section>
    );
  }
  const pick = async (file) => {
    if (!file) return;
    try { setPhoto(await shrink(file)); setError(''); } catch { setError("Couldn't read that photo. Try a JPG or PNG."); }
  };
  const book = async (e) => {
    e.preventDefault();
    if (!photo) return setError(`Add a photo of the ${leg.title} you're packing.`);
    setBusy(true);
    try {
      const at = new Date().toISOString();
      const booking = { courier, size, day, slot, price: q.price, days: q.days, payer, bookedAt: at };
      const booked = await answer(a, {
        [`${leg.from}Proof`]: await putProof(a.id, leg.from, photo), [`${leg.from}Courier`]: courier,
        [`${leg.from}Tracking`]: trackingId(), [`${leg.from}SentAt`]: at, [`${leg.from}Ship`]: JSON.stringify(booking),
      }, payer === 'sender' ? null : `Pickup booked. ${them} pays ${rs(q.price)} shipping.`);
      // The sender pays straight after booking; the booking keeps its place if they close the window and pay later.
      if (booked && payer === 'sender') await pay(a, `${leg.from}Ship`, `Paid ${rs(q.price)}. ${courier} pickup booked.`);
    } catch (err) {
      setError(`Not booked: ${err.message}`);
    }
    setBusy(false);
  };
  return (
    <form className="leg-form leg ship-form" onSubmit={book}>
      <h4>You send: {leg.title}</h4>
      <p className="meta">Pickup from your saved address (PIN {place.pin}) to {them}'s PIN {to.pin}.</p>
      <div className="ship-row">
        <label className={`proof-drop ${photo ? 'has-photo' : ''}`}>
          {photo ? <Photo src={photo} alt="The item you're packing" /> : <span><ImagePlus size={22} /><br />Photo of it, packed</span>}
          <input type="file" accept="image/*" onChange={(e) => pick(e.target.files[0])} />
        </label>
        <div className="ship-fields">
          <div className="pair">
            <label className="field"><span className="label">Courier</span>
              <select value={courier} onChange={(e) => setCourier(e.target.value)} data-lenis-prevent>
                {couriers.map((c) => <option key={c.name}>{c.name}</option>)}
              </select></label>
            <label className="field"><span className="label">Parcel size</span>
              <select value={size} onChange={(e) => setSize(e.target.value)} data-lenis-prevent>
                {SIZES.map((z) => <option key={z.id} value={z.id}>{z.label}: {z.hint}</option>)}
              </select></label>
          </div>
          <div className="pair">
            <label className="field"><span className="label">Pickup day</span>
              <select value={day} onChange={(e) => setDay(e.target.value)} disabled={Boolean(theirDay)} data-lenis-prevent>
                {days.map((d) => <option key={d} value={d}>{dayLabel(d)}</option>)}
              </select></label>
            <label className="field"><span className="label">Time</span>
              <select value={slot} onChange={(e) => setSlot(e.target.value)} data-lenis-prevent>
                {SLOTS.map((t) => <option key={t}>{t}</option>)}
              </select></label>
          </div>
        </div>
      </div>
      <p className="meta">The photo must show the {item?.title ?? leg.title} you listed: {them} compares it with your listing when it arrives.</p>
      {theirDay && <p className="meta">Same day as {them}'s pickup, so both parcels travel together.</p>}
      {rule && <p className="meta">{rule.note}</p>}
      {item?.value?.[0] > 0 && q.price > item.value[0] && <p className="meta">Shipping ({rs(q.price)}) costs more than this gift's listed value ({rs(item.value[0])}).</p>}
      <p className="quote">
        <b>{rs(q.price)}</b> · arrives {q.days[0] === q.days[1] ? `in ${q.days[0]} day` : `in ${q.days[0]}–${q.days[1]} days`} after pickup
        {' · '}{payer === 'sender' ? 'you pay (each of you ships your own)' : `${them} pays (free gift)`}
      </p>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn primary sm" disabled={busy}>{busy ? 'Booking…' : payer === 'sender' ? `Book pickup and pay ${rs(q.price)}` : 'Book pickup'}</button>
      <p className="demo-note left">Demo courier: no real pickup is booked.</p>
    </form>
  );
}

// The courier collects every parcel at the slot: nothing to tap. Our backend books it once both pickups are paid,
// and from then on everything shown comes from the courier's own reports. A missed pickup is the courier's to report;
// in the demo, "Demo tools" sends that report from the stand-in courier's driver app.
function PickupStep({ a, j, send, receive, them, bookError }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const mine = send ? shipOf(a, send) : null;
  const collected = (l) => l && j.stepOf(l) >= 0;
  const parcels = [mine && `your ${send.title}`, receive && `${them}'s ${receive.title}`].filter(Boolean).join(' and ');
  const report = async () => {
    setBusy(true);
    try { await demoReport(a.id, 'not_collected'); } catch (e) { setError(e.message); }
    setBusy(false);
  };
  return (
    <section className="leg">
      <h4>Courier pickup</h4>
      <p className="pickup-now">
        <Truck size={18} /> {!j.pickupId ? 'Booking the courier…' : `${mine?.courier ?? 'The courier'} is on the way to collect ${parcels}.`}
      </p>
      {bookError && <p className="error" role="alert">Couldn't book the courier: {bookError}</p>}
      {collected(send) && <p className="leg-state ok"><PackageCheck size={16} /> Your {send.title} is collected{j.swap ? `, waiting for ${them}'s` : ''}.</p>}
      {collected(receive) && <p className="meta">{them}'s {receive.title} is collected.</p>}
      <p className="meta">
        {/* Only the sender has a parcel to keep packed; a giveaway's receiver just waits. */}
        {mine && `In a real swap the courier comes at your slot (${dayLabel(mine.day)}, ${mine.slot}): keep the parcel packed.`}
        {j.swap && ' Neither parcel moves on until both are collected.'} Updates come from the courier.
      </p>
      {DEMO && mine && j.pickupId && !collected(send) && (
        <details className="demo-tools">
          <summary>For testing only</summary>
          <p className="request-next">
            <span>Pretend the courier couldn't collect your parcel.</span>
            <button type="button" className="btn sm" disabled={busy} onClick={report}>Courier couldn't collect mine</button>
          </p>
          {error && <p className="error" role="alert">{error}</p>}
        </details>
      )}
    </section>
  );
}

// The parcels' shared journey, step by step.
function Journey({ j, legs: ls, a, mySide }) {
  const physical = ls;
  if (!physical.length) return null;
  return (
    <section className="leg">
      <h4>On the way{j.swap ? ', both together' : ''}</h4>
      {physical.map((l) => {
        const ship = shipOf(a, l);
        const step = j.stepOf(l);
        return (
          <div key={l.from} className="shipment">
            <p className="ship-head"><Truck size={16} /> {l.to === mySide ? `To you: ${l.title}` : `From you: ${l.title}`} · {ship.courier} · <b>{a[`${l.from}Tracking`]}</b></p>
            <ol className="timeline four">
              {DOOR_STEPS.map((label, i) => (
                <li key={label} className={i < step ? 'done' : i === step ? 'now' : ''}>
                  <span>{label}</span>{i <= step && j.timeOf(l, i) && <small>{new Date(j.timeOf(l, i)).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', second: '2-digit' })}</small>}
                </li>
              ))}
            </ol>
            {j.attemptsOf(l).map((t) => <p key={t} className="meta">Nobody was home at {clock(Date.parse(t))}: the courier tried again.</p>)}
          </div>
        );
      })}
      <p className="demo-note left">Demo courier: it moves a step every 15 seconds, not every day.</p>
    </section>
  );
}

// Disagree with a problem report: say why. Both deposits are then held until the case is reviewed.
function Dispute({ a, mySide, them, answer }) {
  const [why, setWhy] = useState(null);
  if (why === null) {
    return <p className="request-next"><button type="button" className="btn sm" onClick={() => setWhy('')}>I disagree: dispute it</button></p>;
  }
  return (
    <form className="leg-form" onSubmit={(e) => {
      e.preventDefault();
      if (why.trim()) answer(a, { [`${mySide}Got`]: 'problem', [`${mySide}Issue`]: why.trim() }, `Disputed. Both deposits wait while it's reviewed.`);
    }}>
      <label className="field"><span className="label">What did you send, and what was wrong with {them}'s?</span>
        <textarea rows={2} required autoFocus maxLength={300} value={why} onChange={(e) => setWhy(e.target.value)}
          placeholder="e.g. I sent the listed kettle, sealed; my packing photo shows it" /></label>
      <p className="request-next">
        <button className="btn primary sm">Send dispute</button>
        <button type="button" className="btn sm quiet" onClick={() => setWhy(null)}>Back</button>
      </p>
    </form>
  );
}

// What Amazon Rekognition found comparing the packing photo with the listing. Advice only: the receiver decides.
function ProofNote({ check }) {
  if (!check?.verdict || check.verdict === 'unsure') return null;
  return check.verdict === 'match'
    ? <p className="leg-state ok"><ScanSearch size={16} /> Amazon Rekognition: the packing photo looks like the listing ({check.shared.join(', ')}).</p>
    : <p className="leg-state bad"><TriangleAlert size={16} /> Amazon Rekognition: the packing photo doesn't look like the listing. Check it closely when it arrives.</p>;
}

// What's coming to you. A parcel: compare the packing photo with the listing while it travels. Couriers don't open
// boxes at the door, so you take it, open it, and have the check time to say it matches or report a problem (both
// parcels then go back). Say nothing and it counts as accepted.
function DoorStep({ a, j, leg, them, item, answer }) {
  const [issue, setIssue] = useState(null);
  const [error, setError] = useState('');
  const proof = useSigned(a[`${leg.from}Proof`]);
  const atDoor = j.stepOf(leg) === DOOR_STEPS.length - 1;
  const delivered = j.deliveredAt(leg);
  const got = j.gotOf(leg);
  // The server marks the swap finished once every side has accepted, and orders the returns after a problem.
  const decide = (fields, text) => answer(a, fields, text);
  const back = j.swap ? 'Both parcels go back to their senders.' : `It goes back to ${them}.`;
  const refuseForm = (
    <form className="leg-form" onSubmit={(e) => {
      e.preventDefault();
      if (!issue.trim()) return;
      decide({ [`${leg.to}Got`]: 'problem', [`${leg.to}Issue`]: issue.trim() }, `Reported. ${back}`);
    }}>
      <label className="field"><span className="label">What's wrong?</span>
        <textarea rows={2} required autoFocus maxLength={300} value={issue ?? ''} onChange={(e) => setIssue(e.target.value)}
          placeholder="e.g. a different item, damaged, missing parts" /></label>
      <p className="request-next">
        <button className="btn primary sm">Report it</button>
        <button type="button" className="btn sm quiet" onClick={() => setIssue(null)}>Back</button>
      </p>
    </form>
  );
  if (got === 'ok') return null;
  const notHome = () => demoReport(a.id, 'not_home').then(() => setError(''), (err) => setError(err.message));
  return (
    <section className={`leg ${atDoor || delivered ? 'door' : ''}`}>
      <h4>{delivered ? `Delivered: ${leg.title}` : atDoor ? `At your door: ${leg.title}` : `On its way to you: ${leg.title}`}</h4>
      <div className="compare">
        <figure><Thumb item={item ?? { title: leg.title, category: 'other' }} /><figcaption>Listed</figcaption></figure>
        <figure><div className="thumb">{proof ? <Photo src={proof} /> : null}</div><figcaption>Packed by {them}</figcaption></figure>
      </div>
      <ProofNote check={parseShip(a[`${leg.from}ProofCheck`])} />
      {delivered ? (
        issue === null ? (
          <>
            <p className="pickup-now">
              <PackageCheck size={18} /> Open it and check it against the listing. You have {checkTime}, until {clock(j.checkBy(leg))}, to report a problem; after that it counts as accepted.
            </p>
            <p className="request-next">
              <button type="button" className="btn primary sm" onClick={() => decide({ [`${leg.to}Got`]: 'ok' }, `You accepted the ${leg.title}.`)}>It matches</button>
              <button type="button" className="btn sm quiet" onClick={() => setIssue('')}>Report a problem</button>
            </p>
          </>
        ) : refuseForm
      ) : atDoor ? (
        <>
          <p className="pickup-now"><Truck size={18} /> The courier is at your door. Take the parcel, then check it.</p>
          {DEMO && <details className="demo-tools">
            <summary>For testing only</summary>
            <p className="request-next">
              <span>Pretend nobody was home.</span>
              <button type="button" className="btn sm" onClick={notHome}>Nobody home</button>
            </p>
            {error && <p className="error" role="alert">{error}</p>}
          </details>}
        </>
      ) : (
        <p className="meta">Check the packing photo against the listing now. Once delivered, open it and say if it matches.</p>
      )}
    </section>
  );
}

// How it ended, and who gets what back.
function Outcome({ a, j, all, mySide, other, them, send, receive, answer }) {
  const lines = settle(a, all, mySide, j);
  const { payout } = owed(lines);
  const refund = parseShip(a[`${mySide}Refund`]);
  const sentTo = parseShip(a[`${mySide}Payout`]);
  // Paid through the payment gateway (older requests used instant demo payments, with nothing to refund).
  const gateway = [a.ownerDeposit, a.askerDeposit, a.ownerShip, a.askerShip].some((f) => parseShip(f)?.paymentId);
  let head;
  let tone = 'ok';
  if (j.phase === 'done') head = j.swap ? 'Swap complete. You both accepted.' : (receive ? 'Received and accepted.' : `${them} received it and accepted.`);
  else if (j.phase === 'cancelled') { head = 'Cancelled before pickup. Nothing was collected.'; tone = ''; }
  else if (j.phase === 'pickup-failed' && j.kept?.length) {
    head = j.kept.includes(mySide)
      ? `You received ${them}'s ${receive?.title} but your ${send?.title} was never handed over, so your deposit pays ${them} for it.`
      : `${them} received your ${send?.title} but never handed over the ${receive?.title}, so their deposit is paid to you.`;
    tone = 'bad';
  } else if (j.phase === 'pickup-failed') {
    const iFailed = j.failed.includes(mySide);
    head = iFailed
      ? `The courier couldn't collect your ${send?.title}, so the swap is called off. ${them}'s parcel goes back to them.`
      : `The courier couldn't collect ${them}'s ${receive?.title}, so the swap is called off.${send ? ` Your ${send.title} comes back to you.` : ''}`;
    tone = '';
  } else if (j.phase === 'refused') {
    if (j.dispute) { head = 'You both reported a problem. Both parcels go back; deposits wait while we review it.'; tone = 'bad'; }
    else if (j.refused.includes(mySide)) { head = `${them} reported a problem with your ${send?.title}: "${a[`${other}Issue`] ?? ''}". ${j.swap ? 'Both parcels go back to their senders.' : 'It comes back to you.'}`; tone = 'bad'; }
    else head = `You reported a problem with the ${receive?.title}. ${j.swap ? 'Both parcels go back to their senders.' : `It goes back to ${them}.`}`;
  }
  // Reported first isn't proof: the person whose parcel was reported can dispute it, and deposits wait for a review.
  const canDispute = j.phase === 'refused' && j.swap && !j.dispute && !j.returned && j.refused.includes(mySide);
  return (
    <section className={`leg outcome ${tone}`}>
      <p className={`leg-state ${tone}`}>{tone === 'bad' ? <TriangleAlert size={16} /> : <PackageCheck size={16} />} {head}</p>
      {canDispute && <Dispute a={a} mySide={mySide} them={them} answer={answer} />}
      {(j.phase === 'pickup-failed' || j.phase === 'refused') && j.returns?.map((r) => {
        const mine = r.from === mySide;
        const what = mine ? `Your ${send?.title}` : `${them}'s ${receive?.title}`;
        const where = r.state === 'returned' ? `back with ${mine ? 'you' : them}, ${clock(Date.parse(r.returnedAt))}`
          : r.state === 'returning' ? `on its way back to ${mine ? 'you' : them} since ${clock(Date.parse(r.returningAt))}`
          : 'about to be sent back';
        return <p key={r.from} className="meta"><Truck size={14} /> Return: {what}, {where}. Tracking {a[`${r.from}Tracking`]}.</p>;
      })}
      {lines.length > 0 && (
        <ul className="money">
          {lines.map((l) => <li key={l.text}><span>{l.text}</span><b className={l.amount < 0 ? 'neg' : ''}>{l.amount ? `${l.amount < 0 ? '−' : '+'}${rs(l.amount)}` : ''}</b></li>)}
        </ul>
      )}
      {gateway && refund?.at && refund.amount > 0 && <p className="leg-state ok"><PackageCheck size={16} /> {rs(refund.amount)} refunded to the card or UPI you paid with. Banks take 5–7 working days.</p>}
      {gateway && !refund?.at && moneyFinal(j) && lines.some((l) => l.kind === 'back') && <p className="meta">Sending your refund…</p>}
      {gateway && !moneyFinal(j) && lines.some((l) => l.kind === 'back') && <p className="meta">Refunds go out once {j.dispute ? 'the problem is sorted out' : 'every parcel is back home'}.</p>}
      {payout > 0 && moneyFinal(j) && (sentTo
        ? <p className="leg-state ok"><PackageCheck size={16} /> {rs(sentTo.amount)} from {them}'s deposit goes to {sentTo.upi} in 5–7 working days.</p>
        : <UpiForm amount={payout} them={them} onSend={(upi) => answer(a, { [`${mySide}Upi`]: upi }, `We'll send ${rs(payout)} to ${upi}.`)} />)}
      {lines.length > 0 && <p className="demo-note left"><button type="button" className="link-btn" onClick={openGuide}>How your money works</button></p>}
    </section>
  );
}

// Money owed to you from the other person's deposit is sent to your UPI ID: ask for it once.
function UpiForm({ amount, them, onSend }) {
  const [upi, setUpi] = useState('');
  return (
    <form className="leg-form upi-form" onSubmit={(e) => { e.preventDefault(); onSend(upi.trim()); }}>
      <label className="field"><span className="label">Where should we send {rs(amount)} from {them}'s deposit?</span>
        <input required value={upi} onChange={(e) => setUpi(e.target.value)} placeholder="Your UPI ID, like name@okbank" pattern="[\w.\-]{2,}@[a-zA-Z]{2,}" title="A UPI ID, like name@okbank" maxLength={80} /></label>
      <button className="btn primary sm">Send it here</button>
    </form>
  );
}

// Requests shipped before the in-app courier: the courier and tracking they entered, and the receiver's check.
function LegacyHandover({ a, all, send, receive, them, answer }) {
  const check = (leg, fields, text) => answer(a, fields, text);
  return (
    <div className="handover">
      {[receive, send].filter(Boolean).map((l) => {
        const got = a[`${l.to}Got`];
        const mine = l === receive;
        return (
          <section key={l.from} className="leg">
            <h4>{mine ? 'You get' : 'You send'}: {l.title}</h4>
            {a[`${l.from}SentAt`] ? (
              <p className="meta">Sent via {a[`${l.from}Courier`]} · tracking <b>{a[`${l.from}Tracking`]}</b> <TrackLink courier={a[`${l.from}Courier`]} tracking={a[`${l.from}Tracking`]} /></p>
            ) : <p className="meta">Not sent yet.</p>}
            {got === 'ok' && <p className="leg-state ok"><PackageCheck size={16} /> Received, and it matches the listing.</p>}
            {got === 'problem' && <p className="leg-state bad"><TriangleAlert size={16} /> Problem: “{a[`${l.to}Issue`]}”</p>}
            {mine && !got && a[`${l.from}SentAt`] && (
              <p className="request-next">
                <button type="button" className="btn primary sm" onClick={() => check(l, { [`${l.to}Got`]: 'ok' }, `Thanks! ${them} will see it arrived.`)}>Received, matches the listing</button>
              </p>
            )}
          </section>
        );
      })}
    </div>
  );
}

// The asker's whole inventory: pick the one gift you'd take for yours. They decide whether to swap.
function PickDialog({ ask, gifts, onPick, onClose }) {
  const ref = useRef(null);
  useEffect(() => { ref.current.showModal(); }, []);
  const name = firstName(ask.askerName) || 'They';
  return (
    <dialog ref={ref} className="panel ask-dialog pick-dialog" onClose={onClose} onClick={(e) => e.target === ref.current && ref.current.close()}>
      <h3>{name}'s gifts</h3>
      <p className="meta">Pick one you'd take for your {ask.giftTitle}. {name} decides whether to swap.</p>
      {gifts.length ? (
        <ul className="pick-list" data-lenis-prevent>
          {gifts.map((g) => (
            <li key={g.id}>
              <Thumb item={g} tiny />
              <div>
                <strong>{g.title}</strong>
                <ItemMeta it={g} />
              </div>
              <button type="button" className="btn primary sm" onClick={() => { onPick(g); ref.current.close(); }}>Swap for this</button>
            </li>
          ))}
        </ul>
      ) : <p className="pick-empty">{name} hasn't listed anything yet. You can still give it free or say no.</p>}
      <div className="ask-actions">
        <button type="button" className="btn" onClick={() => ref.current.close()}>Close</button>
      </div>
    </dialog>
  );
}

function Requests({ title, rows, req, deal, listed, onList, onSwap }) {
  const [, tick] = useState(0);
  useEffect(() => { // keep "2 min ago" fresh
    const id = setInterval(() => tick((n) => n + 1), 30000);
    return () => clearInterval(id);
  }, []);
  const dealText = { proposed: 'Swap proposed', accepted: 'Swap agreed: send your gift', sent: 'Your gift is on its way', done: 'Swapped' };
  return (
    <>
      <h2 data-reveal>{title}</h2>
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
            <><span>{owner.name} said yes. Collect it, or they'll send it to you.</span>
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

function MyGifts({ mine, received, dealOf, swapOf, onSwap, promised, remove, onList }) {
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
            const p = promised.get(it.id); // promised to a real person
            const busy = (d && d.stage !== 'proposed') || Boolean(p && !p.over); // a failed swap's gift is yours to remove
            // A swap you could propose right now. (Plain "their wants match" lines were dropped: a match alone arranges nothing.)
            const sw = !other && !p && swapOf.get(it.id);
            return (
              <article key={it.id} className={`tag item ${d?.stage === 'done' ? 'gone' : ''}`} data-reveal>
                <Thumb item={it} />
                <h3>{it.title}</h3>
                <ItemMeta it={it} />
                {it.note && <p className="note" title={it.note}>“{it.note}”</p>}
                {(it.giftedBy || other || p || sw) && (
                  <p className="pills">
                    {p && <span className={`pill ${p.problem ? 'expired' : 'ready'}`}>{p.problem ? <TriangleAlert size={14} /> : <Truck size={14} />} {p.text}</span>}
                    {other && <span className="pill ready"><Repeat size={14} /> {status[d.stage]} · {other}</span>}
                    {sw && (
                      <button type="button" className="pill ready" onClick={() => onSwap(sw.id)}>
                        <Repeat size={14} /> Swap possible with {sw.gives[0].to.name}
                      </button>
                    )}
                    {it.giftedBy && <span className="pill"><EyeOff size={14} /> Hidden from {nameOf(it.giftedBy)}</span>}
                  </p>
                )}
                {it.giveaway && <span className="sticker">Free</span>}
                {!busy && (
                  <SureButton className="icon-btn" aria-label={`Remove ${it.title}`} sure="Remove" onYes={() => remove(it.id)}>
                    <Trash2 size={18} />
                  </SureButton>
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
                <p className="pills"><span className="pill ready"><Gift size={14} /> From {g.from.name}{g.from.city && ` · ${g.from.city}`}</span></p>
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
  if (it.real) {
    // A real person's gift: the request goes to them, and its progress shows in your Account.
    // Just sent: "Asked" at once, and locked until the server's copy arrives (it can't be cancelled before then).
    const a = card.asked.get(it.id) ?? (card.sending.has(it.id) ? { status: 'sending' } : null);
    const open = a && (a.status === 'sent' || a.status === 'seen');
    const label = (
      <span key={a ? 'on' : 'off'} className="btn-label">
        {a ? <><Check size={16} className="tick" /> Asked</> : it.giveaway ? 'Ask for it' : 'I want this'}
      </span>
    );
    // Taking a request back tells the other person, so it asks once first.
    button = open ? (
      <SureButton className="btn wide want is-wanted" title="Tap to take your request back" sure="Take it back" onYes={() => card.unask(a)}>{label}</SureButton>
    ) : (
      <button className={`btn wide want ${a ? 'is-wanted' : 'primary'}`} disabled={Boolean(a)}
        title={a?.status === 'sending' ? 'Sending…' : a ? 'They answered: see your Account' : undefined}
        onClick={() => (it.giveaway ? req.request(it) : req.want(it))}>
        {label}
      </button>
    );
  } else if (it.giveaway) {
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
      <Thumb item={it}>{!it.real && <span className="sample-tag" title="An example gift: its owner is not a real person">Sample</span>}</Thumb>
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
  const inCity = (i) => Boolean(city) && ownerOf(i).city.toLowerCase() === city.trim().toLowerCase();
  const cats = ['all', ...new Set(sampleItems.map((i) => i.category))];
  const query = q.trim().toLowerCase();
  const shown = available.filter((i) => {
    const o = ownerOf(i);
    return i.giftedBy !== 'me' // never show you a gift you gave
      && (cat === 'all' || i.category === cat)
      && (!freeOnly || i.giveaway)
      && (!nearOnly || inCity(i))
      && (!query || `${i.title} ${i.category} ${o.name} ${o.city}`.toLowerCase().includes(query));
  }).sort((a, b) => inCity(b) - inCity(a)); // your city first
  // Filtering, or your city arriving after login, moves cards around the page. Re-measure so ones not yet
  // revealed fade in where they now are; otherwise a card that moved up waits for a scroll point it has passed.
  const order = shown.map((i) => i.id).join();
  useEffect(() => { ScrollTrigger.refresh(); }, [order]);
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
              {c === 'all' ? 'All' : c[0].toUpperCase() + c.slice(1)}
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
  // Back from Google's page, the browser can restore this page as it was left: busy, so every button stays locked.
  useEffect(() => {
    const back = (e) => { if (e.persisted) { setBusy(false); sessionStorage.removeItem('regift.google'); } };
    addEventListener('pageshow', back);
    return () => removeEventListener('pageshow', back);
  }, []);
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
          <div className="seg" role="tablist" aria-label="Log in or sign up" onKeyDown={tabKeys}>
            {[['login', 'Log in'], ['signup', 'Sign up']].map(([m, label]) => (
              <button key={m} type="button" role="tab" aria-selected={mode === m} tabIndex={mode === m ? 0 : -1} onClick={() => to(m)}>{label}</button>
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
              <GoogleMark /> {mode === 'signup' ? 'Continue with Google, no password' : 'Continue with Google'}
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
    const a = { name: name.trim().slice(0, 60), city: city.trim() }; // Google's name can be longer than the field allows
    if (initial) return onDone(a);
    setDone(true);
    await wait(1100);
    onDone(a);
  };
  const body = (
    <form className="panel signup auth-card" data-reveal onSubmit={submit}>
      {notice && <p className="notice" role="status">{notice}</p>}
      <label className="field"><span className="label">Your name</span>
        {/* The pattern refuses only spaces. */}
        <input required maxLength={60} pattern=".*\S.*" title="Type your name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
      </label>
      <label className="field"><span className="label">City</span>
        <input required pattern=".*\S.*" title="Type your city" value={city} onChange={(e) => setCity(e.target.value)} autoComplete="address-level2" />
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
  // Finished swaps aren't waiting for anyone: count only the open ones.
  const line = stats.open ? `${stats.open} swap${stats.open > 1 ? 's' : ''} waiting for you, ${first}!`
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
      <h2 data-reveal>Practice swaps</h2>
      <p className="meta" data-reveal>With the sample people: no money, no courier, nothing is posted. Real swaps with real people are above.</p>
      <div className="swap-list">
        {swaps.map((sw) => {
          const [yours, theirs] = sw.gives; // you give first, they give back
          const other = theirs.from;
          const at = STAGES.indexOf(sw.stage);
          const status = {
            proposed: <><Clock size={16} /> Waiting for {other.name} to accept…</>,
            accepted: <><Check size={16} /> {other.name} accepted. Send your {yours.item.title} to {other.name} in {other.city}.</>,
            sent: <><Truck size={16} /> Sent. Waiting for {other.name}'s {theirs.item.title}…</>,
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
                {sw.stage === 'accepted' && <button className="btn primary" onClick={() => deal.advance(sw.id, 'sent')}>I've sent it</button>}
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

function Thumb({ item, small, tiny, children }) {
  const Icon = ICONS[item.category] ?? Gift;
  return (
    <div className={`thumb ${small ? 'small' : ''} ${tiny ? 'tiny' : ''}`}>
      {item.photo ? <Photo src={item.photo} /> : <Icon size={tiny ? 18 : small ? 28 : 40} strokeWidth={1.5} />}
      {children}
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
      {/* crossOrigin matches edgeFill's request, so the browser can reuse one cached copy of an S3 photo. */}
      {fill?.blur && <img className="photo-blur" src={src} alt="" aria-hidden="true" crossOrigin="anonymous" />}
      <img className="photo-main" src={src} alt={alt} crossOrigin="anonymous" />
    </span>
  );
}

// Condition and an approximate price.
function ItemMeta({ it }) {
  return <p className="meta">{it.condition} · <span className="nowrap">{rupees(it.value)}</span></p>;
}
