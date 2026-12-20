# Graph Report - aws hackathon  (2026-12-20)

## Corpus Check
- 76 files · ~85,087 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 3)

## Summary
- 741 nodes · 1663 edges · 42 communities (32 shown, 10 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 34 edges (avg confidence: 0.85)
- Token cost: 90,190 input · 0 output

## Graph Freshness
- Built from commit: `6d519237`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- The Real Santa design spec
- devDependencies
- App.jsx
- cloud.js
- MoneyGuide.jsx
- match.js
- how.jsx
- Pill Buttons
- Ink Footer
- The Real Santa
- graphify
- courier-bridge/handler.ts
- compilerOptions
- @aws-amplify/backend
- amplify/package.json
- Handover
- courier-mock/handler.ts
- ListGift
- CloudAuth
- swap.test.ts
- gift-scout/handler.ts
- pay.js
- retrieve.ts
- shipping.js
- applications
- Demo video script: The Real Santa (target 2:50, hard limit 3:00)
- The Real Santa
- Winter pixel-snow website: design reference sheet
- dependencies
- The Real Santa — Winter Hacks 2026 plan
- web/package.json
- proof-check.ts
- santa-help/handler.ts
- ref_node_assert
- scripts
- Winter Hacks submission: paste-ready answers
- vite
- aws-cdk-lib
- @aws-sdk/client-ssm
- esbuild
- @types/node
- typescript

## God Nodes (most connected - your core abstractions)
1. `App()` - 51 edges
2. `The Real Santa design spec` - 27 edges
3. `journey()` - 24 edges
4. `judge()` - 22 edges
5. `parse()` - 20 edges
6. `SendStep()` - 18 edges
7. `legsOf()` - 17 edges
8. `Handover()` - 17 edges
9. `reducedMotion()` - 17 edges
10. `payBack()` - 16 edges

## Surprising Connections (you probably didn't know these)
- `Hero status tag (gift-tag status card)` --references--> `Live()`  [AMBIGUOUS]
  DESIGN.md → web/src/App.jsx
- `WebGL hero: the gift that leans toward you` --references--> `HeroScene()`  [INFERRED]
  DESIGN.md → web/src/HeroScene.jsx
- `GSAP choreography (load timeline, scroll-out, reveals)` --references--> `richMotion()`  [INFERRED]
  DESIGN.md → web/src/motion.js
- `Empty states with cut-out image` --references--> `Empty()`  [INFERRED]
  DESIGN.md → web/src/App.jsx
- `Item cards as gift tags` --references--> `MyGifts()`  [INFERRED]
  DESIGN.md → web/src/App.jsx

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Hero WebGL + GSAP motion system** — design_webgl_hero_scene, design_unwrap_reveal_shader, design_hero_satellites, design_gsap_choreography, design_lenis_setup, web_src_heroscene_heroscene, web_src_motion_richmotion [INFERRED 0.85]

## Communities (42 total, 10 thin omitted)

### Community 0 - "The Real Santa design spec"
Cohesion: 0.07
Nodes (32): Collage, hand-crafted objects (reference), Copy rules (Be the real Santa), Empty states with cut-out image, Fonts: Fraunces + Instrument Sans, Free item marigold sticker / Ask for it, Item cards as gift tags, Graza (reference), GSAP choreography (load timeline, scroll-out, reveals) (+24 more)

### Community 1 - "devDependencies"
Cohesion: 0.15
Nodes (13): @aws-amplify/backend-cli, @aws-sdk/client-cognito-identity-provider, @aws-sdk/client-rekognition, @aws-sdk/client-s3, constructs, tsx, devDependencies, @aws-amplify/backend-cli@^1.10.1 (+5 more)

### Community 2 - "App.jsx"
Cohesion: 0.09
Nodes (38): Nav with segmented tabs and count pill, View transitions go(v) with tab indicator pill, Account(), ago(), AskDialog(), AskLists(), Avatar(), AVATAR_COLORS (+30 more)

### Community 3 - "cloud.js"
Cohesion: 0.12
Nodes (33): AccountStatus(), App(), flash(), Toast(), useStored(), addGift(), ASK_FIELDS, auth (+25 more)

### Community 4 - "MoneyGuide.jsx"
Cohesion: 0.16
Nodes (9): CASES, EXAMPLE, LEGS, MoneyGuide(), openGuide(), rs(), Side(), STEPS (+1 more)

### Community 5 - "match.js"
Cohesion: 0.29
Nodes (9): Wants chips, communityActivity(), escape(), findSwaps(), hits(), RELATED, termsFor(), users (+1 more)

### Community 6 - "how.jsx"
Cohesion: 0.07
Nodes (53): lucide-react, react, react-dom, askOn, askSanta(), reducedMotion(), richMotion(), useLenis() (+45 more)

### Community 9 - "The Real Santa"
Cohesion: 0.06
Nodes (27): applications, appRoot, backend, frontend, baseDirectory, files, phases, commands (+19 more)

### Community 11 - "courier-bridge/handler.ts"
Cohesion: 0.07
Nodes (79): admin(), bookCourier(), bookSoon(), callback(), calledOff(), Courier, demoReport(), handler() (+71 more)

### Community 12 - "compilerOptions"
Cohesion: 0.13
Nodes (14): compilerOptions, allowImportingTsExtensions, esModuleInterop, forceConsistentCasingInFileNames, module, moduleResolution, noEmit, paths (+6 more)

### Community 13 - "@aws-amplify/backend"
Cohesion: 0.12
Nodes (20): @aws-amplify/backend, body(), subject, auth, alerts, backend, courierApi, fiveMin (+12 more)

### Community 15 - "Handover"
Cohesion: 0.18
Nodes (18): clock(), dayLabel(), DepositStep(), DoorStep(), Handover(), handoverTodo(), IncomingStep(), Journey() (+10 more)

### Community 16 - "courier-mock/handler.ts"
Cohesion: 0.20
Nodes (19): finished(), handler(), report(), run(), sendBack(), sleep(), CourierEvent, DOOR_S (+11 more)

### Community 17 - "ListGift"
Cohesion: 0.19
Nodes (14): List a gift form (drop zone + fields), Field(), ListGift(), lookUp(), pick(), Photo(), rupees(), Scout() (+6 more)

### Community 18 - "CloudAuth"
Cohesion: 0.38
Nodes (7): AuthShell(), CloudAuth(), submit(), GoogleMark(), SignUp(), wait(), authError()

### Community 19 - "swap.test.ts"
Cohesion: 0.18
Nodes (8): GiftWrite, asks, client, gifts, holds(), profiles, reset(), write()

### Community 20 - "gift-scout/handler.ts"
Cohesion: 0.07
Nodes (36): blocked(), brt, calls, fail(), handler(), kindOfImage(), look(), moderate() (+28 more)

### Community 21 - "pay.js"
Cohesion: 0.29
Nodes (11): payCheck(), payStart(), Closed, METHODS, MockCheckout(), openCheckout(), rs(), loadCheckout() (+3 more)

### Community 22 - "retrieve.ts"
Cohesion: 0.19
Nodes (13): df, docs, idf(), Passage, PASSAGES, QWORDS, retrieve(), stem() (+5 more)

### Community 23 - "shipping.js"
Cohesion: 0.09
Nodes (34): AddressStep(), Dispute(), Outcome(), rs(), SendStep(), UpiForm(), putProof(), CHECK_MS (+26 more)

### Community 24 - "applications"
Cohesion: 0.25
Nodes (7): applications, appRoot, customHeaders, headers, pattern, key, value

### Community 25 - "Demo video script: The Real Santa (target 2:50, hard limit 3:00)"
Cohesion: 0.14
Nodes (13): 0:00 to 0:15 · Hook, 0:15 to 0:30 · The idea, 0:30 to 0:50 · List with AI, 0:50 to 1:10 · Ask and offer, 1:10 to 1:30 · Deposits and pickup, 1:30 to 1:50 · Courier and the AI check, 1:50 to 2:05 · Done, 2:05 to 2:40 · Under the hood (AWS on screen, required) (+5 more)

### Community 26 - "The Real Santa"
Cohesion: 0.10
Nodes (20): Accounts, Between real users, Credits, Feel, Gifts, Guide pages, Handover: shipped, locked and checked at the door, Honest notes (+12 more)

### Community 27 - "Winter pixel-snow website: design reference sheet"
Cohesion: 0.15
Nodes (12): Color palette, Components, Copy-paste prompt, Design direction, Do and don’t, How to use this sheet, Layout and responsive rules, Page sections (+4 more)

### Community 28 - "dependencies"
Cohesion: 0.17
Nodes (12): aws-amplify, gsap, @gsap/react, lenis, dependencies, aws-amplify@^6.22.3, gsap@^3.15.1, @gsap/react@^2.1.2 (+4 more)

### Community 29 - "The Real Santa — Winter Hacks 2026 plan"
Cohesion: 0.18
Nodes (10): Features by layer (finish each layer before starting the next), Layer 1: must have (~6–8 h) — enough to submit, Layer 2: what makes it stand out (~4–5 h), Layer 3: only if ahead of schedule (~2–3 h), Out of scope (mention as "what's next" in the video), Schedule, Stack, The idea (+2 more)

### Community 30 - "web/package.json"
Cohesion: 0.20
Nodes (9): @aws-sdk/client-bedrock-runtime, @aws-sdk/client-sesv2, @aws-sdk/client-textract, @aws-sdk/client-bedrock-runtime@^3.1194.0, @aws-sdk/client-sesv2@^3.1194.0, @aws-sdk/client-textract@^3.1194.0, name, private (+1 more)

### Community 31 - "proof-check.ts"
Cohesion: 0.29
Nodes (8): checkProof(), labelsOf(), ProofCheck, proofVerdict(), rek, s3, textOf(), words()

### Community 32 - "santa-help/handler.ts"
Cohesion: 0.32
Nodes (6): Answer, blocked(), brt, calls, handler(), throttle()

### Community 34 - "scripts"
Cohesion: 0.33
Nodes (6): scripts, build, check, dev, preview, test

### Community 35 - "Winter Hacks submission: paste-ready answers"
Cohesion: 0.40
Nodes (4): Ready now, Still to do (you), Video plan (about 2:45), Winter Hacks submission: paste-ready answers

### Community 36 - "vite"
Cohesion: 0.40
Nodes (4): vite, @vitejs/plugin-react, vite@^8.4.4, @vitejs/plugin-react@^6.3.1

## Ambiguous Edges - Review These
- `Live()` → `Hero status tag (gift-tag status card)`  [AMBIGUOUS]
  DESIGN.md · relation: references

## Knowledge Gaps
- **15 isolated node(s):** `Collage, hand-crafted objects (reference)`, `Graza (reference)`, `Lusion MaxMara Bearing Gifts (reference)`, `Miu Miu: The Holiday Diary (reference)`, `More Nutrition (reference)` (+10 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 236 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **10 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Secondary cut-outs (controller, vr, drone, watch, gift webp)` connect `The Real Santa design spec` to `The Real Santa`?**
  _High betweenness centrality (0.131) - this node is a cross-community bridge._
- **What connects `Collage, hand-crafted objects (reference)`, `Graza (reference)`, `Lusion MaxMara Bearing Gifts (reference)` to the rest of the system?**
  _15 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `The Real Santa design spec` be split into smaller, more focused modules?**
  _Cohesion score 0.06882591093117409 - nodes in this community are weakly interconnected._
- **Why does `web/index.html entry document` connect `The Real Santa design spec` to `how.jsx`?**
  _High betweenness centrality (0.088) - this node is a cross-community bridge._
- **Should `App.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.09358974358974359 - nodes in this community are weakly interconnected._
- **Why does `react` connect `how.jsx` to `The Real Santa design spec`, `App.jsx`, `MoneyGuide.jsx`, `pay.js`, `dependencies`, `web/package.json`?**
  _High betweenness centrality (0.065) - this node is a cross-community bridge._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Live()` and `Hero status tag (gift-tag status card)`?**
  _Edge tagged AMBIGUOUS (relation: references) - confidence is low._