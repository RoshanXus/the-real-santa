# The Real Santa

**Swap the gifts you won't use for ones you will. We match by who'll use it, not by price.**

**Live: https://main.d36xtlg4z8wfey.amplifyapp.com** · [How it works](https://main.d36xtlg4z8wfey.amplifyapp.com/how.html) · [FAQ](https://main.d36xtlg4z8wfey.amplifyapp.com/faq.html)

After the office Secret Santa, Christmas and New Year (and Diwali and wedding season before them), people end up with three pressure cookers and five dinner sets. The Real Santa lets them swap those gifts with someone who will actually use them, or give them away free.

![The Real Santa: list a gift, ask for one, swap safely](docs/screenshot.jpg)

Built for **Winter Hacks** (WeMakeDevs × AWS Builder Center), 17–20 December 2026.

## In 30 seconds

1. **List** a gift you won't use, with a photo. Add what you'd like instead.
2. **Ask** for someone's gift. They pick one of yours in return, or give theirs free.
3. **Both pay a refundable deposit** worth the gift they get. It stops anyone keeping a gift without sending theirs.
4. **One courier collects both parcels on the same day.** Addresses go only to the courier.
5. **Open it and check** within 48 hours. Both fine: deposits come back. Wrong item: the cheater's deposit pays you.

**Try it:** sign in with Google or email, then ask for any gift. The sample people (Ananya, Rohan and the rest) answer on their own, so one person can run a whole swap. The courier and checkout are stand-ins: no real money moves, and the 48-hour check is 2 minutes. Add `?demo` to the address to see the courier's failure buttons (a missed pickup, nobody home). Matching is word-based for now (your wants list against gift names and categories).

## How AWS is used

Everything runs on AWS in **Mumbai (ap-south-1)**. The site is hosted on **AWS Amplify Hosting**, which rebuilds the frontend and backend on every push to `main`. The backend is **AWS Amplify Gen 2** (TypeScript, in [`web/amplify/`](web/amplify)):

| Service | What it does here |
| --- | --- |
| **Amazon Cognito** | Sign-up and login: email + password with emailed confirmation codes, Google as an identity provider, password reset. A guest identity pool lets visitors browse and use Chat with Santa without an account. |
| **AWS AppSync** (GraphQL) | The API the app reads and writes through, and its real-time subscriptions: requests, offers and handover steps reach the other person live. |
| **Amazon DynamoDB** | Three tables. `UserState` (profile, wants, sample-community requests): owner-only. `Gift` (listings, with the owner's name and city, and the photo's S3 path): only the owner writes, every logged-in user reads. `Ask` (a request between two real users, with its swap offer and handover: proof, tracking, checks, deposits, refunds): readable by exactly those two people, written only by the swap server. Addresses are never in it: each stays in its owner's profile and only the courier booking uses it. |
| **AWS Lambda** | The swap server and courier bridge: every change to a swap goes through it as an AppSync mutation (checked, then written conditionally on the swap's revision). It books pickups with access to the private addresses, and receives the courier's signed webhook through API Gateway, writing each update through AppSync so it reaches both people live. A second function stands in for the courier company. Two more run the photo lookup (`gift-scout`) and Chat with Santa (`santa-help`). |
| **Amazon API Gateway** | An HTTP API (`POST /courier`) in front of the courier webhook, rate-limited (10 requests a second, bursts of 20), so nobody can flood the swap server. Reports are signed and only good for an hour. Its address reaches the bridge through **SSM Parameter Store**. |
| **AWS Secrets Manager** | The secret the courier and our server sign every message with: generated once, never seen by anyone, kept across deploys. |
| **Amazon EventBridge** | A 5-minute schedule that books any paid-up swap whose courier booking failed, checks the payment gateway for payments made just before a tab was closed, and sends refunds that are due, so nothing waits for someone to reopen the app. |
| **Amazon CloudWatch + Amazon SNS + Amazon SQS** | Alarms on the swap server, the photo lookup, the chat, the webhook's 5xx errors and the dead-letter queue, all sent to an SNS topic that emails the team. A 5-minute sweep that keeps failing (after Lambda's retry) lands in an SQS dead-letter queue. |
| **Amazon SES** | Swap emails. When a swap changes (a new request, a proposal, a yes or no, a parcel sent or delivered, a problem reported, a swap done or called off), the swap server looks up the right person's address in Cognito and emails them only what changed, with a link back. A missing or bounced address never blocks the swap; bounces and complaints go on SES's suppression list. |
| **Amazon S3** (Amplify Storage) | Gift photos and packing (proof-of-dispatch) photos, under `gifts/<your identity id>/`. Only you can upload or delete yours; logged-in users can view them through short-lived signed links. |
| **Amazon Rekognition** (+ **Amazon Textract**) | The AI that runs today, in Mumbai. The photo on the List a gift form fills the form in by itself: `DetectLabels` says what the object is, `DetectText` reads the brand, product name and size printed on its box, and the two are combined into a name like "Prestige Popular pressure cooker, 2 litre". Textract's `DetectDocumentText` runs alongside to read small print, once the account is cleared for it. The lister adds the price. `DetectModerationLabels` checks every photo and refuses unsafe ones. **Packing check:** when someone sends a gift, the swap server has Rekognition compare their packing photo with the listing photo (read straight from S3) and tells the receiver whether it looks like the listing, before the parcel even arrives. |
| **Amazon Bedrock** | Built and deployed, waiting for account access (see Honest notes): Amazon Nova 2 Lite with web grounding adds the price in India and the weight to the photo lookup, citing its sources, and writes **Chat with Santa**'s answers. |
| **AWS Amplify Hosting** | Builds and serves the site from this repo, with the backend deployed in the same pipeline ([`amplify.yml`](amplify.yml)). |

