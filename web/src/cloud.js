import { Amplify } from 'aws-amplify';
import {
  confirmResetPassword, confirmSignUp, fetchUserAttributes, getCurrentUser, resendSignUpCode, resetPassword, signIn, signInWithRedirect, signOut, signUp,
} from 'aws-amplify/auth';
import 'aws-amplify/auth/enable-oauth-listener';
import { Hub } from 'aws-amplify/utils';
import { generateClient } from 'aws-amplify/data';
import { getUrl, remove, uploadData } from 'aws-amplify/storage';

// amplify_outputs.json is written by `npx ampx sandbox` (or a deploy). Until it exists the app runs
// in local mode: same UI, data kept in this browser only.
const outputs = Object.values(import.meta.glob('../amplify_outputs.json', { eager: true, import: 'default' }))[0];
export const cloud = Boolean(outputs);
if (cloud) Amplify.configure(outputs);
const api = cloud ? generateClient() : null;
const db = api?.models ?? null;

// --- Auth (Cognito): email is the username.
export const auth = {
  current: () => getCurrentUser().catch(() => null),
  // Email and (from Google) name of the logged-in user.
  attributes: () => fetchUserAttributes().catch(() => ({})),
  signUp: (email, password) => signUp({ username: email, password, options: { userAttributes: { email } } }),
  confirm: (email, code) => confirmSignUp({ username: email, confirmationCode: code }),
  resend: (email) => resendSignUpCode({ username: email }),
  signIn: (email, password) => signIn({ username: email, password }),
  signOut: () => signOut(),
  forgot: (email) => resetPassword({ username: email }),
  reset: (email, code, password) => confirmResetPassword({ username: email, confirmationCode: code, newPassword: password }),
  google: () => signInWithRedirect({ provider: 'Google' }),
};
// Google login is on once the backend lists it (see amplify/auth/resource.ts).
export const googleOn = Boolean(outputs?.auth?.oauth?.identity_providers?.includes('GOOGLE'));
// Google sends the browser away and back; Hub says how it went. Returns the unsubscribe.
export const onRedirect = (cb) => Hub.listen('auth', ({ payload }) => {
  if (payload.event === 'signInWithRedirect') cb(null);
  if (payload.event === 'signInWithRedirect_failure') cb(payload.data?.error ?? new Error('Google login failed.'));
});

// Cognito's errors are clear but technical; say the common ones plainly.
export function authError(e) {
  const plain = {
    UsernameExistsException: 'That email already has an account. Log in instead.',
    UserNotFoundException: 'No account with that email. Sign up first.',
    NotAuthorizedException: 'Wrong email or password.',
    CodeMismatchException: 'That code is wrong. Check the email and try again.',
    ExpiredCodeException: 'That code has expired. Send a new one.',
    InvalidPasswordException: 'Password needs 8+ characters with upper and lower case, a number and a symbol.',
    LimitExceededException: 'Too many tries. Wait a few minutes and try again.',
  };
  return plain[e?.name] ?? e?.message ?? 'Something went wrong. Try again.';
}

// --- Data (DynamoDB via AppSync). JSON fields travel as strings.
const json = (v) => (typeof v === 'string' ? JSON.parse(v) : v ?? {});
const toItem = (g) => ({
  id: g.id, ownerId: 'me', title: g.title, category: g.category, value: [g.valueLo ?? 0, g.valueHi ?? 0],
  condition: g.condition, giveaway: Boolean(g.giveaway), giftedBy: g.giftedBy ?? null, photo: g.photo ?? null, note: g.note ?? null,
  kind: g.kind ?? 'physical', expires: g.expires ?? null, taken: Boolean(g.taken), weightKg: g.weightKg ?? null,
});
// Someone else's gift: who listed it travels with it, since profiles are private. Only the first name is shown,
// as the privacy page promises.
const toTheirs = (g) => ({
  ...toItem(g), ownerId: g.owner, real: true,
  person: { id: g.owner, name: g.ownerName?.trim().split(/\s+/)[0] || 'Someone', city: g.ownerCity || '', wants: [] },
});
const withPhoto = async (g, item) => (g.photoPath ? { ...item, photo: await photoUrl(g.photoPath) } : item);

