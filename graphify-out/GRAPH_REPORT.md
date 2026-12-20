# Graph Report - aws hackathon  (2026-12-20)

## Corpus Check
- 71 files · ~79,018 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 3)

## Summary
- 703 nodes · 1655 edges · 33 communities (24 shown, 9 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 62 edges (avg confidence: 0.84)
- Token cost: 90,190 input · 0 output

## Graph Freshness
- Built from commit: `e960a503`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- The Real Santa design spec
- web/package.json
- App.jsx
- cloud.js
- MoneyGuide.jsx
- Swap Matching Engine
- how.jsx
- Pill Buttons
- Ink Footer
- The Real Santa
- graphify
- courier-bridge/handler.ts
- compilerOptions
- @aws-amplify/backend
- amplify/package.json
- SendStep
- courier-mock/handler.ts
- ListGift
- App
- retrieve.ts
- gift-scout/handler.ts
- pay.js
- shipping.js
- devDependencies
- Thumb
- dependencies
- scripts
- vite
- @aws-sdk/client-ssm
- esbuild
- aws-cdk-lib
- @types/node
- typescript

## God Nodes (most connected - your core abstractions)
1. `App()` - 49 edges
2. `The Real Santa design spec` - 28 edges
3. `journey()` - 23 edges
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

## Communities (33 total, 9 thin omitted)

### Community 0 - "The Real Santa design spec"
Cohesion: 0.06
Nodes (50): Collage, hand-crafted objects (reference), Empty states with cut-out image, Fonts: Fraunces + Instrument Sans, Graza (reference), GSAP choreography (load timeline, scroll-out, reveals), hero.png gift-stack cut-out, Hero layout (12-col grid, marigold disc, hero.png overlap), Hero satellite planes with parallax (+42 more)

### Community 1 - "web/package.json"
Cohesion: 0.20
Nodes (9): @aws-sdk/client-bedrock-runtime, @aws-sdk/client-sesv2, @aws-sdk/client-textract, @aws-sdk/client-bedrock-runtime@^3.1194.0, @aws-sdk/client-sesv2@^3.1194.0, @aws-sdk/client-textract@^3.1194.0, name, private (+1 more)

### Community 2 - "App.jsx"
Cohesion: 0.11
Nodes (24): Account(), ago(), AuthShell(), Avatar(), AVATAR_COLORS, blank, CloudAuth(), submit() (+16 more)

### Community 3 - "cloud.js"
Cohesion: 0.12
Nodes (29): useSigned(), addGift(), ASK_FIELDS, auth, bookCourier(), cloud, deleteAsk(), googleOn (+21 more)

### Community 4 - "MoneyGuide.jsx"
Cohesion: 0.17
Nodes (8): CASES, EXAMPLE, LEGS, openGuide(), rs(), Side(), STEPS, WHERE

### Community 5 - "Swap Matching Engine"
Cohesion: 0.12
Nodes (22): Copy rules (Be the real Santa), Free item marigold sticker / Ask for it, Wants chips, Amazon Bedrock ap-south-1, Direct swaps (mutual wants), Give away free option, Hide from the giver, Layer 3: Amplify hosting, agent chat, city filter (+14 more)

### Community 6 - "how.jsx"
Cohesion: 0.07
Nodes (51): lucide-react, react, react-dom, askOn, askSanta(), reducedMotion(), richMotion(), useLenis() (+43 more)

### Community 9 - "The Real Santa"
Cohesion: 0.05
Nodes (36): applications, appRoot, backend, frontend, baseDirectory, files, phases, commands (+28 more)

### Community 11 - "courier-bridge/handler.ts"
Cohesion: 0.08
Nodes (78): admin(), bookCourier(), bookSoon(), callback(), calledOff(), Courier, demoReport(), handler() (+70 more)

### Community 12 - "compilerOptions"
Cohesion: 0.13
Nodes (14): compilerOptions, allowImportingTsExtensions, esModuleInterop, forceConsistentCasingInFileNames, module, moduleResolution, noEmit, paths (+6 more)

### Community 13 - "@aws-amplify/backend"
Cohesion: 0.11
Nodes (21): @aws-amplify/backend, body(), subject, auth, urls, alerts, backend, courierApi (+13 more)

### Community 15 - "SendStep"
Cohesion: 0.15
Nodes (22): AddressStep(), clock(), dayLabel(), DepositStep(), Dispute(), DoorStep(), Handover(), IncomingStep() (+14 more)

### Community 16 - "courier-mock/handler.ts"
Cohesion: 0.20
Nodes (19): finished(), handler(), report(), run(), sendBack(), sleep(), CourierEvent, DOOR_S (+11 more)

### Community 17 - "ListGift"
Cohesion: 0.24
Nodes (11): List a gift form (drop zone + fields), Field(), ListGift(), lookUp(), pick(), Photo(), describeGift(), edgeFill() (+3 more)

### Community 18 - "App"
Cohesion: 0.20
Nodes (16): AccountStatus(), App(), AskLists(), firstName(), flash(), handoverTodo(), legs(), oldCard() (+8 more)

### Community 19 - "retrieve.ts"
Cohesion: 0.06
Nodes (36): checkProof(), labelsOf(), ProofCheck, proofVerdict(), rek, s3, textOf(), words() (+28 more)

### Community 20 - "gift-scout/handler.ts"
Cohesion: 0.07
Nodes (35): ~20 sample users seed data, blocked(), brt, calls, fail(), handler(), kindOfImage(), look() (+27 more)

### Community 21 - "pay.js"
Cohesion: 0.29
Nodes (11): payCheck(), payStart(), Closed, METHODS, MockCheckout(), openCheckout(), rs(), loadCheckout() (+3 more)

### Community 22 - "shipping.js"
Cohesion: 0.12
Nodes (22): at(), CHECK_MS, COURIER_STEPS, couriersFor(), delivered(), DEPOSIT_CAP, DOOR_STEPS, PICKUP_COURIERS (+14 more)

### Community 23 - "devDependencies"
Cohesion: 0.15
Nodes (13): @aws-amplify/backend-cli, @aws-sdk/client-cognito-identity-provider, @aws-sdk/client-rekognition, @aws-sdk/client-s3, constructs, tsx, devDependencies, @aws-amplify/backend-cli@^1.10.1 (+5 more)

### Community 24 - "Thumb"
Cohesion: 0.19
Nodes (15): Item cards as gift tags, AskDialog(), Browse(), Empty(), GiftCard(), HandoverHead(), ItemMeta(), MyGifts() (+7 more)

### Community 25 - "dependencies"
Cohesion: 0.17
Nodes (12): aws-amplify, gsap, @gsap/react, lenis, dependencies, aws-amplify@^6.22.3, gsap@^3.15.1, @gsap/react@^2.1.2 (+4 more)

### Community 26 - "scripts"
Cohesion: 0.33
Nodes (6): scripts, build, check, dev, preview, test

### Community 27 - "vite"
Cohesion: 0.40
Nodes (4): vite, @vitejs/plugin-react, vite@^8.4.4, @vitejs/plugin-react@^6.3.1

## Ambiguous Edges - Review These
- `Live()` → `Hero status tag (gift-tag status card)`  [AMBIGUOUS]
  DESIGN.md · relation: references
- `WebGL hero: the gift that leans toward you` → `Light tech stack (no 3D libraries)`  [AMBIGUOUS]
  DESIGN.md · relation: conceptually_related_to

## Knowledge Gaps
- **14 isolated node(s):** `Collage, hand-crafted objects (reference)`, `Graza (reference)`, `Lusion MaxMara Bearing Gifts (reference)`, `Miu Miu: The Holiday Diary (reference)`, `More Nutrition (reference)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 183 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Secondary cut-outs (controller, vr, drone, watch, gift webp)` connect `The Real Santa design spec` to `The Real Santa`?**
  _High betweenness centrality (0.121) - this node is a cross-community bridge._
- **What connects `Collage, hand-crafted objects (reference)`, `Graza (reference)`, `Lusion MaxMara Bearing Gifts (reference)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `The Real Santa design spec` be split into smaller, more focused modules?**
  _Cohesion score 0.05669199298655757 - nodes in this community are weakly interconnected._
- **Why does `The Real Santa design spec` connect `The Real Santa design spec` to `Swap Matching Engine`, `how.jsx`, `ListGift`, `Thumb`, `dependencies`?**
  _High betweenness centrality (0.088) - this node is a cross-community bridge._
- **Should `App.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.11396011396011396 - nodes in this community are weakly interconnected._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Live()` and `Hero status tag (gift-tag status card)`?**
  _Edge tagged AMBIGUOUS (relation: references) - confidence is low._
- **What is the exact relationship between `WebGL hero: the gift that leans toward you` and `Light tech stack (no 3D libraries)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._