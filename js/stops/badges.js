/* Internships: two cards on a line. The company is on the front, what was built there is on the back. */
import { T, kit, board, WHITE, GREY, INK, YELLOW, FONT } from '../kit.js';
import { clamp, Spring, calm } from '../base.js';

const JOBS = [{ at: ['Soxo'], when: 'May to June 2026', built: ['Attendance', 'Check-ins', 'Reports', 'Dashboards'] }, { at: ['Alpha', 'Data'], when: 'May to June 2025', built: ['Leave system', 'Approvals', 'Gmail API', 'AI chatbot'] }];
const W = 6.2, H = 8.7, Y = 13.4, Z = -5, HANG = 2.35, MOST = .2, UP = Math.PI / 2;
const round = (w, h, r, y = 0) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([a, b], q) => Array.from({ length: 11 }, (_, i) => { const t = (q + i / 10) * UP; return [a * (w / 2 - r) + Math.cos(t) * r, y + b * (h / 2 - r) + Math.sin(t) * r]; }));

/** One side of a card, 100 pixels to the unit. */
function side(c, w, h, job, front) {
  c.clearRect(0, 0, w, h); c.fillStyle = INK; const write = (lines, y, size, step, weight) => { c.font = `${weight} ${size}px ${FONT}`; lines.forEach((t, i) => c.fillText(t, 56, y + i * step)); };
  if (!front) return write(job.built, 262, 84, 116, 500); write(job.at, 262, 154, 146, 600); c.fillRect(60, h - 236, w - 120, 3); write([job.when], h - 150, 56, 56, 500);
}

export default function badges(s) {
  s.add(kit(k => { for (const x of [-10.4, 10.4]) k.cyl(.75, .75, .16, WHITE, { x, z: Z }, 48).cyl(.13, .1, Y + .3, WHITE, { x, z: Z }, 24); k.tube([[-10.4, Y, Z], [10.4, Y, Z]], .045, GREY, {}, 10); }));
  const all = JOBS.map((job, i) => {
    const swing = s.add(new T.Group()), card = new T.Group(), faces = [true, false].map(front => { const m = board(W, H, (c, w, h) => side(c, w, h, job, front), { ppu: 100 }); m.position.z = front ? .092 : -.092; m.rotation.y = front ? 0 : Math.PI; return m; });
    swing.position.set(i ? 4.6 : -4.6, Y, Z); card.position.y = -HANG - H / 2;
    // the strap goes over the line and ends in a swivel, so the card can turn while the strap stays
    swing.add(card, kit(k => k.cut(round(.3, 1.75, .14, -.74), .68, YELLOW, { ry: UP, r: 0 }, [round(.18, 1.63, .08, -.74)]).cyl(.13, .13, .34, GREY, { y: -1.86 }, 24)));
    card.add(...faces, kit(k => k.cut(round(W, H, .5), .16, WHITE, {}, [round(1.5, .34, .16, H / 2 - .52)]).cut(round(.34, .95, .16, H / 2 + .02), .34, GREY, { ry: UP, r: 0 }, [round(.22, .83, .1, H / 2 + .02)])));
    const o = { swing, card, flip: new Spring(0, 16, 8), lift: new Spring(0, 24, 9), sway: new Spring(0, 5.5, .75), held: null, over: false }, turn = () => { o.flip.to = o.flip.to ? 0 : Math.PI; }, near = v => { o.lift.to = v ? 1 : 0; }, text = s.$(`[data-card="${i}"]`);
    s.pick({ size: [W, H + .6, 1.6], at: [swing.position.x, Y - HANG - H / 2, Z] }, { drag(dx) { o.held = clamp(dx / 700, -MOST, MOST); }, up() { o.held = null; }, click: turn, hover(v) { o.over = v; near(v); } });
    text.addEventListener('pointerenter', () => near(1)); text.addEventListener('pointerleave', () => near(0)); return o;
  });
  let was = 0;
  return {
    sun: [-52, 33], pool: 44, park: 5, view: { x: .6, y: 4.5, z: -3.8, yaw: -13, pitch: 22, w: 28.5, h: 21 },
    step(dt, t) {
      const x = s.pointer.x, push = clamp((x - was) * 3.4, -.3, .3); was = x;
      all.forEach((o, i) => {
        const { sway } = o; if (o.held !== null) { const v = sway.v; sway.v += (o.held - v) * (calm.matches ? 1 : Math.min(1, dt * 9)); sway.s = (sway.v - v) / Math.max(dt, .004); } else { if (o.over && !calm.matches) sway.s += push; sway.step(dt); }
        if (Math.abs(sway.v) > MOST) { sway.v = Math.sign(sway.v) * MOST; sway.s *= .5; }
        const stir = calm.matches ? 0 : Math.sin(t * .8 + i * 1.9); o.card.rotation.y = o.flip.step(dt); o.swing.rotation.set(-.13 * o.lift.step(dt) + stir * .012, 0, sway.v + stir * .006);
      });
    },
  };
}
