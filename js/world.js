/* The coast itself: sea, sand, road, palms, lamps, far shores, the hour of the day, and the jeep. */
import { T, Kit, kit, put, dye } from './kit.js';
import { U, SKY, LIGHT, paint } from './ink.js';
import { rnd, lerp, clamp, ease } from './base.js';

export const GAP = 72, stopX = i => i * GAP;
export const coast = x => -17 + 2.2 * Math.sin(x * .023) + 1.2 * Math.sin(x * .061 + 1), road = x => 10 + 1.3 * Math.sin(x * .019 + .6);
const LAMPS = 36, lampX = i => i * LAMPS + 18;

// ---------- the ground: every region is painted by its distance to the shore and the road ----------
const GROUND = LIGHT + /* glsl */`
uniform vec3 uSeaA, uSeaB, uSeaC, uGlintC; uniform vec2 uGlint; uniform vec3 uEye;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
void main() {
  vec2 p = vW.xz; float c = -17. + 2.2 * sin(p.x * .023) + 1.2 * sin(p.x * .061 + 1.), r = 10. + 1.3 * sin(p.x * .019 + .6), d = c - p.y, q = abs(p.y - r), glow = 0., id; vec3 col, up = vec3(0., 1., 0.);
  float swash = .8 + .8 * sin(uTime * .7 + p.x * .05) + .4 * sin(p.x * .5 + uTime * .4);
  if (d > swash) {
    id = .905; float wob = (noise(p * vec2(.12, .3)) - .5) * 3.; col = d + wob < 7. ? uSeaA : d + wob * 2.5 < 34. ? uSeaB : uSeaC;
    float ry = log(d + 5.) * 11., row = floor(ry), f = fract(ry) - .5, far = exp((row + .5) / 11.), len = 3. + far * .07, u = p.x / len + hash(vec2(row, 1.)) * 9. + uTime * (.03 + .03 * hash(vec2(row, 4.))), cell = floor(u), v = fract(u), w = fwidth(ry) * 1.1;
    float span = .16 + .34 * hash(vec2(cell, row)), on = step(hash(vec2(cell, row + 50.)), .42), bump = .18 * sin(v / span * 3.1416), line = on * step(v, span) * step(abs(f - bump), max(w, .035)); vec2 look = normalize(p - uEye.xz); float glint = smoothstep(.985, .9992, dot(look, uGlint)), h9 = hash(vec2(cell, row + 9.));
    float more = step(abs(v - .3 * h9), .05 + .2 * glint * h9) * step(hash(vec2(cell, row + 19.)), glint * 1.1) * step(abs(f + .2 - .14 * sin(v * 9.)), .05 + .09 * hash(vec2(row, cell))); col = mix(col, mix(vec3(1.), uSeaC * .55, step(.5, hash(vec2(row, 77.)))), line * .85); col = mix(col, uGlintC, more); glow = more * .8;
  } else if (d > swash - .7) { id = .915; col = vec3(1., 1., .98); }
  else if (d > -9.5 - 1.2 * sin(p.x * .13)) { id = .925; col = d > -1.6 + .8 * sin(p.x * .3) ? vec3(.86, .73, .54) : vec3(.965, .87, .67); vec2 g = p * .55, i = floor(g); col *= 1. - .16 * step(length(fract(g) - .3 - .4 * vec2(hash(i), hash(i + 4.))), .05) * step(.55, hash(i + 8.)); }
  else if (q < 3.1) { id = .945; col = vec3(.47, .5, .6); float dash = step(q, .11) * step(fract(p.x / 5.2), .5), side = step(abs(q - 2.75), .07); if (dash + side > 0.) { id = .955; col = vec3(1., .98, .9); } }
  else if (q < 3.65) { id = .965; col = vec3(.93, .91, .84); }
  else { id = .935; col = vec3(.56, .79, .43); vec2 g = p * .5, i = floor(g), f = fract(g) - .5 - (vec2(hash(i), hash(i + 5.)) - .5) * .6; float t = step(abs(abs(f.x) - (f.y + .12) * -.55 - .02), .02) * step(abs(f.y), .1) * step(.62, hash(i + 2.)); col = mix(col, vec3(.3, .58, .32), t); if (noise(p * .06) > .62) col = mix(col, vec3(.66, .84, .45), 1.); }
  float n = floor(p.x / ${LAMPS}.), lx = n * ${LAMPS}. + 18., lz = 10. + 1.3 * sin(lx * .019 + .6) - 4.6, pool = step(length((p - vec2(lx, lz + 1.4)) * vec2(1., 1.25)), 4.6); if (d < 0.) { glow = max(glow, pool * .72); col = mix(col, col * vec3(1., .9, .62), pool * uGlow); }
  finish(col, up, id, glow);
}`;