// Amplify Data reports GraphQL problems (too big, wrong field, not allowed) as `errors` instead of throwing.
// Throw them, so the app's catch shows "not saved" instead of pretending it worked.
const must = async (call) => {
  const res = await call;
  if (res.errors?.length) throw new Error(res.errors[0].message);
  return res.data;
};
// A list comes back a page at a time (DynamoDB stops at 1 MB, a few photos' worth): follow nextToken to the end.
const all = async (model) => {
  const rows = [];
  let nextToken = null;
  do {
    const res = await model.list({ limit: 1000, nextToken });
    if (res.errors?.length) throw new Error(res.errors[0].message);
    rows.push(...res.data);
    nextToken = res.nextToken;
  } while (nextToken);
  return rows;
};

// Who you are in ownership rules: the "owner" value Amplify stamps on your rows (<sub>::<username>).
let me = null;
const whoAmI = async (row) => {
  if (row?.owner) return row.owner;
  const u = await getCurrentUser();
  return `${u.userId}::${u.username}`;
};

// Everything you own, in one go: your profile/state row (created on first login) and your gifts,
// plus every other user's gifts still on the market.
// One load at a time: two callers at once (React's dev mode runs effects twice; Google's return fires two events)
// would both find no profile row on a first login and create two, and a later load could pick the empty one.
let loading = null;
export function load() {
  // A failed load is often a passing blip, so try once more by itself before the app says it failed.
  loading ??= loadOnce()
    .catch(() => new Promise((r) => setTimeout(r, 1500)).then(loadOnce))
    .finally(() => { loading = null; });
  return loading;
}
async function loadOnce() {
  const rows = await all(db.UserState);
  // If an older version did create two, use the filled-in, most recently saved one.
  rows.sort((a, b) => Boolean(b.name) - Boolean(a.name) || (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''));
  const row = rows[0] ?? (await must(db.UserState.create({ wants: [], requests: '{}', deals: '{}' })));
  me = await whoAmI(row);
  const gifts = await all(db.Gift);
  const mine = gifts.filter((g) => g.owner === me);
  return {
    me,
    stateId: row.id,
    account: row.name?.trim() ? { name: row.name, city: row.city } : null, // a blank name is no profile yet
    wants: row.wants ?? [],
    place: { address: row.address ?? '', pin: row.pin ?? '' }, // private: your address for deliveries and pickups
    requests: json(row.requests),
    deals: json(row.deals),
    mine: await Promise.all([...mine].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((g) => withPhoto(g, toItem(g)))),
    community: await theirs(gifts),
  };
}

// Other people's gifts, newest first.
async function theirs(gifts) {
  // Taken ones too: Browse hides them, but an agreed swap still shows the listing (to compare with what arrives).
  const open = gifts.filter((g) => g.owner !== me).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return Promise.all(open.map((g) => withPhoto(g, toTheirs(g))));
}
export const loadCommunity = async () => theirs(await all(db.Gift));

export const saveState = (id, { account, wants, requests, deals }) => must(db.UserState.update({
  id, name: account?.name ?? null, city: account?.city ?? null, wants,
  requests: JSON.stringify(requests), deals: JSON.stringify(deals),
}));

// --- Photos (S3). One JPEG per gift at gifts/<identity id>/<gift id>.jpg; the Gift row keeps only that path.
// The path is built from the gift id, so it can be deleted without looking it up first.
const photoAt = (giftId) => ({ identityId }) => `gifts/${identityId}/${giftId}.jpg`;

async function putPhoto(giftId, dataUrl) {
  const blob = await (await fetch(dataUrl)).blob();
  const { path } = await uploadData({ path: photoAt(giftId), data: blob, options: { contentType: 'image/jpeg' } }).result;
  return path;
}

// A signed link the browser can show. It lasts an hour; the next load makes a fresh one.
export const photoUrl = (path) => getUrl({ path, options: { expiresIn: 3600 } }).then((r) => r.url.toString()).catch(() => null);

// Upload the photo first: if that fails, the gift isn't saved either, and the app says so.
export async function addGift(it, account) {
  const photoPath = it.photo ? await putPhoto(it.id, it.photo) : null;
  return must(db.Gift.create({
    id: it.id, title: it.title, category: it.category, valueLo: it.value[0], valueHi: it.value[1],
    condition: it.condition, giveaway: it.giveaway, giftedBy: it.giftedBy, photoPath, note: it.note, kind: it.kind, expires: it.expires, weightKg: it.weightKg ?? null,
    ownerName: account?.name ?? null, ownerCity: account?.city ?? null,
  }));
}

