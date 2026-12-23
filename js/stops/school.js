/* Education: the core subjects as a pile of books, a chalkboard that writes out each course, and caps to throw. */
import { T, Kit, kit, put, dye, board, sign } from '../kit.js';
import { clamp, sfx, Spring, calm, rnd } from '../base.js';
import { person, SHIRTS, SKIN } from '../world.js';

const wood = '#8d5f3c', navy = '#2d3a6b', gold = '#ffcf24', THICK = 1.24, PILE = [-8, -4.4], SLATE = [4.6, 6.1, -5.4];
const BOOKS = [['Algorithms', '#f0386b', 8.3], ['Operating systems', '#ffcf24', 7.7], ['Databases', '#35c7bd', 8], ['Networks', '#ff9d5c', 7.2], ['Object-oriented programming', '#4aa8ec', 7.8], ['Machine learning', '#b5dd52', 7]];
const COURSES = [[['VIT', 72], ['B.Tech in Computer Science', 30], ['2023 to 2027', 30], ['8.94 CGPA', 124]], [['Class 12', 72], ['with Computer Science', 30], ['2021 to 2023', 30], ['90%', 124]]];

export default function school(s) {
  const pile = BOOKS.map(([name, hue, w], i) => {
    const g = s.add(new T.Group()), title = sign(name, w - 1, THICK * .78, { bg: hue, size: .7, glow: .3 }); title.position.set(0, THICK / 2, 2.56); g.rotation.y = (rnd(i + 3) - .5) * .22;
    g.add(title, kit(k => k.box(w, .13, 5, hue).box(w, .13, 5, hue, { y: THICK - .15 }).box(w, THICK - .02, .16, hue, { z: 2.46 }).box(w - .34, THICK - .28, 4.7, '#fff6e4', { y: .13, z: -.05 }))); const o = { g, x: PILE[0] + (rnd(i + 11) - .5) * .7, out: new Spring(0, 60, 8) };
    s.pick({ size: [w, THICK, 5.2], at: [o.x, (i + .5) * THICK, PILE[1]] }, { click() { o.out.to = o.out.to ? 0 : 1.7; lean.s += i % 2 ? 2.4 : -2.4; sfx.tap(); }, hover(v) { if (v) { lean.s += .5; sfx.tick(); } } }); return o;
  }), lean = new Spring(0, 70, 2.6);

  // the chalkboard, with a medal for each scholarship
  let course = 0, chalk = 1; const [bx, by, bz] = SLATE, slate = s.add(board(12, 6.6, (c, W, H) => {
    c.fillStyle = '#2f6b57'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = 40; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-20, 90 + i * 90); c.lineTo(W, 20 + i * 90); c.stroke(); } c.fillStyle = '#fffdf0'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; const lines = COURSES[course]; let y = 14;
    lines.forEach(([t, px], i) => { const part = clamp(chalk * (lines.length + 1) - i); y += px * 1.28; c.font = `800 ${px}px "Shantell Sans"`; if (!part) return; const edge = 40 + c.measureText(t).width * part; c.save(); c.beginPath(); c.rect(0, y - px, edge, px * 1.4); c.clip(); c.fillText(t, 40, y); c.restore(); if (part < 1) c.fillRect(edge, y - px * .4, 30, 11); });
    const [mark, px] = lines.at(-1), half = c.measureText(mark.split(' ')[0]).width / 2, ring = clamp(chalk * (lines.length + 1) - lines.length); c.strokeStyle = gold; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath();        // and the mark gets circled
    for (let i = 0; i <= 60 * ring; i++) { const a = -2.4 + i * .114, r = 1 + i * .0011; c.lineTo(40 + half + Math.cos(a) * (half + 26) * r, y - px * .34 + Math.sin(a) * px * .52 * r); } if (ring) c.stroke();
  }, { ppu: 64, glow: .4 })); slate.position.set(...SLATE);
  s.add(kit(k => { k.box(12.7, .36, .3, wood, { x: bx, y: by + 3.25, z: bz }).box(12.7, .36, .3, wood, { x: bx, y: by - 3.6, z: bz }); for (const d of [-6.17, 6.17]) k.box(.36, 9.7, .3, wood, { x: bx + d, z: bz }); k.box(12, 6.6, .1, wood, { x: bx, y: by - 3.3, z: bz - .12 }).box(4, .12, .5, wood, { x: bx - 2, y: by - 3.3, z: bz + .3 }).box(.6, .13, .14, '#ffffff', { x: bx - 3.2, y: by - 3.18, z: bz + .35 }).box(.13, .13, .5, '#ffb3c7', { x: bx - 1.6, y: by - 3.18, z: bz + .35 }); }));
  const medals = ['2023-24', '2025-26'].map((year, i) => { const g = s.add(new T.Group()), n = board(1.9, 1.9, (c, W) => { c.clearRect(0, 0, W, W); c.fillStyle = '#141a3c'; c.textAlign = 'center'; c.font = `800 ${W * .25}px "Shantell Sans"`; c.fillText('Top 10', W / 2, W * .5); c.font = `700 ${W * .2}px "Shantell Sans"`; c.fillText(year, W / 2, W * .75); }, { ppu: 96, glow: .5 }); g.position.set(bx + 2.65 + i * 2.2, by + 3.1, bz + .3 + i * .2); n.position.set(0, -2.5, .14); g.add(n, kit(k => { for (const d of [-1, 1]) k.cut([[d * .78, 0], [d * .24, 0], [d * -.18, -1.7], [d * .34, -1.7]], .06, i ? '#4aa8ec' : '#f0386b'); k.cyl(1.05, 1.05, .16, gold, { y: -2.5, z: -.05, rx: Math.PI / 2 }, 28); })); return g; }), show = new Spring(1, 80, 10), prize = s.tag('<span class="hot">Merit Scholarship, twice</span>', [bx + 3.75, by + 3.5, bz]);
  const write = to => { course = to; chalk = calm.matches ? 1 : 0; show.to = to ? 0 : 1; prize.on = !to; slate.redraw(); }; s.pick({ size: [12, 6.6, .8], at: SLATE }, { click() { write(1 - course); sfx.tick(); } });

  // everyone's cap, and one for the pile
  const crowd = Array.from({ length: 5 }, (_, i) => { const m = s.add(kit(k => person(k, { ry: -Math.PI / 2 + (rnd(i + 40) - .5) * .9, shirt: SHIRTS[(i + 1) % SHIRTS.length], skin: SKIN[i % 4], s: 1.2 }))); m.position.set(.2 + i * 2.2, 0, -1.6 + rnd(i + 21) * 1.2); return m; });
  const caps = s.add(new Kit().cyl(.235, .215, .17, navy, {}, 14).box(.64, .045, .64, navy, { y: .16, ry: Math.PI / 4 }).cyl(.035, .035, .04, gold, { y: .2 }, 8).tube([[0, .225, 0], [.2, .23, .1], [.3, .16, .16], [.32, -.04, .17]], .022, gold, {}, 5).many(6));
  const bits = new Kit().box(.2, .03, .13, '#ffffff', { tint: 1 }).many(80); bits.userData.noShadow = true; s.add(bits); for (let i = 0; i < 80; i++) dye(bits, i, [gold, '#f0386b', '#ffffff', '#35c7bd', '#4aa8ec'][i % 5]);
  let air = null; const toss = () => { if (air !== null) return; air = 0; lean.s += 1.6; sfx.splash(); }; s.$('#e-toss').addEventListener('click', toss); s.pick({ size: [11.4, 3, 3], at: [4.6, 1.5, -1] }, { click: toss });

  const texts = s.$$('[data-card]'); let current = -1;
  return {
    hour: 40, park: .1, view: { x: -.6, y: 6, z: -4.4, yaw: 3, pitch: 5, w: 25.5, h: 16.5 },
    step(dt, t) {
      const middle = innerHeight * .55, at = texts.findIndex(n => { const r = n.getBoundingClientRect(); return r.top < middle && r.bottom > middle; }); if (at !== current) { current = at; texts.forEach((n, i) => n.classList.toggle('now', i === at)); if (at >= 0 && at !== course) write(at); }        // reading about one writes it on the board
      if (chalk < 1) { chalk = Math.min(1, chalk + dt / 1.5); slate.redraw(); }
      const tip = lean.step(dt); let top = 0; pile.forEach((o, i) => { const up = (i + 1) / pile.length; top = o.x + tip * up * up * .9; o.g.position.set(top, i * THICK, PILE[1] + o.out.step(dt)); o.g.rotation.z = -tip * up * .05; });
      const big = show.step(dt); medals.forEach((m, i) => { m.scale.setScalar(Math.max(.001, big)); m.rotation.z = calm.matches ? 0 : Math.sin(t * 1.3 + i) * .07; });
      if (air !== null) { air += dt; if (air > 3.4 || calm.matches) { air = null; sfx.ding(); } }
      for (let i = 0; i < 6; i++) { const who = crowd[i], v = 13.5 + rnd(i + 60) * 5, u = air === null ? 0 : clamp((air - rnd(i + 70) * .25) * 8 / v), hop = Math.sin(clamp(u * 5) * Math.PI) * .5, arc = Math.sin(u * Math.PI), at = who ? who.position : { x: top, z: PILE[1] }; if (who) who.position.y = hop;        // up, over, and back on the head it came from
        put(caps, i, { x: at.x + arc * (rnd(i + 80) - .5) * 5, y: (who ? 2.16 + hop : pile.length * THICK) + u * (1 - u) * v * v / 8, z: at.z + arc * 1.4, rx: u * Math.PI * 2 * (1 + i % 2), ry: .4 + i + u * Math.PI * 4, s: who ? 1.2 : 6.4 }); }
      for (let i = 0; i < 80; i++) { const v = 9 + rnd(i) * 6, up = air === null ? -1 : 2.6 + v * air - 5 * air * air; put(bits, i, up < 0 ? null : { x: -8 + rnd(i + 90) * 19 + Math.sin(air * 3 + i) * .5, y: up, z: -3 + rnd(i + 91) * 4, rx: air * 5 + i, ry: air * 3, s: 1 }); }
    },
  };
}