// ---------- the hour ----------
//             sky high, middle, low       sunlight  shadow     sea near, middle, far          far haze   ink        night  sun or moon
const HOURS = [
  [0, '#0d1a4c', '#17307a', '#2c56a4', '#7f9af0', '#4a5fb8', '#2f6fae', '#1d4a94', '#143374', '#27488f', '#0a0f2c', 1, '#fff4cf'],
  [4.6, '#142260', '#2f4a9c', '#7d7fc0', '#8d9ff0', '#5566bb', '#3a78b4', '#25539c', '#1b3d82', '#5a6cb0', '#0c1232', 1, '#fff4cf'],
  [6.1, '#7fb4e6', '#ffd6c2', '#ffc38f', '#ffe6cd', '#8f8fcf', '#7ccbd0', '#4a9fcc', '#3c7fbd', '#f7cdb4', '#1b1f45', .25, '#fff0b8'],
  [6.9, '#79bcea', '#fff0cf', '#ffd9a0', '#fff0dc', '#93a0d8', '#82d2d4', '#45a2d2', '#357fc6', '#f3deba', '#171d41', .06, '#fff6c4'],
  [7.6, '#6fbdf0', '#c9ebf3', '#fff0c9', '#fff6e4', '#93a6de', '#7fd6d6', '#3aa1d4', '#2a7cc4', '#dcecdf', '#141a3c', 0, '#fff6c8'],
  [12, '#3f9fe8', '#8fd0f2', '#dff3ee', '#ffffff', '#8ea6e0', '#6fd2d8', '#2b94d8', '#1f6cc0', '#c4e4ee', '#141a3c', 0, '#fffbe0'],
  [16, '#4aa0e2', '#a8d8ec', '#fdf0c4', '#fff4dc', '#8c9cd8', '#6cc8d2', '#2f8fd0', '#2468b8', '#e2e6d2', '#141a3c', 0, '#fff3b4'],
  [16.9, '#58a3dc', '#fbe9c0', '#ffdc90', '#ffeac6', '#8890cc', '#74c0ca', '#3c89c6', '#2f64ae', '#f1ddb0', '#161b40', 0, '#fff0a4'],
  [17.7, '#4a84cf', '#f7b9a0', '#ffd277', '#ffdfb0', '#8079be', '#7fb6c6', '#4683bd', '#355fa6', '#f3c39c', '#191a40', .12, '#ffef9c'],
  [18.7, '#27479c', '#c86f9a', '#ff9a6e', '#e6a9b8', '#5f5fae', '#5a7fb8', '#3a5ea8', '#2a4590', '#b97a98', '#12143a', .75, '#ffd884'],
  [19.8, '#15286a', '#2d4a9c', '#8a6cb0', '#96a3ee', '#5061b4', '#3a72b0', '#23509a', '#193a80', '#4c5aa2', '#0b1030', 1, '#fff4cf'],
  [24, '#0d1a4c', '#17307a', '#2c56a4', '#7f9af0', '#4a5fb8', '#2f6fae', '#1d4a94', '#143374', '#27488f', '#0a0f2c', 1, '#fff4cf'],
].map(([h, ...r]) => [h, ...r.map(v => typeof v === 'string' ? new T.Color(v) : v)]);

