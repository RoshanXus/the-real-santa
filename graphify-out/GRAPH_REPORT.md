# Graph Report - aws hackathon  (2026-12-20)

## Corpus Check
- 72 files · ~81,367 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 3)

## Summary
- 717 nodes · 1678 edges · 41 communities (30 shown, 11 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 62 edges (avg confidence: 0.84)
- Token cost: 90,190 input · 0 output

## Graph Freshness
- Built from commit: `7aed8f7f`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Winter pixel-snow website design reference sheet
- devDependencies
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
- App
- retrieve.ts
- gift-scout/handler.ts
- pay.js
- The Real Santa design spec
- dependencies
- applications
- swap.test.ts
- match.js
- web/package.json
- proof-check.ts
- hero.png gift-stack cut-out
- WebGL hero: the gift that leans toward you
- santa-help/handler.ts
- ref_node_assert
- scripts
- vite
- aws-cdk-lib
- @aws-sdk/client-sesv2
- constructs
- esbuild
- tsx
- @types/node

## God Nodes (most connected - your core abstractions)
1. `App()` - 50 edges
2. `The Real Santa design spec` - 28 edges
3. `journey()` - 23 edges
4. `judge()` - 22 edges
5. `parse()` - 20 edges
6. `The Real Santa - Winter Hacks 2026 plan` - 20 edges
7. `Winter pixel-snow website design reference sheet` - 19 edges
8. `SendStep()` - 18 edges
9. `Handover()` - 17 edges
10. `legsOf()` - 17 edges

## Surprising Connections (you probably didn't know these)
- `Hero status tag (gift-tag status card)` --references--> `Live()`  [AMBIGUOUS]
  DESIGN.md → web/src/App.jsx
- `hero.png gift-stack cut-out` --references--> `HeroScene`  [INFERRED]
  DESIGN.md → web/src/App.jsx
- `Nav with segmented tabs and count pill` --references--> `Tabs()`  [INFERRED]
  DESIGN.md → web/src/App.jsx
- `Photo to listing via Bedrock vision` --references--> `ListGift()`  [INFERRED]
  PLAN.md → web/src/App.jsx
- `Empty states with cut-out image` --references--> `Empty()`  [INFERRED]
  DESIGN.md → web/src/App.jsx

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Pixel-snow signature effects (later removed)** — winter_pixel_snow_website_design_reference_sheet_pixel_snowfall, winter_pixel_snow_website_design_reference_sheet_pixel_snow_caps, winter_pixel_snow_website_design_reference_sheet_8bit_snowflake_icons, winter_pixel_snow_website_design_reference_sheet_frosted_glass, winter_pixel_snow_website_design_reference_sheet_monospace_pill_chips [EXTRACTED 1.00]
- **Hero WebGL + GSAP motion system** — design_webgl_hero_scene, design_unwrap_reveal_shader, design_hero_satellites, design_gsap_choreography, design_lenis_setup, web_src_heroscene_heroscene, web_src_motion_richmotion [INFERRED 0.85]

## Communities (41 total, 11 thin omitted)

### Community 0 - "Winter pixel-snow website design reference sheet"
Cohesion: 0.20
Nodes (17): Paper/kraft/pine/sindoor/marigold palette, WeMakeDevs x AWS Builder Center Winter Hacks 2026, 8-bit snowflake icons, Frosted glass, Ice-blue and navy palette, 12-col layout and responsive rules, Monospace pill chips, Eight page sections (+9 more)

### Community 1 - "devDependencies"
Cohesion: 0.17
Nodes (12): @aws-sdk/client-bedrock-runtime, @aws-sdk/client-cognito-identity-provider, @aws-sdk/client-s3, @aws-sdk/client-ssm, typescript, devDependencies, @aws-amplify/backend@^1.25.1, @aws-sdk/client-bedrock-runtime@^3.1194.0 (+4 more)

### Community 2 - "App"
Cohesion: 0.12
Nodes (27): Nav with segmented tabs and count pill, View transitions go(v) with tab indicator pill, Account(), AccountStatus(), App(), AuthShell(), Avatar(), CloudAuth() (+19 more)

### Community 3 - "cloud.js"
Cohesion: 0.12
Nodes (28): useSigned(), addGift(), ASK_FIELDS, auth, cloud, deleteAsk(), googleOn, json() (+20 more)

### Community 4 - "MoneyGuide.jsx"
Cohesion: 0.17
Nodes (8): CASES, EXAMPLE, LEGS, openGuide(), rs(), Side(), STEPS, WHERE

### Community 5 - "The Real Santa - Winter Hacks 2026 plan"
Cohesion: 0.19
Nodes (12): Copy rules (Be the real Santa), Free item marigold sticker / Ask for it, Amazon Bedrock ap-south-1, Direct swaps (mutual wants), Give away free option, Hide from the giver, Layer 3: Amplify hosting, agent chat, city filter, Photo to listing via Bedrock vision (+4 more)

### Community 6 - "how.jsx"
Cohesion: 0.06
Nodes (51): lucide-react, react, react-dom, askOn, askSanta(), useLenis(), Box(), Coin() (+43 more)

### Community 9 - "The Real Santa"
Cohesion: 0.05
Nodes (36): applications, appRoot, backend, frontend, baseDirectory, files, phases, commands (+28 more)

### Community 11 - "courier-bridge/handler.ts"
Cohesion: 0.05
Nodes (105): admin(), bookCourier(), bookSoon(), callback(), calledOff(), Courier, demoReport(), handler() (+97 more)

### Community 12 - "compilerOptions"
Cohesion: 0.13
Nodes (14): compilerOptions, allowImportingTsExtensions, esModuleInterop, forceConsistentCasingInFileNames, module, moduleResolution, noEmit, paths (+6 more)

### Community 13 - "@aws-amplify/backend"
Cohesion: 0.13
Nodes (19): @aws-amplify/backend, body(), subject, auth, alerts, backend, courierApi, fiveMin (+11 more)

### Community 15 - "SendStep"
Cohesion: 0.17
Nodes (23): AddressStep(), clock(), dayLabel(), DepositStep(), Dispute(), DoorStep(), Handover(), handoverTodo() (+15 more)

### Community 16 - "courier-mock/handler.ts"
Cohesion: 0.20
Nodes (19): finished(), handler(), report(), run(), sendBack(), sleep(), CourierEvent, DOOR_S (+11 more)

### Community 17 - "ListGift"
Cohesion: 0.24
Nodes (11): List a gift form (drop zone + fields), Field(), ListGift(), lookUp(), pick(), Photo(), describeGift(), edgeFill() (+3 more)

### Community 18 - "App"
Cohesion: 0.11
Nodes (34): Item cards as gift tags, ago(), AskDialog(), AskLists(), AVATAR_COLORS, blank, Browse(), COURIERS (+26 more)

### Community 19 - "retrieve.ts"
Cohesion: 0.19
Nodes (13): df, docs, idf(), Passage, PASSAGES, QWORDS, retrieve(), stem() (+5 more)

### Community 20 - "gift-scout/handler.ts"
Cohesion: 0.07
Nodes (37): ~20 sample users seed data, blocked(), brt, calls, fail(), handler(), kindOfImage(), look() (+29 more)

### Community 21 - "pay.js"
Cohesion: 0.29
Nodes (11): payCheck(), payStart(), Closed, METHODS, MockCheckout(), openCheckout(), rs(), loadCheckout() (+3 more)

### Community 22 - "The Real Santa design spec"
Cohesion: 0.14
Nodes (14): Collage, hand-crafted objects (reference), Graza (reference), GSAP choreography (load timeline, scroll-out, reveals), Lenis smooth scroll setup, Miu Miu: The Holiday Diary (reference), More Nutrition (reference), Responsive rules (desktop/tablet/mobile), Swap cards (2-way / 3-way flow) (+6 more)

### Community 23 - "dependencies"
Cohesion: 0.17
Nodes (12): aws-amplify, gsap, @gsap/react, lenis, dependencies, aws-amplify@^6.22.3, gsap@^3.15.1, @gsap/react@^2.1.2 (+4 more)

### Community 24 - "applications"
Cohesion: 0.25
Nodes (7): applications, appRoot, customHeaders, headers, pattern, key, value

### Community 25 - "swap.test.ts"
Cohesion: 0.18
Nodes (8): GiftWrite, asks, client, gifts, holds(), profiles, reset(), write()

### Community 26 - "match.js"
Cohesion: 0.27
Nodes (8): Wants chips, What I want free-text wishes, escape(), hits(), RELATED, termsFor(), users, wants()

### Community 27 - "web/package.json"
Cohesion: 0.20
Nodes (9): @aws-amplify/backend-cli, @aws-sdk/client-rekognition, @aws-sdk/client-textract, @aws-amplify/backend-cli@^1.10.1, @aws-sdk/client-rekognition@^3.1194.0, @aws-sdk/client-textract@^3.1194.0, name, private (+1 more)

### Community 28 - "proof-check.ts"
Cohesion: 0.29
Nodes (8): checkProof(), labelsOf(), ProofCheck, proofVerdict(), rek, s3, textOf(), words()

### Community 29 - "hero.png gift-stack cut-out"
Cohesion: 0.22
Nodes (9): Empty states with cut-out image, Fonts: Fraunces + Instrument Sans, hero.png gift-stack cut-out, Hero layout (12-col grid, marigold disc, hero.png overlap), Hero status tag (gift-tag status card), Secondary cut-outs (controller, vr, drone, watch, gift webp), Fraunces + Instrument Sans Google Fonts link, web/index.html entry document (+1 more)

### Community 30 - "WebGL hero: the gift that leans toward you"
Cohesion: 0.29
Nodes (6): Hero satellite planes with parallax, Lusion MaxMara Bearing Gifts (reference), three, three@^0.187.0, HeroScene(), SATELLITES

### Community 31 - "santa-help/handler.ts"
Cohesion: 0.32
Nodes (6): Answer, blocked(), brt, calls, handler(), throttle()

### Community 33 - "scripts"
Cohesion: 0.33
Nodes (6): scripts, build, check, dev, preview, test

### Community 34 - "vite"
Cohesion: 0.40
Nodes (4): vite, @vitejs/plugin-react, vite@^8.4.4, @vitejs/plugin-react@^6.3.1

## Ambiguous Edges - Review These
- `Live()` → `Hero status tag (gift-tag status card)`  [AMBIGUOUS]
  DESIGN.md · relation: references
- `WebGL hero: the gift that leans toward you` → `Light tech stack (no 3D libraries)`  [AMBIGUOUS]
  DESIGN.md · relation: conceptually_related_to

## Knowledge Gaps
- **14 isolated node(s):** `Collage, hand-crafted objects (reference)`, `Graza (reference)`, `Lusion MaxMara Bearing Gifts (reference)`, `Miu Miu: The Holiday Diary (reference)`, `More Nutrition (reference)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 187 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Secondary cut-outs (controller, vr, drone, watch, gift webp)` connect `hero.png gift-stack cut-out` to `The Real Santa`, `WebGL hero: the gift that leans toward you`?**
  _High betweenness centrality (0.117) - this node is a cross-community bridge._
- **What connects `Collage, hand-crafted objects (reference)`, `Graza (reference)`, `Lusion MaxMara Bearing Gifts (reference)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `App` be split into smaller, more focused modules?**
  _Cohesion score 0.1168091168091168 - nodes in this community are weakly interconnected._
- **Why does `The Real Santa design spec` connect `The Real Santa design spec` to `Winter pixel-snow website design reference sheet`, `App`, `The Real Santa - Winter Hacks 2026 plan`, `how.jsx`, `ListGift`, `App`, `dependencies`, `hero.png gift-stack cut-out`, `WebGL hero: the gift that leans toward you`?**
  _High betweenness centrality (0.085) - this node is a cross-community bridge._
- **Should `cloud.js` be split into smaller, more focused modules?**
  _Cohesion score 0.12183908045977011 - nodes in this community are weakly interconnected._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Live()` and `Hero status tag (gift-tag status card)`?**
  _Edge tagged AMBIGUOUS (relation: references) - confidence is low._
- **What is the exact relationship between `WebGL hero: the gift that leans toward you` and `Light tech stack (no 3D libraries)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._