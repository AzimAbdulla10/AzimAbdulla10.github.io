/* Education: the mark, standing on the ground, and a yellow disc for each scholarship. The lamp goes where the pointer is. */
import { T, kit, word, WHITE, INK, YELLOW } from '../kit.js';
import { GLYPHS, PERCENT } from '../letters.js';
import { Spring, calm } from '../base.js';

const SIZE = 1.26, BACK = -5.4, TALL = 6 * SIZE + .3, TURN = Math.PI * 2;
const circle = r => Array.from({ length: 96 }, (_, i) => [Math.cos(i / 96 * TURN) * r, 1.3 + Math.sin(i / 96 * TURN) * r]);

export default function school(s) {
  /** Figures in a row, each with the gap that follows it. */
  const stand = row => {
    const parts = row.map(([c, gap]) => { const [w, ...pieces] = c === '%' ? PERCENT : [GLYPHS[c][0], GLYPHS[c].slice(1)]; return { w, gap, pieces }; }); let x = -parts.reduce((sum, p) => sum + p.w + p.gap, 0) / 2 * SIZE;
    return s.add(kit(k => { for (const { w, gap, pieces } of parts) { for (const [out, ...holes] of pieces) k.cut(out, 1.5, WHITE, { x, z: BACK, s: [SIZE, SIZE, 1] }, holes); x += (w + gap) * SIZE; } }));
  };
  const marks = [[['8', .55], ['.', .5], ['9', .42], ['4', 0]], [['9', .62], ['0', .7], ['%', 0]]].map((row, i) => ({ m: stand(row), up: new Spring(i ? 0 : 1, 13, 7.2) })); let shown = 0;
  s.$$('[data-card]').forEach((n, i) => { n.style.cursor = 'pointer'; n.addEventListener('click', () => { shown = i; }); });
  s.pick({ size: [22.5, TALL, 1.6], at: [0, TALL / 2, BACK] }, { click() { shown = 1 - shown; } });

  // the scholarships stand on their edge and turn round once when touched
  const discs = [['2023-24', 4.1, 1.3, .2], ['2025-26', 8.3, .7, -.08]].map(([year, x, z, face]) => {
    const g = s.add(new T.Group()), name = word(year, 2.2, .8, { bg: null, fg: INK, size: .62, weight: 600 }); name.position.set(0, 1.3, .115); g.position.set(x, 0, z);
    g.add(name, kit(k => k.cyl(1.26, 1.26, .2, YELLOW, { y: 1.3, z: -.1, rx: Math.PI / 2, r: 0 }, 96).cut(circle(1.3), .32, YELLOW, { r: .03 }, [circle(1.17)])));
    const turn = new Spring(0, 5, 4.4), note = s.tag('', [x, 2.7, z]), go = () => { if (turn.to - turn.v < .1) turn.to += TURN; }; note.on = false;
    const hit = s.pick({ size: [2.8, 2.8, .8], at: [x, 1.35, z] }, { hover: on => { if (on && !shown) go(); }, click() { if (shown) return; go(); note.flash('Merit Scholarship'); } }); return { g, face, turn, hit };
  });

  const lamp = Object.assign(new T.Vector3(-.75, .5, .35).normalize(), { on: 1 }), to = new T.Vector3();
  return {
    sun: [-65, 30], pool: 44, park: -8, view: { x: 0, y: 2.6, z: -2.6, yaw: -12, pitch: 23, w: 26, h: 16 }, lamp,
    step(dt, t) {
      marks.forEach(({ m, up }, i) => { up.to = i === shown && marks[1 - i].up.v < .04 ? 1 : 0; const u = up.step(dt); m.position.y = (u - 1) * TALL; m.visible = u > .01; });
      const first = marks[0].up.v; discs.forEach(({ g, face, turn, hit }) => { const a = turn.step(dt), left = Math.min(1, (turn.to - a) / TURN); g.rotation.set(-.2 * Math.sin(left * Math.PI), face + a, 0, 'YXZ'); g.position.y = (first - 1) * 3; g.visible = first > .01; hit.userData.off = !g.visible; });
      const p = s.pointer; if (calm.matches) return;
      if (p.seen && p.still < 6) { const spot = s.under(); if (!spot) return; to.set(spot.x, 0, Math.max(8, spot.z + 14)).clampLength(12, 34); to.y = 15; } else { const a = -.95 + Math.sin(t * .2) * .35; to.set(Math.sin(a) * 34, 19, Math.cos(a) * 34); }
      lamp.lerp(to.normalize(), 1 - Math.exp(-dt * (p.seen ? 4 : 1.2))).normalize();
    },
  };
}
