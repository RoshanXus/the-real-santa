# The Real Santa — Winter Hacks 2026 plan

**Hackathon:** WeMakeDevs × AWS Builder Center, Winter Hacks (Dec 17–20, 2026, online, India)
**Submit by:** Sun Dec 20, midnight IST — repo, writeup, demo video under 3 minutes
**Team:** solo, part-time (~10–15 hours)
**Must have:** student verification on AWS Builder Center (before or after submitting), and AWS used somewhere (required to win a prize)

## The idea

After Christmas, wedding season and office Secret Santas, people end up with gifts they don't want
(three pressure cookers, five dinner sets). This app lets them swap those gifts, or give them away,
with an AI agent doing the work.

**Core rule: we match by who will actually use it, not by price.**
Value is shown for information, never used to block a swap. Both people confirm before a swap happens.

## Features by layer (finish each layer before starting the next)

### Layer 1: must have (~6–8 h) — enough to submit
- Photo → listing: upload a photo; Bedrock (vision) names the item, estimates value, writes the listing
- "What I want": free-text wishes ("kitchen stuff", "headphones")
- Direct swaps: agent finds pairs where each wants the other's item, explains why
- ~20 sample users with items (seed data, clearly labelled as sample data in the demo)
- Simple web page

### Layer 2: what makes it stand out (~4–5 h)
- ~~3-way swaps~~ dropped (Dec 17): direct 2-way swaps only, simpler to explain
- Browse tab with search and filters; "I want this" says what would make a swap
- Accounts (name + city, on this device for the demo), Account hub for swaps, requests, wants, gifts
- ~~People tab~~ dropped (Dec 18): it repeated Browse and requests; "who wants your gift" now shows on your own gift cards
- "Give away free" option; free items can complete swap cycles
- Hide from the giver: the person who gave you a gift never sees it listed
- Estimated value shown on both sides (information only); both people confirm

### Layer 3: only if ahead of schedule (~2–3 h)
- Host on AWS Amplify for a live link
- Chat with the agent ("something for my mom under ₹1,000")
- City filter

### Out of scope (mention as "what's next" in the video)
Real logins, shipping, payments, trust and safety, mobile app, partnerships.

## Stack
- Frontend: React + Vite, GSAP + ScrollTrigger, Lenis, Three.js hero (design in DESIGN.md)
- Agent: Strands Agents (AWS open source, Python)
- Vision + reasoning: Amazon Bedrock, Mumbai region (ap-south-1)
- Optional: Amplify Hosting, DynamoDB

## Schedule
| Day | Goal |
|---|---|
| Thu 17 | Frontend from templates; AWS account, Bedrock access, one photo → listing |
| Fri 18 | Finish Layer 1 |
| Sat 19 | Layer 2 polish, then AWS Bedrock |
| Sun 20 | Record video by evening, write writeup, submit well before midnight |

## Video outline (under 3 min)
1. ~20 s: the problem (three pressure cookers after a wedding)
2. ~2 min: the flow working — photo → listing → browse → "I want this" → swap found → propose
3. ~20 s: where AWS fits, and what's next
