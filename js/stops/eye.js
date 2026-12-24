/* An eye scan and what the model says about it. A big white eye reads each new scan with you. */
import { T, Kit, kit, put, dye, word, WHITE, INK, YELLOW } from '../kit.js';
import { paint, LIGHT } from '../light.js';
import { clamp, Spring, calm } from '../base.js';
import { setSlide } from '../page.js';
import { SIZE as S } from '../../engine/retina.js';

const NAMES = ['CNV', 'DME', 'Drusen', 'Normal'], SAYS = ['new blood vessels (CNV)', 'fluid (DME)', 'drusen', 'a healthy eye'], SICK = { Healthy: {}, Drusen: { drusen: .85 }, 'Fluid (DME)': { cysts: .85 }, 'Vessels (CNV)': { growth: .85 } };
const R = 4.2, EYE = [-9, 4.36, -4.4], barX = i => -1.8 + i * 3.3;

/** The ball from its front pole outwards: pupil, iris, white. */
const IRIS = LIGHT + /* glsl */`
float h(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float strand(float a, float n) { a = fract(a) * n; float i = floor(a), f = fract(a); return mix(h(i + n), h(mod(i + 1., n) + n), f * f * (3. - 2. * f)); }
void main() {
  float r = (1. - vUv.y) * 3.14159, a = vUv.x, e = fwidth(r), t = clamp((r - .19) / .31, 0., 1.), f = strand(a + .004 * sin(r * 34.), 120.) * .6 + strand(a - .003 * sin(r * 21.), 53.) * .4;
  vec3 ray = mix(vec3(.227, .251, .294), vec3(.765, .788, .82), smoothstep(.2, .85, f) * mix(1., .55, t) + .16 * smoothstep(.12, 0., abs(t - .3))) * mix(1., .4, smoothstep(.7, 1., t));
  vec3 c = mix(vec3(.137, .149, .173), mix(ray, vC * mix(.72, 1., smoothstep(-.1, .95, dot(normalize(vN), uSun))), smoothstep(.485, .515, r)), smoothstep(.19 - e, .19 + e, r));
  oC = vec4(lit(c, normalize(vN), 0.), 1.);
}`;
/** The old scan, the new one, and the line between them. */
const SCAN = LIGHT + /* glsl */`
uniform sampler2D uOld, uNew; uniform float uAt;
void main() {
  vec2 q = vec2(vUv.x, .735 - vUv.y * .5); float v = vUv.x < uAt ? texture(uNew, q).r : texture(uOld, q).r; vec3 c = mix(vec3(.137, .149, .173), vec3(1.), v);
  oC = vec4(lit(uAt < 1. && abs(vUv.x - uAt) < .004 ? vec3(1., .769, 0.) : c, normalize(vN), 1.), 1.);
}`;

