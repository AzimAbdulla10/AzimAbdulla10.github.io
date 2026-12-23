/* Building blocks. A Kit collects boxes, cylinders and cut-out shapes into one mesh, each part with its own colour and its own ink line. */
import * as T from '../lib/three.module.js';
import { paint, flat } from './ink.js';

let part = 1; const V = new T.Vector3(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(), C = new T.Color();
const place = ({ x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1 } = {}) => new T.Matrix4().compose(V.set(x, y, z).clone(), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')).clone(), (Array.isArray(s) ? S.set(...s) : S.setScalar(s)).clone());

export class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; this.u = []; this.at = [new T.Matrix4()]; }
  in(o) { this.at.push(this.at[this.at.length - 1].clone().multiply(place(o))); return this; }
  out() { this.at.pop(); return this; }
  /** o: place and turn, plus `same` (no line against the part before), quiet (no line at all), glow (0 to 1 at night), tint (1 = takes the instance's colour). */
  add(geo, color, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo, m = this.at[this.at.length - 1].clone().multiply(place(o)), N = new T.Matrix3().getNormalMatrix(m), P = g.attributes.position, M = g.attributes.normal, W = g.attributes.uv; if (!o.same) part++;
    const id = o.quiet ? 2 : part * .6180339887 % 1 * .97 + .015, flip = m.determinant() < 0; C.set(color);
    for (let k = 0; k < P.count; k++) { const j = flip ? k - k % 3 + 2 - k % 3 : k; V.fromBufferAttribute(P, j).applyMatrix4(m); this.p.push(V.x, V.y, V.z); V.fromBufferAttribute(M, j).applyMatrix3(N).normalize(); this.n.push(V.x, V.y, V.z); this.c.push(C.r * 255, C.g * 255, C.b * 255); this.i.push(id, o.glow || 0, o.tint || 0); this.u.push(W ? W.getX(j) : 0, W ? W.getY(j) : 0); }
    return this;
  }
  box(w, h, d, color, o) { return this.add(new T.BoxGeometry(w, h, d).translate(0, h / 2, 0), color, o); }
  cyl(r0, r1, h, color, o, seg = 18) { return this.add(new T.CylinderGeometry(r1, r0, h, seg).translate(0, h / 2, 0), color, o); }
  ball(r, color, o, seg = 16) { return this.add(new T.SphereGeometry(r, seg, Math.ceil(seg * .65)), color, o); }
  /** A slab cut to an outline, points as [x, y], thick along z. */
  cut(points, d, color, o, holes = []) { const sh = new T.Shape(points.map(p => new T.Vector2(...p))); sh.holes = holes.map(h => new T.Path(h.map(p => new T.Vector2(...p)))); return this.add(new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -d / 2), color, o); }
  gable(w, h, d, color, o) { return this.cut([[-d / 2, 0], [d / 2, 0], [0, h]], w, color, { ...o, ry: (o?.ry || 0) + Math.PI / 2 }); }
  /** A roof with four slopes; `top` is how long the ridge is. */
  hip(w, h, d, color, o, top = .45) { const a = w / 2, b = d / 2, t = a * top, v = [[-a, 0, b], [a, 0, b], [t, h, 0], [-t, h, 0], [-a, 0, -b], [a, 0, -b]], f = [[0, 1, 2], [0, 2, 3], [5, 4, 3], [5, 3, 2], [1, 5, 2], [4, 0, 3], [4, 5, 1], [4, 1, 0]], g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(f.flat().flatMap(i => v[i]), 3)); g.computeVertexNormals(); return this.add(g, color, o); }
  tube(points, r, color, o, seg = 10, closed = false) { const c = points.length > 2 ? new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), closed) : new T.LineCurve3(...points.map(p => new T.Vector3(...p))); return this.add(new T.TubeGeometry(c, points.length > 2 ? points.length * 8 : 1, r, seg, closed), color, o); }
  ring(r, t, color, o, arc = Math.PI * 2) { return this.add(new T.TorusGeometry(r, t, 10, 32, arc), color, o); }
  disc(r, color, o, seg = 28) { return this.add(new T.CircleGeometry(r, seg).rotateX(-Math.PI / 2), color, { y: .03, ...o }); }
  geo() {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
    g.setAttribute('aC', new T.BufferAttribute(new Uint8Array(this.c.map(Math.round)), 3, true)); g.setAttribute('aI', new T.Float32BufferAttribute(this.i, 3)); return g;
  }
  mesh(material = flat) { return new T.Mesh(this.geo(), material); }
  many(count, material = flat) { const m = new T.InstancedMesh(this.geo(), material, count); m.frustumCulled = false; return m; }
}
/** kit(k => k.box(...)) gives a mesh. */
export const kit = (fn, material) => { const k = new Kit(); fn(k); return k.mesh(material); };

const M = new T.Matrix4(), HIDE = new T.Matrix4().makeScale(0, 0, 0);
export const put = (mesh, i, o) => { mesh.setMatrixAt(i, o ? M.copy(place(o)) : HIDE); mesh.instanceMatrix.needsUpdate = true; };
export const dye = (mesh, i, color) => { mesh.setColorAt(i, C.set(color)); mesh.instanceColor.needsUpdate = true; };

const letters = () => Promise.all([500, 600, 700, 800].map(w => document.fonts.load(`${w} 40px "Shantell Sans"`))), lettering = letters().then(got => got.flat().length ? got : new Promise(r => addEventListener('load', r)).then(letters)).catch(() => {});      // Safari can get here before the font's stylesheet, so then ask again
/** A flat board with something drawn on it. draw(ctx, w, h) works in pixels; call .redraw() to do it again. */
export function board(w, h, draw, { ppu = 64, glow = 0, both = false } = {}) {
  const c = document.createElement('canvas'); c.width = Math.round(w * ppu); c.height = Math.round(h * ppu); const x = c.getContext('2d'), t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter;
  const k = new Kit(); k.add(new T.PlaneGeometry(w, h), '#fff', { glow }); const m = k.mesh(paint({ picture: t, side: both ? T.DoubleSide : T.FrontSide })); m.redraw = () => { x.save(); draw(x, c.width, c.height); x.restore(); t.needsUpdate = true; };
  Promise.resolve().then(m.redraw); lettering.then(m.redraw); return m;                      // once its stop is ready, and again when the lettering has loaded
}
/** Lettering on a painted board. */
export const sign = (text, w, h, { bg = '#fff', fg = '#141a3c', size = .62, ...o } = {}) => board(w, h, (c, W, H) => {
  c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; const rows = [].concat(text), each = H / rows.length, set = () => { c.font = `800 ${px}px "Shantell Sans"`; }; let px = each * size; set(); const wide = Math.max(...rows.map(r => c.measureText(r).width)); if (wide > W * .9) { px *= W * .9 / wide; set(); }
  rows.forEach((r, i) => c.fillText(r, W / 2, each * (i + .5) + px * .05));
}, o);
export { T, place };
