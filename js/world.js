/* The coast: sheets of white card with the sea cut in steps, a road let into the top one, and the jeep. */
import { T, Kit, put, WHITE, GREY, INK, YELLOW } from './kit.js';
import { U, LIGHT, paint } from './light.js';
import { rnd } from './base.js';

export const GAP = 54, CLEAR = 20, stopX = i => i * GAP, BEND = 1.368 / GAP;      // the road bends with the stops: each keeps its distance to it when GAP changes
const coast = x => -17 + 2.2 * Math.sin(x * .023) + 1.2 * Math.sin(x * .061 + 1);
export const road = x => 10 + 1.3 * Math.sin(x * BEND + .6);
const ROAD = 2.9, SUNK = .16, SEA = -.72;

// ---------- the ground ----------
/** A sheet between two edges that follow the coast, with the cut side showing on either one. */
function sheet(length, y, from, to, drop, color) {
  const p = [], n = [], x0 = -420, x1 = length + 420, step = 3, quad = (a, b, c, d, normal) => { for (const q of [a, b, c, a, c, d]) { p.push(...q); n.push(...normal); } };
  for (let x = x0; x < x1; x += step) { const e = x + step, a = from(x), b = from(e), c = to(x), d = to(e); quad([x, y, a], [x, y, c], [e, y, d], [e, y, b], [0, 1, 0]); if (drop[0]) quad([x, y, a], [e, y, b], [e, y - drop[0], b], [x, y - drop[0], a], [0, 0, -1]); if (drop[1]) quad([x, y, c], [x, y - drop[1], c], [e, y - drop[1], d], [e, y, d], [0, 0, 1]); }
  const g = new T.BufferGeometry(), c = new T.Color(color); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('aC', new T.Float32BufferAttribute(p.map((_, i) => [c.r, c.g, c.b][i % 3]), 3)); g.setAttribute('aI', new T.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); return g;
}
/** The land takes its colour from the page, so the model has no edge: the page is its table. Between the stops, street lamps light the road. */
const LAMPS = GAP / 3, LAND = LIGHT + /* glsl */`uniform vec3 uLand; void main() {
  vec3 n = normalize(vN), base = vC * uLand, c = lit(base, n, 0.); float m = floor(vW.x / ${LAMPS}.), x = m * ${LAMPS}. + ${LAMPS / 2}., z = 10. + 1.3 * sin(x * ${BEND} + .6) - 2.8, off = abs(x - floor(x / ${GAP}. + .5) * ${GAP}.);
  c += base * vec3(1., .84, .5) * step(${CLEAR}., off) * exp(-dot(vW.xz - vec2(x, z), vW.xz - vec2(x, z)) * .06) * 1.6 * max(0., n.y) * (1. - smoothstep(uFog.x, uFog.y, vZ)); oC = vec4(c, 1.);
}`;
/** The sea has the depth lines of a chart, and they drift. */
const WATER = LIGHT + /* glsl */`uniform vec3 uLand;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
void main() {
  vec2 p = vW.xz; float d = -17. + 2.2 * sin(p.x * .023) + 1.2 * sin(p.x * .061 + 1.) - p.y, v = log(max(d, 1.) + 6.) * 3.1 + (noise(p * .035) + .5 * noise(p * .08 + 7.)) * .9 - uTime * .035, w = fwidth(v), line = 1. - smoothstep(w * .6, w * 1.7, abs(fract(v) - .5));
  vec3 c = lit(uLand * vec3(.8, .84, .9), vec3(0., 1., 0.), 0.); oC = vec4(c * (1. + 1.1 * line * smoothstep(.5, .1, w) * (1. - smoothstep(uFog.x, uFog.y, vZ))), 1.);
}`;
const land = { value: new T.Color(U.uPaper.value.r / U.uShade.value.r / 1.06, U.uPaper.value.g / U.uShade.value.g / 1.06, U.uPaper.value.b / U.uShade.value.b / 1.06) };
export function ground(scene, length) {
  const card = paint({ frag: LAND, uniforms: { uLand: land } }), add = (g, m = card, shadow = true) => { const o = new T.Mesh(g, m); o.frustumCulled = false; if (shadow) o.layers.enable(1); scene.add(o); }, edge = (far, wave, seed) => x => coast(x) - far - wave * Math.sin(x * .047 + seed) - wave * .5 * Math.sin(x * .113 + seed * 2);
  const shore = edge(-1.6, .5, 1), wet = edge(2.4, 1, 3), deep = edge(6.6, 1.7, 5);
  add(sheet(length, 0, shore, x => road(x) - ROAD, [.24, SUNK], '#ffffff')); add(sheet(length, -SUNK, x => road(x) - ROAD - .1, x => road(x) + ROAD + .1, [0, 0], '#e3e6ea')); add(sheet(length, 0, x => road(x) + ROAD, () => 150, [SUNK, 0], '#ffffff'));
  add(sheet(length, -.24, wet, x => shore(x) + .1, [.24, 0], '#fafbfc')); add(sheet(length, -.48, deep, x => wet(x) + .1, [.24, 0], '#f4f6f8')); add(sheet(length, SEA, () => -900, x => deep(x) + .1, [0, 0], '#ffffff'), paint({ frag: WATER, uniforms: { uLand: land } }));
  const dash = new Kit().box(1.5, .015, .1, '#7d8492', { r: 0 }), n = Math.ceil((length + 300) / 4.4), m = dash.many(n, undefined, false); for (let i = 0; i < n; i++) { const x = -150 + i * 4.4; put(m, i, { x, z: road(x), y: -SUNK, ry: -Math.atan(1.3 * BEND * Math.cos(x * BEND + .6)) }); } scene.add(m);
}

