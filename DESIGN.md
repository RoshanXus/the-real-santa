# The Real Santa: design spec

## Concept
**Wrapping paper, not snow.** The page feels like the morning after an Indian wedding: warm cream and kraft paper, deep pine ink, a sindoor-red ribbon and marigold. Every gift is a paper tag. A big cut-out stack of real unwanted gifts is the hero. The signature is the ribbon: one red line ties the people in a swap cycle together.

Nothing here should echo the hackathon page. There's no blue, no snow, no pixels, no mono or uppercase labels, no glass and no status strips.

| Reference | What we take |
| --- | --- |
| [Weekend Max Mara Holiday Edit](https://www.awwwards.com/sites/weekend-max-mara-holiday-edit) (Awwwards SOTD, Jan 24 2026, palette #D2B488 / #918261) | A warm camel-and-cream winter instead of icy blue. Gifting framed as a match to a person (its "Festive Archetype"), which is our "who'll use it" idea. |
| [Miu Miu: The Holiday Diary](https://www.awwwards.com/sites/miu-miu-the-holiday-diary) (Awwwards HM, Jan 2026, palette #E6E4DB / #BECED3) | Gifts as personal paper objects with cards and notes, which gives us item cards drawn as gift tags. |
| [Graza](https://www.graza.co) ([Awwwards](https://www.awwwards.com/inspiration/graza); tokens from [webdesignhot](https://www.webdesignhot.com/design.md/graza/)) | A cut-out product on a cream canvas, a quirky serif display (GT Alpina is paid, so we use Fraunces), cards that get their depth from borders rather than shadows, pill buttons and a small bouncy hover. |
| [Collage, hand-crafted objects](https://www.awwwards.com/sites/collage-hand-crafted-objects) (SOTD and Dev Award, Locomotive) | One object on flat colour with lots of air, used for empty states and the secondary cut-outs. |
| [More Nutrition](https://www.awwwards.com/sites/more-nutrition) (SOTD, Nov 3 2025) | A "premium and playful" tightly controlled palette, one staged product as the hero, and restrained motion. |

## Fonts (2 fonts, one Google Fonts request)
- **Fraunces** (soft old-style serif with the `SOFT` and `WONK` axes) for the display, headings, numbers and the logo. Use 600 for headings and 600 italic for the accent words. It stands in for GT Alpina and Graza's serif.
- **Instrument Sans** at 400, 500 and 600 for the UI, body, labels and buttons. It stands in for Apercu, which is paid.

Replace the current `<link>` in `web/index.html` with:
```html
<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght,SOFT,WONK@0,9..144,400..800,0..100,0..1;1,9..144,400..800,0..100,0..1&family=Instrument+Sans:wght@400..700&display=swap" rel="stylesheet" />
```
```css
--display: 'Fraunces', Georgia, serif;   /* use font-variation-settings: 'SOFT' 100, 'WONK' 0 */
--sans: 'Instrument Sans', system-ui, sans-serif;
```
Turn on `'WONK' 1` only for the hero italic word. Use `font-variant-numeric: tabular-nums` on every number.

## Palette (contrast measured against `--paper` unless noted)
| Token | Hex | Role | Contrast |
| --- | --- | --- | --- |
| `--paper` | #F6EFE3 | Page background | |
| `--card` | #FFFBF4 | Cards, inputs | |
| `--kraft` | #E9DCC6 | Drop zone, chips, tab track, thumb background | ink on it 11.0:1 |
| `--ink` | #1E2A22 | Text and headings (pine-black) | 13.0:1 |
| `--ink-soft` | #4F5A50 | Secondary text, hints | 6.3:1 (5.3:1 on kraft) |
| `--line` | rgba(30,42,34,.16) | Hairline borders | |
| `--pine` | #1F4D3A | Primary buttons, active states, success | card text on it 9.3:1 |
| `--pine-dark` | #173D2E | Primary button hover | |
| `--sindoor` | #B3301A | The ribbon: cycle lines, hero italic, focus ring, drop hover | 5.5:1; white on it about 6:1 |
| `--marigold` | #F3B33D | Hero disc, "Free" sticker, 3-way sticker, chip hover | ink on it 8.0:1 |
| `--footer-text` | #C9BFAE | Footer secondary text on ink | 8.2:1 |

Rules:
- Use flat fills only: no gradients, glows, gradient text or glass.
- Sindoor is the only red, and it's a line or a word, never a large fill.
- Marigold is used for discs and stickers only, never for text.

## Type scale
| Role | Font | Desktop | Mobile | Line-height | Tracking |
| --- | --- | --- | --- | --- | --- |
| Hero h1 | Fraunces 600, opsz 144 | `clamp(64px, 9vw, 152px)` | 56px | 0.92 | -0.035em |
| Section h2 | Fraunces 600 | 48px | 32px | 1.05 | -0.02em |
| Card title h3 | Fraunces 600 | 22px | 20px | 1.2 | -0.01em |
| Swap label, status line | Fraunces 500 italic | 22px | 20px | 1.2 | 0 |
| Big stat | Fraunces 600, tabular | 44px | 32px | 1 | -0.02em |
| Lead | Instrument Sans 400 | 20px | 17px | 1.5 | 0 |
| Body, inputs | Instrument Sans 400 | 16px | 16px | 1.5 | 0 |
| Labels, meta | Instrument Sans 500 | 14px | 14px | 1.4 | 0 |
| Buttons, tabs | Instrument Sans 600 | 16px / 15px | 15px | 1 | 0 |

Use sentence case everywhere and no uppercase text.

## Hero layout
**Desktop (≥1024px):**
- Use a 12-column grid with `min-height: min(780px, 90vh)` and `padding-top: 48px`.
- **Copy (columns 1–7, z-index 2):**
  - h1 across three lines: "Be the / *real* / Santa." The word *real* is italic sindoor with WONK 1.
  - The lead sits under it at `max-width: 36ch`, then the two buttons with a 12px gap.
- **Marigold disc (z-index 0):** a flat `--marigold` circle, `width: 44vw; max-width: 620px; aspect-ratio: 1`, centred on columns 8–12 and dropped 8% below the hero's vertical centre.
- **`hero.png` (z-index 3):**
  - Position it absolutely: `right: max(0px, calc(50vw - 640px)); bottom: -24px; height: 108%`. It bleeds past the hero's bottom edge into the next section.
  - Its left edge should overlap the end of the word "real" by about 0.5em. The gift stack sits in front of the type, so the headline reads as tucked behind the presents.
  - Never cover the lead or the buttons.
  - Add `filter: drop-shadow(0 30px 30px rgba(30,42,34,.22))` so it sits on the page.
- **Status tag (z-index 4):** the `<Status>` card restyled as a gift tag.
  - Pin it to the image's lower left with `position: absolute; bottom: 8%; right: 30%; width: 300px; transform: rotate(-4deg)`.
  - Draw a 1px ink "string" 48px tall from its punched hole straight up (`::before`).
- **Tablet (768–1023px):** stack the copy, then the image (`width: 80%; margin: -72px 0 0 auto`, so it overlaps the bottom of the h1), then the tag as a normal block under it, unrotated, `max-width: 420px`.
- **Mobile (<768px):** order the copy, the buttons, then the image at full width with `margin-top: 24px`. Shrink the disc to 90vw behind the image. The tag goes below the image at full width.

**Hero image prompts** (Gemini). Remove the background, then save to `web/public/`.

`hero.png`, 4:5, about 1600×2000:
> Studio product photograph of a tall, slightly leaning stack of unwanted gifts tied together with one thin vermilion-red satin ribbon: a boxed stainless-steel pressure cooker at the bottom, a gift box wrapped in plain brown kraft paper, a boxed 18-piece dinner set, a ceramic coffee mug, a scented candle in a glass jar and wireless headphones on top. A blank kraft-paper gift tag on twine hangs off the ribbon. Real materials, crisp detail, soft warm window light from the upper left, gentle contact shadows between the objects only. 50mm lens at chest height, three-quarter view, sharp focus throughout. Isolated on a perfectly flat, uniform solid light grey #DADADA background with no gradient, no floor and no cast shadow on the background. No people, no text, no logos, no Santa, no snow, no glitter.

`hero-alt.png`, 4:5 (this one adds people; use it if the stack reads as too static):
> Studio photograph of two hands passing a kraft-paper wrapped gift box tied with a thin vermilion ribbon to another pair of hands, with a stainless-steel pressure cooker visible inside the half-open box. Warm soft daylight from the left, natural skin tones, Indian hands, one wearing a thin gold bangle. Cropped tight at the forearms, 85mm lens, shallow but full-object focus. Solid flat light grey #DADADA background with no gradient and no shadow on the background. No faces, no text, no logos, no snow.

**Secondary cut-outs** (1:1, same light and grey as the hero). Built: futuristic, unbranded gadgets instead of the cooker and mug: `controller.webp` (My gifts empty state, satellite), `vr.webp` and `drone.webp` (satellites), `watch.webp` (beside the List a gift h2), `gift.webp` (Swaps empty state, favicon). Original plan:
- `cooker.png`: "a single stainless-steel Indian pressure cooker with a black handle and whistle, three-quarter view, studio product photo". Use it in the My gifts empty state.
- `gift.png`: "a small box wrapped in brown kraft paper tied with a thin vermilion satin ribbon bow and a blank kraft tag, three-quarter view". Use it in the Swaps empty state and as the favicon source.
- `mug.png`: "a plain cream ceramic coffee mug, three-quarter view, studio product photo". Show it at 140px beside the List a gift h2 on desktop, rotated 8°.

## Tokens and components
```css
--s1:4px; --s2:8px; --s3:12px; --s4:16px; --s5:24px; --s6:32px; --s7:48px; --s8:64px; --s9:96px;
--r-sm:12px; --r-md:16px; --r-lg:24px; --r-pill:999px;
--lift: 0 14px 28px -14px rgba(30,42,34,.28);
--wrap: 1240px; --pad: clamp(20px, 5vw, 64px); --section: clamp(64px, 9vw, 112px);
```
- **Page:** `body { background: var(--paper); color: var(--ink); font: 400 16px/1.5 var(--sans); }`. Use `.wrap { max-width: var(--wrap); padding-inline: var(--pad); margin-inline: auto; }`.
- **Nav:**
  - 72px tall, sticky, background `--paper`, `border-bottom: 1px solid var(--line)`.
  - The logo reads "The Real Santa" in Fraunces 600 italic 24px, ink.
  - Tabs form a segmented control: a `--kraft` track, `padding: 4px`, pill radius. Each tab is 44px tall, `padding: 0 18px`, Instrument Sans 600 15px, `--ink-soft`. The active tab (`aria-selected`) has an `--ink` background and `--card` text.
  - The count is a 22px pill. It's marigold with ink text when the tab is inactive and paper with ink text when it's active.
- **Buttons:**
  - Use pill radius, 52px height, `padding: 0 28px` and Instrument Sans 600 16px.
  - Primary is `--pine` with `--card` text. On hover it turns `--pine-dark` and moves `translateY(-1px)`.
  - Secondary is transparent with a `1.5px solid var(--ink)` border. On hover its background turns `--kraft`.
  - On `:active`, scale to 0.98.
  - Focus ring: `outline: 3px solid var(--sindoor); outline-offset: 3px`.
- **Section h2:** use `margin: 0 0 var(--s6)`. Put no eyebrow above it and no subtitle unless the screen needs an instruction.
- **List a gift form:**
  - The card is `--card` with a `1px solid var(--line)` border, `--r-lg` radius and 32px padding (20px on mobile). Use a `5fr 7fr` grid with a 32px gap.
  - The drop zone is `--kraft` with a `1.5px dashed var(--ink-soft)` border, 4:3 aspect and `--r-md` radius. Its icon is `ImagePlus` at 36px, `--ink-soft`, and "browse" is underlined in pine.
  - On hover or drag-over, the border turns solid `--sindoor` and the background turns #EFE4D1.
  - The fields use a 2-column grid with 20px × 16px gaps. Labels are 14px 500 ink. Inputs are 52px tall, `--card`, `1px solid rgba(30,42,34,.22)`, `--r-sm` radius, `padding: 0 16px`. On focus, set the border to `--pine` and add `box-shadow: 0 0 0 3px rgba(31,77,58,.15)`.
  - The "Who gave it to you?" hint is `--ink-soft` 13px with a 14px `EyeOff` icon. The checkbox uses `accent-color: var(--pine)` at 20px.
- **Wants chips:**
  - The input row is an input plus the Add button, with a 12px gap.
  - Chips are 40px tall with `padding: 0 6px 0 16px`, pill radius, a `--kraft` background, and ink Instrument Sans 500 15px in sentence case.
  - The remove button is a 28px circle that turns `--card` on hover. The whole chip turns `--marigold` on hover.
  - Chips have a 8px gap and 16px top margin.
- **Item cards ("gift tags"):**
  - Use `grid-template-columns: repeat(auto-fill, minmax(250px, 1fr))` with a 24px gap.
  - The card is `--card` with a `1px solid var(--line)` border, `--r-lg` radius and 16px padding. Add `position: relative`.
  - The punched hole is a `::before` 12px circle at `top: 14px; left: 50%`, filled `--paper` with a `1px solid var(--line)` border.
  - The thumb is 4:3, `--r-md`, `--kraft` background, with a 40px category icon in `--ink-soft` and `margin-top: 18px`, clearing the hole.
  - The title is an h3. The meta line is 14px `--ink-soft`: "Unopened · ≈ ₹1,200–1,800".
  - The "Hidden from Kabir" tag is a 13px 500 pill with a kraft background and the `EyeOff` icon.
  - The remove button is a 36px `--card` circle at top-right of the thumb, ink at 70% opacity.
  - On hover: `translateY(-2px)` and `box-shadow: var(--lift)`.
- **Free items:** use the same gift tag plus a sticker: a 64px `--marigold` circle at `top: -12px; right: -8px`, `rotate(8deg)`, reading "Free" in Fraunces 600 italic 17px ink. Remove the old green `.tag.free`. The button reads "Ask for it" in primary; once asked it turns secondary and shows "Asked Rohan" in pine, 14px 500, with a `Check` icon.
- **Swap cards:**
  - Use a 1-column grid on all widths, so the cycle has room. The card is `--card`, `--r-lg`, `1px solid var(--line)`, padding 24px (32px on desktop).
  - The header row has "3-way swap" in Fraunces 500 italic 22px on the left and the names "You · Rohan · Meera" in 14px `--ink-soft` on the right.
  - The flow is `display: grid; grid-template-columns: 1fr 40px 1fr [40px 1fr]`. Each step is a mini tag: a 72px square thumb above the title (16px 600), then "Rohan → Meera · Pune" (14px ink-soft), then the value (14px ink-soft, tabular).
  - The arrows between steps are lucide `ArrowRight` at 20px, `--sindoor`.
  - For a 2-way swap, use one `ArrowLeftRight` icon and no ribbon.
  - **The 3-way ribbon:** add `.loop` under the flow row. It is `margin: 8px 0 0; height: 28px; border: 2px solid var(--sindoor); border-top: 0; border-radius: 0 0 20px 20px`. Inset it from the 1st step's centre to the 3rd step's centre with `margin-inline: calc((100% - 80px) / 6)`. Put a 16px `ArrowUp` in sindoor at its left end (absolute, `left: -9px; top: -10px`). This shows C going back to A, and it's the drawing judges should remember.
  - The footer row has the primary "Propose swap" button. Once proposed, show "Waiting for Rohan and Meera to confirm" in pine 15px 500 with a `Clock` icon, and the button becomes a secondary "Withdraw".
- **Hero status tag:**
  - The card is `--card` with a `1px solid var(--line)` border, `--r-lg` radius and 24px padding, plus the punched hole and string.
  - The strip becomes a status line: an 8px dot (`--pine` when matched, `--ink-soft` otherwise) and "3 matches for you" in Fraunces italic 22px.
  - The stats are a 2×2 grid with a 20px gap. Each `dd` is the big-stat style and each `dt` is 14px `--ink-soft`, which comes first visually with `display: flex; flex-direction: column-reverse`.
  - The 3-way badge becomes an 88px `--marigold` circle sticker at `top: -28px; right: -24px`, `rotate(10deg)`, showing the number in Fraunces 600 28px over "3-way swaps" at 12px.
- **Empty states:** a centred column with a 32px gap and 64px vertical padding. Show the cut-out image (`cooker.png` or `gift.png`) at 160px wide with a soft drop shadow, then one sentence in Fraunces 500 italic 22px, then a primary button.
- **Footer:**
  - The background is `--ink` with 40px vertical padding and a 96px top margin.
  - The row has "The Real Santa" on the left in Fraunces 600 italic 22px, `--paper`, and on the right the sample-data line at 14px in `--footer-text`.
  - Use the same 1px sindoor line along the top edge as the only ornament.

## Motion & WebGL
Install `gsap @gsap/react lenis three @react-three/fiber`. Every GSAP plugin, including SplitText and DrawSVG, has been free since 2025. Put the scene in `src/HeroScene.jsx` and the Lenis and GSAP setup in `src/motion.js`. Budget about 2 hours.

**1. Signature WebGL moment: "the gift that leans toward you"**

Award sites put the hero cut-out on a shader plane rather than building a full 3D scene, as Lusion's [MaxMara Bearing Gifts](https://v2.lusion.co/work/maxmara-bearing-gifts) does with objects staged in scenes.

- **Canvas:** `hero.png` is a texture on a `PlaneGeometry(1, 1.25, 48, 60)` with a custom `ShaderMaterial` (`transparent: true`). An R3F `<Canvas>` takes the image's slot in the hero layout (same box and z-index 3), with `dpr={[1, 1.75]}`, `gl={{ alpha: true }}` and a perspective camera at fov 30. Fit the plane to the box height.
- **Vertex shader:**
  - Hanging sway: `p.x += sin(uTime*.7 + uv.y*2.)*.012*(1.-uv.y)`. The bottom swings, as if the stack hangs from the ribbon.
  - Pointer bulge: `p.z += exp(-dot(d,d)*14.)*.06*uHover`, where `d = uv - uMouse`.
- **Fragment shader:** sample the texture and `discard` below alpha 0.02.
  - **Unwrap reveal:** `step(uv.y + n*.04, uReveal)`, where `n` is cheap value noise, gives a torn-kraft edge rising from the bottom.
  - There's no colour shift and no glow.
- **Pointer:** the mesh tilts toward the pointer (`rot.y = m.x*.14`, `rot.x = -m.y*.08`), lerped by 0.08 per frame. `uHover` tweens 0→1 on pointer enter.
- **Satellites:** `cooker.png`, `gift.png` and `mug.png` are three small planes at z −0.6 to −1.4 around the stack. Each bobs (`sin(t*.6 + i)*.03`) and moves with pointer parallax ×0.5, ×0.8 and ×1.2. They're out of focus by scale only, with no blur pass.
- **Performance:**
  - Render only while the hero is on screen: use an IntersectionObserver and set `frameloop="never"` when it's off screen.
  - Lazy-load the scene with `React.lazy`. Keep a plain `<img src="/hero.png">` in the slot and crossfade it out (opacity, 300ms) only after the texture has loaded. That keeps the LCP fast and gives a free fallback.

**2. GSAP choreography** (`useGSAP` plus `gsap.matchMedia`)

- **Page-load timeline,** about 1.6s total:
  1. `SplitText(h1, { type: 'lines', mask: 'lines' })`. The lines animate `yPercent: 110 → 0` over 1.0s with `expo.out` and a 0.08 stagger.
  2. The marigold disc scales 0.6→1 over 0.9s with `back.out(1.4)`, starting at −=0.8.
  3. `uReveal` goes 0→1 over 1.2s with `power3.inOut`, starting at −=0.7, so the gifts unwrap upward.
  4. The lead and buttons animate `y: 16, autoAlpha: 0` over 0.6s with a 0.06 stagger, starting at −=0.6.
  5. The status tag swings from `rotate: -14` to `-4` over 1.1s with `elastic.out(1, .5)`, `transformOrigin: '50% -48px'` (the string).
- **Hero scroll-out** (ScrollTrigger, `start: 'top top'`, `end: 'bottom top'`, `scrub: .6`):
  - The canvas wrapper moves `yPercent: -12`.
  - The h1 moves `yPercent: -20`.
  - The disc moves to `scale: 1.15`.
  - The tag gets `rotate: 4`.
  - This is the page's only parallax.
- **Section reveals:** `ScrollTrigger.batch('[data-reveal]', { start: 'top 85%', once: true })` runs `y: 24 → 0, autoAlpha: 0 → 1` over 0.7s with `power3.out` and a 0.06 stagger. Put `data-reveal` on h2s, the form card, the wants card and every gift tag and swap card.
- **The 3-way cycle draws itself.** Replace the CSS `.loop` with an SVG under the flow row:
  ```html
  <svg viewBox="0 0 100 28" preserveAspectRatio="none" class="loop"><path d="M83 0V12Q83 26 69 26H31Q17 26 17 12V0" fill="none" stroke="var(--sindoor)" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>
  ```
  When the card hits `top 80%`, play this timeline once:
  1. The steps animate `autoAlpha: 0, y: 12` with a 0.12 stagger.
  2. The arrows animate `scaleX: 0 → 1`, `transformOrigin: 'left'`.
  3. The path animates `drawSVG: '0%' → '100%'` over 0.9s with `power2.inOut`, drawing from C back down and across to A.
  4. The arrowhead at A pops from `scale: 0` with `back.out(3)`.

  The 2-way version skips step 3 and spins `ArrowLeftRight` 180° instead.
- **Propose swap:** animate the ribbon path's `stroke` from sindoor to pine over 0.4s, then show the waiting line with `y: 8` and a fade. Withdraw reverses this.

**3. View transitions** (List a gift, My gifts, Swaps)

- **Indicator:** a single `--ink` pill moves under the active tab with `gsap.to(pill, { x, width, duration: .5, ease: 'expo.out' })`, measured from the button's `offsetLeft` and `offsetWidth`.
- **`go(v)`:**
  1. `lenis.scrollTo('#app', { offset: -88, duration: 1 })`.
  2. Out: `main > section > *` animate `y: -12, autoAlpha: 0` over 0.22s with `power2.in`, stagger 0.02.
  3. `setView(v)`.
  4. In, inside `useGSAP` keyed on `view`: `y: 20 → 0, autoAlpha` over 0.5s with `power3.out`, stagger 0.05.
  5. Run `ScrollTrigger.refresh()` after it.
- After **List gift,** the new tag flies in at the top of My gifts with `scale: .9, rotate: -4 → 0` and `back.out(1.7)`.

**4. Lenis**
```js
const lenis = new Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 1, syncTouch: false });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);
```
- Import `lenis/dist/lenis.css`.
- Add `data-lenis-prevent` to `<select>` elements and any scrollable list.
- Create Lenis only inside the `(prefers-reduced-motion: no-preference)` branch of `gsap.matchMedia`, and destroy it on cleanup.

**5. Fallbacks**
- **`prefers-reduced-motion: reduce`:**
  - Turn off Lenis and don't mount the canvas, so the static `hero.png` shows.
  - Use `gsap.set` for every end state: the ribbon is fully drawn, views switch instantly and there are no reveals.
  - Keep the existing CSS kill rule.
- **Mobile, `(max-width: 767px), (pointer: coarse)`:**
  - Don't mount the canvas; the static image gets the same `uReveal` feel through a CSS `clip-path: inset(100% 0 0 0) → inset(0)` tween.
  - There's no tilt or satellites, and Lenis falls back to native touch scrolling.
  - Keep the SplitText intro, the reveals and the ribbon draw, with durations ×0.7.
- **No WebGL or a texture error:** keep the `<img>`. Wrap the canvas in an error boundary that renders `null`.
- **Hover:** cards lift 2px with the lift shadow (CSS, 180ms) and buttons press to 0.98. Nothing loops except the subtle sway and bob, which run only while the hero is visible. There's no cursor follower and no scroll-jacking.

## Copy rules
- Use no eyebrows, no "AI-powered" and no emoji. Each section gets one h2 and the UI says the rest.
- **Headline:** "Be the *real* Santa." Alternates are "The third pressure cooker has a home." and "Give it to someone who'll use it."
- **Subline:** "Swap the gifts you won't use for ones you will. We match by who'll use it, not by price."
- **Buttons:** "List a gift" and "See swaps". The logo and `<title>` change from "Regift" to "The Real Santa". Use "Someone not on The Real Santa" in the giver select.
- Status line examples: "3 matches for you" and "No matches yet".

## Remove from the current code
- **`pixel.jsx`:** delete the file and its import. Remove `<Snowfall />`, all `<Cap … />`, all `<Flake />`, and the per-letter `.capped` spans in the h1, which become plain text with an `<em>`.
- **CSS:** remove the `--ice-*`, `--steel-400`, `--blue-*`, `--navy-*`, `--soft-ink`, `--success` and `--mono` tokens. Also remove `.snowfall`, `.capped`, `.cap*`, `.flake`, `@keyframes flake`, `.f1`, `.f2`, `.f3`, `.wordmark`, `.badge` (the glass, blur and float), `@keyframes float`, `.strip`, `.tag.free`, `.kind`, the footer `.cap` rules, and the body gradient.
- **Type:** remove every `text-transform: uppercase`, every `letter-spacing: 0.1em`-style tracking, and all JetBrains Mono and Unbounded use, including in the font `<link>`.
- **Shapes:** replace the flat `0 8px 0` card shadows and the 10px button radii with borders and pills.

## Responsive
| | Desktop ≥1024 | Tablet 768–1023 | Mobile <768 |
| --- | --- | --- | --- |
| Hero | Copy in columns 1–7, image overlapping, tag rotated over the image | Stacked, image overlapping the h1 bottom by 72px | Stacked, image full width, tag below |
| Nav | Logo with the segmented tabs on the right | Same | The logo stays in a 60px top bar. The tabs move to a fixed bottom bar: `bottom: 12px; inset-inline: 12px`, `--ink` track and paper text, with `padding-bottom: env(safe-area-inset-bottom)`. Add 96px bottom padding to the body. |
| Form | 5/7 split | 1 column, drop zone 16:9 | 1 column, fields 1 column |
| Item grid | 4 columns | 2–3 columns | 2 columns at `minmax(150px,1fr)`, 14px thumb text, hide the hole |
| Swap flow | Horizontal with the ribbon | Horizontal with the ribbon | Vertical steps. `.loop` becomes a left bracket: `width: 20px; border: 2px solid; border-right: 0; border-radius: 20px 0 0 20px`, running from the last step back up to the first. The arrows become `ArrowDown`. |

Keep tap targets at 44px or more and the body at 16px or more on mobile. Test at 375, 768, 1280 and 1440.

**One screen per section (hard rule).** Every section must fit in one screen: its heading and its whole card or form visible at once, between the nav and the mobile bottom tab bar, with no scrolling. This covers List a gift, login and sign-up, Edit profile, the account card, the wants card, every swap and request card, and dialogs. Long lists (the Browse grid, requests, swaps) may scroll, but each card in them must fit. Check it on short laptop screens too (1536×730, 1280×800) and on phones (375×667, 390×844). Adding a field must not break it: compress spacing or use columns instead.
