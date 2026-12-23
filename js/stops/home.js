/* The name, standing on the beach in letters taller than a house. */
import { T, Kit, kit } from '../kit.js';
import { Spring, sfx, rnd, calm } from '../base.js';

const arc = (cx, cy, r, from, to, n = 9) => Array.from({ length: n + 1 }, (_, i) => { const a = (from + (to - from) * i / n) * Math.PI / 180; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
const GLYPHS = {
  A: [5.2, [[0, 0], [1.75, 6], [3.45, 6], [5.2, 0], [3.65, 0], [3.3, 1.25], [1.9, 1.25], [1.55, 0]], [[2.25, 2.5], [2.95, 2.5], [2.6, 4.2]]],
  Z: [4.6, [[0, 0], [0, 1.4], [2.75, 4.6], [.1, 4.6], [.1, 6], [4.6, 6], [4.6, 4.7], [1.85, 1.4], [4.6, 1.4], [4.6, 0]]],
  I: [1.6, [[0, 0], [0, 6], [1.6, 6], [1.6, 0]]],
  M: [6, [[0, 0], [0, 6], [1.75, 6], [3, 3.1], [4.25, 6], [6, 6], [6, 0], [4.5, 0], [4.5, 3.3], [3.45, 1], [2.55, 1], [1.5, 3.3], [1.5, 0]]],
  B: [4.7, [[0, 0], [0, 6], [2.7, 6], ...arc(2.75, 4.48, 1.52, 90, -62), ...arc(2.95, 1.72, 1.72, 62, -90), [2.9, 0]], [[1.5, 3.75], [1.5, 4.75], ...arc(2.6, 4.25, .5, 90, -90, 5)], [[1.5, 1.3], [1.5, 2.45], ...arc(2.75, 1.875, .575, 90, -90, 5)]],
  D: [5, [[0, 0], [0, 6], ...arc(2, 3, 3, 90, -90, 14)], [[1.5, 1.4], [1.5, 4.6], ...arc(2, 3, 1.6, 90, -90, 10)]],
  U: [4.9, [[0, 6], [1.5, 6], ...arc(2.45, 2.4, .95, 180, 360, 8), [3.4, 6], [4.9, 6], ...arc(2.45, 2.4, 2.45, 0, -180, 14)]],
  L: [4, [[0, 0], [0, 6], [1.5, 6], [1.5, 1.4], [4, 1.4], [4, 0]]],
};
const HUES = ['#f0386b', '#ffcf24', '#ffffff', '#2fa9e0'];

export default function home(s) {
  const letters = [], row = (word, y, z, size, hues) => {
    const wide = [...word].reduce((w, c) => w + GLYPHS[c][0] + .55, -.55) * size; let x = -wide / 2;
    [...word].forEach((c, i) => { const [w, out, ...holes] = GLYPHS[c], hue = hues[i % hues.length], g = new T.Group(), m = kit(k => k.cut(out, 1.7, hue, { x: -w / 2 }, holes)); m.scale.setScalar(size); g.add(m); g.position.set(x + w * size / 2, y, z); x += (w + .55) * size; s.add(g); const l = { g, tilt: new Spring(0, 120, 6), hop: 0, v: 0, y }; letters.push(l);
      s.pick({ size: [w * size, 6 * size, 2], at: [g.position.x, y + 3 * size, z] }, { hover: v => { if (v) { l.tilt.s += (rnd(performance.now()) - .5) * 5; sfx.tick(); } }, click: () => { l.v = 11; sfx.thud(); } }); });
  };
  row('AZIM', 4.5, -9.4, 1.12, ['#f0386b', '#ffffff']); row('ABDULLA', .25, -3.4, .92, ['#ffcf24', '#2fa9e0', '#ffffff']);
  s.add(kit(k => { k.box(27, 4.3, 5, '#f7efdc', { z: -9.4 }).box(28, .35, 6, '#ffffff', { z: -9.4, y: 4.2 }).box(33.5, .3, 3.4, '#e9dcc0', { z: -3.4 }); for (let i = 0; i < 9; i++) k.box(.3, 3.6, .16, '#e3d3b3', { x: -12 + i * 3, z: -6.86, y: .3 });
    for (const x of [-20.5, 20.5]) k.box(3.2, .16, .9, '#c4573f', { x, y: .8, z: 1.5 }).box(3.2, .7, .12, '#c4573f', { x, y: 1.1, z: 1.05 }).box(.16, .8, .8, '#2d3a6b', { x: x - 1.2, z: 1.5 }).box(.16, .8, .8, '#2d3a6b', { x: x + 1.2, z: 1.5 }); }));
  return {
    hour: 6.9, park: -9, view: { x: 0, y: 6.6, z: -3, yaw: -9, pitch: 8, w: 36, h: 20 },
    step(dt) { for (const l of letters) { l.g.rotation.z = l.tilt.step(dt) * .5; if (l.hop > 0 || l.v) { l.v -= 34 * dt; l.hop += l.v * dt; if (l.hop <= 0) { l.hop = 0; l.v = l.v < -5 ? -l.v * .35 : 0; } } l.g.position.y = l.y + (calm.matches ? 0 : l.hop); const q = l.v && l.hop < .2 ? .94 : 1; l.g.scale.set(2 - q, q, 1); } },
  };
}
