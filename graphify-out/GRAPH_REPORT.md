# Graph Report - aws hackathon  (2026-12-18)

## Corpus Check
- 27 files · ~24,152 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 3)

## Summary
- 248 nodes · 473 edges · 16 communities (12 shown, 4 thin omitted)
- Extraction: 89% EXTRACTED · 11% INFERRED · 0% AMBIGUOUS · INFERRED: 50 edges (avg confidence: 0.84)
- Token cost: 90,190 input · 0 output

## Graph Freshness
- Built from commit: `8afc34ff`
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
- lights.py
- graphify
- Santa.jsx
- compilerOptions
- @aws-amplify/backend
- amplify/package.json
- Thumb

## God Nodes (most connected - your core abstractions)
1. `App()` - 33 edges
2. `The Real Santa design spec` - 28 edges
3. `The Real Santa - Winter Hacks 2026 plan` - 20 edges
4. `Winter pixel-snow website design reference sheet` - 19 edges
5. `reducedMotion()` - 13 edges
6. `compilerOptions` - 10 edges
7. `react` - 9 edges
8. `Reference A: Winter Hacks hackathon landing page` - 9 edges
9. `Remove pixel-snow theme from current code` - 9 edges
10. `ListGift()` - 8 edges

## Surprising Connections (you probably didn't know these)
- `Hero status tag (gift-tag status card)` --references--> `Live()`  [AMBIGUOUS]
  DESIGN.md → web/src/App.jsx
- `Nav with segmented tabs and count pill` --references--> `Tabs()`  [INFERRED]
  DESIGN.md → web/src/App.jsx
- `WebGL hero: the gift that leans toward you` --references--> `HeroScene()`  [INFERRED]
  DESIGN.md → web/src/HeroScene.jsx
- `Motion fallbacks (reduced motion, mobile, no WebGL)` --references--> `reducedMotion()`  [INFERRED]
  DESIGN.md → web/src/motion.js
- `Direct swaps (mutual wants)` --references--> `findSwaps()`  [INFERRED]
  PLAN.md → web/src/match.js

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Pixel-snow signature effects (later removed)** — winter_pixel_snow_website_design_reference_sheet_pixel_snowfall, winter_pixel_snow_website_design_reference_sheet_pixel_snow_caps, winter_pixel_snow_website_design_reference_sheet_8bit_snowflake_icons, winter_pixel_snow_website_design_reference_sheet_frosted_glass, winter_pixel_snow_website_design_reference_sheet_monospace_pill_chips [EXTRACTED 1.00]
- **Hero WebGL + GSAP motion system** — design_webgl_hero_scene, design_unwrap_reveal_shader, design_hero_satellites, design_gsap_choreography, design_lenis_setup, web_src_heroscene_heroscene, web_src_motion_richmotion [INFERRED 0.85]

## Communities (16 total, 4 thin omitted)

### Community 0 - "Visual Design and Motion Spec"
Cohesion: 0.08
Nodes (28): Collage, hand-crafted objects (reference), Graza (reference), GSAP choreography (load timeline, scroll-out, reveals), hero.png gift-stack cut-out, Hero layout (12-col grid, marigold disc, hero.png overlap), Hero status tag (gift-tag status card), Lenis smooth scroll setup, Lusion MaxMara Bearing Gifts (reference) (+20 more)

### Community 1 - "Dependencies and Build"
Cohesion: 0.07
Nodes (34): aws-amplify, @aws-amplify/backend-cli, aws-cdk-lib, constructs, esbuild, @gsap/react, lucide-react, tsx (+26 more)

### Community 2 - "App.jsx"
Cohesion: 0.09
Nodes (46): Nav with segmented tabs and count pill, View transitions go(v) with tab indicator pill, Account(), ago(), App(), AuthShell(), Avatar(), AVATAR_COLORS (+38 more)

