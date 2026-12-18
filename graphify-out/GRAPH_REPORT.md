# Graph Report - aws hackathon  (2026-12-18)

## Corpus Check
- 29 files · ~28,850 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 3)

## Summary
- 282 nodes · 537 edges · 15 communities (11 shown, 4 thin omitted)
- Extraction: 91% EXTRACTED · 9% INFERRED · 0% AMBIGUOUS · INFERRED: 49 edges (avg confidence: 0.84)
- Token cost: 90,190 input · 0 output

## Graph Freshness
- Built from commit: `e4b8041e`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Visual Design and Motion Spec
- Dependencies and Build
- App.jsx
- Theme Redesign (Snow to Kraft)
- Product Plan and Matching Rules
- Swap Matching Engine
- Seed Data
- Pill Buttons
- Ink Footer
- The Real Santa
- graphify
- cloud.js
- compilerOptions
- @aws-amplify/backend
- amplify/package.json

## God Nodes (most connected - your core abstractions)
1. `App()` - 34 edges
2. `The Real Santa design spec` - 28 edges
3. `The Real Santa - Winter Hacks 2026 plan` - 20 edges
4. `Winter pixel-snow website design reference sheet` - 19 edges
5. `reducedMotion()` - 13 edges
6. `MyGifts()` - 11 edges
7. `isDigital()` - 10 edges
8. `wants()` - 10 edges
9. `compilerOptions` - 10 edges
10. `ListGift()` - 9 edges

## Surprising Connections (you probably didn't know these)
- `Hero status tag (gift-tag status card)` --references--> `Live()`  [AMBIGUOUS]
  DESIGN.md → web/src/App.jsx
- `Nav with segmented tabs and count pill` --references--> `Tabs()`  [INFERRED]
  DESIGN.md → web/src/App.jsx
- `Empty states with cut-out image` --references--> `Empty()`  [INFERRED]
  DESIGN.md → web/src/App.jsx
- `Wants chips` --references--> `wants()`  [INFERRED]
  DESIGN.md → web/src/match.js
- `Direct swaps (mutual wants)` --references--> `findSwaps()`  [INFERRED]
  PLAN.md → web/src/match.js

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Pixel-snow signature effects (later removed)** — winter_pixel_snow_website_design_reference_sheet_pixel_snowfall, winter_pixel_snow_website_design_reference_sheet_pixel_snow_caps, winter_pixel_snow_website_design_reference_sheet_8bit_snowflake_icons, winter_pixel_snow_website_design_reference_sheet_frosted_glass, winter_pixel_snow_website_design_reference_sheet_monospace_pill_chips [EXTRACTED 1.00]
- **Hero WebGL + GSAP motion system** — design_webgl_hero_scene, design_unwrap_reveal_shader, design_hero_satellites, design_gsap_choreography, design_lenis_setup, web_src_heroscene_heroscene, web_src_motion_richmotion [INFERRED 0.85]

## Communities (15 total, 4 thin omitted)

### Community 0 - "Visual Design and Motion Spec"
Cohesion: 0.07
Nodes (30): Collage, hand-crafted objects (reference), Empty states with cut-out image, Fonts: Fraunces + Instrument Sans, Graza (reference), GSAP choreography (load timeline, scroll-out, reveals), hero.png gift-stack cut-out, Hero layout (12-col grid, marigold disc, hero.png overlap), Hero satellite planes with parallax (+22 more)

### Community 1 - "Dependencies and Build"
Cohesion: 0.06
Nodes (43): aws-amplify, @aws-amplify/backend-cli, aws-cdk-lib, constructs, esbuild, gsap, @gsap/react, lenis (+35 more)

### Community 2 - "App.jsx"
Cohesion: 0.07
Nodes (56): Item cards as gift tags, Nav with segmented tabs and count pill, View transitions go(v) with tab indicator pill, Account(), ago(), App(), AskDialog(), AuthShell() (+48 more)

