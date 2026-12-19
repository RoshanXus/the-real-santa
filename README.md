# The Real Santa

**Swap the gifts you won't use for ones you will. We match by who'll use it, not by price.**

After Diwali, wedding season and the office Secret Santa, people end up with three pressure cookers and five dinner sets. The Real Santa lets them swap those gifts with someone who will actually use them, or give them away free.

Built for **Winter Hacks** (WeMakeDevs × AWS Builder Center), 17–20 December 2026.

## What it does

### Gifts
- **List a gift** with a photo, category, condition and an estimated value range. The value is shown for information only and never blocks a swap.
- **Add a note for whoever gets it**, like "Never used, still in the box". It shows on the gift card. *(new)*
- **Hidden from the giver:** pick who gave you the gift, and they never see it listed.
- **Give it away free:** anyone can ask for it, no swap needed.
- **Gift cards and digital gifts:** switch the form to *Digital* for vouchers, subscriptions and game codes. They have an exact balance and an optional expiry month instead of a condition and price range. Expired ones drop out of Browse and matching, and the form won't list one that has already run out. *(new)*
- **Codes stay private:** the code is only entered once both people agree, and only the person receiving it can see it. The balance is the lister's own word. *(new)*
- **Browse** every listing, with search, category filters and a *Gift cards and digital* filter. Gifts in your city come first, and an *In your city* chip shows only those. *(new)*

### Wants and requests
- **Your wants list** ("headphones", "kitchen") drives the matching. Quick-add ideas come from real listings.
- **"I want this" / "Ask for it"** opens a short dialog where you can **add a note to the owner** before the request goes out. *(new)*
- **Request tracker**, shown like message receipts: Sent → Seen, then Accepted → Received for free gifts, or on to a swap. Your note appears under each request. *(new)*

### Between real users *(new)*
- **Real accounts see each other's gifts** in Browse, ahead of the sample community.
- **Ask for a gift** with an optional note. The owner opens **your whole inventory**, picks the one thing they'd take in return and offers that swap, or gives theirs free, or says no. You accept or decline the offer.
- **Live alerts:** each side gets a pop-up the moment the other acts, plus a count on the Account tab for anything waiting on you.

### Handover: shipped, locked and checked at the door *(new)*
Agreed gifts are sent, not met for. The app books the courier itself, and every step is built so nobody can walk away with the other person's gift:

1. **Deposit (swaps):** each person pays a refundable deposit worth the gift they **receive** (its low value, capped at ₹10,000). Couriers can't hold one parcel back until the other is collected, so this is what makes you whole if someone gets your gift and never sends theirs. It comes back when the swap ends, even if it's called off; it's lost only for sending something that doesn't match the listing, or keeping the other gift without sending yours. Refunds take 5–7 working days, said up front.
2. **Private address:** each receiver's address is saved to their own profile, which only they can read. The other person sees only the PIN code, which prices the parcel. Saved once, reused with one tap.
3. **Book:** each sender uploads a **photo of the actual item being packed** (required), picks courier (Delhivery, India Post, Blue Dart), parcel size and a pickup slot, and sees the price up front (by size and by PIN district). **Both pickups are on the same day**, so the parcels travel together. **What couriers carry:** flammable, pressurised or alcohol items can't be posted; anything with a battery goes by road only (the air courier is removed); liquids only sealed. The app warns when shipping costs more than the gift is worth. **Who pays:** in a swap, each person pays to send their own gift; a free gift's receiver pays its shipping. If the courier re-weighs a parcel and charges extra, its sender pays that when the swap settles.
4. **The lock:** nothing is picked up until both deposits are in and both pickups are booked and paid. Until then either person can cancel and get everything back.
5. **Pickup:** the courier collects both parcels on the booked day by itself; nobody taps anything. If the courier can't collect one (say, nobody home), the swap is called off: the other parcel goes back from the hub (the courier's "return to origin"), tracked in the app until it's home, and **everyone's deposit is refunded**. The person whose parcel wasn't collected pays for that return out of the shipping they paid; the rest of it is refunded once the parcel is back. Only if their shipping doesn't cover the return is the difference kept from their deposit. If your parcel had already reached them, they keep it, and their deposit (worth your gift) is paid to you.
6. **No cancelling in transit.** Both people watch the parcels move: Picked up → At the hub → In transit → Out for delivery → At your door. If nobody is home, the courier reports a failed attempt and tries again.
7. **Check after delivery:** while a parcel travels, its receiver already sees **the packing photo next to the listing photo**. Most couriers don't let you open a box at the door, so the receiver takes it, opens it, and has 48 hours (2 minutes in the demo) to tap "It matches" or report a problem; say nothing and it counts as accepted. A problem calls the swap off and **both parcels go back**, tracked until home. The sender of the wrong item pays for every return trip and the receiver's shipping out of their deposit; **the rest goes to the receiver**. This is the only case that costs a deposit. Both reporting problems is a dispute: deposits are held. (Gift-card codes have no courier: the receiver says in the app whether the code works.)
8. **Done when both accept:** deposits refunded. A swap that falls through puts both gifts back on the market.
9. **Money moves through a payment gateway.** Deposits and shipping are paid in a checkout window (UPI, card or netbanking) the way Razorpay works: the server makes an order with the amount it worked out, the person pays, and the server asks the gateway whether the order was paid before anything moves on; the app never marks anything paid. In the demo the gateway is a stand-in, like the courier: same steps, no money, no card details. Given Razorpay test keys (`RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` on the swap server), the same code calls Razorpay itself and opens its checkout, and the 5-minute sweep checks Razorpay again for anyone who paid and closed the tab. Once a swap is settled (finished, cancelled, or every returned parcel back home), the server refunds each person's share to the payment they made, worked out by the same rules the app shows. Money owed from the other person's deposit goes to a UPI ID you enter. A **How your money works** guide (footer, deposit step and outcome) walks through it with pictures and real numbers for each "what if".

