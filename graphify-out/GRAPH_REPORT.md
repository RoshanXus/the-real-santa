# Graph Report - aws hackathon  (2026-12-20)

## Corpus Check
- 74 files · ~83,204 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 3)

## Summary
- 731 nodes · 1704 edges · 31 communities (25 shown, 6 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 62 edges (avg confidence: 0.84)
- Token cost: 90,190 input · 0 output

## Graph Freshness
- Built from commit: `bb319d1f`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- The Real Santa design spec
- web/package.json
- Thumb
- cloud.js
- MoneyGuide.jsx
- The Real Santa - Winter Hacks 2026 plan
- how.jsx
- Pill Buttons
- Ink Footer
- applications
- graphify
- courier-bridge/handler.ts
- compilerOptions
- @aws-amplify/backend
- amplify/package.json
- SendStep
- courier-mock/handler.ts
- ListGift
- CloudAuth
- swap.test.ts
- gift-scout/handler.ts
- pay.js
- retrieve.ts
- lights.py
- applications
- The Real Santa: swap the gifts you won't use for ones you will
- The Real Santa
- What it does
- Tabs
- README.md
- More detail

## God Nodes (most connected - your core abstractions)
1. `App()` - 51 edges
2. `The Real Santa design spec` - 28 edges
3. `journey()` - 24 edges
4. `judge()` - 22 edges
5. `parse()` - 20 edges
6. `The Real Santa - Winter Hacks 2026 plan` - 20 edges
7. `Winter pixel-snow website design reference sheet` - 19 edges
8. `SendStep()` - 18 edges
9. `legsOf()` - 17 edges
10. `Handover()` - 17 edges

## Surprising Connections (you probably didn't know these)
- `Hero status tag (gift-tag status card)` --references--> `Live()`  [AMBIGUOUS]
  DESIGN.md → web/src/App.jsx
- `WebGL hero: the gift that leans toward you` --references--> `HeroScene()`  [INFERRED]
  DESIGN.md → web/src/HeroScene.jsx
- `Photo to listing via Bedrock vision` --references--> `ListGift()`  [INFERRED]
  PLAN.md → web/src/App.jsx
- `Photo to listing via Bedrock vision` --references--> `shrink()`  [INFERRED]
  PLAN.md → web/src/image.js
- `Nav with segmented tabs and count pill` --references--> `Tabs()`  [INFERRED]
  DESIGN.md → web/src/App.jsx

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Pixel-snow signature effects (later removed)** — winter_pixel_snow_website_design_reference_sheet_pixel_snowfall, winter_pixel_snow_website_design_reference_sheet_pixel_snow_caps, winter_pixel_snow_website_design_reference_sheet_8bit_snowflake_icons, winter_pixel_snow_website_design_reference_sheet_frosted_glass, winter_pixel_snow_website_design_reference_sheet_monospace_pill_chips [EXTRACTED 1.00]
- **Hero WebGL + GSAP motion system** — design_webgl_hero_scene, design_unwrap_reveal_shader, design_hero_satellites, design_gsap_choreography, design_lenis_setup, web_src_heroscene_heroscene, web_src_motion_richmotion [INFERRED 0.85]

## Communities (31 total, 6 thin omitted)

### Community 0 - "The Real Santa design spec"
Cohesion: 0.06
Nodes (45): Collage, hand-crafted objects (reference), Fonts: Fraunces + Instrument Sans, Graza (reference), GSAP choreography (load timeline, scroll-out, reveals), hero.png gift-stack cut-out, Hero layout (12-col grid, marigold disc, hero.png overlap), Hero satellite planes with parallax, Hero status tag (gift-tag status card) (+37 more)

### Community 1 - "web/package.json"
Cohesion: 0.06
Nodes (42): @aws-amplify/backend-cli, aws-cdk-lib, @aws-sdk/client-bedrock-runtime, @aws-sdk/client-cognito-identity-provider, @aws-sdk/client-rekognition, @aws-sdk/client-s3, @aws-sdk/client-sesv2, @aws-sdk/client-ssm (+34 more)

### Community 2 - "Thumb"
Cohesion: 0.17
Nodes (18): Empty states with cut-out image, Item cards as gift tags, Hide from the giver, AskDialog(), AskLists(), Browse(), Empty(), firstName() (+10 more)

### Community 3 - "cloud.js"
Cohesion: 0.11
Nodes (35): AccountStatus(), App(), flash(), Toast(), useSigned(), useStored(), addGift(), ASK_FIELDS (+27 more)

### Community 4 - "MoneyGuide.jsx"
Cohesion: 0.16
Nodes (9): CASES, EXAMPLE, LEGS, MoneyGuide(), openGuide(), rs(), Side(), STEPS (+1 more)

### Community 5 - "The Real Santa - Winter Hacks 2026 plan"
Cohesion: 0.12
Nodes (22): Copy rules (Be the real Santa), Free item marigold sticker / Ask for it, Wants chips, Amazon Bedrock ap-south-1, Direct swaps (mutual wants), Give away free option, Layer 3: Amplify hosting, agent chat, city filter, Photo to listing via Bedrock vision (+14 more)

### Community 6 - "how.jsx"
Cohesion: 0.05
Nodes (64): aws-amplify, gsap, @gsap/react, lenis, lucide-react, react, react-dom, dependencies (+56 more)

### Community 9 - "applications"
Cohesion: 0.17
Nodes (13): applications, appRoot, backend, frontend, baseDirectory, files, phases, commands (+5 more)

### Community 11 - "courier-bridge/handler.ts"
Cohesion: 0.05
Nodes (108): admin(), bookCourier(), bookSoon(), callback(), calledOff(), Courier, demoReport(), handler() (+100 more)

### Community 12 - "compilerOptions"
Cohesion: 0.13
Nodes (14): compilerOptions, allowImportingTsExtensions, esModuleInterop, forceConsistentCasingInFileNames, module, moduleResolution, noEmit, paths (+6 more)

### Community 13 - "@aws-amplify/backend"
Cohesion: 0.12
Nodes (20): @aws-amplify/backend, body(), subject, auth, alerts, backend, courierApi, fiveMin (+12 more)

### Community 15 - "SendStep"
Cohesion: 0.12
Nodes (33): AddressStep(), ago(), AVATAR_COLORS, blank, clock(), COURIERS, dayLabel(), DepositStep() (+25 more)

### Community 16 - "courier-mock/handler.ts"
Cohesion: 0.21
Nodes (19): finished(), handler(), report(), run(), sendBack(), sleep(), CourierEvent, DOOR_S (+11 more)

### Community 17 - "ListGift"
Cohesion: 0.19
Nodes (14): List a gift form (drop zone + fields), Field(), ListGift(), lookUp(), pick(), Photo(), rupees(), Scout() (+6 more)

### Community 18 - "CloudAuth"
Cohesion: 0.18
Nodes (14): Account(), AuthShell(), Avatar(), CloudAuth(), submit(), Counter(), GoogleMark(), Live() (+6 more)

### Community 19 - "swap.test.ts"
Cohesion: 0.06
Nodes (32): checkProof(), labelsOf(), ProofCheck, proofVerdict(), rek, s3, textOf(), words() (+24 more)

### Community 20 - "gift-scout/handler.ts"
Cohesion: 0.13
Nodes (22): ~20 sample users seed data, blocked(), brt, calls, fail(), handler(), kindOfImage(), look() (+14 more)

### Community 21 - "pay.js"
Cohesion: 0.29
Nodes (11): payCheck(), payStart(), Closed, METHODS, MockCheckout(), openCheckout(), rs(), loadCheckout() (+3 more)

### Community 22 - "retrieve.ts"
Cohesion: 0.12
Nodes (20): Answer, blocked(), brt, calls, handler(), throttle(), df, docs (+12 more)

### Community 24 - "applications"
Cohesion: 0.25
Nodes (7): applications, appRoot, customHeaders, headers, pattern, key, value

### Community 25 - "The Real Santa: swap the gifts you won't use for ones you will"
Cohesion: 0.20
Nodes (10): AI coding tools used, Honest notes, How it is built, How it was tested, The problem, The Real Santa: swap the gifts you won't use for ones you will, Trust and safety, What it does (+2 more)

### Community 26 - "The Real Santa"
Cohesion: 0.20
Nodes (10): Credits, Honest notes, How AWS is used, In 30 seconds, Project layout, Run it locally, The Real Santa, Well-Architected, honestly (+2 more)

### Community 27 - "What it does"
Cohesion: 0.33
Nodes (6): Between real users, Gifts, Guide pages, Handover: shipped, locked and checked at the door, Wants and requests, What it does

### Community 28 - "Tabs"
Cohesion: 0.50
Nodes (5): Nav with segmented tabs and count pill, View transitions go(v) with tab indicator pill, tabKeys(), Tabs(), scrollToEl()

### Community 30 - "More detail"
Cohesion: 0.50
Nodes (4): Accounts, Feel, More detail, Practice swaps with the sample people

## Ambiguous Edges - Review These
- `Live()` → `Hero status tag (gift-tag status card)`  [AMBIGUOUS]
  DESIGN.md · relation: references
- `WebGL hero: the gift that leans toward you` → `Light tech stack (no 3D libraries)`  [AMBIGUOUS]
  DESIGN.md · relation: conceptually_related_to

## Knowledge Gaps
- **14 isolated node(s):** `Collage, hand-crafted objects (reference)`, `Graza (reference)`, `Lusion MaxMara Bearing Gifts (reference)`, `Miu Miu: The Holiday Diary (reference)`, `More Nutrition (reference)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 196 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Secondary cut-outs (controller, vr, drone, watch, gift webp)` connect `The Real Santa design spec` to `Thumb`, `lights.py`?**
  _High betweenness centrality (0.140) - this node is a cross-community bridge._
- **What connects `Collage, hand-crafted objects (reference)`, `Graza (reference)`, `Lusion MaxMara Bearing Gifts (reference)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `The Real Santa design spec` be split into smaller, more focused modules?**
  _Cohesion score 0.06359189378057302 - nodes in this community are weakly interconnected._
- **Why does `web/index.html entry document` connect `The Real Santa design spec` to `how.jsx`?**
  _High betweenness centrality (0.090) - this node is a cross-community bridge._
- **Should `web/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.06342494714587738 - nodes in this community are weakly interconnected._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Live()` and `Hero status tag (gift-tag status card)`?**
  _Edge tagged AMBIGUOUS (relation: references) - confidence is low._
- **What is the exact relationship between `WebGL hero: the gift that leans toward you` and `Light tech stack (no 3D libraries)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._