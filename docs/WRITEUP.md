# The Real Santa

**Live:** https://main.d36xtlg4z8wfey.amplifyapp.com
**Code:** https://github.com/RoshanXus/the-real-santa
Winter Hacks (WeMakeDevs × AWS Builder Center), 17 to 20 December 2026. Built solo.

## The problem

Every festive season, people in India end up with gifts they will never use. Three pressure cookers. A smartwatch still in its box. Diwali and wedding season fill the cupboard before Christmas even starts.

Selling a gift someone chose for you feels a little wrong. Swapping sounds easier. But it means sending a parcel to a stranger and hoping they send one back. Most people won't take that risk, so the gifts stay sealed.

That is the idea behind The Real Santa: people swap the gifts they won't use for ones they will, through a handover that is safe enough to trust a stranger with.

## How a swap works

You list a gift with a photo. Someone asks for it, and can add a note. You pick one of their gifts in return, give yours away free if you want to, or say no.

If you both agree, each of you pays a refundable deposit worth the gift you will receive. So if you are getting a ₹1,500 cooker, you put down ₹1,500. This works like **escrow**: the money is held by the payment gateway, never by the other person, and released only when the swap ends. Send the wrong thing, or keep theirs and send nothing, and your deposit pays them back.

Then one courier collects both parcels. Before sending, each person photographs the packed gift, and **Amazon Rekognition** compares that photo with the listing. The receiver sees whether it looks like the same thing before the parcel even arrives. I first built this step for Amazon Bedrock, but Bedrock is not yet enabled on my new AWS account, so Rekognition does the comparison for now. The other person sees your PIN code, never your address.

You open the box. If it matches, you tap "It matches" and both deposits come back. If it doesn't, you report it. Both parcels go back, and the other person's deposit covers the return shipping. Whatever is left goes to you.

I tested that case with my own two accounts, one of them in an incognito window. One account reported "this is not that". Both parcels were sent back, and the other account's ₹500 deposit paid two return shipments plus the first account's shipping. The ₹203 left over went to the person who was wronged.

**What if someone never hands their parcel over?** If the courier can't collect a parcel, the swap is called off and any parcel already collected goes back to its sender. If one person already received the other's gift and never sent theirs, they keep it, but their deposit, which is worth exactly that gift, goes to the person they took it from. Nobody walks away out of pocket. A pickup that simply failed is not treated as cheating: deposits come back, and only the cost of returning the other parcel comes out of the shipping that person paid.

## How it is built

The site is React on **AWS Amplify Hosting**. The backend is **AWS Amplify Gen 2**, written in TypeScript, in the Mumbai region. Every push to `main` runs 76 automated tests, then deploys the backend and the site. A failing test stops the release. The site went live in 31 builds over the four days.

The one rule I held to: **the browser never decides anything about a swap.** Every step goes through one server function on AWS Lambda. It checks who is calling, what stage the swap is at, and what that person is allowed to change. Then it saves the change only if nobody else changed the swap in the meantime. Two taps, or two tabs, can never both win. Prices, deposits and refunds are all worked out on the server.

## Where AWS fits

| Service | Its job in The Real Santa |
| --- | --- |
| **Amplify Hosting + Amplify Gen 2** | Builds, tests and deploys the site and backend on every push |
| **Amazon Cognito** | Sign-up with emailed codes, Google sign-in, and guest access for browsing |
| **AWS AppSync** | The API. Its live updates show a request, an offer or a courier step on the other person's screen at once |
| **Amazon DynamoDB** | Profiles (only you can read yours), gifts, and swaps (only the two people involved can read them, and only the server writes them) |
| **AWS Lambda** | The swap server, a stand-in courier company, the photo reader and the Chat with Santa helper |
| **Amazon API Gateway, Secrets Manager, SSM** | The address where the courier reports each step. Every report is signed and expires after an hour |
| **Amazon EventBridge** | Every 5 minutes: books paid pickups, closes swaps whose check time ran out, sends refunds that are due |
| **Amazon S3** | Gift and packing photos. You can only upload to your own folder; others see them through links that expire |
| **Amazon Rekognition** | Suggests a name for your gift from its photo, reads the brand off the box, blocks unsafe photos, and compares packing photos with listings |
| **Amazon Bedrock** | Built for price lookup and AI chat answers, but this new account is still waiting for access |
| **Amazon SES** | Emails each person when their swap changes: a new request, an offer, a delivery, a problem |
| **CloudWatch, SNS, SQS** | Alarms on every function, emailed to me. During testing one fired within 5 minutes of three refused requests |

