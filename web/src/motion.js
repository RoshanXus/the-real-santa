import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

gsap.registerPlugin(ScrollTrigger, useGSAP);

export { gsap, ScrollTrigger, useGSAP };
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// Desktop with a mouse: the only place the WebGL hero runs.
export const richMotion = () =>
  matchMedia('(min-width: 768px) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches;

let lenis = null;

// Smooth scroll, driven by GSAP's ticker so ScrollTrigger stays in sync. Off for reduced motion.
export function useLenis() {
  useEffect(() => {
    if (reducedMotion()) return;
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true, syncTouch: false });
    lenis.on('scroll', ScrollTrigger.update);
    const tick = (t) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenis = null;
    };
  }, []);
}

export function scrollToEl(el, offset = -88) {
  const top = el.getBoundingClientRect().top + scrollY + offset;
  if (!lenis) return window.scrollTo({ top });
  // Right after a view change the page may just have got shorter and the browser moved the scroll up, before Lenis
  // heard of it: measured from Lenis's old position, the target came out far too low and it landed at the bottom.
  // So start from where the page really is.
  lenis.resize();
  lenis.scrollTo(scrollY, { immediate: true });
  lenis.scrollTo(top, { duration: 1 });
}
