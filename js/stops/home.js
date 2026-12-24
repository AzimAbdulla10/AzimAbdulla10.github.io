/* The name, standing on the beach. The lamp goes where the pointer is, so the shadows do too. */
import { T, kit, WHITE } from '../kit.js';
import { GLYPHS } from '../letters.js';
import { calm } from '../base.js';

export default function home(s) {
  const row = (word, z, size) => { const wide = [...word].reduce((w, c) => w + GLYPHS[c][0] + .8, -.8) * size; let x = -wide / 2; s.add(kit(k => { for (const c of word) { const [w, out, ...holes] = GLYPHS[c]; k.cut(out, 1.1, WHITE, { x, z, s: [size, size, 1] }, holes); x += (w + .8) * size; } })); };
  row('AZIM', -12.6, .88); row('ABDULLA', .6, .88);
  // the pointer as a lamp: found on the ground under it, held well above. Nobody pointing: it drifts by itself
  const lamp = Object.assign(new T.Vector3(-.55, .42, -.72).normalize(), { on: 1 }), to = new T.Vector3();
  return {
    sun: [-143, 25], pool: 46, park: -13, view: { x: .4, y: 1.4, z: -4.6, yaw: -14, pitch: 27, w: 38, h: 21 }, lamp,
    step(dt, t) {
      const p = s.pointer; if (calm.matches) return;
      if (p.seen && p.still < 6) { const spot = s.under(); if (!spot) return; to.set(spot.x, 0, spot.z + 5).clampLength(12, 34); to.y = 15; } else { const a = -2.5 + Math.sin(t * .22) * .62; to.set(Math.sin(a) * 34, 16, Math.cos(a) * 34); }
      lamp.lerp(to.normalize(), 1 - Math.exp(-dt * (p.seen ? 4 : 1.2))).normalize();
    },
  };
}
