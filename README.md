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
- **We never store the code.** Once both people agree, the app tells the giver to share the code with the other person directly. The balance is the lister's own word. *(new)*
- **Browse** every listing, with search, category filters and a *Gift cards and digital* filter. Gifts in your city come first, and an *In your city* chip shows only those. *(new)*

### Wants and requests
- **Your wants list** ("headphones", "kitchen") drives the matching. Quick-add ideas come from real listings.
- **"I want this" / "Ask for it"** opens a short dialog where you can **add a note to the owner** before the request goes out. *(new)*
- **Request tracker**, shown like message receipts: Sent → Seen, then Accepted → Received for free gifts, or on to a swap. Your note appears under each request. *(new)*

### Swaps
- **Direct two-way swaps:** if you want something Rohan listed and Rohan wants something you listed, that's a swap, whatever the prices.
- Propose → accept → send → done, with both people confirming.
- **Who'd use your gift:** each gift on your Account page says who wants it ("Wanted by Ananya, Rohan and Kabir"), or shows **Swap possible with Rohan**, which jumps straight to that swap. *(new)*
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
| **AWS AppSync** (GraphQL) | The API the app reads and writes through. |
| **Amazon DynamoDB** | Two tables: `UserState` (profile, wants, requests, swaps) and `Gift` (your listings, including the photo, note, kind and expiry month). Owner-only rules: you read and write only your own rows. |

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
# Deploys Cognito, AppSync and DynamoDB to your account and writes amplify_outputs.json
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
  src/cloud.js       Cognito + AppSync/DynamoDB calls
  src/data.js        the sample community
  src/Santa.jsx      the living Santa
  src/HeroScene.jsx  the WebGL hero
  amplify/           the AWS backend (auth + data)
DESIGN.md            design system and rules
tools/               image clean-up scripts for the art
```

## Honest notes

- **The other people are sample data.** Ananya, Rohan, Meera and the rest are a demo community. They "see" and answer your requests automatically, and they don't read your notes.
- **Matching is word-based for now:** whole words from your wants list, with plurals and a small list of related words ("kitchen" finds a pressure cooker, "clothes" finds a kurta). Reading a gift photo and matching with an AI agent on Amazon Bedrock is the next step.
- Cognito's built-in email sender allows about 50 emails a day. A real launch would move to Amazon SES.

## What's next

- Photo → listing with Amazon Bedrock (vision): snap a gift and get its name, category and value range filled in.
- Public listings, so real users see each other's gifts.
- Hosting on AWS Amplify with a live link.

## Credits

- Fonts: [Fraunces](https://fonts.google.com/specimen/Fraunces) and [Instrument Sans](https://fonts.google.com/specimen/Instrument+Sans) (Google Fonts).
- Libraries: React, Vite, AWS Amplify, GSAP, Lenis, Three.js, Lucide icons.
- Santa and gift images generated with Google Gemini, then cut out with [rembg](https://github.com/danielgatis/rembg) ([`tools/cutout.py`](tools/cutout.py)).