// ---------- the lamp over the model ----------
/** from: 0 is behind you, minus is left. up: how high it stands. Both in degrees. lean, if given, is a direction to turn towards, by lean.k. */
export function light([from, up], push = [0, 0], lean) { const a = (from + push[0]) * Math.PI / 180, b = (up + push[1]) * Math.PI / 180, s = U.uSun.value.set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)); if (lean?.k) s.lerp(lean, lean.k).normalize(); }

// ---------- lamps, islands ----------
/** keep(x) says whether a lamp may stand there. */
export function lamps(scene, length, keep) {
  const m = new Kit().cyl(.07, .05, 4.6, WHITE, {}, 10).box(.12, .07, 1.5, WHITE, { y: 4.56, z: .7 }).box(.16, .05, .6, '#ffe2a0', { y: 4.51, z: 1.1, glow: 1 }).many(Math.ceil((length + 160) / LAMPS)); for (let i = 0; i < m.count; i++) { const x = (i - 3) * LAMPS + LAMPS / 2, z = road(x) - 4.2; put(m, i, keep(x) && { x, z }); } scene.add(m);
}
/** Far islands, cut in layers like the hills on a site model. */
export function islands(scene, length) {
  const k = new Kit(), blob = (r, seed) => Array.from({ length: 40 }, (_, i) => { const a = i / 40 * Math.PI * 2, q = r * (1 + .16 * Math.sin(a * 2 + seed) + .09 * Math.sin(a * 3 + seed * 2.3) + .05 * Math.sin(a * 5 + seed * 4)); return [Math.cos(a) * q * 1.9, Math.sin(a) * q * .8]; });
  for (let i = 0; i < 10; i++) { const x = -120 + i * (length + 240) / 10 + rnd(i) * 40, z = -120 - rnd(i + 8) * 70, r = 16 + rnd(i + 4) * 15, n = 3 + Math.floor(rnd(i + 2) * 4); if (Math.abs(x - length) < 130) continue; for (let j = 0; j < n; j++) k.cut(blob(r * (1 - j / (n + .4)), i * 1.7 + j * .16), 1.3, WHITE, { x: x + j * r * .06, z, y: SEA + .65 + j * 1.3, rx: -Math.PI / 2, r: 0 }); }
  scene.add(k.mesh(undefined, false));
}

// ---------- a figure and the jeep ----------
/** Someone, as small as on an architect's model: a coat and a head. */
export const figure = (k, color = WHITE, o = {}) => k.in(o).cyl(.3, .17, 1.35, color, {}, 20).ball(.2, color, { y: 1.58 }, 16).out();
export function jeep() {
  const g = new T.Group(), k = new Kit(), dark = INK, Q = Math.PI / 2;
  k.box(3.4, .16, 1.02, dark, { y: .42 }).cut([[-1.74, .56], [-1.78, 1.2], [-.64, 1.2], [-.5, .88], [.18, .88], [.38, 1.25], [.66, 1.27], [.66, .56]], 1.38, YELLOW).cut([[.64, .64], [.64, 1.27], [1.62, 1.18], [1.74, 1.1], [1.74, .64]], 1.06, YELLOW).box(.12, .16, 1.5, dark, { x: 1.86, y: .5 }).box(.1, .14, 1.4, dark, { x: -1.84, y: .5 });
  for (let i = -2; i < 3; i++) k.box(.05, .27, .07, dark, { x: 1.74, y: .74, z: i * .12, r: 0 });
  for (const s of [1, -1]) {
    k.cyl(.12, .12, .06, '#fff1cc', { x: 1.73, y: .9, z: s * .41, rz: -Q, glow: 1 }, 20).cut([[.34, .5], [.34, .57], [.52, .6], [.78, 1.03], [1.6, 1.03], [1.84, .86], [1.79, .8], [1.58, .95], [.82, .95], [.6, .53]], .4, YELLOW, { z: s * .76, r: .015 }).cut([[-1.74, .84], [-1.68, 1.03], [-.7, 1.03], [-.52, .84], [-.58, .8], [-.74, .95], [-1.6, .95], [-1.67, .8]], .4, YELLOW, { z: s * .76, r: .015 });
    k.tube([[.54, 1.24, s * .6], [.4, 1.86, s * .6]], .035, dark, {}, 8).box(.46, .14, .46, dark, { x: -.14, y: .88, z: s * .31 }).box(.12, .56, .44, dark, { x: -.42, y: .94, z: s * .31, rz: .14 });
  }
  k.tube([[.4, 1.86, -.62], [.4, 1.86, .62]], .035, dark, {}, 8).tube([[-.62, 1.15, .6], [-.64, 1.8, .6], [-.64, 2, .4], [-.64, 2, -.4], [-.64, 1.8, -.6], [-.62, 1.15, -.6]], .045, dark, {}, 8).cyl(.42, .42, .24, dark, { x: -1.8, y: .98, rz: Q }, 28).cyl(.17, .17, .26, GREY, { x: -1.8, y: .98, rz: Q }, 20); g.add(k.mesh());
  const w = new Kit().cyl(.44, .44, .28, dark, { rx: Q, z: -.14 }, 32).cyl(.2, .2, .3, GREY, { rx: Q, z: -.15 }, 20).box(.06, .3, .31, dark, { y: -.15, r: 0 }).box(.3, .06, .31, dark, { y: -.03, r: 0 }), wheels = [[-1.16, .76], [-1.16, -.76], [1.18, .76], [1.18, -.76]].map(([x, z]) => { const m = w.mesh(); m.position.set(x, .44, z); g.add(m); return m; });
  g.scale.setScalar(1.3); return { group: g, wheels };
}
