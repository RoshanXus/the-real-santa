import { useEffect, useRef, useState } from 'react';
import { gsap, reducedMotion, richMotion, useGSAP } from './motion';

// The felt Santa who keeps you company on the login and account screens. Four poses share one
// spot and crossfade: wave (hello), peek (covers his eyes while you type a password), cheer (you're
// in), sack (your gifts). He floats and breathes, hops when his pose changes, shakes his head at an
// error, leans toward the pointer, and says something in a gift-tag bubble.
export const POSES = ['wave', 'peek', 'cheer', 'sack'];
// Poses with a picture of their own; any other (sack) shows the wave, without a 404 on every load.
const DRAWN = ['wave', 'peek', 'cheer'];
const HO = ['Ho ho ho!', 'Merry swapping!', "I've got my eye on Browse for you.", 'Nice list material.'];

export default function Santa({ pose = 'wave', line, shake = 0, small }) {
  const box = useRef(null);
  const [said, setSaid] = useState(null);
  useEffect(() => setSaid(null), [line]);

  // Idle life: a slow float, a breath, and a shadow that shrinks as he rises.
  useGSAP(() => {
    if (reducedMotion()) return;
    const float = { duration: 1.9, yoyo: true, repeat: -1, ease: 'sine.inOut' };
    gsap.to('.santa-float', { y: -12, rotation: 1.2, ...float });
    gsap.to('.santa-shadow', { scaleX: 0.86, opacity: 0.45, ...float });
    gsap.to('.santa-breath', { scaleY: 1.018, scaleX: 0.994, transformOrigin: '50% 100%', duration: 1.5, yoyo: true, repeat: -1, ease: 'sine.inOut' });
  }, { scope: box });

  // A little hop whenever the pose changes.
  useGSAP(() => {
    if (reducedMotion()) return;
    gsap.timeline()
      .to('.santa-hop', { y: -20, scaleY: 1.05, scaleX: 0.96, duration: 0.18, ease: 'power2.out' })
      .to('.santa-hop', { y: 0, scaleY: 0.95, scaleX: 1.04, duration: 0.16, ease: 'power2.in' })
      .to('.santa-hop', { scaleY: 1, scaleX: 1, duration: 0.3, ease: 'elastic.out(1, 0.5)' });
  }, { scope: box, dependencies: [pose, said], revertOnUpdate: false });

  // Head shake on an error.
  useGSAP(() => {
    if (!shake || reducedMotion()) return;
    gsap.fromTo('.santa-hop', { rotation: 0 }, { keyframes: { rotation: [-6, 6, -4, 4, 0] }, duration: 0.5, ease: 'none' });
  }, { scope: box, dependencies: [shake], revertOnUpdate: false });

  // Lean toward the pointer (desktop with a mouse only).
  useEffect(() => {
    if (!richMotion()) return;
    const el = box.current.querySelector('.santa-tilt');
    const rx = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3' });
    const tx = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3' });
    // At most once a frame: a mouse can fire pointermove hundreds of times a second, and each one read the layout.
    let x = 0, raf = 0;
    const lean = () => {
      raf = 0;
      if (!box.current) return;
      const r = box.current.getBoundingClientRect();
      const d = Math.max(-1, Math.min(1, (x - (r.left + r.width / 2)) / innerWidth * 2));
      rx(d * 12);
      tx(d * 10);
    };
    const move = (e) => {
      x = e.clientX;
      if (!raf) raf = requestAnimationFrame(lean);
    };
    addEventListener('pointermove', move, { passive: true });
    return () => {
      removeEventListener('pointermove', move);
      cancelAnimationFrame(raf);
    };
  }, []);

  const poke = () => setSaid(HO[Math.floor(Math.random() * HO.length)]);
  const text = said ?? line;
  return (
    <div ref={box} className={`santa${small ? ' small' : ''}`}>
      {text && <p key={text} className="bubble" role="status">{text}</p>}
      <button type="button" className="santa-tilt" onClick={poke} aria-label="Santa">
        <span className="santa-shadow" />
        <span className="santa-float">
          <span className="santa-hop">
            <span className="santa-breath">
              {DRAWN.map((p) => (
                <img key={p} src={`/santa-${p}.webp`} alt="" draggable="false" decoding="async" className={p === (DRAWN.includes(pose) ? pose : 'wave') ? 'on' : ''} />
              ))}
            </span>
          </span>
        </span>
      </button>
    </div>
  );
}