```mermaid
flowchart LR
  user([Browser]) -->|site| hosting[Amplify Hosting]
  user -->|sign in, Google| cognito[Cognito]
  user -->|GraphQL + live updates| appsync[AppSync]
  user -->|photos| s3[(S3)]
  appsync --> ddb[(DynamoDB<br/>UserState, Gift, Ask)]
  appsync -->|describeGift| scout[Lambda: gift-scout]
  appsync -->|askSanta| help[Lambda: santa-help]
  appsync -->|updateSwap, bookCourier| bridge[Lambda: courier bridge]
  scout --> rek[Rekognition<br/>labels, text, moderation]
  scout -.->|when allowed| bedrock[Bedrock Nova 2 Lite<br/>+ web grounding]
  help -.->|when allowed| bedrock
  bridge -->|conditional writes| appsync
  bridge -->|book pickup| courier[Lambda: courier stand-in]
  courier -->|signed report| apigw[API Gateway<br/>POST /courier]
  apigw --> bridge
  bridge --- secrets[Secrets Manager<br/>+ SSM Parameter Store]
  sched[EventBridge<br/>every 5 min] --> bridge
  bridge -.->|failed sweep| dlq[(SQS DLQ)]
  bridge -->|swap updates| ses[SES email]
  alarms[CloudWatch alarms] --> sns[SNS email]
```

### Well-Architected, honestly

| Pillar | What's in place | Known limits |
| --- | --- | --- |
| Security | Apps can only read a swap; every change goes through one Lambda that checks who's asking and which fields they may set. Signed courier reports (HMAC, 1-hour replay window) with the secret in Secrets Manager. Photo type, size and moderation checks. Addresses only reach the courier. | Per-user rate limits live in each Lambda's memory, so they slow abuse rather than cap it; a real launch adds AWS WAF on AppSync. A gift's owner can edit their own listing row, so availability and deposits are decided from the swap requests (server-written only), not from the listing. |
| Reliability | Conditional writes on a revision number, so two people acting at once can't overwrite each other. Idempotent webhook and refunds (a refund is claimed before it's sent). Deposits are fixed when a swap is agreed; a problem report can be disputed, holding both deposits. A 5-minute sweep retries what failed, with a dead-letter queue and alarms. | Fine at demo scale; the sweep and profile lookups scan tables, which wants a DynamoDB index before real traffic. |
| Operations | Every push builds, runs the 68 tests, then deploys (`amplify.yml`). Alarms email the team. | No tracing (X-Ray) or custom log retention yet. |
| Cost | Everything is serverless and on-demand: idle costs close to nothing. | Bedrock calls would be the main cost; they're rate-limited per user. |
| Performance | Mumbai region for Indian users; images shrunk in the browser before upload. | Bedrock runs in us-east-1, where web grounding is available. |

Without AWS (no `amplify_outputs.json`), the app runs in local mode, with accounts saved on the device, so it works offline.

## Who pays, and how it launches

A plan, not something we've tested with users yet.

