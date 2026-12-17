import { useEffect, useRef } from 'react';
import { reducedMotion } from './motion';

// Paper-cut snowflakes drifting down the whole site, on a fixed layer over the page (under the nav).
// Six arms with little branches, cut from the site's own papers: mostly kraft, some pine and sindoor.
// Scrolling lifts them a little, so they feel like they're in the air in front of the page.
// Reduced motion: drawn once, still.
const PAPERS = ['#b89c70', '#b89c70', '#b89c70', '#c7ad83', 'rgba(31, 77, 58, 0.55)', 'rgba(179, 48, 26, 0.6)'];
export default function Snow() {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    let w, h, flakes, raf = 0, last = performance.now(), lastY = scrollY;

    const make = (y) => ({
      x: Math.random() * w,
      y,
      r: 7 + Math.random() * 9,
      speed: 10 + Math.random() * 18,
      sway: 0.4 + Math.random() * 0.8,
      phase: Math.random() * Math.PI * 2,
      angle: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.4,
      color: PAPERS[Math.floor(Math.random() * PAPERS.length)],
    });
    const draw = (f) => {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.angle);
      ctx.strokeStyle = f.color;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -f.r);
        ctx.moveTo(0, -f.r * 0.55);
        ctx.lineTo(-f.r * 0.28, -f.r * 0.8);
        ctx.moveTo(0, -f.r * 0.55);
        ctx.lineTo(f.r * 0.28, -f.r * 0.8);
      }
      ctx.stroke();
      ctx.restore();
    };
    const paint = () => {
      ctx.clearRect(0, 0, w, h);
      flakes.forEach(draw);
    };
    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      flakes = Array.from({ length: Math.max(8, Math.round(w / 95)) }, () => make(Math.random() * h)); // ~15-20 on a wide screen, 8 on a phone
      paint();
    };
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const lift = (scrollY - lastY) * 0.35; // parallax: page scrolls a lot, the flakes a little
      lastY = scrollY;
      for (const f of flakes) {
        f.phase += dt * f.sway;
        f.y += f.speed * dt - lift * (f.r / 16);
        if (f.y + f.r < 0) f.y += h + 2 * f.r; // lifted off the top: come back in at the bottom
        f.x += Math.sin(f.phase) * 12 * dt;
        f.angle += f.spin * dt;
        if (f.y - f.r > h) Object.assign(f, make(-f.r));
      }
      paint();
      raf = requestAnimationFrame(tick); // the browser pauses this in background tabs
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    if (reducedMotion()) return () => ro.disconnect();

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return <canvas ref={ref} className="snow" aria-hidden="true" />;
}
