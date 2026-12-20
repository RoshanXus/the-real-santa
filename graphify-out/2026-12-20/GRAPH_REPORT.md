# Graph Report - aws hackathon  (2026-12-20)

## Corpus Check
- 65 files · ~71,754 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 3)

## Summary
- 638 nodes · 1502 edges · 21 communities (17 shown, 4 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 58 edges (avg confidence: 0.84)
- Token cost: 90,190 input · 0 output

## Graph Freshness
- Built from commit: `f7757902`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Visual Design and Motion Spec
- web/package.json
- App.jsx
- App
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
- shipping.js
- retrieve.ts
- gift-scout/handler.ts

## God Nodes (most connected - your core abstractions)
1. `App()` - 51 edges
2. `The Real Santa design spec` - 28 edges
3. `journey()` - 21 edges
4. `The Real Santa - Winter Hacks 2026 plan` - 20 edges
5. `parse()` - 19 edges
6. `judge()` - 19 edges
7. `Winter pixel-snow website design reference sheet` - 19 edges
8. `SendStep()` - 18 edges
9. `Handover()` - 17 edges
10. `reducedMotion()` - 17 edges

## Surprising Connections (you probably didn't know these)
- `Hero status tag (gift-tag status card)` --references--> `Live()`  [AMBIGUOUS]
  DESIGN.md → web/src/App.jsx
- `Nav with segmented tabs and count pill` --references--> `Tabs()`  [INFERRED]
  DESIGN.md → web/src/App.jsx
- `Photo to listing via Bedrock vision` --references--> `ListGift()`  [INFERRED]
  PLAN.md → web/src/App.jsx
- `Item cards as gift tags` --references--> `MyGifts()`  [INFERRED]
  DESIGN.md → web/src/App.jsx
- `Empty states with cut-out image` --references--> `Empty()`  [INFERRED]
  DESIGN.md → web/src/App.jsx

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Pixel-snow signature effects (later removed)** — winter_pixel_snow_website_design_reference_sheet_pixel_snowfall, winter_pixel_snow_website_design_reference_sheet_pixel_snow_caps, winter_pixel_snow_website_design_reference_sheet_8bit_snowflake_icons, winter_pixel_snow_website_design_reference_sheet_frosted_glass, winter_pixel_snow_website_design_reference_sheet_monospace_pill_chips [EXTRACTED 1.00]
- **Hero WebGL + GSAP motion system** — design_webgl_hero_scene, design_unwrap_reveal_shader, design_hero_satellites, design_gsap_choreography, design_lenis_setup, web_src_heroscene_heroscene, web_src_motion_richmotion [INFERRED 0.85]

## Communities (21 total, 4 thin omitted)

### Community 0 - "Visual Design and Motion Spec"
Cohesion: 0.06
Nodes (46): Collage, hand-crafted objects (reference), Empty states with cut-out image, Fonts: Fraunces + Instrument Sans, Graza (reference), GSAP choreography (load timeline, scroll-out, reveals), hero.png gift-stack cut-out, Hero layout (12-col grid, marigold disc, hero.png overlap), Hero satellite planes with parallax (+38 more)

### Community 1 - "web/package.json"
Cohesion: 0.07
Nodes (36): @aws-amplify/backend-cli, aws-cdk-lib, @aws-sdk/client-bedrock-runtime, @aws-sdk/client-rekognition, @aws-sdk/client-ssm, @aws-sdk/client-textract, constructs, esbuild (+28 more)

### Community 2 - "App.jsx"
Cohesion: 0.11
Nodes (31): Account(), ago(), AskDialog(), AskLists(), Avatar(), AVATAR_COLORS, blank, Browse() (+23 more)

### Community 3 - "App"
Cohesion: 0.07
Nodes (54): Nav with segmented tabs and count pill, View transitions go(v) with tab indicator pill, AccountStatus(), App(), AuthShell(), CloudAuth(), submit(), flash() (+46 more)

### Community 4 - "MoneyGuide.jsx"
Cohesion: 0.16
Nodes (9): CASES, EXAMPLE, LEGS, MoneyGuide(), openGuide(), rs(), Side(), STEPS (+1 more)

### Community 5 - "Swap Matching Engine"
Cohesion: 0.10
Nodes (24): Copy rules (Be the real Santa), Free item marigold sticker / Ask for it, Item cards as gift tags, Wants chips, Amazon Bedrock ap-south-1, Direct swaps (mutual wants), Give away free option, Hide from the giver (+16 more)

### Community 6 - "how.jsx"
Cohesion: 0.06
Nodes (63): aws-amplify, gsap, @gsap/react, lenis, lucide-react, react, react-dom, dependencies (+55 more)

### Community 9 - "The Real Santa"
Cohesion: 0.05
Nodes (33): applications, appRoot, backend, frontend, baseDirectory, files, phases, commands (+25 more)

### Community 11 - "courier-bridge/handler.ts"
Cohesion: 0.11
Nodes (57): admin(), bookCourier(), bookSoon(), callback(), calledOff(), Courier, demoReport(), handler() (+49 more)

### Community 12 - "compilerOptions"
Cohesion: 0.13
Nodes (14): compilerOptions, allowImportingTsExtensions, esModuleInterop, forceConsistentCasingInFileNames, module, moduleResolution, noEmit, paths (+6 more)

### Community 13 - "@aws-amplify/backend"
Cohesion: 0.14
Nodes (18): @aws-amplify/backend, body(), subject, auth, urls, backend, courierApi, secret (+10 more)

### Community 15 - "SendStep"
Cohesion: 0.15
Nodes (23): AddressStep(), clock(), dayLabel(), DepositStep(), DoorStep(), Handover(), HandoverHead(), handoverTodo() (+15 more)

### Community 16 - "courier-mock/handler.ts"
Cohesion: 0.20
Nodes (19): finished(), handler(), report(), run(), sendBack(), sleep(), CourierEvent, DOOR_S (+11 more)

### Community 17 - "ListGift"
Cohesion: 0.19
Nodes (14): List a gift form (drop zone + fields), Field(), ListGift(), lookUp(), pick(), Photo(), rupees(), Scout() (+6 more)

### Community 18 - "shipping.js"
Cohesion: 0.11
Nodes (26): SendStep(), putProof(), CHECK_MS, COURIER_STEPS, couriersFor(), delivered(), DEPOSIT_CAP, DOOR_STEPS (+18 more)

### Community 19 - "retrieve.ts"
Cohesion: 0.11
Nodes (20): Answer, blocked(), brt, calls, handler(), throttle(), df, docs (+12 more)

### Community 20 - "gift-scout/handler.ts"
Cohesion: 0.07
Nodes (35): ~20 sample users seed data, blocked(), brt, calls, fail(), handler(), kindOfImage(), look() (+27 more)

## Ambiguous Edges - Review These
- `Live()` → `Hero status tag (gift-tag status card)`  [AMBIGUOUS]
  DESIGN.md · relation: references
- `WebGL hero: the gift that leans toward you` → `Light tech stack (no 3D libraries)`  [AMBIGUOUS]
  DESIGN.md · relation: conceptually_related_to

## Knowledge Gaps
- **14 isolated node(s):** `Collage, hand-crafted objects (reference)`, `Graza (reference)`, `Lusion MaxMara Bearing Gifts (reference)`, `Miu Miu: The Holiday Diary (reference)`, `More Nutrition (reference)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 161 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Secondary cut-outs (controller, vr, drone, watch, gift webp)` connect `Visual Design and Motion Spec` to `The Real Santa`?**
  _High betweenness centrality (0.124) - this node is a cross-community bridge._
- **What connects `Collage, hand-crafted objects (reference)`, `Graza (reference)`, `Lusion MaxMara Bearing Gifts (reference)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Visual Design and Motion Spec` be split into smaller, more focused modules?**
  _Cohesion score 0.061952861952861954 - nodes in this community are weakly interconnected._
- **Why does `The Real Santa design spec` connect `Visual Design and Motion Spec` to `ListGift`, `App`, `Swap Matching Engine`, `how.jsx`?**
  _High betweenness centrality (0.095) - this node is a cross-community bridge._
- **Should `web/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07254623044096728 - nodes in this community are weakly interconnected._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Live()` and `Hero status tag (gift-tag status card)`?**
  _Edge tagged AMBIGUOUS (relation: references) - confidence is low._
- **What is the exact relationship between `WebGL hero: the gift that leans toward you` and `Light tech stack (no 3D libraries)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._