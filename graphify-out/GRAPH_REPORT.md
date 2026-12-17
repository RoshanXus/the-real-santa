# Graph Report - aws hackathon  (2026-12-17)

## Corpus Check
- 26 files · ~21,492 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 3)

## Summary
- 238 nodes · 444 edges · 15 communities (10 shown, 5 thin omitted)
- Extraction: 88% EXTRACTED · 11% INFERRED · 0% AMBIGUOUS · INFERRED: 50 edges (avg confidence: 0.84)
- Token cost: 90,190 input · 0 output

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
- lights.py
- graphify
- motion.js
- compilerOptions
- @aws-amplify/backend
- amplify/package.json

## God Nodes (most connected - your core abstractions)
1. `App()` - 31 edges
2. `The Real Santa design spec` - 28 edges
3. `The Real Santa - Winter Hacks 2026 plan` - 20 edges
4. `Winter pixel-snow website design reference sheet` - 19 edges
5. `reducedMotion()` - 10 edges
6. `compilerOptions` - 10 edges
7. `Reference A: Winter Hacks hackathon landing page` - 9 edges
8. `Remove pixel-snow theme from current code` - 9 edges
9. `ListGift()` - 8 edges
10. `Thumb()` - 8 edges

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

## Communities (15 total, 5 thin omitted)

### Community 0 - "Visual Design and Motion Spec"
Cohesion: 0.08
Nodes (30): Collage, hand-crafted objects (reference), Fonts: Fraunces + Instrument Sans, Graza (reference), GSAP choreography (load timeline, scroll-out, reveals), hero.png gift-stack cut-out, Hero layout (12-col grid, marigold disc, hero.png overlap), Hero satellite planes with parallax, Hero status tag (gift-tag status card) (+22 more)

### Community 1 - "Dependencies and Build"
Cohesion: 0.08
Nodes (30): aws-amplify, @aws-amplify/backend-cli, aws-cdk-lib, constructs, esbuild, lucide-react, tsx, typescript (+22 more)

### Community 2 - "App.jsx"
Cohesion: 0.09
Nodes (42): Empty states with cut-out image, Account(), ago(), App(), Avatar(), AVATAR_COLORS, blank, Browse() (+34 more)

### Community 3 - "Theme Redesign (Snow to Kraft)"
Cohesion: 0.22
Nodes (16): 8-bit snowflake icons, Frosted glass, Ice-blue and navy palette, 12-col layout and responsive rules, Monospace pill chips, Eight page sections, Snow-spray photo band headline, Pixel snow caps (seeded SVG) (+8 more)

### Community 4 - "Product Plan and Matching Rules"
Cohesion: 0.12
Nodes (19): Copy rules (Be the real Santa), Free item marigold sticker / Ask for it, Item cards as gift tags, List a gift form (drop zone + fields), Amazon Bedrock ap-south-1, Direct swaps (mutual wants), Give away free option, Hide from the giver (+11 more)

### Community 5 - "Swap Matching Engine"
Cohesion: 0.27
Nodes (6): Wants chips, What I want free-text wishes, communityActivity(), findSwaps(), users, wants()

### Community 6 - "Seed Data"
Cohesion: 0.33
Nodes (5): ~20 sample users seed data, CATEGORIES, CONDITIONS, items, users

### Community 11 - "motion.js"
Cohesion: 0.13
Nodes (19): Nav with segmented tabs and count pill, View transitions go(v) with tab indicator pill, gsap, @gsap/react, lenis, react, react-dom, dependencies (+11 more)

### Community 12 - "compilerOptions"
Cohesion: 0.17
Nodes (11): compilerOptions, esModuleInterop, forceConsistentCasingInFileNames, module, moduleResolution, paths, resolveJsonModule, skipLibCheck (+3 more)

### Community 13 - "@aws-amplify/backend"
Cohesion: 0.33
Nodes (6): @aws-amplify/backend, auth, urls, data, schema, Schema

## Ambiguous Edges - Review These
- `Live()` → `Hero status tag (gift-tag status card)`  [AMBIGUOUS]
  DESIGN.md · relation: references
- `WebGL hero: the gift that leans toward you` → `Light tech stack (no 3D libraries)`  [AMBIGUOUS]
  DESIGN.md · relation: conceptually_related_to

## Knowledge Gaps
- **14 isolated node(s):** `Collage, hand-crafted objects (reference)`, `Graza (reference)`, `Lusion MaxMara Bearing Gifts (reference)`, `Miu Miu: The Holiday Diary (reference)`, `More Nutrition (reference)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 59 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `The Real Santa design spec` connect `Visual Design and Motion Spec` to `motion.js`, `Theme Redesign (Snow to Kraft)`, `Product Plan and Matching Rules`?**
  _High betweenness centrality (0.244) - this node is a cross-community bridge._
- **What connects `Collage, hand-crafted objects (reference)`, `Graza (reference)`, `Lusion MaxMara Bearing Gifts (reference)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Visual Design and Motion Spec` be split into smaller, more focused modules?**
  _Cohesion score 0.0761904761904762 - nodes in this community are weakly interconnected._
- **Why does `The Real Santa - Winter Hacks 2026 plan` connect `Product Plan and Matching Rules` to `Visual Design and Motion Spec`, `Dependencies and Build`, `Swap Matching Engine`, `Seed Data`, `motion.js`?**
  _High betweenness centrality (0.103) - this node is a cross-community bridge._
- **Should `Dependencies and Build` be split into smaller, more focused modules?**
  _Cohesion score 0.08064516129032258 - nodes in this community are weakly interconnected._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Live()` and `Hero status tag (gift-tag status card)`?**
  _Edge tagged AMBIGUOUS (relation: references) - confidence is low._
- **What is the exact relationship between `WebGL hero: the gift that leans toward you` and `Light tech stack (no 3D libraries)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._