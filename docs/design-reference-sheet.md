# Winter pixel-snow website: design reference sheet

Dec 17, 2026 · @Roshan

## How to use this sheet

Build a light-blue, pixel-snow winter website. About 70% of the style comes from Reference A and 30% from Reference B. Follow the tokens and rules below exactly, and treat anything not listed as your call, as long as it stays in this style.

- **Reference A (main, about 70%):** the *Winter Hacks* hackathon landing page (AWS Builder Center × Bharat Builds). It has a pale sky-blue background, square pixel snow falling, white pixel snow piled on top of a huge navy headline and on cards, monospace pill chips, a frosted-glass info bar and a white team card with a green status strip. If you have the screenshot, attach it.
- **Reference B (secondary, about 30%):** [Peakline snowboarding website by Peno Lab on Dribbble](https://dribbble.com/shots/27574375-Snowboarding-Website-Design-Outdoor-Sports-E-commerce-Website). It has a full-bleed action photo of a rider bursting through snow and a giant condensed navy headline with snow spray on the letters. Its other features are a round blue arrow button, a tilted glass temperature badge, a 4.9/5 rating with avatars, and a white section heading with a small tilted photo set inline.

| Take from A (main) | Take from B (accent) |
| --- | --- |
| Sky-blue page background and square pixel snowfall | One full-bleed action-photo band with snow-burst bokeh |
| Huge heavy wordmark with pixel snow caps on top | Giant condensed headline with snow spray on the letters |
| Monospace pill chips and uppercase eyebrow labels | Round arrow CTA button overlapping the headline |
| Frosted-glass info bar and white cards with snow caps | Tilted glass badges (like −18°C) and rating with avatars |
| Spinning 8-bit snowflake icons | Section headings with a small tilted photo inline |
| Clean nav with mono links | Deep navy and steel-blue palette accents |

## Design direction

The mood is a cold, bright winter morning with a retro 8-bit feel: playful pixel snow over clean, confident editorial layouts. It should feel festive and fun without being cheesy, and premium without being corporate.

- **Keywords:** pixel winter, 8-bit snow, crisp, airy, bold, editorial, festive, high-energy.
- **Feel:** a calm, frosty background, then bold navy type and one energetic action-photo moment.
- **Not:** red-and-green Christmas clichés, Santa clip art, glitter, dark night skies or neon.
- **Pixel rule:** snow, snow caps and snowflake icons are pixel-sharp (square, stepped edges). Text, cards and photos stay smooth and modern. This contrast is the signature of the style.

## Color palette

The palette is mostly pale ice blues with deep navy text. Bright blue is for actions, and green appears only for success states. The hex values from Reference B come from the [Dribbble shot’s palette](https://dribbble.com/shots/27574375-Snowboarding-Website-Design-Outdoor-Sports-E-commerce-Website). The Reference A values are matched from the screenshot by eye, so they are approximate.

| Token | Hex | Use |
| --- | --- | --- |
| `--ice-50` | #F4FAFE | Snow caps, white cards, input fields |
| `--ice-100` | #E7F2FA | Page background top, light sections |
| `--ice-200` | #CFE6F6 | Page background middle, pill chip fill |
| `--ice-300` | #A2C6E2 | Page background bottom, borders, shadow row under snow caps |
| `--steel-400` | #5B93BF | Secondary text on photos, icons, disabled buttons |
| `--blue-500` | #2F7FE0 | Pixel snowflake icons, links, countdown numbers |
| `--blue-600` | #155AA0 | Primary buttons, round arrow CTA |
| `--navy-800` | #183E69 | Condensed photo headline, hover on buttons |
| `--navy-900` | #0F1B33 | Main wordmark and headings |
| `--ink` | #0A0A15 | Body text |
| `--success` | #0B8A2E | Status strip (“You can now take part”), success toasts |
| `--wood` | #B37542 | Rare warm accent (one badge or a tiny highlight at most) |

**Page background:** a vertical gradient from `--ice-100` at the top through `--ice-200` to `--ice-300` at the bottom, with no texture.

**Glass:** `rgba(255,255,255,0.35)` fill, a 12px blur and a 1px `rgba(255,255,255,0.6)` border.

## Typography

The type system uses four free Google Fonts, each with one job: a heavy wide display font for the wordmark, a condensed font for photo headlines, a monospace font for labels and a clean sans for reading.

| Role | Font | Weight | Size (desktop / mobile) | Letter-spacing | Case |
| --- | --- | --- | --- | --- | --- |
| Hero wordmark (like “WINTER HACKS”) | Unbounded | 900 | 160px / 64px, line-height 0.9 | -0.02em | UPPERCASE |
| Photo-band headline (like “CARVE HARD”) | Anton | 400 | 180px / 72px, line-height 0.88 | 0 | UPPERCASE |
| Section headings | Unbounded | 700 | 56px / 32px | -0.01em | Sentence case |
| Eyebrows, chips, nav, labels | JetBrains Mono | 500 | 14px / 12px | 0.12em | UPPERCASE |
| Big numbers (countdown, stats, 4.9/5) | JetBrains Mono | 600 | 40px / 28px | 0 | — |
| Body and intro text | Inter | 400 (lead 500) | 18–22px / 16–18px, line-height 1.5 | 0 | Sentence case |
| Buttons | Inter | 600 | 16px | 0 | Title case |

- In the intro paragraph, bold the key sentence in `--navy-900` (like “The top 10 students get…”) and keep the rest in a softer ink.
- An eyebrow line looks like `IN COLLABORATION WITH AWS BUILDER CENTER ————` with a thin 1px rule running to the right.

## Signature effects

The site has nine signature effects. The first five give it its identity (from Reference A) and must appear. Effects 6 and 7 appear only in the photo band (from Reference B). Effects 8 and 9 are small motion details.

1. **Pixel snowfall (whole page).** Draw falling *square* snow on a fixed full-screen canvas behind the content, with `pointer-events: none`.
   - Particles are 2–5px squares in white at 60–100% opacity, with no blur and no round flakes.
   - Use two depth layers: small, slow particles behind and larger, faster ones in front. They fall 20–60px/s with a slight sideways drift.
   - Use about 120 particles on desktop and 50 on mobile.
   - Either use the tsParticles snow preset with `shape: square`, or write a small custom canvas loop.
2. **Pixel snow caps.** Pile white pixel snow on the *top edge* of the hero wordmark letters, cards, the info bar, the team card and section dividers.
   - Build each cap as an SVG with `shape-rendering: crispEdges` on a 4px grid. Heights vary irregularly from 4px to 16px, with small lumps and drips.
   - Fill with `--ice-50` and add one 4px shadow row in `--ice-300` underneath.
   - Position it absolutely at the top, overlapping the element by a few pixels.
   - Each cap should look slightly different (seeded random). Never use a straight even line.
3. **8-bit snowflake icons.** Scatter 4–6 blocky pixel snowflakes per screen in `--blue-500` with a 2px white pixel outline, sized 32–56px.
   - Each one rotates slowly (one turn every 20–30s) and bobs 6px up and down.
   - Place them at the edges, never on top of text.
4. **Frosted glass.** Use the glass token (see the color palette) on the info bar (WHEN / WHERE / TEAMS), the chips and the floating badges. Use a 16px radius on bars and full pill radius on chips.
5. **Monospace pill chips.** These are status chips like `EVENT 03 · BHARAT BUILDS TOUR`, `⏱ ENDS IN 3 DAYS, 13 HOURS` and `👥 21,846 REGISTERED`.
   - Give them a glass fill, a 1px white border, 10px × 18px padding and uppercase mono text.
   - Numbers inside chips are `--blue-500`.
   - The countdown ticks live.
6. **Snow-spray headline over the photo (photo band only).** Set the giant condensed headline in `--navy-800` over a full-bleed action photo. The subject (a rider or a person) is a cutout layered *in front of* part of the text.
   - Add a white snow-spray texture to the lower half of the letters with a CSS `mask-image` or an overlaid PNG of spray.
   - Scatter soft, blurred white bokeh balls of 8–40px around the subject. This is the only place where round, soft snow is allowed.
7. **Tilted glass badges (photo band, and optionally the hero).** Small glass cards rotated -8° to +8° show one fact, like `−18°C` or `₹10 LAKH PRIZES`. Give them a big mono number and a tiny label underneath, and float them 6px up and down slowly.
8. **Round arrow CTA.** Make a 72–96px `--blue-600` circle with a white ↗ arrow that overlaps the headline. On hover the arrow rotates 45° and the circle scales to 1.06.
9. **Motion basics.**
   - Cards lift 4px on hover and their shadow grows.
   - Sections fade up 16px over 400ms when scrolled into view.
   - Buttons darken by one shade on hover.
   - With `prefers-reduced-motion`, stop the snowfall, rotation and floating.

## Components

Every component is either white or glass on ice blue, with navy text. Snow caps go on any component marked “yes”.

| Component | Look | Snow cap |
| --- | --- | --- |
| Top nav | White bar 72px tall, logo left, uppercase mono links with 32px gaps, primary button and avatar with name on the right | No |
| Pill chip | Glass, full radius, mono uppercase 14px, optional leading icon, numbers in `--blue-500` | Optional (small) |
| Primary button | `--blue-600` fill, white Inter 600, 10px radius, 48px tall | No |
| Secondary button | White fill, 1px `--ice-300` border, navy text | No |
| Round arrow CTA | 72–96px `--blue-600` circle with a white ↗ arrow | No |
| Info bar | Glass, 16px radius, 3 equal columns split by 1px white lines; each column has a mono label with an icon (WHEN / WHERE / TEAMS) and a bold Inter value | Yes |
| Status / team card | White, 4px radius, sharp shadow `0 8px 0 rgba(15,27,51,0.06)`, green `--success` top strip with a ✓ and mono uppercase text, a code tag in a blue dashed box, a bold title with an edit pencil, member rows with a `LEADER` mono tag, an email input with a button, and small grey helper text | Yes |
| Feature card | White, 16px radius, icon, Unbounded 700 title, Inter body, mono tag at the bottom | Yes |
| Tilted glass badge | Glass, rotated ±8°, big mono number with a tiny label | No |
| Rating block | “4.9/5” in big mono, one line of small text, 3 overlapping round avatars and a blue “+” circle | No |
| Inline photo chip | A small 80×56px rounded photo, tilted -6°, sitting inside a heading line (like “\[photo\] Built for stability”) | No |
| FAQ item | White row, mono number, Inter question, + icon that turns into × | No |
| Footer | `--navy-900` background, white text, a thick pixel snow pile along the top edge | Yes (big) |

## Page sections

The page has eight sections, from top to bottom. Swap the placeholder text in \[brackets\] for your own project.

1. **Nav:** the logo, 4–6 mono links and a primary button.
2. **Hero (Reference A layout).**
   - The left 7 columns hold, from top to bottom: a row of 3 pill chips, the giant two-line wordmark \[PROJECT NAME\] with pixel snow caps, an eyebrow line, a 3–4 line intro with one bold sentence, and the glass info bar.
   - The right 5 columns hold the white status/team card, with one tilted glass badge overlapping its corner.
   - Snowflake icons sit at the far left and far right edges.
3. **Photo band (Reference B).**
   - A full-bleed action photo fits your theme (a snowboarder, a person in the snow, or your product in a winter scene).
   - Show the giant Anton headline over two lines, like “\[VERB\] HARD. / \[VERB\] FAST.”, with the subject breaking in front of the letters and the round arrow CTA overlapping the second line.
   - Put the rating block top-left, a tilted −18°C-style badge top-right and a 4-line description on the right.
   - Add the snow-spray and bokeh effects here.
4. **Features:** a heading with an inline tilted photo chip (like “\[photo\] Built for \[benefit\]”), then 3 or 4 feature cards with snow caps.
5. **Stats strip:** 3 or 4 big mono numbers with small mono labels in a glass bar (for example prizes, registrations, days and teams).
6. **Timeline or products** (pick one for your project):
   - a horizontal schedule, with dated pixel-snowflake markers on a dashed line, or
   - a product grid of white cards on ice blue.
7. **FAQ:** 5–8 accordion items.
8. **Final CTA and footer:** a big Unbounded line, a primary button, then the navy footer with a thick pixel snow pile on top.

## Layout and responsive rules

The layout is a 12-column grid with 1200px of content inside a 1440px max width, with lots of breathing room.

| Setting | Desktop (≥1024px) | Tablet (768–1023px) | Mobile (<768px) |
| --- | --- | --- | --- |
| Grid | 12 columns, 24px gutters | 8 columns, 20px gutters | 4 columns, 16px gutters |
| Side padding | 120px | 48px | 20px |
| Section spacing | 120px | 96px | 72px |
| Hero | 7 + 5 columns side by side | Stacked; the card goes under the info bar | Stacked; the wordmark fills the width |
| Info bar | 3 columns in one row | 3 columns in one row | 1 column, 3 rows |
| Photo band height | 720px | 600px | 520px, subject centered |
| Snow particles | 120 | 80 | 50 |

Use an 8px spacing scale (8, 16, 24, 32, 48, 64, 96, 120). Keep tap targets at least 44px. Keep text contrast at 4.5:1 or higher, so on photos put text on a subtle navy gradient where needed.

## Tech stack

Keep the stack light. A single HTML/CSS/JS page is fine, and so is React + Tailwind.

| Need | Use |
| --- | --- |
| Pixel snowfall | [tsParticles snow preset](https://particles.js.org/demos/recipes/snow) with square particles, or a custom `<canvas>` loop |
| Snow caps and snowflake icons | Inline SVG with `shape-rendering: crispEdges`, generated by a small seeded-random function |
| Fonts | Google Fonts: Unbounded, Anton, JetBrains Mono, Inter |
| Icons | Lucide (thin line icons for calendar, globe, users, timer, copy, info) |
| Glass | CSS `backdrop-filter: blur(12px)` with the `-webkit-` prefix |
| Scroll reveal | IntersectionObserver (no heavy animation library needed) |
| Hosting | Netlify, Vercel or AWS Amplify |

Don’t use 3D libraries or video backgrounds, and don’t add more than one particle system.

## Do and don’t

Check the finished page against this list before calling it done.

**Do**

- [ ] Make the snow, caps and snowflakes pixel-sharp, with square, stepped edges
- [ ] Give every snow cap its own irregular shape
- [ ] Keep the page mostly ice blue, with navy type doing the heavy lifting
- [ ] Use one big photo moment (the photo band) and keep the rest of the page clean
- [ ] Write every label, chip and nav link in uppercase mono with wide letter-spacing
- [ ] Turn off the motion when `prefers-reduced-motion` is set

**Don’t**

- [ ] Use round or blurry snow outside the photo band
- [ ] Use red and green Christmas colors, Santa clip art, glitter or gradients on text
- [ ] Use a dark background anywhere except the footer
- [ ] Use DM Mono or Archivo Expanded
- [ ] Add more than 4 fonts or more than one particle system
- [ ] Put snowflake icons or badges on top of body text

## Copy-paste prompt

Paste this whole sheet into the agent, followed by the prompt below. Fill in the \[brackets\] first.

```
Build a responsive landing page for [PROJECT NAME], [one line on what it is], following the design reference sheet above exactly.

Style: pixel-art winter. Pale ice-blue gradient background, square pixel snow falling across the whole page, white pixel snow caps piled on the hero wordmark, cards, info bar and footer, and spinning 8-bit snowflake icons at the edges. Huge Unbounded 900 navy wordmark, uppercase JetBrains Mono pill chips and labels, Inter body text, and a frosted-glass info bar.

Add one full-bleed action-photo band in the style of the Peakline Dribbble shot: a giant Anton navy headline with snow spray on the letters, the subject cutout in front of the text, a round blue arrow button overlapping it, a tilted glass temperature badge, and a 4.9/5 rating with avatars.

Sections in order: nav, hero (chips + wordmark + intro + info bar on the left, status card on the right), photo band, features with an inline photo heading, stats strip, [timeline OR product grid], FAQ, final CTA, navy footer with a snow pile.

Use only the hex codes, fonts, sizes and effects in the sheet. Make the snow pixel-sharp, keep motion off for prefers-reduced-motion, and make it work on mobile. Use placeholder photos from Unsplash until I give you real ones.
```