Gift cards and codes follow the same lock: the code is shown to the receiver only once both sides are handed over.

**Updates come from the courier, not the browser.** Once both pickups are paid, the app asks our backend to book the courier. A Lambda function (the courier bridge) checks the caller is in the swap, reads both private addresses (the browser never can) and books the pickup. The courier then reports every step (picked up, at the hub, in transit, out for delivery, at the door, delivered or refused) to the bridge's webhook. Each report is signed, and the bridge writes it to the request through AppSync, so both people's apps update live. The apps only show what the courier reported.

**Nothing can be faked from the browser.** The two people in a swap can only *read* it. Every change (asking, answering, deposits, the delivery address, booking a pickup, confirming a code) is a call to the same Lambda function, which checks who is calling, what stage the swap is at and what that person may change. It also fills in what matters itself: deposit amounts from the gift's value, shipping prices from the PIN codes, times and tracking IDs. Nobody can mark a parcel delivered, a payment paid or a swap finished; only the courier's signed reports move a parcel. Each swap carries a revision number, and every write goes through only if nobody else wrote in between, so two people (or two courier reports) at the same moment can't overwrite each other, and a pickup is booked exactly once. The stand-in courier retries its reports with backoff when our side is busy, as a real courier would. The shared signing secret lives in AWS Secrets Manager, generated once and kept across deploys, so parcels in transit during a deploy keep reporting. If a booking fails, the server tries again straight away and then every 5 minutes (an EventBridge schedule), even with both apps closed.

**Demo courier and payments:** the courier is a stand-in, a second Lambda playing the courier company, because a real courier API needs a registered business. It moves a parcel one step every 15 seconds. The "Demo tools" buttons stand in for its driver's app: they report a parcel it couldn't collect, or one refused at the door. Those go through our server too, which lets you report only what you could cause in real life (your own parcel not handed over, or a parcel at your door refused), and only then asks the stand-in courier, which has no public address, to report it to the webhook. Payments go through a stand-in payment gateway the same way (a Razorpay-style order, checkout, server-side check and refunds): no real money moves and the checkout takes no card details. Razorpay itself can be switched on with test keys only; the server refuses live keys while the courier is a stand-in. Swapping the stand-in for a real courier means changing who the bridge books with; the webhook stays the same.

```
app ──updateSwap / bookCourier (AppSync)──▶ courier bridge (Lambda) ──booking──▶ courier (stand-in Lambda)
 ▲                                             │              ▲                      │
 └──── live update (AppSync) ◀── writes ◀──────┘              └──── signed webhook ◀─┘  (picked up … delivered)
```

### Swaps with the sample community
- **Direct two-way swaps:** if you want something Rohan listed and Rohan wants something you listed, that's a swap, whatever the prices.
- Propose → accept → send → done, with both people confirming.
- **Swap possible with Rohan:** a gift on your Account page that could be swapped right now says so, and the label jumps straight to that swap. *(new)*
- A **live community panel** on the home page counts the swaps in motion.

### Accounts
- **Real accounts:** email and password, confirmed with a 6-digit emailed code, or **Continue with Google**.
- **Three-step sign-up:** email and password → confirm the code → your name and city. Google users skip straight to the last step. *(new)*
- **Clear feedback:** a message confirms every login, sign-up and log out ("Signed in with Google. Welcome back, Roshan!"), and logging in opens your Account page. *(new)*
- Your profile, wants, requests, swaps and gifts follow you to any device.

### Feel
- A living Santa on the login page reacts as you type (he covers his eyes on the password field), cheers when you're in, and keeps you company on your account page.
- WebGL gift-stack hero on desktop, gentle site-wide snow, and motion that respects "reduce motion".
- **Every section fits one screen** on laptops, tablets and phones down to 375×667, with no scrolling inside a form or card. *(new)*
- **No browser defaults showing through:** dropdowns (including the open list, in Chrome and Edge), checkboxes, the search box, number fields, autofill, the scrollbar and text selection all use the site's own style. *(new)*