### Community 3 - "Theme Redesign (Snow to Kraft)"
Cohesion: 0.22
Nodes (16): 8-bit snowflake icons, Frosted glass, Ice-blue and navy palette, 12-col layout and responsive rules, Monospace pill chips, Eight page sections, Snow-spray photo band headline, Pixel snow caps (seeded SVG) (+8 more)

### Community 4 - "Product Plan and Matching Rules"
Cohesion: 0.13
Nodes (19): Copy rules (Be the real Santa), Free item marigold sticker / Ask for it, List a gift form (drop zone + fields), Amazon Bedrock ap-south-1, Direct swaps (mutual wants), Give away free option, Hide from the giver, Layer 3: Amplify hosting, agent chat, city filter (+11 more)

### Community 5 - "Swap Matching Engine"
Cohesion: 0.22
Nodes (10): Wants chips, What I want free-text wishes, communityActivity(), escape(), findSwaps(), hits(), RELATED, termsFor() (+2 more)

### Community 6 - "Seed Data"
Cohesion: 0.29
Nodes (6): ~20 sample users seed data, CATEGORIES, CONDITIONS, DIGITAL_CATEGORIES, items, users

### Community 9 - "The Real Santa"
Cohesion: 0.09
Nodes (15): Accounts, Credits, Feel, Gifts, Honest notes, How AWS is used, Project layout, Run it locally (+7 more)

### Community 11 - "cloud.js"
Cohesion: 0.21
Nodes (14): addGift(), auth, cloud, googleOn, json(), load(), must(), onRedirect() (+6 more)

### Community 12 - "compilerOptions"
Cohesion: 0.17
Nodes (11): compilerOptions, esModuleInterop, forceConsistentCasingInFileNames, module, moduleResolution, paths, resolveJsonModule, skipLibCheck (+3 more)

### Community 13 - "@aws-amplify/backend"
Cohesion: 0.29
Nodes (7): @aws-amplify/backend, auth, urls, data, schema, Schema, storage

## Ambiguous Edges - Review These
- `Live()` → `Hero status tag (gift-tag status card)`  [AMBIGUOUS]
  DESIGN.md · relation: references
- `WebGL hero: the gift that leans toward you` → `Light tech stack (no 3D libraries)`  [AMBIGUOUS]
  DESIGN.md · relation: conceptually_related_to

## Knowledge Gaps
- **14 isolated node(s):** `Collage, hand-crafted objects (reference)`, `Graza (reference)`, `Lusion MaxMara Bearing Gifts (reference)`, `Miu Miu: The Holiday Diary (reference)`, `More Nutrition (reference)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 75 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `The Real Santa design spec` connect `Visual Design and Motion Spec` to `Dependencies and Build`, `App.jsx`, `Theme Redesign (Snow to Kraft)`, `Product Plan and Matching Rules`?**
  _High betweenness centrality (0.208) - this node is a cross-community bridge._
- **What connects `Collage, hand-crafted objects (reference)`, `Graza (reference)`, `Lusion MaxMara Bearing Gifts (reference)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Visual Design and Motion Spec` be split into smaller, more focused modules?**
  _Cohesion score 0.0746031746031746 - nodes in this community are weakly interconnected._
- **Why does `Secondary cut-outs (controller, vr, drone, watch, gift webp)` connect `Visual Design and Motion Spec` to `The Real Santa`?**
  _High betweenness centrality (0.152) - this node is a cross-community bridge._
- **Should `Dependencies and Build` be split into smaller, more focused modules?**
  _Cohesion score 0.06028368794326241 - nodes in this community are weakly interconnected._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Live()` and `Hero status tag (gift-tag status card)`?**
  _Edge tagged AMBIGUOUS (relation: references) - confidence is low._
- **What is the exact relationship between `WebGL hero: the gift that leans toward you` and `Light tech stack (no 3D libraries)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._