### Community 3 - "Theme Redesign (Snow to Kraft)"
Cohesion: 0.22
Nodes (16): 8-bit snowflake icons, Frosted glass, Ice-blue and navy palette, 12-col layout and responsive rules, Monospace pill chips, Eight page sections, Snow-spray photo band headline, Pixel snow caps (seeded SVG) (+8 more)

### Community 4 - "Product Plan and Matching Rules"
Cohesion: 0.15
Nodes (15): Copy rules (Be the real Santa), List a gift form (drop zone + fields), Amazon Bedrock ap-south-1, Direct swaps (mutual wants), Layer 3: Amplify hosting, agent chat, city filter, Photo to listing via Bedrock vision, Strands Agents (Python), The Real Santa - Winter Hacks 2026 plan (+7 more)

### Community 5 - "Swap Matching Engine"
Cohesion: 0.27
Nodes (6): Wants chips, What I want free-text wishes, communityActivity(), findSwaps(), users, wants()

### Community 6 - "Seed Data"
Cohesion: 0.33
Nodes (5): ~20 sample users seed data, CATEGORIES, CONDITIONS, items, users

### Community 9 - "lights.py"
Cohesion: 0.11
Nodes (10): Fonts: Fraunces + Instrument Sans, Hero satellite planes with parallax, Secondary cut-outs (controller, vr, drone, watch, gift webp), react-dom, point(), smooth(), Fraunces + Instrument Sans Google Fonts link, web/index.html entry document (+2 more)

### Community 11 - "Santa.jsx"
Cohesion: 0.29
Nodes (4): react, react@^19.3.1, HO, POSES

### Community 12 - "compilerOptions"
Cohesion: 0.17
Nodes (11): compilerOptions, esModuleInterop, forceConsistentCasingInFileNames, module, moduleResolution, paths, resolveJsonModule, skipLibCheck (+3 more)

### Community 13 - "@aws-amplify/backend"
Cohesion: 0.33
Nodes (6): @aws-amplify/backend, auth, urls, data, schema, Schema

### Community 15 - "Thumb"
Cohesion: 0.20
Nodes (14): Empty states with cut-out image, Free item marigold sticker / Ask for it, Item cards as gift tags, Give away free option, Hide from the giver, Browse(), Empty(), GiftCard() (+6 more)

## Ambiguous Edges - Review These
- `Live()` → `Hero status tag (gift-tag status card)`  [AMBIGUOUS]
  DESIGN.md · relation: references
- `WebGL hero: the gift that leans toward you` → `Light tech stack (no 3D libraries)`  [AMBIGUOUS]
  DESIGN.md · relation: conceptually_related_to

## Knowledge Gaps
- **14 isolated node(s):** `Collage, hand-crafted objects (reference)`, `Graza (reference)`, `Lusion MaxMara Bearing Gifts (reference)`, `Miu Miu: The Holiday Diary (reference)`, `More Nutrition (reference)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 61 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `The Real Santa design spec` connect `Visual Design and Motion Spec` to `App.jsx`, `Theme Redesign (Snow to Kraft)`, `Product Plan and Matching Rules`, `lights.py`, `Thumb`?**
  _High betweenness centrality (0.234) - this node is a cross-community bridge._
- **What connects `Collage, hand-crafted objects (reference)`, `Graza (reference)`, `Lusion MaxMara Bearing Gifts (reference)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Visual Design and Motion Spec` be split into smaller, more focused modules?**
  _Cohesion score 0.08067226890756303 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Santa.jsx` to `Visual Design and Motion Spec`, `Dependencies and Build`, `App.jsx`, `Product Plan and Matching Rules`, `lights.py`?**
  _High betweenness centrality (0.104) - this node is a cross-community bridge._
- **Should `Dependencies and Build` be split into smaller, more focused modules?**
  _Cohesion score 0.0746031746031746 - nodes in this community are weakly interconnected._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Live()` and `Hero status tag (gift-tag status card)`?**
  _Edge tagged AMBIGUOUS (relation: references) - confidence is low._
- **What is the exact relationship between `WebGL hero: the gift that leans toward you` and `Light tech stack (no 3D libraries)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._