- **Who it's for.** People in India with a gift they won't use, the weeks after Diwali, wedding season and the office Secret Santa: the pressure cooker, the third dinner set, the perfume that isn't you.
- **Why not sell it on OLX?** Selling means pricing it, chatting with strangers and meeting them with cash. Here there is no cash and no meeting: you ask, they pick any one of your gifts in return (or give theirs free), and a courier does the rest. It doesn't need two people who each want exactly the other's thing: the owner chooses from everything the asker listed.
- **Who pays.** A flat swap fee of about ₹29 per person, added to the pickup they already pay for, plus the margin between business and retail courier rates once we book through a courier aggregator. Same-city pickups cost people ₹59–119 today, so a swap stays cheaper than buying the thing new.
- **The deposits** would be held by a licensed payment partner (an escrow or nodal account, such as Razorpay Route), never by us. The deposit is the product's moat: it is what makes a swap with a stranger safe, and it's the part a classifieds site doesn't have.
- **Launch.** One city first, in the two weeks after Diwali or New Year, when unwanted gifts peak; same-city parcels are cheap and arrive in a day or two. Seed it through office Secret Santa groups and college hostels, where one person can bring in fifty gifts.
- **What would prove it.** How many listings a city needs before most asks get a yes, and how many people pay the deposit rather than walk away. Both are counted in the data we already store.

## What it does

### Gifts
- **List a gift** with a photo, category, condition and an approximate price. The price is for information and sets the deposit; it never blocks a swap.
- **The photo fills in the form:** as soon as a photo is added, Amazon Rekognition names the gift and picks its category. It fills only empty fields, never what you typed, and says which service did it and that it can make mistakes.
- **Add a note for whoever gets it**, like "Never used, still in the box". It shows on the gift card.
- **Give it away free:** anyone can ask for it, no swap needed.
- **Browse** every listing, with search and category filters. Gifts in your city come first, and an *In your city* chip shows only those.
- **Physical gifts only.** Gift cards and codes were taken out: a code can't be checked before it's used, so that swap can't be kept safe.

### Wants and requests
- **Your wants list** ("headphones", "kitchen") drives the matching. Quick-add ideas come from real listings.
- **"I want this" / "Ask for it"** opens a dialog to **add a note to the owner** first. One request per person per gift, enforced on the server.
- **Request tracker**, shown like message receipts: Sent → Seen, then Accepted → Received for free gifts, or on to a swap. Your note appears under each request.

### Between real users
- **Real accounts see each other's gifts** in Browse, ahead of the sample community.
- **Ask for a gift.** The owner opens **your whole inventory**, picks the one thing they'd take in return and offers that swap, or gives theirs free, or says no. You accept or decline the offer.
- **Live alerts:** each side gets a pop-up the moment the other acts, plus a count on the Account tab for anything waiting on you.

### Guide pages
- **Santa's Swap Helper** ([PartyRock app](https://partyrock.aws/u/rosshhann/KRE760aWo1VY/Santa%27s-Swap-Helper), linked from List a gift): built on AWS PartyRock, it suggests what to swap a gift for, writes a listing note and guesses its price.
- **Chat with Santa:** a floating button with Santa's face on the FAQ page opens a chat with a small **RAG agent** (`santa-help` Lambda). It retrieves the FAQ answers and swap steps that match the question (BM25 with synonyms), then has Amazon Nova 2 Lite on Bedrock write a short answer from only those, citing them. Anyone can ask, signed in or not (Cognito guest identities), a few questions a minute each. For now it returns the best-matching FAQ answer word for word, with its source.
- **How it works** (`/how.html`): the swap, the money and the refunds in five pictures, plus a "What if something goes wrong?" picker that shows what you pay and get back in each case.
- **FAQ** (`/faq.html`): 29 short answers with search and topics.
- **Privacy** (`/privacy.html`): what is collected, who sees it, and how to delete it.

### Handover: shipped, locked and checked at the door
Agreed gifts are sent, not met for. The app books the courier itself, and every step is built so nobody can walk away with the other person's gift.

<details>
<summary>The nine steps, in full</summary>

