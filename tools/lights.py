"""Wind a string of fairy lights around the hero gift stack.

Reads the stack's outline from hero.webp's alpha, then draws a helix around it seen slightly from
above: only the front half of each turn is drawn (it goes behind the stack at the edges), sagging
from left to right as it descends. Writes an SVG the same size as the image, so it overlays 1:1.

Usage: .venv/Scripts/python tools/lights.py web/public/hero.webp web/public/lights.svg
"""
import math
import sys

import numpy as np
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
alpha = np.array(Image.open(src).getchannel("A"))
H, W = alpha.shape

# Left/right edge of the stack on every row, smoothed so ribbons and the tag don't make the wire jump.
left = np.full(H, np.nan)
right = np.full(H, np.nan)
for y in range(H):
    xs = np.where(alpha[y] > 128)[0]
    if len(xs):
        left[y], right[y] = xs[0], xs[-1]


def smooth(a, k=45):
    out = np.empty_like(a)
    for y in range(H):
        w = a[max(0, y - k): y + k]
        w = w[~np.isnan(w)]
        out[y] = np.median(w) if len(w) else np.nan
    return out


left, right = smooth(left), smooth(right)
centre, radius = (left + right) / 2, (right - left) / 2

TOP, BOTTOM, TURNS = 0.2 * H, 0.86 * H, 3  # a light wrap: three loose loops
TILT = 0.2  # how much the front of each loop sags: we look at the stack slightly from above
SPACING = 58  # px along the wire between bulbs


def point(theta):
    base = TOP + (BOTTOM - TOP) * theta / (TURNS * 2 * math.pi)
    y = int(min(H - 1, max(0, base)))
    r = radius[y] * 1.03
    return centre[y] + r * math.sin(theta), base + TILT * r * math.cos(theta)


paths, bulbs = [], []
step = math.radians(2)
theta, n = -math.pi / 2, 0
while theta < TURNS * 2 * math.pi:
    # front half of this turn: cos(theta) > 0, from the left edge to the right edge
    seg, walked, last = [], SPACING / 2, None
    t = theta
    while t <= theta + math.pi:
        x, y = point(t)
        if not math.isnan(x):
            if last:
                walked += math.dist(last, (x, y))
            if walked >= SPACING and abs(math.sin(t)) < 0.9:
                walked = 0
                bulbs.append((x, y, 1.8 + (n * 0.53) % 1.4, -(n * 0.71) % 3.2))  # own pace and phase
                n += 1
            seg.append((x, y))
            last = (x, y)
        t += step
    if len(seg) > 1:
        paths.append("M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in seg))
    theta += 2 * math.pi

# Warm-white seed lights: a hot core fading to gold, with a soft halo. No sockets, no colours.
svg = [
    # rendered at 2x so the WebGL texture made from it stays sharp
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W * 2}" height="{H * 2}">',
    "<style>"
    ".w{fill:none;stroke:#6b4a2b;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;opacity:.85}"
    ".b{animation:t ease-in-out infinite}"
    "@keyframes t{0%,100%{opacity:1}50%{opacity:.5}}"
    "@media (prefers-reduced-motion:reduce){.b{animation:none}}"
    "</style>",
    "<defs>"
    '<radialGradient id="halo"><stop offset="0" stop-color="#ffe7a8" stop-opacity=".9"/>'
    '<stop offset=".35" stop-color="#ffd27a" stop-opacity=".4"/><stop offset="1" stop-color="#ffc85a" stop-opacity="0"/></radialGradient>'
    '<radialGradient id="core" cx=".45" cy=".4"><stop offset="0" stop-color="#fffdf4"/>'
    '<stop offset=".6" stop-color="#ffe9a6"/><stop offset="1" stop-color="#f3b33d"/></radialGradient>'
    "</defs>",
    *[f'<path class="w" d="{d}"/>' for d in paths],
]
for x, y, dur, delay in bulbs:
    svg.append(
        f'<g class="b" style="animation-duration:{dur:.2f}s;animation-delay:{delay:.2f}s" transform="translate({x:.1f} {y + 5:.1f})">'
        '<circle r="20" fill="url(#halo)"/><ellipse rx="4.5" ry="6" fill="url(#core)"/></g>'
    )
svg.append("</svg>")
open(dst, "w", encoding="utf-8").write("\n".join(svg))
print(dst, f"{len(paths)} loops, {len(bulbs)} bulbs")