export class Day {
  constructor(ground) { this.g = ground; this.hour = 7; }
  set(hour) {
    const h = this.hour = (hour % 24 + 24) % 24; let i = 0; while (HOURS[i + 1][0] <= h) i++; const a = HOURS[i], b = HOURS[i + 1], t = (h - a[0]) / (b[0] - a[0]), mix = (to, k) => to.value.copy(a[k]).lerp(b[k], t), s = SKY, g = this.g.material.uniforms;
    mix(s.uSkyA, 1); mix(s.uSkyB, 2); mix(s.uSkyC, 3); mix(U.uLit, 4); mix(U.uShade, 5); mix(g.uSeaA, 6); mix(g.uSeaB, 7); mix(g.uSeaC, 8); mix(U.uFog, 9); mix(s.uInk, 10); U.uGlow.value = lerp(a[11], b[11], t); mix(s.uDiscC, 12); mix(g.uGlintC, 12);
    const up = h > 5.6 && h < 18.6, k = up ? (h - 5.6) / 13 : ((h + 5.4) % 24) / 11, arc = Math.PI * k; this.up = up; this.k = k;                                    // the sun goes left to right across the sea, then the moon does
    U.uSun.value.set(-Math.cos(arc) * .82, Math.max(.3, Math.sin(arc) * .95), .42).normalize();
  }
  /** Where the sun or moon hangs in the picture: found by looking from the camera, out over the sea. */
  hang(camera) {
    const s = SKY, side = lerp(this.up ? -.36 : -.17, .36, this.k), high = Math.sin(this.k * Math.PI) * .2 + .004, dir = new T.Vector3(Math.sin(side), high, -Math.cos(side)), p = dir.clone().multiplyScalar(2000).add(camera.position).project(camera), h = new T.Vector3(0, 0, -1).multiplyScalar(20000).add(camera.position); h.y = 0; h.project(camera);
    s.uHorizon.value = h.y * .5 + .5; s.uDisc.value.set(p.x * .5 + .5, p.y * .5 + .5, this.up ? .052 : .042, this.up ? 0 : 1); const g = this.g.material.uniforms; g.uGlint.value.set(dir.x, dir.z).normalize(); g.uEye.value.copy(camera.position);
  }
}

