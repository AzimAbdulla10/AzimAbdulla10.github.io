/* Small shared helpers. */
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
const less = matchMedia('(prefers-reduced-motion: reduce)');
export const calm = { paused: false, get matches() { return this.paused || less.matches; } }, stacked = matchMedia('(max-width: 900px) and (max-aspect-ratio: 1/1), (max-width: 620px)');      // stacked: the model on top and the words below, as style.css has it
export const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
/** The same random number for the same input, so the coast looks the same on every visit. */
export const rnd = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** Something with weight. It settles without a bounce unless d is low. */
export class Spring { constructor(v = 0, k = 60, d = 15) { Object.assign(this, { v, to: v, s: 0, k, d }); } step(dt) { if (calm.matches) return this.v = this.to; for (let i = 0; i < 2; i++) { this.s += ((this.to - this.v) * this.k - this.s * this.d) * dt / 2; this.v += this.s * dt / 2; } return this.v; } }
