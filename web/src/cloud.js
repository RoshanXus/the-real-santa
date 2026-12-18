import { Amplify } from 'aws-amplify';
import {
  confirmResetPassword, confirmSignUp, fetchUserAttributes, getCurrentUser, resendSignUpCode, resetPassword, signIn, signInWithRedirect, signOut, signUp,
} from 'aws-amplify/auth';
import 'aws-amplify/auth/enable-oauth-listener';
import { Hub } from 'aws-amplify/utils';
import { generateClient } from 'aws-amplify/data';

// amplify_outputs.json is written by `npx ampx sandbox` (or a deploy). Until it exists the app runs
// in local mode: same UI, data kept in this browser only.
const outputs = Object.values(import.meta.glob('../amplify_outputs.json', { eager: true, import: 'default' }))[0];
export const cloud = Boolean(outputs);
if (cloud) Amplify.configure(outputs);
const db = cloud ? generateClient().models : null;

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
  kind: g.kind ?? 'physical', expires: g.expires ?? null,
});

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

// Everything you own, in one go: your profile/state row (created on first login) and your gifts.
export async function load() {
  const rows = await all(db.UserState);
  const row = rows[0] ?? (await must(db.UserState.create({ wants: [], requests: '{}', deals: '{}' })));
  const gifts = await all(db.Gift);
  return {
    stateId: row.id,
    account: row.name ? { name: row.name, city: row.city } : null,
    wants: row.wants ?? [],
    requests: json(row.requests),
    deals: json(row.deals),
    mine: [...gifts].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(toItem),
  };
}

export const saveState = (id, { account, wants, requests, deals }) => must(db.UserState.update({
  id, name: account?.name ?? null, city: account?.city ?? null, wants,
  requests: JSON.stringify(requests), deals: JSON.stringify(deals),
}));

export const addGift = (it) => must(db.Gift.create({
  id: it.id, title: it.title, category: it.category, valueLo: it.value[0], valueHi: it.value[1],
  condition: it.condition, giveaway: it.giveaway, giftedBy: it.giftedBy, photo: it.photo, note: it.note, kind: it.kind, expires: it.expires,
}));

export const removeGift = (id) => must(db.Gift.delete({ id }));