1. **Deposit (swaps):** each person pays a refundable deposit worth the gift they **receive** (its listed approximate price when the swap is agreed, fixed from then on, capped at ₹10,000). Couriers can't hold one parcel back until the other is collected, so this is what makes you whole if someone gets your gift and never sends theirs. It comes back when the swap ends, even if it's called off; it's lost only for sending something that doesn't match the listing, or keeping the other gift without sending yours (a missed pickup's return trip can also take part of it, see step 5). Refunds take 5–7 working days, said up front.
2. **Private address:** each receiver's address is saved to their own profile, which only they can read. The other person sees only the PIN code, which prices the parcel. Saved once, reused with one tap.
3. **Book:** each sender uploads a **photo of the actual item being packed** (required), picks courier (Delhivery, India Post, Blue Dart), parcel size and a pickup slot, and sees the price up front (by size and by PIN district). **Both pickups are on the same day**, so the parcels travel together. **What couriers carry:** flammable, pressurised or alcohol items can't be posted; anything with a battery goes by road only (the air courier is removed); liquids only sealed. The app warns when shipping costs more than the gift is worth. **Who pays:** in a swap, each person pays to send their own gift; a free gift's receiver pays its shipping. If the courier re-weighs a parcel and charges extra, its sender pays that when the swap settles.
4. **The lock:** nothing is picked up until both deposits are in and both pickups are booked and paid. Until then either person can cancel and get everything back.
5. **Pickup:** the courier collects both parcels on the booked day by itself; nobody taps anything. If the courier can't collect one (say, nobody home), the swap is called off: the other parcel goes back from the hub (the courier's "return to origin"), tracked in the app until it's home, and **everyone's deposit is refunded**. The person whose parcel wasn't collected pays for that return out of the shipping they paid; the rest of it is refunded once the parcel is back. Only if their shipping doesn't cover the return is the difference kept from their deposit. If your parcel had already reached them, they keep it, and their deposit (worth your gift) is paid to you.
6. **No cancelling in transit.** Both people watch the parcels move: Picked up → At the hub → In transit → Out for delivery → At your door. If nobody is home, the courier reports a failed attempt and tries again.
7. **Check after delivery:** while a parcel travels, its receiver already sees **the packing photo next to the listing photo**. Most couriers don't let you open a box at the door, so the receiver takes it, opens it, and has 48 hours (2 minutes in the demo) to tap "It matches" or report a problem; say nothing and it counts as accepted. A problem calls the swap off and **both parcels go back**, tracked until home. The sender of the wrong item pays for every return trip and the receiver's shipping out of their deposit; **the rest goes to the receiver**. Reporting first doesn't win: the person whose parcel was reported can dispute it until the parcels are home, and then both deposits are held for a review. Meanwhile Amazon Rekognition has already compared the packing photo with the listing photo, and the receiver sees what it found.
8. **Done when both accept:** deposits refunded. A swap that falls through puts both gifts back on the market.
9. **Money moves through a payment gateway.** Deposits and shipping are paid in a checkout window (UPI, card or netbanking) the way Razorpay works: the server makes an order with the amount it worked out, the person pays, and the server asks the gateway whether the order was paid before anything moves on; the app never marks anything paid. In the demo the gateway is a stand-in, like the courier: same steps, no money, no card details. Given Razorpay test keys (`RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` on the swap server), the same code calls Razorpay itself and opens its checkout, and the 5-minute sweep checks Razorpay again for anyone who paid and closed the tab. Once a swap is settled (finished, cancelled, or every returned parcel back home), the server refunds each person's share to the payment they made, worked out by the same rules the app shows. Money owed from the other person's deposit goes to a UPI ID you enter.

</details>

- **Only the courier moves a parcel.** Its signed reports (through API Gateway) are the only thing that changes a parcel's step.
- **Nothing can be faked from the browser.** Both people can only read a swap; every change goes through one Lambda that checks who's calling, the stage, and which fields they may set, and fills in amounts, prices, times and tracking IDs itself. Writes are conditional on a revision number, so simultaneous changes can't overwrite each other and a pickup is booked once. Failed bookings are retried at once, then every 5 minutes.
- **Stand-ins:** the courier is a second Lambda playing the courier company (a real courier API needs a registered business), moving a parcel a step every 15 seconds; the payment gateway works the same way. Razorpay can be switched on with test keys only. Replacing the courier changes who the bridge books with; the webhook stays.

## Honest notes

