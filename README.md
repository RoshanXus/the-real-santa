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

1. **Deposit (swaps):** each person pays a refundable deposit, the low end of their own gift's value, capped at ₹2,000. It comes back when the swap ends, even if it's called off; it's lost only for sending something that doesn't match the listing.
2. **Private address:** each receiver's address is saved to their own profile, which only they can read. The other person sees only the PIN code, which prices the parcel. Saved once, reused with one tap.
3. **Book:** each sender uploads a **photo of the actual item being packed** (required), picks courier (Delhivery, India Post, Blue Dart), parcel size and a pickup slot, and sees the price up front (by size and by PIN district). **Who pays:** in a swap, each person pays to send their own gift; a free gift's receiver pays its shipping.
4. **The lock:** nothing is picked up until both deposits are in and both pickups are booked and paid. Until then either person can cancel and get everything back.
5. **Pickup, then the hub checkpoint:** the courier collects both parcels at the booked slot by itself; nobody taps anything. Each parcel goes to its hub, and **neither moves on until both have arrived**. If the courier can't collect one (say, nobody home), the swap is called off: the other parcel goes back from the hub, **everyone's deposit is refunded**, and the person whose parcel wasn't collected loses only their shipping fee, which pays for the return.
6. **No cancelling in transit.** Both people watch the parcels move: Picked up → At the hub → In transit → Out for delivery → At your door.
7. **Open-box at the door:** the receiver opens it with the courier there, sees **the packing photo next to the listing photo**, and accepts or refuses. A wrong item is refused and **both parcels go back**; the sender of the wrong item **loses their deposit to the receiver**. This is the only case that costs a deposit. Both refusing is a dispute: deposits are held.
8. **Done when both accept:** deposits refunded. A swap that falls through puts both gifts back on the market.

Gift cards and codes follow the same lock: the code is shown to the receiver only once both sides are handed over.

**Demo courier and payments:** no real pickup is booked and no money moves; payment buttons are marked "demo" and take no card details. The courier collects 15 seconds after both pickups are booked and each step takes 15 seconds, so a whole swap can be watched in about a minute and a half. A "Demo tools" link during pickup shows what happens when the courier can't collect a parcel. A real launch needs a courier's pickup API and a payment provider that can hold deposits (escrow); both require a registered business.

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
- **The swap rules work out who gets what back, but the money is a demo.** A real launch needs escrow for deposits, and strikes or bans for people who fail a handover, kept by a backend function so nobody can edit their own record.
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
