# Graph Report - aws hackathon  (2026-12-20)

## Corpus Check
- 73 files · ~81,571 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 3)

## Summary
- 719 nodes · 1686 edges · 24 communities (20 shown, 4 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 62 edges (avg confidence: 0.84)
- Token cost: 90,190 input · 0 output

## Graph Freshness
- Built from commit: `52ac57e5`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- The Real Santa design spec
- web/package.json
- App
- cloud.js
- MoneyGuide.jsx
- The Real Santa - Winter Hacks 2026 plan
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
- App.jsx
- retrieve.ts
- gift-scout/handler.ts
- pay.js
- Thumb
- applications

## God Nodes (most connected - your core abstractions)
1. `App()` - 50 edges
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
- `Photo to listing via Bedrock vision` --references--> `ListGift()`  [INFERRED]
  PLAN.md → web/src/App.jsx
- `Photo to listing via Bedrock vision` --references--> `shrink()`  [INFERRED]
  PLAN.md → web/src/image.js
- `Empty states with cut-out image` --references--> `Empty()`  [INFERRED]
  DESIGN.md → web/src/App.jsx
- `Nav with segmented tabs and count pill` --references--> `Tabs()`  [INFERRED]
  DESIGN.md → web/src/App.jsx

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Pixel-snow signature effects (later removed)** — winter_pixel_snow_website_design_reference_sheet_pixel_snowfall, winter_pixel_snow_website_design_reference_sheet_pixel_snow_caps, winter_pixel_snow_website_design_reference_sheet_8bit_snowflake_icons, winter_pixel_snow_website_design_reference_sheet_frosted_glass, winter_pixel_snow_website_design_reference_sheet_monospace_pill_chips [EXTRACTED 1.00]
- **Hero WebGL + GSAP motion system** — design_webgl_hero_scene, design_unwrap_reveal_shader, design_hero_satellites, design_gsap_choreography, design_lenis_setup, web_src_heroscene_heroscene, web_src_motion_richmotion [INFERRED 0.85]

## Communities (24 total, 4 thin omitted)

### Community 0 - "The Real Santa design spec"
Cohesion: 0.06
Nodes (46): Collage, hand-crafted objects (reference), Empty states with cut-out image, Fonts: Fraunces + Instrument Sans, Graza (reference), GSAP choreography (load timeline, scroll-out, reveals), hero.png gift-stack cut-out, Hero layout (12-col grid, marigold disc, hero.png overlap), Hero satellite planes with parallax (+38 more)

### Community 1 - "web/package.json"
Cohesion: 0.05
Nodes (53): aws-amplify, @aws-amplify/backend-cli, aws-cdk-lib, @aws-sdk/client-bedrock-runtime, @aws-sdk/client-cognito-identity-provider, @aws-sdk/client-rekognition, @aws-sdk/client-s3, @aws-sdk/client-sesv2 (+45 more)

### Community 2 - "App"
Cohesion: 0.18
Nodes (17): Nav with segmented tabs and count pill, View transitions go(v) with tab indicator pill, AccountStatus(), App(), AskLists(), firstName(), flash(), handoverTodo() (+9 more)

### Community 3 - "cloud.js"
Cohesion: 0.11
Nodes (30): useSigned(), addGift(), ASK_FIELDS, auth, bookCourier(), cloud, deleteAsk(), demoReport() (+22 more)

### Community 4 - "MoneyGuide.jsx"
Cohesion: 0.16
Nodes (9): CASES, EXAMPLE, LEGS, MoneyGuide(), openGuide(), rs(), Side(), STEPS (+1 more)

### Community 5 - "The Real Santa - Winter Hacks 2026 plan"
Cohesion: 0.11
Nodes (23): Copy rules (Be the real Santa), Free item marigold sticker / Ask for it, Wants chips, Amazon Bedrock ap-south-1, Direct swaps (mutual wants), Give away free option, Hide from the giver, Layer 3: Amplify hosting, agent chat, city filter (+15 more)

### Community 6 - "how.jsx"
Cohesion: 0.06
Nodes (55): lucide-react, react, react-dom, lucide-react@^1.93.0, react-dom@^19.3.1, askOn, askSanta(), reducedMotion() (+47 more)

### Community 9 - "The Real Santa"
Cohesion: 0.05
Nodes (36): applications, appRoot, backend, frontend, baseDirectory, files, phases, commands (+28 more)

### Community 11 - "courier-bridge/handler.ts"
Cohesion: 0.05
Nodes (103): admin(), bookCourier(), bookSoon(), callback(), calledOff(), Courier, demoReport(), handler() (+95 more)

### Community 12 - "compilerOptions"
Cohesion: 0.13
Nodes (14): compilerOptions, allowImportingTsExtensions, esModuleInterop, forceConsistentCasingInFileNames, module, moduleResolution, noEmit, paths (+6 more)

### Community 13 - "@aws-amplify/backend"
Cohesion: 0.13
Nodes (19): @aws-amplify/backend, body(), subject, auth, alerts, backend, courierApi, fiveMin (+11 more)

### Community 15 - "SendStep"
Cohesion: 0.19
Nodes (21): AddressStep(), clock(), dayLabel(), DepositStep(), Dispute(), DoorStep(), Handover(), IncomingStep() (+13 more)

### Community 16 - "courier-mock/handler.ts"
Cohesion: 0.20
Nodes (19): finished(), handler(), report(), run(), sendBack(), sleep(), CourierEvent, DOOR_S (+11 more)

### Community 17 - "ListGift"
Cohesion: 0.24
Nodes (11): List a gift form (drop zone + fields), Field(), ListGift(), lookUp(), pick(), Photo(), describeGift(), edgeFill() (+3 more)

### Community 18 - "App.jsx"
Cohesion: 0.12
Nodes (26): Account(), ago(), AuthShell(), Avatar(), AVATAR_COLORS, blank, CloudAuth(), submit() (+18 more)

### Community 19 - "retrieve.ts"
Cohesion: 0.05
Nodes (37): checkProof(), labelsOf(), ProofCheck, proofVerdict(), rek, s3, textOf(), words() (+29 more)

### Community 20 - "gift-scout/handler.ts"
Cohesion: 0.07
Nodes (37): ~20 sample users seed data, blocked(), brt, calls, fail(), handler(), kindOfImage(), look() (+29 more)

### Community 21 - "pay.js"
Cohesion: 0.29
Nodes (11): payCheck(), payStart(), Closed, METHODS, MockCheckout(), openCheckout(), rs(), loadCheckout() (+3 more)

### Community 22 - "Thumb"
Cohesion: 0.19
Nodes (15): Item cards as gift tags, AskDialog(), Browse(), Empty(), GiftCard(), HandoverHead(), ItemMeta(), MyGifts() (+7 more)

### Community 24 - "applications"
Cohesion: 0.25
Nodes (7): applications, appRoot, customHeaders, headers, pattern, key, value

## Ambiguous Edges - Review These
- `Live()` → `Hero status tag (gift-tag status card)`  [AMBIGUOUS]
  DESIGN.md · relation: references
- `Light tech stack (no 3D libraries)` → `WebGL hero: the gift that leans toward you`  [AMBIGUOUS]
  DESIGN.md · relation: conceptually_related_to

## Knowledge Gaps
- **14 isolated node(s):** `12-col layout and responsive rules`, `Eight page sections`, `Collage, hand-crafted objects (reference)`, `Graza (reference)`, `Miu Miu: The Holiday Diary (reference)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 187 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Secondary cut-outs (controller, vr, drone, watch, gift webp)` connect `The Real Santa design spec` to `The Real Santa`?**
  _High betweenness centrality (0.117) - this node is a cross-community bridge._
- **What connects `12-col layout and responsive rules`, `Eight page sections`, `Collage, hand-crafted objects (reference)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `The Real Santa design spec` be split into smaller, more focused modules?**
  _Cohesion score 0.061952861952861954 - nodes in this community are weakly interconnected._
- **Why does `The Real Santa design spec` connect `The Real Santa design spec` to `web/package.json`, `App`, `The Real Santa - Winter Hacks 2026 plan`, `how.jsx`, `ListGift`, `Thumb`?**
  _High betweenness centrality (0.085) - this node is a cross-community bridge._
- **Should `web/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.050505050505050504 - nodes in this community are weakly interconnected._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Live()` and `Hero status tag (gift-tag status card)`?**
  _Edge tagged AMBIGUOUS (relation: references) - confidence is low._
- **What is the exact relationship between `Light tech stack (no 3D libraries)` and `WebGL hero: the gift that leans toward you`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._