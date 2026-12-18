import { useEffect, useRef } from 'react';
import * as THREE from 'three';

// The hero cut-out on a shader plane: hangs from its ribbon and sways, bulges under the pointer,
// tilts toward it. Three smaller cut-outs drift behind with parallax. Desktop only (see richMotion).
const vertexShader = /* glsl */ `
uniform float uTime;
uniform float uHover;
uniform vec2 uMouse;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec3 p = position;
  p.x += sin(uTime * .7 + uv.y * 2.) * .02 * (1. - uv.y);
  vec2 d = uv - uMouse;
  p.z += exp(-dot(d, d) * 14.) * .08 * uHover;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`;
const fragmentShader = /* glsl */ `
uniform sampler2D uTex;
varying vec2 vUv;
void main() {
  vec4 c = texture2D(uTex, vUv);
  if (c.a < .02) discard;
  gl_FragColor = c;
  #include <colorspace_fragment>
}`;

// The fairy lights wound round the stack: same bend as the stack, bulbs twinkle out of step.
// Bulbs and halos are the only bright pixels in lights.svg (the wire is dark), so brightness picks them out.
const lightsFragment = /* glsl */ `
uniform sampler2D uTex;
uniform float uTime;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec4 c = texture2D(uTex, vUv);
  if (c.a < .02) discard;
  float lit = smoothstep(.55, .8, dot(c.rgb, vec3(.299, .587, .114)));
  float twinkle = .6 + .4 * sin(uTime * 2.2 + hash(floor(vUv * vec2(12., 30.))) * 6.283);
  c.a *= mix(1., twinkle, lit);
  c.rgb *= 1. + .2 * lit * twinkle; // a touch brighter at the peak
  gl_FragColor = c;
  #include <colorspace_fragment>
}`;

// Offsets in hero-heights from the hero's centre; z behind it; p = parallax factor.
const SATELLITES = [
  { url: '/controller.webp', x: 0.38, y: 0.36, z: -0.6, h: 0.12, p: 0.5 },
  { url: '/vr.webp', x: 0.44, y: -0.06, z: -1.0, h: 0.11, p: 0.8 },
  { url: '/drone.webp', x: -0.44, y: 0.36, z: -1.4, h: 0.1, p: 1.2 },
];

export default function HeroScene({ onReady }) {
  const ref = useRef(null);

  useEffect(() => {
    const box = ref.current;
    const img = box.parentElement.querySelector('.hero-img');
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      return; // no WebGL: the <img> stays
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    box.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
    camera.position.z = 5;
    const uniforms = {
      uTex: { value: null }, uTime: { value: 0 }, uHover: { value: 0 }, uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    };
    const hero = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1, 48, 60),
      new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true }),
    );
    scene.add(hero);
    const lights = new THREE.Mesh(
      hero.geometry,
      new THREE.ShaderMaterial({
        uniforms: { ...uniforms, uTex: { value: null } },
        vertexShader, fragmentShader: lightsFragment, transparent: true,
      }),
    );
    lights.position.z = 0.002;
    lights.visible = false; // until its texture loads
    hero.add(lights);
    const sats = SATELLITES.map((s) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true }));
      scene.add(mesh);
      return { ...s, mesh };
    });

    // Fit the hero plane exactly over the <img> so the crossfade doesn't jump.
    let unit = 1, H = 1, cx = 0, cy = 0;
    const layout = () => {
      const w = box.clientWidth, h = box.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      unit = (2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(15))) / h;
      H = img.offsetHeight * unit;
      // img and .gl share an offsetParent (.hero-art); .gl bleeds past it, so subtract its offset.
      cx = (img.offsetLeft - box.offsetLeft + img.offsetWidth / 2 - w / 2) * unit;
      cy = -(img.offsetTop - box.offsetTop + img.offsetHeight / 2 - h / 2) * unit;
      hero.scale.set(img.offsetWidth * unit, H, 1);
      hero.position.set(cx, cy, 0);
      for (const s of sats) {
        const t = s.mesh.material.map?.image;
        s.mesh.scale.set(t ? (s.h * H * t.width) / t.height : 0, s.h * H, 1);
      }
    };
    const ro = new ResizeObserver(layout);
    ro.observe(box);

    const mouse = new THREE.Vector2(), target = { hover: 0 };
    // A mouse can fire pointermove hundreds of times a second. Keep only the latest position and
    // read the layout once per frame, in frame(), instead of twice per event.
    let pointer = null;
    const onMove = (e) => { pointer = { x: e.clientX, y: e.clientY }; };
    const aim = () => {
      if (!pointer) return;
      const r = box.getBoundingClientRect(), i = img.getBoundingClientRect();
      mouse.set(((pointer.x - r.left) / r.width) * 2 - 1, ((pointer.y - r.top) / r.height) * 2 - 1);
      const u = (pointer.x - i.left) / i.width, v = 1 - (pointer.y - i.top) / i.height;
      target.hover = u > 0 && u < 1 && v > 0 && v < 1 ? 1 : 0;
      uniforms.uMouse.value.set(u, v);
      pointer = null;
    };
    addEventListener('pointermove', onMove, { passive: true });

    const clock = new THREE.Clock();
    let raf = 0, visible = true;
    const frame = () => {
      aim();
      const t = clock.getElapsedTime();
      uniforms.uTime.value = t;
      uniforms.uHover.value += (target.hover - uniforms.uHover.value) * 0.08;
      hero.rotation.y += (mouse.x * 0.14 - hero.rotation.y) * 0.08;
      hero.rotation.x += (mouse.y * 0.08 - hero.rotation.x) * 0.08;
      sats.forEach((s, i) => {
        s.mesh.position.set(
          cx + s.x * H - mouse.x * 0.05 * s.p,
          cy + s.y * H + Math.sin(t * 0.6 + i) * 0.03 + mouse.y * 0.04 * s.p,
          s.z,
        );
      });
      renderer.render(scene, camera);
      raf = visible ? requestAnimationFrame(frame) : 0;
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(frame);
    });

    const loader = new THREE.TextureLoader();
    const load = (url) => loader.loadAsync(url).then((t) => ((t.colorSpace = THREE.SRGBColorSpace), t));
    let alive = true;
    load('/lights.svg')
      .then((t) => {
        if (!alive) return t.dispose();
        lights.material.uniforms.uTex.value = t;
        lights.visible = true;
      })
      .catch(() => {}); // no lights: the stack still renders
    Promise.all([load('/hero.webp'), ...sats.map((s) => load(s.url))])
      .then(([tex, ...maps]) => {
        if (!alive) return;
        uniforms.uTex.value = tex;
        maps.forEach((m, i) => (sats[i].mesh.material.map = m));
        layout();
        frame();
        io.observe(box);
        onReady();
      })
      .catch(() => {}); // texture failed: keep the <img>

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      removeEventListener('pointermove', onMove);
      scene.traverse((o) => {
        o.geometry?.dispose();
        o.material?.map?.dispose();
        o.material?.dispose();
      });
      uniforms.uTex.value?.dispose();
      lights.material.uniforms.uTex.value?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [onReady]);

  return <div ref={ref} className="gl" aria-hidden="true" />;
}