- **Two kinds of people.** Real accounts trade with each other for real (requests, offers, handover). Ananya, Rohan, Meera and the rest are a sample community so the app isn't empty: they "see" and answer your requests automatically, and they don't read your notes.
- **The payment gateway is a stand-in.** The Razorpay calls are written (orders, payment check, capture, refunds) but run only with test keys, which need a Razorpay account with business details. Payouts to a UPI ID are recorded, not sent: sending them needs RazorpayX (or Razorpay Route) on a verified business account. A real launch also needs escrow rules for deposits, and strikes or bans for people who fail a handover, kept by a backend function so nobody can edit their own record.
- **Matching is word-based for now:** whole words from your wants list, with plurals and a small list of related words ("kitchen" finds a pressure cooker, "clothes" finds a kurta).
- **Bedrock access is pending on this AWS account.** The photo lookup is built and deployed, but Bedrock answers "Operation not allowed" for every model on this account (an account-level check AWS runs on new accounts), so until AWS lifts it, Amazon Rekognition (with Textract) does the photo work: it names the gift and its category, and you add the price yourself. Chat with Santa answers from the FAQ directly.
- **Swap emails are in SES sandbox mode.** SES only delivers to verified addresses until AWS grants production access, and AWS asks for a verified domain first, so for now the emails reach the team's own address and everyone else sees the same updates in the app.
- Cognito's built-in email sender allows about 50 emails a day. A real launch would move sign-up codes to Amazon SES too.

## What's next

- Matching with an AI agent on Amazon Bedrock, beyond words in your wants list.
- Amazon Bedrock describes the packing photo in words, alongside Rekognition's check, once Bedrock is allowed on the account.
- A custom domain, then SES production access so every swap email reaches its person.

## More detail

<details>
<summary>Practice swaps, accounts and the look and feel</summary>

### Practice swaps with the sample people
- **Direct two-way swaps:** if you want something Rohan listed and Rohan wants something you listed, that's a swap, whatever the prices.
- Propose → accept → send → done, with both people confirming.
- **Swap possible with Rohan:** a gift on your Account page that could be swapped right now says so, and the label jumps straight to that swap.
- A **live community panel** on the home page counts the swaps in motion.

### Accounts
- **Real accounts:** email and password, confirmed with a 6-digit emailed code, or **Continue with Google**.
- **Three-step sign-up:** email and password → confirm the code → your name and city. Google users skip straight to the last step.
- **Clear feedback:** a message confirms every login, sign-up and log out ("Signed in with Google. Welcome back, Roshan!"), and logging in opens your Account page.
- Your profile, wants, requests, swaps and gifts follow you to any device.

### Feel
- A living Santa on the login page reacts as you type (he covers his eyes on the password field), cheers when you're in, and keeps you company on your account page.
- WebGL gift-stack hero on desktop, gentle site-wide snow, and motion that respects "reduce motion".
- **Every section fits one screen** on laptops, tablets and phones down to 375×667, with no scrolling inside a form or card.
- **No browser defaults showing through:** dropdowns (including the open list, in Chrome and Edge), checkboxes, the search box, number fields, autofill, the scrollbar and text selection all use the site's own style.

</details>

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

Tests: `npm test` runs 68, covering the swap server's rules (who may make each move, that the app can't fake a payment, that a gift can be promised only once) against an in-memory DynamoDB stand-in, the packing-photo check, who gets which swap email, the matching and refund rules, the courier's signatures and forged pickup IDs, the photo lookup's guards, the box-text naming (recorded cases from real photos) and Chat with Santa's retrieval. `npm run check` adds the backend type-check. Every Amplify build runs the tests before deploying (and the deploy type-checks the backend): a failing test stops the deploy.

## Project layout

```
web/
  src/App.jsx        the app: views, forms, accounts, requests, swaps
  src/pages/         How it works, FAQ and Privacy pages
  src/match.js       who wants what, and finding swaps (with tests in match.test.js)
  src/shipping.js    deposits, courier prices and refund rules (with tests in shipping.test.js)
  src/cloud.js       Cognito, AppSync/DynamoDB and S3 calls
  src/data.js        the sample community
  src/Santa.jsx      the living Santa
  src/HeroScene.jsx  the WebGL hero
  amplify/           the AWS backend (auth, data, storage, functions)
amplify.yml          the Amplify Hosting build
DESIGN.md            design system and rules
tools/               image clean-up scripts for the art
```

## Credits

- Fonts: [Fraunces](https://fonts.google.com/specimen/Fraunces) and [Instrument Sans](https://fonts.google.com/specimen/Instrument+Sans) (Google Fonts).
- Libraries: React, Vite, AWS Amplify, GSAP, Lenis, Three.js, Lucide icons.
- Santa and gift images generated with Google Gemini, then cut out with [rembg](https://github.com/danielgatis/rembg) ([`tools/cutout.py`](tools/cutout.py)).
