/* Placement Watch as a letter box. Ordinary mail lands in the tray, a shortlist goes in and its company's name comes up on the board. */
import { T, Kit, kit, put, dye, board, WHITE, INK, YELLOW, FONT } from '../kit.js';
import { clamp, ease, calm, rnd } from '../base.js';

const UP = Math.PI / 2, MAX = 30, LONG = 3.4, STAY = 2.6, SINK = 2.4, NAMES = ['Bluefin Systems', 'Kestrel Motors', 'Tidewater Analytics', 'Paperboat Labs', 'Marigold Studio', 'Northwind Robotics'];      // all made up
const way = (...p) => new T.CatmullRomCurve3(p.map(q => new T.Vector3(...q))), SLOT = way([26, 5, -22], [13, 9.8, -9], [3.4, 9, 3.4], [.2, 6.7, 3], [0, 6.5, .6], [0, 6.5, -2.2]), TRAY = way([26, 5, -22], [12, 10, -8], [2, 9, 4], [-4.6, 4, 3.2], [-6, .3, .9]);
/** How the sheets come to rest: they follow their line, lying flat at the end and tilted towards the viewer on the way. */
const P = new T.Vector3(), glide = (line, u, i) => { line.getPointAt(u, P); const lean = Math.sin(u * Math.PI); return { x: P.x, y: P.y, z: P.z, rx: -UP + lean * .95, rz: Math.sin(u * 7 + i) * lean * .22, s: clamp(u * 8) }; };

export default function post(s) {
  let names = NAMES.slice(3), round = 0, next = 0, idle = 3; const slab = [[-2.5, 0], [2.5, 0], [2.5, 5.7], ...Array.from({ length: 9 }, (_, i) => [1.7 + Math.cos(i * UP / 8) * .8, 5.7 + Math.sin(i * UP / 8) * .8]), ...Array.from({ length: 9 }, (_, i) => [-1.7 - Math.sin(i * UP / 8) * .8, 5.7 + Math.cos(i * UP / 8) * .8])];
  s.add(kit(k => {
    k.box(3, .16, 2, WHITE, { z: -2 }).cyl(.3, .3, 1.5, WHITE, { z: -2, y: .1 }).cut(slab, 2.6, WHITE, { y: 1.5, z: -2 }).box(3.3, .34, .06, INK, { y: 6.33, z: -.71, r: 0 });
    k.in({ x: -6, z: .9 }).box(4.4, .12, 3.4, '#8b93a3'); for (const a of [-1, 1]) k.box(.12, .62, 3.4, WHITE, { x: a * 2.2 }).box(4.52, .62, .12, WHITE, { z: a * 1.7 }); k.out();
    k.box(8, 6.3, .22, WHITE, { x: 8, y: 1.5, z: -.2 }); for (const x of [5, 11]) k.box(.14, 1.6, .14, WHITE, { x, z: -.2, r: 0 });
  }));
  const list = s.add(board(7.7, 6, (c, W, H) => {
    const u = H / 6; c.clearRect(0, 0, W, H); c.fillStyle = WHITE; c.fillRect(0, 0, W, H); c.textBaseline = 'middle'; c.font = `500 ${u * .5}px ${FONT}`; c.fillStyle = '#5d6573'; c.fillText('Shortlisted', u * .62, u * .62);
    names.forEach((n, i) => { const y = u * (1.5 + i * .9); c.font = `600 ${u * .74}px ${FONT}`; c.fillStyle = INK; c.fillText(n, u * .62, y + u * .04, W - u); if (!i) { c.fillStyle = YELLOW; c.fillRect(u * .22, y - u * .36, u * .16, u * .7); } });
  }, { ppu: 80 })); list.position.set(8, 4.65, -.08);
  const mail = s.add(new Kit().box(1.9, 1.25, .05, WHITE, { y: -.625, tint: 1, r: .01 }).tube([[-.93, .6, .03], [0, -.08, .03]], .017, '#8b93a3', {}, 5).tube([[0, -.08, .03], [.93, .6, .03]], .017, '#8b93a3', {}, 5).many(MAX)), slot = Array(MAX).fill(null); for (let i = 0; i < MAX; i++) put(mail, i, null);

  const q = s.$, say = q('#m-say'), note = s.tag('', [0, 8.1, -2]); note.on = false;
  const bring = (name, wait = 0) => { slot[next] = { name, t: -wait * .95 }; dye(mail, next, WHITE); next = (next + 1) % MAX; idle = 9; };
  /** The company's name goes up, and the phone would buzz now. */
  const tell = name => { names = [name, ...names.filter(n => n !== name)].slice(0, 5); list.redraw(); note.flash(`${name} shortlisted you`, 4500); say.textContent = `${name} shortlisted you.`; };
  q('#m-next').addEventListener('click', () => { const n = 3 + round % 3, mine = 1 + round % (n - 1), name = NAMES[round++ % NAMES.length]; if (calm.matches) return tell(name); for (let i = 0; i < n; i++) bring(i === mine && name, i); say.textContent = 'Checking the mail.'; });
  const own = () => { const name = q('#m-text').value.trim(); if (!name) { say.textContent = 'Type a company name first.'; return; } if (calm.matches) return tell(name); bring(name); say.textContent = 'On its way.'; }; q('#m-send').addEventListener('click', own); q('#m-text').addEventListener('keydown', e => { if (e.key === 'Enter') own(); }); s.pick({ size: [5.2, 8.2, 2.8], at: [0, 4.1, -2] }, { click: own });
  return {
    sun: [-76, 37], pool: 40, park: 6.4, view: { x: 1.9, y: 4, z: -.6, yaw: -16, pitch: 24, w: 28, h: 19 },
    step(dt) {
      if (!calm.matches && (idle -= dt) < 0) bring('');                // while nobody asks: now and then something ordinary
      slot.forEach((f, i) => {
        if (!f) return; f.t += dt; if (f.t < 0) return; const u = ease(clamp(f.t / LONG)), rest = f.t - LONG;
        if (f.name && u > .58 && !f.hot) { f.hot = true; dye(mail, i, YELLOW); }
        if (rest > (f.name ? 0 : STAY + SINK)) { slot[i] = null; put(mail, i, null); if (f.name) tell(f.name); return; }
        const at = glide(f.name ? SLOT : TRAY, u, i); if (!f.name) { at.x += (rnd(i) - .5) * 1.5 * u; at.z += (rnd(i + 5) - .5) * u; at.ry = (rnd(i + 9) - .5) * .6 * u; at.y += rnd(i + 3) * .1 - Math.max(0, rest - STAY) / SINK * .5; } put(mail, i, at);
      });
    },
  };
}
