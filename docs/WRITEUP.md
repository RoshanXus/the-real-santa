# The Real Santa

**Live:** https://main.d36xtlg4z8wfey.amplifyapp.com
**Code:** https://github.com/RoshanXus/the-real-santa
Winter Hacks (WeMakeDevs × AWS Builder Center), 17 to 20 December 2026. Built solo.

## The problem

Every December or any festive season, people in India end up with gifts they will never use. Three pressure cookers. A smartwatch still in its box. Diwali and wedding season fill the cupboard before Christmas even starts.

Selling them leaves you with a bit of guilt somewhere, Swapping them sounds easy. But it means sending a parcel to a stranger and hoping they send one back. Most people won't take that risk, so the gifts stay sealed.

This was the core concept of be the real Santa - People swap there gifts with something they want they give their gift and recieve through a safe secure way which people can trust


## How a swap works

You list a gift with a photo. Someone asks for it. You pick one of their gifts in return, give yours away free, if you wanna give, or say no. (they also add a note there)

If you both agree, each of you pays a deposit worth the gift you will receive. So if you are getting a ₹1,500 cooker, you put down ₹1,500. Send the wrong thing, or keep theirs and send nothing, and your deposit pays them back. ( claude this method is esorc something right list that method here)

Then one courier collects both parcels. Before sending, each person photographs the packed gift. Amazon Rekognition i tried to use bedrock for that but on free tier it was not available so Rekognition is just a mockup for the bedrock, it compares that photo with the listing and tells the receiver if it looks like the same thing, before the parcel arrives. The other person sees your PIN code, never your address.

You open the box. If it matches, you tap "It matches" and both deposits come back. If it doesn't, you report it in future the reported issue will be addresed by a RAG based agent as of now i got no access to implement, both parcels go back, and the other person's deposit covers the return shipping. Whatever is left goes to you.

I tested that last case with my own two accounts(One account must be in incognito). One account reported "this is not that". Both parcels were sent back, and the other account's ₹500 deposit paid two return shipments plus the first account's shipping. The ₹203 left over went to the person who was wronged.

Claude write here if the parcel was not returned by one of the user 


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

(Then I had Claude Code drive two browsers through every path on the live site, as a judge would, signed in as my two real accounts: a full swap to the end, a free giveaway, saying no and offering something else, asking again, withdrawing, and cancelling after a yes.

That run caught a bug no automated test had. My Google account could not act on its own swap. The server said "That request is not yours." Amplify saves a Google user under their username, `google_117…`, while the server was comparing account ids, which only match for email accounts. The server now checks both. The same run found three smaller issues: you could not ask for a gift again after a failed swap, Rekognition offered "Maroon" as a gift name, and two buttons had confusing labels. All four were fixed before I submitted.) is this necessary

**To try two accounts at once,** use one normal window and one incognito window, or two different browsers. Tabs in the same browser share one login.

## AI coding tools I used

**Claude Code** wrote most of the code with me: the Amplify backend, the swap server, the React app and the tests. I chose the features, set the rules (like the deposit and the one-courier handover), checked every change in the browser, and decided what to fix.

**Claude Code subagents** ran the click-through tests, the security review, the design review and the speed check in parallel. Each one reported what it found, and I fixed and re-tested.

**graphify** kept a map of the codebase, so the AI could find the right file without rereading the whole project.

I also tried **AWS PartyRock** for a swap ideas helper. It sent people off the site in the middle of listing a gift, so I took it out. and its not a fit for what i am doing 

## What is not real yet

The checkout is a demo of Razorpay, clearly labelled. No real money moves.

The courier is a stand-in that moves one step every 15 seconds. Add `?demo` to the address to try a missed pickup.

Bedrock is blocked on this new AWS account (a support case is open), so Rekognition reads the photos and Chat with Santa answers straight from the FAQ.

SES is in sandbox mode, so swap emails only reach verified addresses. Everyone sees the same updates live in the app.

The 12 gifts from Ananya, Rohan and the others belong to sample people who answer on their own, so one person can try a whole swap.

## Next

Real payments with held deposits, a real courier, Bedrock prices once access comes through, and email from our own domain.

The other person can be a total stranger. Their deposit is what keeps them honest.
