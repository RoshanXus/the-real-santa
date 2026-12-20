# The Real Santa: swap the gifts you won't use for ones you will

**Live:** https://main.d36xtlg4z8wfey.amplifyapp.com · **Code:** https://github.com/RoshanXus/the-real-santa · Built for Winter Hacks (WeMakeDevs × AWS Builder Center), 17–20 December 2026, solo.

## The problem

After the office Secret Santa, Christmas and New Year (and Diwali and wedding season before them), people in India end up with three pressure cookers, five dinner sets and a smartwatch they will never wear. The gifts sit sealed in a cupboard. Selling them feels awkward, and swapping with a stranger feels risky: what if they keep my gift and send nothing, or send a broken one?

The Real Santa lets you swap a gift you won't use for one you will, or give it away free, with someone who will actually use it. We match by who will use it, not by price.

## What it does

1. **List** a gift with a photo. AI on AWS (Amazon Rekognition) reads the photo and suggests names to tap, a category and a condition. The suggestions are labelled as AI and can be wrong, so you stay in control.
2. **Ask** for someone's gift. The owner picks one of your gifts in return, gives theirs free, or says no. You can say no to an offer and they can offer something else.
3. **Both pay a refundable deposit** worth the gift they receive. It is what stops anyone keeping a gift without sending theirs.
4. **One courier collects both parcels.** Each sender uploads a photo of the packed gift; Amazon Rekognition compares it with the listing photo and tells the receiver whether it looks like the same thing, before the parcel arrives. Addresses go only to the courier: the other person sees a PIN code, never your address.
5. **Open it and check.** Both fine: the swap completes and deposits come back. Wrong item: you report it, both parcels go back, and the cheater's deposit pays for the returns and the rest goes to you.

Every step updates live on both people's screens and by email. Nothing is picked up until both sides have paid, and until then either side can cancel for a full refund.

## How it is built

A React (Vite) single-page app on **AWS Amplify Hosting**, with an **AWS Amplify Gen 2** backend written in TypeScript. Every push to `main` runs the tests, deploys the backend and the site (31 production builds during the event). Everything runs in **Mumbai (ap-south-1)**.

The core rule of the design: **the browser never decides anything about a swap.** Every change goes through one swap server (AWS Lambda) as an AppSync mutation. It checks who is calling, which step the swap is at, and which fields that person may change, then writes conditionally on the swap's revision so two taps or two tabs can never both win. Prices, deposits and refunds are computed on the server.

## Where AWS fits

| Service | What it does here |
| --- | --- |
| **Amplify Hosting + Amplify Gen 2** | Builds, tests and deploys the site and backend on every push. |
| **Amazon Cognito** | Email + password with emailed codes, Google sign-in, and a guest identity pool so visitors can browse and ask Santa without an account. |
| **AWS AppSync (GraphQL)** | The API, with real-time subscriptions: a request, an offer or a courier step reaches the other person instantly. |
| **Amazon DynamoDB** | Profiles (owner-only), gifts (readable by signed-in users) and swap requests (readable by exactly the two people, written only by the swap server). |
| **AWS Lambda** | The swap server, a stand-in courier company, the photo lookup and the Chat with Santa agent. |
| **Amazon API Gateway + Secrets Manager + SSM** | A rate-limited webhook where the courier reports each step, signed with HMAC and only valid for an hour. |
| **Amazon EventBridge** | A 5-minute sweep that books paid pickups, finishes swaps whose check window passed and sends refunds that are due. |
| **Amazon S3** | Gift and packing photos, each user writing only their own folder, shown through short-lived signed links. |
| **Amazon Rekognition** (+ Textract) | Names the gift from its photo (suggestions you tap), reads brand and size off the box, refuses unsafe photos, and compares the packing photo with the listing. |
| **Amazon Bedrock** (Nova 2 Lite) | Built and deployed for photo pricing and for a RAG answer in Chat with Santa; waiting on account access (see below). |
| **Amazon SES** | Swap emails: a new request, an offer, a yes, a parcel delivered, a problem reported, a swap done. |
| **CloudWatch + SNS + SQS** | Alarms on every function and the webhook, emailed to the team; failed sweeps land in a dead-letter queue. |

## Trust and safety

- Deposits are fixed when the swap is agreed and capped; refunds are claimed with a conditional write so they can never be paid twice.
- The courier webhook is signed, time-limited and replay-proof; each courier step counts once.
- Photos are moderated; other users see only your first name and PIN code.
- The site sends security headers (HSTS, no framing, nosniff), and production login accepts only the live site as a callback.

## How it was tested

- **76 automated tests** (swap rules, money, courier steps, photo naming, chat retrieval) run before every deploy; a failing test stops the release.
- **Two click-through QA passes** with real test accounts covered every button and flow, then a **security review**, a **UI/UX review** and a **performance audit**; about 20 bugs were found and fixed.
- A final **judge-style run** on the live site with two real accounts (one Google, one email) went through a full swap to done, a giveaway, say no and re-offer, ask again, withdraw, cancel after yes, and a problem with returns. It found 4 more issues, all fixed before submission. One of them only appeared with a Google login: the server compared account ids while Amplify stores a Google user's username, so it is now matched by both.

**Testing two accounts yourself:** use one normal window and one incognito window (or two different browsers). Tabs in the same browser share one login, so a second account in another tab signs the first one out; the app reloads such a tab so it never acts as the wrong account.

## AI coding tools used

- **Claude Code** (Anthropic) wrote and refactored most of the code with me: the Amplify backend, the swap server, the React app and the tests. I directed every feature, decision and design rule, and checked the results in the browser.
- **Claude Code subagents** ran the QA passes, the security review, the UI/UX review and the performance audit in parallel, each reporting findings that were then fixed and re-tested.
- **graphify** kept a knowledge graph of the codebase so the AI could find code without re-reading every file.
- **AWS PartyRock** was tried for a "Swap Helper" app and then removed: sending people off the site didn't fit the flow.

## Honest notes

- **Money is a stand-in.** The checkout is a clearly labelled demo of Razorpay; no real money moves. Real Razorpay calls are written and run with test keys.
- **The courier is a stand-in** that moves a step every 15 seconds; add `?demo` to the address to try a missed pickup or nobody home.
- **Bedrock is blocked on this new AWS account** ("Operation not allowed", support case open), so Rekognition does the photo work and Chat with Santa answers from the FAQ directly.
- **SES is in sandbox mode**, so swap emails reach only verified addresses; everyone else sees the same updates live in the app.
- The 12 gifts from Ananya, Rohan and others are sample people who answer on their own, so one person can try a whole swap.

## What's next

Real payments and payouts with escrow rules, a real courier API, Bedrock pricing once access lands, SES production access with our own domain, and matching that understands meaning, not just words.
