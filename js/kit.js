/* Building blocks. A Kit collects boxes, cylinders and cut-out shapes into one mesh. Every edge is shaved a little, so it catches the light. */
import * as T from '../lib/three.module.js';
import { paint, flat } from './light.js';

/** The only colours there are. */
export const WHITE = '#ffffff', PALE = '#e4e8ed', GREY = '#c3c9d1', INK = '#23262c', YELLOW = '#ffc400', FONT = '"Overpass", "Helvetica Neue", Arial, sans-serif';

const V = new T.Vector3(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(), C = new T.Color();
const place = ({ x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1 } = {}) => new T.Matrix4().compose(V.set(x, y, z).clone(), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')).clone(), (Array.isArray(s) ? S.set(...s) : S.setScalar(s)).clone());

/** Flat pieces given by their corners, turned so that they face away from the middle. */
function pieces(list) {
  const p = [], n = [], a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  for (const f of list) { a.fromArray(f[0]); b.fromArray(f[1]).sub(a); c.fromArray(f[2]).sub(a); b.cross(c).normalize(); const out = f.reduce((s, q) => s + b.x * q[0] + b.y * q[1] + b.z * q[2], 0) > 0; if (!out) b.negate(); for (let i = 1; i < f.length - 1; i++) for (const q of out ? [f[0], f[i], f[i + 1]] : [f[0], f[i + 1], f[i]]) { p.push(...q); n.push(b.x, b.y, b.z); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); return g;
}
function block(w, h, d, r) {
  const H = [w / 2, h / 2, d / 2], list = [], pt = (a, va, b, vb, c, vc) => { const q = []; q[a] = va; q[b] = vb; q[c] = vc; return q; };
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3, B = H[b] - r, D = H[c] - r, A = H[a] - r;
    for (const i of [-1, 1]) { list.push([[-B, -D], [B, -D], [B, D], [-B, D]].map(([u, v]) => pt(a, i * H[a], b, u, c, v))); for (const j of [-1, 1]) list.push([pt(a, -A, b, i * H[b], c, j * D), pt(a, A, b, i * H[b], c, j * D), pt(a, A, b, i * B, c, j * H[c]), pt(a, -A, b, i * B, c, j * H[c])]); } }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) list.push([[x * H[0], y * (H[1] - r), z * (H[2] - r)], [x * (H[0] - r), y * H[1], z * (H[2] - r)], [x * (H[0] - r), y * (H[1] - r), z * H[2]]]);
  return pieces(list);
}

/** Rounds the shading where the sides of a shape meet at a shallow angle, so a curve doesn't show its corners. */
function round(g) {
  const p = g.attributes.position, n = g.attributes.normal, at = new Map(), out = new Float32Array(n.array.length), key = i => `${Math.round(p.getX(i) * 1e3)},${Math.round(p.getY(i) * 1e3)},${Math.round(p.getZ(i) * 1e3)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i); at.has(k) ? at.get(k).push(i) : at.set(k, [i]); }
  for (const same of at.values()) for (const i of same) { let x = 0, y = 0, z = 0; for (const j of same) if (n.getX(i) * n.getX(j) + n.getY(i) * n.getY(j) + n.getZ(i) * n.getZ(j) > .9) { x += n.getX(j); y += n.getY(j); z += n.getZ(j); } const l = Math.hypot(x, y, z) || 1; out.set([x / l, y / l, z / l], i * 3); }
  n.array.set(out); return g;
}

export class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; this.u = []; this.at = [new T.Matrix4()]; }
  in(o) { this.at.push(this.at[this.at.length - 1].clone().multiply(place(o))); return this; }
  out() { this.at.pop(); return this; }
  /** o: place and turn, plus glow (0 to 1: how much it shines by itself, whatever the lamp does) and tint (1 = takes the instance's colour). */
  add(geo, color = WHITE, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo, m = this.at[this.at.length - 1].clone().multiply(place(o)), N = new T.Matrix3().getNormalMatrix(m), P = g.attributes.position, M = g.attributes.normal, W = g.attributes.uv, flip = m.determinant() < 0; C.set(color);
    for (let k = 0; k < P.count; k++) { const j = flip ? k - k % 3 + 2 - k % 3 : k; V.fromBufferAttribute(P, j).applyMatrix4(m); this.p.push(V.x, V.y, V.z); V.fromBufferAttribute(M, j).applyMatrix3(N).normalize(); this.n.push(V.x, V.y, V.z); this.c.push(C.r * 255, C.g * 255, C.b * 255); this.i.push(o.glow || 0, o.tint || 0); this.u.push(W ? W.getX(j) : 0, W ? W.getY(j) : 0); }
    return this;
  }
  box(w, h, d, color, o = {}) { return this.add(block(w, h, d, o.r ?? Math.min(.05, Math.min(w, h, d) * .14)).translate(0, h / 2, 0), color, o); }
  cyl(r0, r1, h, color, o = {}, seg = 40) {
    const r = o.r ?? Math.min(.05, Math.min(r0, r1, h) * .2), ring = (a, b, y, t) => new T.CylinderGeometry(b, a, t, seg, 1, true).translate(0, y + t / 2, 0), cap = (a, y, up) => new T.CircleGeometry(a, seg).rotateX(up ? -Math.PI / 2 : Math.PI / 2).translate(0, y, 0);
    if (r1 < .02) return this.add(new T.CylinderGeometry(r1, r0, h, seg).translate(0, h / 2, 0), color, o); this.add(ring(r0, r1, r, h - r * 2), color, o).add(ring(r1, r1 - r, h - r, r), color, o).add(ring(r0 - r, r0, 0, r), color, o).add(cap(r1 - r, h, true), color, o); return this.add(cap(r0 - r, 0, false), color, o);
  }
  ball(r, color, o, seg = 28) { return this.add(new T.SphereGeometry(r, seg, Math.ceil(seg * .6)), color, o); }
  /** A slab cut to an outline, points as [x, y], thick along z. */
  cut(points, d, color, o = {}, holes = []) { const r = o.r ?? Math.min(.05, d * .14), sh = new T.Shape(points.map(p => new T.Vector2(...p))); sh.holes = holes.map(h => new T.Path(h.map(p => new T.Vector2(...p)))); return this.add(round(new T.ExtrudeGeometry(sh, { depth: d - r * 2, bevelEnabled: r > 0, bevelThickness: r, bevelSize: r, bevelOffset: -r, bevelSegments: 1, curveSegments: 14 })).translate(0, 0, r - d / 2), color, o); }
  tube(points, r, color, o, seg = 12, closed = false) { const c = points.length > 2 ? new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), closed) : new T.LineCurve3(...points.map(p => new T.Vector3(...p))); return this.add(new T.TubeGeometry(c, points.length > 2 ? points.length * 10 : 1, r, seg, closed), color, o); }
  ring(r, t, color, o, arc = Math.PI * 2) { return this.add(new T.TorusGeometry(r, t, 14, 64, arc), color, o); }
  geo() {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
    g.setAttribute('aC', new T.BufferAttribute(new Uint8Array(this.c.map(Math.round)), 3, true)); g.setAttribute('aI', new T.Float32BufferAttribute(this.i, 2)); return g;
  }
  /** Things cast a shadow unless told not to. */
  mesh(material = flat, shadow = true) { const m = new T.Mesh(this.geo(), material); if (shadow) m.layers.enable(1); return m; }
  many(count, material = flat, shadow = true) { const m = new T.InstancedMesh(this.geo(), material, count); m.frustumCulled = false; if (shadow) m.layers.enable(1); return m; }
}
/** kit(k => k.box(...)) gives a mesh. */
export const kit = (fn, material, shadow) => { const k = new Kit(); fn(k); return k.mesh(material, shadow); };

const M = new T.Matrix4(), HIDE = new T.Matrix4().makeScale(0, 0, 0);
export const put = (mesh, i, o) => { mesh.setMatrixAt(i, o ? M.copy(place(o)) : HIDE); mesh.instanceMatrix.needsUpdate = true; };
export const dye = (mesh, i, color) => { mesh.setColorAt(i, C.set(color)); mesh.instanceColor.needsUpdate = true; };

const letters = () => Promise.all([400, 500, 600].map(w => document.fonts.load(`${w} 40px "Overpass"`))), lettering = letters().then(got => got.flat().length ? got : new Promise(r => addEventListener('load', r)).then(letters)).catch(() => {});      // Safari can get here before the font's stylesheet, so then ask again
/** A flat board with something drawn on it. draw(ctx, w, h) works in pixels; call .redraw() to do it again. */
export function board(w, h, draw, { ppu = 64, glow = 0, shadow = false } = {}) {
  const c = document.createElement('canvas'); c.width = Math.round(w * ppu); c.height = Math.round(h * ppu); const x = c.getContext('2d'), t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.premultiplyAlpha = true; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter;
  const k = new Kit(); k.add(new T.PlaneGeometry(w, h), '#fff', { glow }); const m = k.mesh(paint({ picture: t }), shadow); m.redraw = () => { x.save(); draw(x, c.width, c.height); x.restore(); t.needsUpdate = true; };
  Promise.resolve().then(m.redraw); lettering.then(m.redraw); return m;                      // once its stop is ready, and again when the lettering has loaded
}
/** A word on a board, as wide as it fits. With bg: null there is no board, just the letters. A function as text is asked again at every redraw. */
export const word = (text, w, h, { bg = WHITE, fg = INK, size = .6, weight = 500, align = 'center', ...o } = {}) => board(w, h, (c, W, H) => {
  c.clearRect(0, 0, W, H); if (bg) { c.fillStyle = bg; c.fillRect(0, 0, W, H); } c.fillStyle = fg; c.textAlign = align; c.textBaseline = 'middle'; let px = H * size; const set = () => { c.font = `${weight} ${px}px ${FONT}`; }; set(); const now = text.call ? text() : text, wide = c.measureText(now).width; if (wide > W * .94) { px *= W * .94 / wide; set(); } c.fillText(now, { left: W * .03, right: W * .97 }[align] || W / 2, H / 2 + px * .06);
}, o);
export { T, place };