// Your new name or city on the gifts you listed. Requests already made keep the name they were made with.
export const renameGifts = (ids, account) => Promise.all(ids.map((id) => must(db.Gift.update({
  id, ownerName: account?.name ?? null, ownerCity: account?.city ?? null,
}))));

// Promised in an agreed swap or giveaway: other people stop seeing it. A swap that falls through puts it back.

// Deleting a photo that isn't there is fine (S3 says OK), so gifts without one need no special case.
export async function removeGift(id) {
  await must(db.Gift.delete({ id }));
  await remove({ path: photoAt(id) });
}

// --- Requests between two real users (the Ask model). Both people can read one; every change goes through the
// server (askFor, updateSwap, removeAsk), which checks who's asking and what they may change.
const ASK_FIELDS = [
  'giftId', 'giftTitle', 'giftOwner', 'ownerName', 'asker', 'askerName', 'askerCity', 'note', 'status', 'offerId', 'offerTitle',
  'giftKind', 'offerKind', 'giftValue', 'offerValue', 'ownerRefund', 'askerRefund', 'ownerPayout', 'askerPayout',
  'ownerProof', 'ownerProofCheck', 'askerProofCheck', 'ownerCourier', 'ownerTracking', 'ownerCode', 'ownerSentAt',
  'askerProof', 'askerCourier', 'askerTracking', 'askerCode', 'askerSentAt',
  'askerGot', 'askerIssue', 'ownerGot', 'ownerIssue', 'ownerShip', 'askerShip', 'askerPin', 'ownerPin', 'askerDeposit', 'ownerDeposit', 'courier',
  'createdAt', 'updatedAt',
];
const toAsk = (a) => Object.fromEntries([['id', a.id], ...ASK_FIELDS.map((k) => [k, a[k] ?? null])]);

// Live: the list now, then again on every change either person makes (AppSync subscriptions).
// If the live connection fails, fall back to checking every 15 seconds. Returns a stop function.
export function watchAsks(onChange, onError) {
  let timer = null;
  const poll = async () => {
    try { onChange((await all(db.Ask)).map(toAsk)); } catch (e) { onError?.(e); }
  };
  const sub = db.Ask.observeQuery().subscribe({
    next: ({ items }) => onChange(items.map(toAsk)),
    error: (e) => {
      console.warn('Live requests unavailable, checking every 15 s instead.', e);
      poll();
      timer = setInterval(poll, 15000);
    },
  });
  return () => { sub.unsubscribe(); clearInterval(timer); };
}

export const sendAsk = (a) => must(api.mutations.askFor({ giftId: a.giftId, note: a.note ?? null }));
export const updateAsk = (id, fields) => must(api.mutations.updateSwap({ askId: id, fields: JSON.stringify(fields) }));
export const deleteAsk = (id) => must(api.mutations.removeAsk({ askId: id }));

// Photo → listing: Amazon Bedrock names the gift and looks up its price in India and its weight (see gift-scout).
export const describeGift = async (image) => JSON.parse(await must(api.queries.describeGift({ image })));

// Proof of dispatch: a photo of the actual item being packed, next to the request (readable by the other person).
export async function putProof(askId, side, dataUrl) {
  const blob = await (await fetch(dataUrl)).blob();
  const { path } = await uploadData({
    path: ({ identityId }) => `gifts/${identityId}/proof-${askId}-${side}.jpg`, data: blob, options: { contentType: 'image/jpeg' },
  }).result;
  return path;
}

// Your address, saved to your own profile row only (owner-only rules): never on a shared request.
export const saveAddress = (id, { address, pin }) => must(db.UserState.update({ id, address, pin }));

// --- The courier. Booking goes through our backend (the courier bridge function), which reads both private addresses
// and books it; the courier then reports progress to the bridge's webhook, and the request updates live.
export const bookCourier = (askId) => must(api.mutations.bookCourier({ askId }));

// Demo tools: what the courier's driver would report (your parcel not collected, or a parcel refused at your door).
// The server checks it's yours to report, then the stand-in courier reports it to our webhook like any other step.
export const demoReport = (askId, kind, reason) => must(api.mutations.demoReport({ askId, kind, reason: reason ?? null }));

// Paying through Razorpay: the server makes the order (it works out the amount) and later asks Razorpay whether it was
// paid. field is ownerDeposit, askerDeposit, ownerShip or askerShip.
export const payStart = (askId, field) => must(api.mutations.payStart({ askId, field }));
export const payCheck = (askId, field) => must(api.mutations.payCheck({ askId, field }));