export default function eye(s) {
  s.add(kit(k => k.ring(1.95, .3, WHITE, { x: EYE[0], y: .3, z: EYE[2], rx: Math.PI / 2 })));
  const ball = s.add(kit(k => k.add(new T.SphereGeometry(R, 96, 64).rotateX(Math.PI / 2), WHITE), paint({ frag: IRIS }))); ball.position.set(...EYE); ball.rotation.order = 'YXZ';
  // the panel
  const sheet = () => { const t = new T.DataTexture(new Uint8Array(S * S), S, S, T.RedFormat); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; }, u = { uOld: { value: sheet() }, uNew: { value: sheet() }, uAt: { value: 1 } }, stand = s.add(new T.Group()); stand.position.set(3.1, 0, -6); stand.rotation.y = -.1;
  const face = { y: 1.4, rx: -.16 }; stand.add(kit(k => { for (const x of [-4.6, 4.6]) k.cyl(.08, .08, 1.7, WHITE, { x, z: -.12 }, 14); k.in(face).box(12.2, 6.2, .24, INK); for (const y of [0, 6.12]) k.box(12.2, .08, .1, WHITE, { y, z: .15, r: 0 }); for (const x of [-6.06, 6.06]) k.box(.08, 6.2, .1, WHITE, { x, z: .15, r: 0 }); }), kit(k => k.in(face).add(new T.PlaneGeometry(12, 6), WHITE, { y: 3.1, z: .14 }), paint({ frag: SCAN, uniforms: u }), false));
  // the answer
  const bars = s.add(new Kit().box(.5, 1, .5, WHITE, { tint: 1, r: .012 }).many(4)), high = NAMES.map(() => new Spring(.12, 40, 13)); NAMES.forEach((n, i) => { dye(bars, i, WHITE); const m = s.add(word(n, 3.2, 1.2, { bg: null, fg: WHITE, size: .72 })); m.rotation.x = -Math.PI / 2; m.scale.y = 1.4; m.position.set(barX(i), .02, 2.8); });

  const q = s.$, sick = q('#e-sick'), keys = ['drusen', 'cysts', 'growth'], now = {}, yaw = new Spring(.9, 20, 9), tilt = new Spring(-.05, 20, 9), spot = new T.Vector3(); let worker, tried = false, busy = false, again = false, picked;
  sick.innerHTML = Object.keys(SICK).map(n => `<label><input type="radio" name="e-sick" value="${n}"><span>${n}</span></label>`).join('');
  const ask = () => { if (!worker) { if (tried) wake(); return; } if (busy) { again = true; return; } busy = true; worker.postMessage({ ...now, grain: .45 }); };
  const mark = n => { picked = n; const r = sick.querySelector(n ? `[value="${n}"]` : ':checked'); if (r) r.checked = !!n; };
  const choose = n => { mark(n); Object.assign(now, { drusen: 0, cysts: 0, growth: 0 }, SICK[n]); keys.forEach(k => setSlide(q('#e-' + k), now[k])); ask(); };
  const next = () => { const all = Object.keys(SICK); choose(all[(all.indexOf(picked) + 1) % 4]); };
  sick.addEventListener('change', e => choose(e.target.value)); keys.forEach(k => q('#e-' + k).addEventListener('input', e => { now[k] = +e.target.value; mark(keys.some(n => now[n]) ? '' : 'Healthy'); ask(); }));
  s.pick({ size: [7.4, 7.4, 7.4], at: EYE }, { click: next }); s.pick({ size: [12, 6.4, 1], at: [3.1, 4.4, -6.4] }, { click: next });
  /** Staged: the bars follow the sliders. The trained model isn't in this page. */
  function answer() {
    const { growth, cysts, drusen } = now, v = [growth, cysts, drusen, Math.max(.05, .9 - 3 * Math.max(growth, cysts, drusen))].map(x => x + .05), all = v.reduce((a, b) => a + b), best = v.indexOf(Math.max(...v)); v.forEach((x, i) => { high[i].to = .12 + x / all * 4.6; dye(bars, i, i === best ? YELLOW : WHITE); });
    const say = `This one shows ${SAYS[best]}.`; if (q('#e-say').textContent !== say) q('#e-say').textContent = say;
  }
  function hear({ data }) {
    if (u.uAt.value >= 1) { [u.uOld.value, u.uNew.value] = [u.uNew.value, u.uOld.value]; u.uAt.value = 0; }      // a scan that comes while the line is moving goes in behind it
    u.uNew.value.image.data.set(data); u.uNew.value.needsUpdate = true; busy = false; if (again) { again = false; ask(); }
  }
  /** The scans are drawn by a worker that is fetched on the first visit here. If it doesn't come, the next choice asks for it again. */
  function wake() { tried = true; worker = new Worker(new URL('../eye-worker.js', import.meta.url), { type: 'module' }); worker.onmessage = hear; worker.onerror = () => { worker = null; busy = again = false; q('#e-say').textContent = 'The scan did not load. Pick an eye to try again.'; }; ask(); }
  choose('Vessels (CNV)');
  return {
    sun: [46, 42], pool: 44, park: -7.5, view: { x: -1.7, y: 2.7, z: -2.5, yaw: 4, pitch: 26, w: 27, h: 17.5 },
    enter() { if (!worker) wake(); },
    step(dt, t) {
      const at = u.uAt, p = s.pointer, reading = at.value < 1; if (reading && (at.value = calm.matches ? 1 : Math.min(1, at.value + dt / 1.5)) === 1) answer();
      // it follows the line, then the pointer. Nobody pointing: it stays with the scan
      if (reading) { yaw.to = .55 + at.value * .55; tilt.to = -.08; } else if (p.seen && p.still < 5 && !calm.matches) { spot.set(...EYE).add(s.g.position).project(s.camera); yaw.to = .07 + clamp((p.x - spot.x) * 1.1, -.85, .95); tilt.to = -.42 - clamp((p.y - spot.y) * .7, -.6, .4); } else { yaw.to = .9 + (calm.matches ? 0 : Math.sin(t * .4) * .06); tilt.to = -.08; }
      ball.rotation.set(tilt.step(dt), yaw.step(dt), 0); high.forEach((h, i) => put(bars, i, { x: barX(i), z: 1.3, s: [1, h.step(dt), 1] }));
    },
  };
}
