import { useState } from 'react';

// Paper-cut snowflakes drifting down the whole site, on a fixed layer behind the page.
// Six arms with little branches, cut from the site's own papers: mostly kraft, some pine and sindoor.
// Scrolling lifts them a little, so they feel like they're in the air in front of the page.
//
// All motion is CSS (transform, translate, rotate), so the compositor runs it off the main thread.
// An earlier <canvas> version redrew every frame in JavaScript and froze the page for ~280 ms on the first scroll.
// The scroll lift is a scroll-driven animation (see .snow-layer in styles.css); browsers without it skip only the lift.
// Reduced motion: the global rule in styles.css stops the animations, so the flakes stay where they start.
const PAPERS = ['#b89c70', '#b89c70', '#b89c70', '#c7ad83', 'rgba(31, 77, 58, 0.55)', 'rgba(179, 48, 26, 0.6)'];

function makeFlakes() {
  // They fall through 1.5 screens, so this many keeps ~15-20 on screen at once on a wide display, 8 on a phone.
  const count = Math.max(12, Math.round(innerWidth / 65));
  const fall = innerHeight * 1.5; // px a flake travels: the viewport plus the lift and a margin
  return Array.from({ length: count }, (_, i) => {
    const r = 7 + Math.random() * 9;
    const duration = fall / (10 + Math.random() * 18); // 10-28 px a second, like the canvas version
    return {
      id: i,
      near: r > 11, // bigger flakes sit nearer and lift more on scroll
      size: r * 2,
      left: Math.random() * 100,
      color: PAPERS[Math.floor(Math.random() * PAPERS.length)],
      fall: duration,
      delay: -Math.random() * duration, // start mid-fall, so the screen isn't empty on load
      sway: 3 + Math.random() * 5,
      spin: 20 + Math.random() * 40,
      reverse: Math.random() < 0.5,
      top: Math.random() * 100, // where it rests if motion is reduced
    };
  });
}

export default function Snow() {
  const [flakes] = useState(makeFlakes);
  const layer = (near) => (
    <div className={`snow-layer ${near ? 'near' : 'far'}`}>
      {flakes.filter((f) => f.near === near).map((f) => (
        <span key={f.id} className="flake" style={{
          left: `${f.left}%`, width: f.size, height: f.size, color: f.color, '--rest': `${f.top}%`,
          '--fall': `${f.fall}s`, '--delay': `${f.delay}s`, '--sway': `${f.sway}s`, '--spin': `${f.spin}s`,
          '--spin-dir': f.reverse ? 'reverse' : 'normal',
        }}>
          <svg viewBox="-16 -16 32 32"><use href="#flake" /></svg>
        </span>
      ))}
    </div>
  );
  return (
    <div className="snow" aria-hidden="true">
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <symbol id="flake" viewBox="-16 -16 32 32">
          <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke">
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <path key={a} transform={`rotate(${a})`} d="M0 0V-14M0 -7.7L-3.9 -11.2M0 -7.7L3.9 -11.2" vectorEffect="non-scaling-stroke" />
            ))}
          </g>
        </symbol>
      </svg>
      {layer(false)}
      {layer(true)}
    </div>
  );
}