## How AWS is used

The backend is **AWS Amplify Gen 2** (TypeScript, in [`web/amplify/`](web/amplify)), deployed to **Mumbai (ap-south-1)**:

| Service | What it does here |
| --- | --- |
| **Amazon Cognito** | Sign-up and login: email + password with emailed confirmation codes, Google as an identity provider, password reset. |
| **AWS AppSync** (GraphQL) | The API the app reads and writes through, and its real-time subscriptions: requests, offers and handover steps reach the other person live. |
| **Amazon DynamoDB** | Three tables. `UserState` (profile, wants, sample-community requests): owner-only. `Gift` (listings, with the owner's name and city, and the photo's S3 path): only the owner writes, every logged-in user reads. `Ask` (a request between two real users, with its swap offer and handover: addresses, proof, tracking, checks): readable and writable by exactly those two people. |
| **AWS Lambda** | The swap server and courier bridge: every change to a swap goes through it as an AppSync mutation (checked, then written conditionally on the swap's revision); it books pickups with access to the private addresses, and receives the courier's signed webhook on its function URL, writing each update through AppSync so it reaches both people live. A second function stands in for the courier company. *(new)* |
| **AWS Secrets Manager** | The secret the courier and our server sign every message with: generated once, never seen by anyone, kept across deploys. *(new)* |
| **Amazon EventBridge** | A 5-minute schedule that books any paid-up swap whose courier booking failed, checks the payment gateway for payments made just before a tab was closed, and sends refunds that are due, so nothing waits for someone to reopen the app. *(new)* |
| **Amazon S3** (Amplify Storage) | Gift photos and packing (proof-of-dispatch) photos, under `gifts/<your identity id>/`. Only you can upload or delete yours; logged-in users can view them through short-lived signed links. *(new)* |

Without AWS (no `amplify_outputs.json`), the app falls back to a local mode where accounts are saved on the device, so it can be tried offline.

## Run it locally

Needs Node 20.19+ or 22.12+.

```bash
cd web
npm install
npm run dev        # http://localhost:5173
```

That starts in local mode. To connect your own AWS backend:

```bash
cd web
# Google login (optional): add your OAuth client to Amplify secrets
npx ampx sandbox secret set GOOGLE_CLIENT_ID
npx ampx sandbox secret set GOOGLE_CLIENT_SECRET
# Deploys Cognito, AppSync, DynamoDB and S3 to your account and writes amplify_outputs.json
AWS_REGION=ap-south-1 npx ampx sandbox --once
npm run dev
```

For Google login, the OAuth client's redirect URI is `https://<oauth domain from amplify_outputs.json>/oauth2/idpresponse`.

Tests for the matching logic: `npm test`.

## Project layout

```
web/
  src/App.jsx        the app: views, forms, accounts, requests, swaps
  src/match.js       who wants what, and finding swaps (with tests in match.test.js)
  src/cloud.js       Cognito, AppSync/DynamoDB and S3 calls
  src/data.js        the sample community
  src/Santa.jsx      the living Santa
  src/HeroScene.jsx  the WebGL hero
  amplify/           the AWS backend (auth, data, storage)
DESIGN.md            design system and rules
tools/               image clean-up scripts for the art
```

## Honest notes

- **Two kinds of people.** Real accounts trade with each other for real (requests, offers, handover). Ananya, Rohan, Meera and the rest are a sample community so the app isn't empty: they "see" and answer your requests automatically, and they don't read your notes.
- **The payment gateway is a stand-in.** The Razorpay calls are written (orders, payment check, capture, refunds) but run only with test keys, which need a Razorpay account with business details. Payouts to a UPI ID are recorded, not sent: sending them needs RazorpayX (or Razorpay Route) on a verified business account. A real launch also needs escrow rules for deposits, and strikes or bans for people who fail a handover, kept by a backend function so nobody can edit their own record.
- **Matching is word-based for now:** whole words from your wants list, with plurals and a small list of related words ("kitchen" finds a pressure cooker, "clothes" finds a kurta). Reading a gift photo and matching with an AI agent on Amazon Bedrock is the next step.
- Cognito's built-in email sender allows about 50 emails a day. A real launch would move to Amazon SES.

## What's next

- Photo → listing with Amazon Bedrock (vision): snap a gift and get its name, category and value range filled in.
- Amazon Bedrock checks the packing photo against the listing photo and flags a mismatch before it ships.
- Hosting on AWS Amplify with a live link.

## Credits

- Fonts: [Fraunces](https://fonts.google.com/specimen/Fraunces) and [Instrument Sans](https://fonts.google.com/specimen/Instrument+Sans) (Google Fonts).
- Libraries: React, Vite, AWS Amplify, GSAP, Lenis, Three.js, Lucide icons.
- Santa and gift images generated with Google Gemini, then cut out with [rembg](https://github.com/danielgatis/rembg) ([`tools/cutout.py`](tools/cutout.py)).