// ---------- plants, lamps, far shores ----------
function leaf(long, wide, drop, lift) {                       // a bent blade with a ridge down the middle
  const n = 6, w = [.12, .75, 1, .92, .62, .3, 0], v = [], at = i => { const t = i / n; return [t * long, lift * t - drop * t * t, w[i] * wide]; };
  for (let i = 0; i < n; i++) { const [x0, y0, w0] = at(i), [x1, y1, w1] = at(i + 1); for (const s of [-1, 1]) { const a = [x0, y0, 0], b = [x1, y1, 0], c = [x0, y0 - w0 * .45, s * w0], d = [x1, y1 - w1 * .45, s * w1]; v.push(...(s > 0 ? [a, c, b, b, c, d] : [a, b, c, b, d, c]).flat()); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
}
function palm(k, h, bow, seed) {
  k.tube([[0, 0, 0], [bow * .15, h * .35, 0], [bow * .5, h * .7, 0], [bow, h, 0]], .23, '#a98a68', {}, 7); for (let i = 1; i < 6; i++) { const t = i / 6; k.cyl(.27, .27, .1, '#8d7052', { x: bow * (t * t * .9 + t * .1), y: h * t }, 9); }
  for (let i = 0; i < 9; i++) k.add(leaf(3.6 + rnd(seed + i) * .7, .5, 2.9 + rnd(seed + i + 9) * 1.2, 1.3 + rnd(seed + i + 20) * .8), i % 3 ? '#3f9b57' : '#57b163', { x: bow, y: h, ry: i / 9 * 6.283 + rnd(seed + i + 5) * .4 }); k.ball(.24, '#e0a83c', { x: bow + .28, y: h - .22, z: .22 }, 9).ball(.24, '#d3962f', { x: bow - .22, y: h - .28, z: .2 }, 9).ball(.24, '#e0a83c', { x: bow, y: h - .3, z: -.3 }, 9);
}
/** keep(x, z) says whether something may grow there. */
export function plant(scene, length, keep) {
  const green = paint({ sway: true, side: T.DoubleSide }), spots = []; for (let i = 0; i < 520; i++) { const x = -90 + rnd(i) * (length + 180), beach = rnd(i + 900) < .55, z = beach ? coast(x) + 4 + rnd(i + 1800) * 7 : road(x) + 7 + rnd(i + 2700) * 26; if (keep(x, z) && !spots.some(s => Math.hypot(s[0] - x, s[1] - z) < 3.4)) spots.push([x, z, i]); }
  const kinds = [[7.2, 1.6, 1], [5.4, -1.1, 40], [8.6, 2.6, 80]].map(([h, b, s]) => { const k = new Kit(); palm(k, h, b, s); return k; }), lists = kinds.map((_, n) => spots.filter((_, i) => i % kinds.length === n));
  kinds.forEach((k, n) => { const m = k.many(lists[n].length, green); lists[n].forEach(([x, z, i], j) => put(m, j, { x, z, ry: rnd(i + 7) * 6.283, s: .85 + rnd(i + 3) * .35 })); scene.add(m); });
  const bush = new Kit(); bush.ball(.8, '#4fa75c', { y: .4, s: [1.2, .8, 1] }, 10).ball(.6, '#66b867', { x: .8, y: .35, z: .2 }, 10).ball(.13, '#f0386b', { x: .3, y: .95, z: .55 }, 7).ball(.13, '#f0386b', { x: 1, y: .75, z: .55 }, 7).ball(.13, '#f0386b', { x: -.5, y: .8, z: .6 }, 7);
  const where = []; for (let i = 0; i < 300; i++) { const x = -80 + rnd(i + 51) * (length + 160), z = rnd(i + 61) < .5 ? road(x) - 4.8 - rnd(i + 71) * 2 : road(x) + 5 + rnd(i + 71) * 18; if (keep(x, z)) where.push([x, z, i]); } const b = bush.many(where.length); where.forEach(([x, z, i], j) => put(b, j, { x, z, ry: rnd(i) * 6, s: .7 + rnd(i + 2) * .7 })); scene.add(b);
}
export function lamps(scene, length) {
  const k = new Kit(); k.cyl(.2, .14, .5, '#2d3a6b').cyl(.09, .07, 5.4, '#2d3a6b', { y: .4 }).tube([[0, 5.7, 0], [0, 6.3, .3], [0, 6.35, 1.4]], .06, '#2d3a6b').cyl(.42, .12, .3, '#2d3a6b', { y: 6.1, z: 1.4 }).ball(.27, '#ffe58a', { y: 6.08, z: 1.4, glow: 1 }, 12); const n = Math.ceil((length + 160) / LAMPS), m = k.many(n); for (let i = 0; i < n; i++) { const x = lampX(i - 4); put(m, i, { x, z: road(x) - 4.6 }); } scene.add(m);
}
export function shores(scene, length) {
  const k = new Kit(); for (let i = 0; i < 16; i++) { const x = -260 + i * 95 + rnd(i) * 40, far = -360 - rnd(i + 8) * 160, w = 40 + rnd(i + 4) * 50; k.ball(1, i % 2 ? '#7fae8e' : '#93bd97', { x, z: far, y: -2, s: [w, 9 + rnd(i + 2) * 15, 14] }, 18); if (i % 3 === 0) k.ball(1, '#a6c7a2', { x: x + w * .8, z: far + 12, y: -2, s: [w * .6, 7, 10] }, 16); }
  const X = length * .72, Z = -300, tall = [22, 40, 58, 46, 34, 70, 52, 28, 44, 62, 30, 20]; tall.forEach((h, i) => { const x = X + i * 11 - 60, c = ['#e9eef2', '#bfe0ec', '#f6e7cf', '#d5dcf0'][i % 4]; i % 5 === 2 ? k.cyl(4.2, 3, h, c, { x, z: Z }) : k.box(7 + i % 3 * 2, h, 7, c, { x, z: Z + i % 2 * 9 }); for (let j = 1; j < h / 9; j++) k.box(4.5, 1.1, .4, '#ffd76a', { x, z: Z + i % 2 * 9 + 3.9, y: j * 9 - 3, glow: 1 }); if (i === 5) k.cyl(.6, .1, 16, '#e9eef2', { x, z: Z, y: h }); });
  const m = k.mesh(); m.userData.noShadow = true; scene.add(m);
  const puff = new Kit(); for (const [x, y, r] of [[-9, 0, 5], [-3, 2.6, 6.5], [4, 1.8, 6], [10, 0, 4.6], [0, -1, 6]]) puff.ball(r, '#ffffff', { x, y, s: [1.25, .8, .8], same: true }, 16); const c = puff.many(18); c.userData.noShadow = true; scene.add(c); return t => { for (let i = 0; i < 18; i++) put(c, i, { x: (rnd(i) * (length + 700) + t * (.5 + rnd(i + 3) * .8)) % (length + 700) - 350, y: 54 + rnd(i + 5) * 62, z: -430 - rnd(i + 9) * 90, s: .8 + rnd(i + 6) * .9 }); };
}
export function ground(scene, length) {
  const g = new T.PlaneGeometry(length + 5200, 3400, 1, 1).rotateX(-Math.PI / 2).translate(length / 2, 0, -1580); g.setAttribute('aC', new T.BufferAttribute(new Uint8Array(12).fill(255), 3, true)); g.setAttribute('aI', new T.Float32BufferAttribute(new Float32Array(12), 3));
  const c = () => ({ value: new T.Color() }), m = new T.Mesh(g, paint({ frag: GROUND, uniforms: { uSeaA: c(), uSeaB: c(), uSeaC: c(), uGlintC: c(), uGlint: { value: new T.Vector2(0, -1) }, uEye: { value: new T.Vector3() } } })); m.userData.noShadow = true; m.frustumCulled = false; scene.add(m); return m;
}

// ---------- people and the jeep ----------
export const SHIRTS = ['#f0386b', '#ffcf24', '#2a86cf', '#ffffff', '#3f9b57', '#ff8a4c'], SKIN = ['#8d5a3b', '#a96f49', '#6f4630', '#c08a5e'];
export function person(k, { shirt = '#f0386b', legs = '#2d3a6b', skin = SKIN[0], hair = '#1a1a2e', ...o } = {}) { return k.in(o).box(.2, .72, .24, legs, { x: 0, z: .15 }).box(.2, .72, .24, legs, { x: 0, z: -.15 }).cyl(.3, .24, .72, shirt, { y: .68, s: [.8, 1, 1.05] }, 12).tube([[0, 1.3, .3], [.05, 1.05, .42], [.12, .82, .4]], .075, skin, {}, 6).tube([[0, 1.3, -.3], [.05, 1.05, -.42], [.12, .82, -.4]], .075, skin, {}, 6).ball(.215, skin, { y: 1.62 }, 12).ball(.228, hair, { y: 1.66, x: -.035, s: [1, .95, 1] }, 12).out(); }
/** An open jeep facing +x, with a driver, a trunk and a surfboard in the back. */
export function jeep() {
  const g = new T.Group(), k = new Kit(), yel = '#ffc81f', dark = '#2b3270', black = '#22284f', steel = '#e6e9f4', seat = '#c4573f', red = '#f0386b', skin = SKIN[1], Q = Math.PI / 2;
  k.box(3.5, .14, 1, dark, { y: .44 }).cut([[-1.74, .58], [-1.78, 1.2], [-.64, 1.2], [-.5, .86], [.18, .86], [.38, 1.25], [.66, 1.27], [.66, .58]], 1.38, yel).cut([[.64, .66], [.64, 1.27], [1.62, 1.18], [1.74, 1.1], [1.74, .66]], 1.04, yel);
  k.box(.06, .46, 1.08, '#fff6e4', { x: 1.76, y: .66 }).box(.13, .15, 1.56, steel, { x: 1.9, y: .5 }).box(.1, .13, 1.4, steel, { x: -1.84, y: .48 }); for (let i = -2; i < 3; i++) k.box(.04, .28, .06, dark, { x: 1.79, y: .72, z: i * .11 });
  for (const s of [1, -1]) {                                  // whatever comes in pairs: lamps, wings, steps, posts, seats
    k.cyl(.14, .14, .06, steel, { x: 1.77, y: .93, z: s * .4, rz: -Q }, 16).cyl(.115, .115, .07, '#fff6cf', { x: 1.8, y: .93, z: s * .4, rz: -Q, glow: 1 }, 16).box(.05, .13, .13, red, { x: -1.79, y: .98, z: s * .58, glow: .9 });
    k.cut([[.34, .5], [.34, .57], [.52, .6], [.78, 1.03], [1.6, 1.03], [1.84, .86], [1.79, .8], [1.58, .95], [.82, .95], [.6, .53]], .38, dark, { z: s * .77 }).cut([[-1.74, .84], [-1.68, 1.03], [-.7, 1.03], [-.52, .84], [-.58, .8], [-.74, .95], [-1.6, .95], [-1.67, .8]], .38, dark, { z: s * .77 }).box(.95, .07, .3, dark, { x: -.1, y: .5, z: s * .77 });
    k.tube([[.54, 1.24, s * .6], [.4, 1.86, s * .6]], .04, dark, {}, 6).tube([[-.66, 1.9, s * .56], [-1.6, 1.22, s * .6]], .04, dark, {}, 6).box(.5, .14, .48, seat, { x: -.14, y: .88, z: s * .32 }).box(.13, .6, .46, seat, { x: -.42, y: .92, z: s * .32, rz: .14 });
  }
  k.tube([[.4, 1.86, -.62], [.4, 1.86, .62]], .04, dark, {}, 6).cut([[.53, 1.26], [.4, 1.84], [.42, 1.84], [.55, 1.26]], 1.16, '#bfe6f2').tube([[-.62, 1.15, .6], [-.64, 1.8, .6], [-.64, 2.02, .4], [-.64, 2.02, -.4], [-.64, 1.8, -.6], [-.62, 1.15, -.6]], .05, dark, {}, 8);
  k.in({ x: -.16, y: 1.04, z: .32, s: .76 }).cyl(.27, .24, .72, '#ffffff', { s: [.8, 1, 1.05], rz: .06 }, 12); for (const s of [1, -1]) k.box(.64, .2, .2, '#3a4f94', { x: .3, y: -.02, z: s * .15 }).tube([[-.02, .6, s * .29], [.2, .3, s * .4], [.6, .42, s * .2]], .075, skin, {}, 6);
  k.ball(.215, skin, { x: -.03, y: .94 }, 14).ball(.228, '#1a1a2e', { x: -.065, y: .985, s: [1, .92, 1] }, 14).box(.07, .075, .34, black, { x: .155, y: .92 }).out().ring(.17, .026, black, { x: .33, y: 1.34, z: .32, ry: Q, rx: .5 });
  const plank = (long, half) => { const top = Array.from({ length: 15 }, (_, i) => [(i / 14 - .5) * long, half * Math.sin(Math.PI * i / 14) ** .6]); return [...top, ...top.slice(1, -1).reverse().map(([x, y]) => [x, -y])]; };
  k.box(.56, .4, .96, '#a9714b', { x: -1.24, y: 1.18 }).box(.06, .42, .98, '#6f4630', { x: -1.24, y: 1.18 }).in({ x: -1, y: 1.82, z: -.34, rz: -.4 }).cut(plank(2.7, .27), .07, '#ffffff').cut(plank(2.32, .054), .085, red).out();
  k.cyl(.41, .41, .24, black, { x: -1.8, y: .98, rz: Q }, 20).cyl(.2, .2, .26, steel, { x: -1.8, y: .98, rz: Q }, 14); const body = k.mesh(); g.add(body);
  const w = new Kit(); w.cyl(.44, .44, .28, black, { rx: Q, z: -.14 }, 22).cyl(.22, .22, .3, steel, { rx: Q, z: -.15 }, 14).box(.07, .3, .32, black, { y: -.15 }).box(.3, .07, .32, black, { y: -.035, same: true }); const wheels = [[-1.16, .76], [-1.16, -.76], [1.18, .76], [1.18, -.76]].map(([x, z]) => { const m = w.mesh(); m.position.set(x, .44, z); g.add(m); return m; });
  g.scale.setScalar(1.3); return { group: g, body, wheels };
}
