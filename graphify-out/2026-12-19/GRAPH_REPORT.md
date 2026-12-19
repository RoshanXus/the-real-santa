# Graph Report - aws hackathon  (2026-12-19)

## Corpus Check
- 38 files · ~46,200 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 3)

## Summary
- 427 nodes · 957 edges · 20 communities (15 shown, 5 thin omitted)
- Extraction: 94% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 51 edges (avg confidence: 0.84)
- Token cost: 90,190 input · 0 output

## Graph Freshness
- Built from commit: `e3430014`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Visual Design and Motion Spec
- web/package.json
- App.jsx
- App
- motion.js
- Swap Matching Engine
- react
- Pill Buttons
- Ink Footer
- The Real Santa
- graphify
- courier-bridge/handler.ts
- compilerOptions
- @aws-amplify/backend
- amplify/package.json
- shipping.js
- courier-mock/handler.ts
- vite
- scripts
- Santa.jsx

## God Nodes (most connected - your core abstractions)
1. `App()` - 49 edges
2. `The Real Santa design spec` - 28 edges
3. `The Real Santa - Winter Hacks 2026 plan` - 20 edges
4. `Winter pixel-snow website design reference sheet` - 19 edges
5. `Handover()` - 17 edges
6. `judge()` - 15 edges
7. `journey()` - 15 edges
8. `SendStep()` - 14 edges
9. `bookCourier()` - 13 edges
10. `handler()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `Hero status tag (gift-tag status card)` --references--> `Live()`  [AMBIGUOUS]
  DESIGN.md → web/src/App.jsx
- `Nav with segmented tabs and count pill` --references--> `Tabs()`  [INFERRED]
  DESIGN.md → web/src/App.jsx
- `Item cards as gift tags` --references--> `MyGifts()`  [INFERRED]
  DESIGN.md → web/src/App.jsx
- `Item cards as gift tags` --references--> `Thumb()`  [INFERRED]
  DESIGN.md → web/src/App.jsx
- `WebGL hero: the gift that leans toward you` --references--> `HeroScene()`  [INFERRED]
  DESIGN.md → web/src/HeroScene.jsx

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Pixel-snow signature effects (later removed)** — winter_pixel_snow_website_design_reference_sheet_pixel_snowfall, winter_pixel_snow_website_design_reference_sheet_pixel_snow_caps, winter_pixel_snow_website_design_reference_sheet_8bit_snowflake_icons, winter_pixel_snow_website_design_reference_sheet_frosted_glass, winter_pixel_snow_website_design_reference_sheet_monospace_pill_chips [EXTRACTED 1.00]
- **Hero WebGL + GSAP motion system** — design_webgl_hero_scene, design_unwrap_reveal_shader, design_hero_satellites, design_gsap_choreography, design_lenis_setup, web_src_heroscene_heroscene, web_src_motion_richmotion [INFERRED 0.85]

## Communities (20 total, 5 thin omitted)

### Community 0 - "Visual Design and Motion Spec"
Cohesion: 0.06
Nodes (44): Collage, hand-crafted objects (reference), Fonts: Fraunces + Instrument Sans, Graza (reference), GSAP choreography (load timeline, scroll-out, reveals), hero.png gift-stack cut-out, Hero layout (12-col grid, marigold disc, hero.png overlap), Hero satellite planes with parallax, Hero status tag (gift-tag status card) (+36 more)

### Community 1 - "web/package.json"
Cohesion: 0.14
Nodes (19): @aws-amplify/backend-cli, aws-cdk-lib, constructs, esbuild, tsx, @types/node, typescript, devDependencies (+11 more)

### Community 2 - "App.jsx"
Cohesion: 0.06
Nodes (68): Empty states with cut-out image, ~20 sample users seed data, AccountStatus(), AddressStep(), ago(), AskDialog(), AskLists(), AVATAR_COLORS (+60 more)

### Community 3 - "App"
Cohesion: 0.09
Nodes (45): Nav with segmented tabs and count pill, View transitions go(v) with tab indicator pill, Account(), App(), AuthShell(), Avatar(), CloudAuth(), submit() (+37 more)

### Community 4 - "motion.js"
Cohesion: 0.15
Nodes (14): aws-amplify, gsap, @gsap/react, lenis, lucide-react, three, dependencies, aws-amplify@^6.22.3 (+6 more)

### Community 5 - "Swap Matching Engine"
Cohesion: 0.09
Nodes (29): Copy rules (Be the real Santa), Free item marigold sticker / Ask for it, Item cards as gift tags, List a gift form (drop zone + fields), Wants chips, Amazon Bedrock ap-south-1, Direct swaps (mutual wants), Give away free option (+21 more)

### Community 6 - "react"
Cohesion: 0.22
Nodes (7): react, react-dom, react@^19.3.1, react-dom@^19.3.1, makeFlakes(), PAPERS, Snow()

### Community 9 - "The Real Santa"
Cohesion: 0.08
Nodes (17): Accounts, Between real users *(new)*, Credits, Feel, Gifts, Handover: shipped, locked and checked at the door *(new)*, Honest notes, How AWS is used (+9 more)

### Community 11 - "courier-bridge/handler.ts"
Cohesion: 0.11
Nodes (40): schema, Schema, admin(), bookCourier(), bookSoon(), callback(), Courier, demoReport() (+32 more)

### Community 12 - "compilerOptions"
Cohesion: 0.15
Nodes (12): compilerOptions, esModuleInterop, forceConsistentCasingInFileNames, module, moduleResolution, paths, resolveJsonModule, skipLibCheck (+4 more)

### Community 13 - "@aws-amplify/backend"
Cohesion: 0.25
Nodes (9): @aws-amplify/backend, auth, urls, backend, secret, data, courierBridge, courierMock (+1 more)

### Community 15 - "shipping.js"
Cohesion: 0.13
Nodes (22): at(), COURIER_STEPS, delivered(), DEPOSIT_CAP, depositFor(), DOOR_STEPS, journey(), parseShip() (+14 more)

### Community 16 - "courier-mock/handler.ts"
Cohesion: 0.21
Nodes (17): finished(), handler(), report(), run(), sleep(), CourierEvent, DOOR_S, loadSecret() (+9 more)

### Community 17 - "vite"
Cohesion: 0.40
Nodes (4): vite, @vitejs/plugin-react, vite@^8.4.4, @vitejs/plugin-react@^6.3.1

### Community 18 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, preview, test

## Ambiguous Edges - Review These
- `Live()` → `Hero status tag (gift-tag status card)`  [AMBIGUOUS]
  DESIGN.md · relation: references
- `WebGL hero: the gift that leans toward you` → `Light tech stack (no 3D libraries)`  [AMBIGUOUS]
  DESIGN.md · relation: conceptually_related_to

## Knowledge Gaps
- **14 isolated node(s):** `Collage, hand-crafted objects (reference)`, `Graza (reference)`, `Lusion MaxMara Bearing Gifts (reference)`, `Miu Miu: The Holiday Diary (reference)`, `More Nutrition (reference)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 96 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `The Real Santa design spec` connect `Visual Design and Motion Spec` to `App`, `motion.js`, `Swap Matching Engine`?**
  _High betweenness centrality (0.135) - this node is a cross-community bridge._
- **What connects `Collage, hand-crafted objects (reference)`, `Graza (reference)`, `Lusion MaxMara Bearing Gifts (reference)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Visual Design and Motion Spec` be split into smaller, more focused modules?**
  _Cohesion score 0.06458635703918723 - nodes in this community are weakly interconnected._
- **Why does `Secondary cut-outs (controller, vr, drone, watch, gift webp)` connect `Visual Design and Motion Spec` to `The Real Santa`, `App.jsx`?**
  _High betweenness centrality (0.113) - this node is a cross-community bridge._
- **Should `web/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.1368421052631579 - nodes in this community are weakly interconnected._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Live()` and `Hero status tag (gift-tag status card)`?**
  _Edge tagged AMBIGUOUS (relation: references) - confidence is low._
- **What is the exact relationship between `WebGL hero: the gift that leans toward you` and `Light tech stack (no 3D libraries)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._