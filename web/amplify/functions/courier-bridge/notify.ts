import { SendEmailCommand, SESv2Client } from '@aws-sdk/client-sesv2';
import { AdminGetUserCommand, CognitoIdentityProviderClient } from '@aws-sdk/client-cognito-identity-provider';
import { other, type Side } from './shape.ts';

// Swap updates by email (Amazon SES), so nobody has to keep the tab open to know their gift was asked for, offered,
// agreed or delivered. Each address comes from Cognito at the moment of sending; none is stored on the request.
// An email that can't be sent never holds up a swap: it is logged and the app's live update still arrives.

const SITE = 'https://main.d36xtlg4z8wfey.amplifyapp.com';
const first = (n?: string | null) => (n ?? '').trim().split(/\s+/)[0] || 'Someone';

export type Update = { to: Side; subject: string; line: string };

// Pure: what a change means for each person. `before` is null for a new request.
export function updatesFor(before: any, after: any): Update[] {
  const asker = first(after.askerName);
  const owner = first(after.ownerName);
  const gift = after.giftTitle ?? 'gift';
  const out: Update[] = [];
  if (!before) out.push({ to: 'owner', subject: `${asker} asked for your ${gift}`, line: `${asker} would like your ${gift}. Pick one of their gifts in return, give it free, or say no.` });
  else if (before.status !== after.status) {
    const s = after.status;
    if (s === 'proposed') out.push({ to: 'asker', subject: `${owner} offered a swap`, line: `${owner} would swap the ${gift} for your ${after.offerTitle}. Accept or say no.` });
    if (s === 'accepted') out.push({ to: 'owner', subject: `${asker} accepted your swap`, line: `Your ${gift} for ${asker}'s ${after.offerTitle}. Next: pay the refundable deposit and book the pickup.` });
    if (s === 'given') out.push({ to: 'asker', subject: `${owner} is giving you the ${gift}`, line: `${owner} is giving you the ${gift} free. Next: add your delivery address and pay for the pickup.` });
    if (s === 'declined') out.push({ to: 'asker', subject: `About the ${gift}`, line: `${owner} can't give the ${gift} away this time.` });
    if (s === 'rejected') out.push({ to: 'owner', subject: `${asker} said no to the swap`, line: `${asker} said no to swapping their ${after.offerTitle}. You can offer a different one.` });
    if (s === 'cancelled') for (const to of ['owner', 'asker'] as Side[]) out.push({ to, subject: `Swap cancelled: ${gift}`, line: 'The swap was cancelled before pickup. Everything paid is refunded.' });
    if (s === 'done') for (const to of ['owner', 'asker'] as Side[]) out.push({ to, subject: 'Swap complete', line: `Both of you accepted. Your deposit is on its way back (banks take 5–7 working days).` });
  }
  // A problem reported with a parcel: its sender hears it, and can dispute it in the app.
  for (const side of ['owner', 'asker'] as Side[]) {
    if (after[`${side}Got`] === 'problem' && before?.[`${side}Got`] !== 'problem') {
      out.push({ to: other(side), subject: 'A problem was reported with your parcel', line: `"${after[`${side}Issue`] ?? ''}" If that's not right, you can dispute it in the app until the parcels are home.` });
    }
  }
  return out;
}

export const deliveredUpdate = (a: any, sender: Side): Update => ({
  to: other(sender), subject: 'Your parcel was delivered',
  line: `Open it and check it against the listing. Tap "It matches" in the app, or report a problem within 48 hours.`,
});

// One of each email a swap can send, with sample people, so the whole set can be checked in a real inbox.
export function demoUpdates(): Update[] {
  const base = { askerName: 'Rohan Mehta', ownerName: 'Ananya Rao', giftTitle: 'pressure cooker', offerTitle: 'board game', status: 'asked' };
  const at = (s: object) => ({ ...base, ...s });
  return [
    ...updatesFor(null, base),
    ...['proposed', 'accepted', 'given', 'declined', 'rejected'].flatMap((status) => updatesFor(base, at({ status }))),
    updatesFor(base, at({ status: 'cancelled' }))[0],
    deliveredUpdate(base, 'owner'),
    ...updatesFor(base, at({ askerGot: 'problem', askerIssue: 'The box had a mug set, not a pressure cooker.' })),
    updatesFor(base, at({ status: 'done' }))[0],
  ];
}

const ses = new SESv2Client({});
const cognito = new CognitoIdentityProviderClient({});

// Owner values are "<sub>::<username>"; Cognito looks people up by username.
async function emailOf(owner: string | null | undefined) {
  const pool = process.env.USER_POOL_ID;
  if (!owner || !pool) return null;
  const username = owner.split('::')[1] ?? owner.split('::')[0];
  const user = await cognito.send(new AdminGetUserCommand({ UserPoolId: pool, Username: username }));
  return user.UserAttributes?.find((x) => x.Name === 'email')?.Value ?? null;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
export function mailBody(u: Pick<Update, 'subject' | 'line'>) {
  const html = `<!doctype html><html><body style="margin:0;background:#f4ede1;font-family:Georgia,serif;color:#1e2a22">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="480" cellpadding="0" cellspacing="0" style="max-width:480px;background:#fffaf2;border-radius:16px;padding:28px">
<tr><td><p style="margin:0 0 4px;font-size:14px;color:#56635a">The Real Santa</p>
<h1 style="margin:0 0 12px;font-size:24px">${esc(u.subject)}</h1>
<p style="margin:0 0 20px;font:16px/1.5 Arial,sans-serif">${esc(u.line)}</p>
<a href="${SITE}/#app" style="display:inline-block;background:#24503a;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px;font:600 15px Arial,sans-serif">Open your swaps</a>
<p style="margin:24px 0 0;font:12px/1.5 Arial,sans-serif;color:#56635a">You get this because you have a swap on The Real Santa. Only swap updates, never adverts.</p>
</td></tr></table></td></tr></table></body></html>`;
  return { html, text: `${u.subject}\n\n${u.line}\n\nOpen your swaps: ${SITE}/#app` };
}

export async function sendMail(to: string, u: Pick<Update, 'subject' | 'line'>) {
  const from = process.env.MAIL_FROM;
  if (!from) return false;
  const { html, text } = mailBody(u);
  await ses.send(new SendEmailCommand({
    FromEmailAddress: `The Real Santa <${from}>`,
    Destination: { ToAddresses: [to] },
    Content: { Simple: { Subject: { Data: u.subject }, Body: { Html: { Data: html }, Text: { Data: text } } } },
  }));
  return true;
}

// Sends each update to its person. Never throws.
export async function tell(a: any, updates: Update[]) {
  for (const u of updates) {
    try {
      const to = await emailOf(u.to === 'owner' ? a.giftOwner : a.asker);
      if (to) await sendMail(to, u);
    } catch (err: any) {
      console.warn('Swap email not sent', a?.id, u.subject, err?.name, err?.message);
    }
  }
}