## What I tested, and what broke

Automated tests cover the swap rules, the money, the courier steps, photo naming and the chat. On top of that I had separate AI reviewers do two full click-through passes with real test accounts, a security review, a design review and a speed check. They found about 20 problems. I fixed them and ran the passes again.

Finally, I had Claude Code drive two browsers through every path on the live site, as a judge would, signed in as my two real accounts: a full swap to the end, a free giveaway, saying no and offering something else, asking again, withdrawing, and cancelling after a yes.

That run caught a bug no automated test had: my Google account could not act on its own swap ("That request is not yours"). Amplify saves a Google user under their username, `google_117…`, while the server was comparing account ids, which only match for email accounts. The server now checks both. Three smaller issues were fixed the same night.

**To try two accounts at once,** use one normal window and one incognito window, or two different browsers. Tabs in the same browser share one login.

## AI coding tools I used

**Claude Code** wrote most of the code with me: the Amplify backend, the swap server, the React app and the tests. I chose the features, set the rules (like the deposit and the one-courier handover), checked every change in the browser, and decided what to fix.

**Claude Code subagents** ran the click-through tests, the security review, the design review and the speed check in parallel. Each one reported what it found, and I fixed and re-tested.

**graphify** kept a map of the codebase, so the AI could find the right file without rereading the whole project.

I also tried **AWS PartyRock** for a swap ideas helper. It sent people off the site in the middle of listing a gift, and a separate playground app was not the right fit for this product, so I took it out.

## What is not real yet

The checkout is a demo of Razorpay, clearly labelled. No real money moves.

The courier is a stand-in that moves one step every 15 seconds. Add `?demo` to the address to try a missed pickup.

Bedrock is blocked on this new AWS account (a support case is open), so Rekognition reads the photos and Chat with Santa answers straight from the FAQ.

SES is in sandbox mode, so swap emails only reach verified addresses. Everyone sees the same updates live in the app.

The 12 gifts from Ananya, Rohan and the others belong to sample people who answer on their own, so one person can try a whole swap.

## How it makes money

A plan, not yet tested with paying users.

- **A small platform fee.** About ₹29 per person per swap, added to the pickup charge they already pay. Same-city pickups cost ₹59 to ₹119 today, so a swap still costs far less than buying the gift new.
- **The courier margin.** Booking through a courier aggregator at business rates leaves a margin between what we pay and the standard rate.
- **Deposits are never our money.** They sit with a licensed payment partner in escrow and go back to people when the swap ends. The fee is the only thing we keep.
- **Where it starts.** One city, in the two weeks after Diwali or New Year, when unwanted gifts peak. I'm a hostel representative at IIT Hyderabad, so the first users come from college hostels and office Secret Santa groups, where one person can bring in fifty gifts.

## What comes next

1. **Real money, held safely.** Move from the demo checkout to real Razorpay payments with an escrow account for deposits, and pay refunds and payouts straight to UPI.
2. **A real courier.** Swap the stand-in for a courier API such as Delhivery or Shiprocket, using the same signed webhook the app already uses.
3. **An AI agent for problem reports.** When someone reports a problem, a RAG-based agent on Amazon Bedrock reads both packing photos, the listing and the courier history, then suggests who is right before a person reviews it. It needs Bedrock access, which my account is still waiting for.
4. **Bedrock for listings.** Name the gift, find its price in India and estimate its weight from one photo.
5. **Emails that reach everyone.** Get SES production access with our own domain, so swap emails and sign-up codes reach every user, not just verified addresses.
6. **Matching by meaning.** Match "something for my kitchen" to a pressure cooker, not only exact words.
7. **Trust over time.** Ratings after each swap, and strikes for people who fail a handover, kept on the server so nobody can edit their own record.

The other person can be a total stranger. Their deposit is what keeps them honest.
