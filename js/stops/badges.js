/* Internships: two staff badges on a line. The photo is on the front, what came out of it is on the back. Pull one and it knocks into the other. */
import { T, kit, board } from '../kit.js';
import { clamp, sfx, Spring, calm } from '../base.js';
import { person, SKIN } from '../world.js';

const INK = '#141a3c', W = 6.3, H = 8.2, HANG = 3, Z = -4.6, wood = '#8d5f3c', steel = '#e6e9f4', skin = SKIN[1];
const JOBS = [
  { hue: '#35c7bd', pale: '#c9f1ec', at: 'Soxo', role: 'Software Developer Intern', when: 'May to June 2026', big: '97% faster', small: ['attendance, worked out', 'every day'] },
  { hue: '#ff9d5c', pale: '#ffe3cc', at: 'Alpha Data', role: 'Software Development Intern', when: 'May to July 2025', big: 'Full stack', small: ['an internal web app,', 'from sign-in to approvals'] },
];
const round = (w, h, r, x = 0, y = 0) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([a, b], q) => Array.from({ length: 7 }, (_, i) => { const t = (q * 90 + i * 15) * Math.PI / 180; return [x + a * (w / 2 - r) + Math.cos(t) * r, y + b * (h / 2 - r) + Math.sin(t) * r]; }));

/** One side of a badge, drawn on a 630 by 820 card. */
function side(c, w, job, front) {
  c.clearRect(0, 0, w, w * 2); c.scale(w / 630, w / 630); c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 6;
  const shape = (points, hue, line = true) => { c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); if (hue) { c.fillStyle = hue; c.fill(); if (line) c.stroke(); } }, oval = (x, y, a, b, hue, from = 0, to = 7) => { c.beginPath(); c.ellipse(x, y, a, b, 0, from, to); c.fillStyle = hue; c.fill(); c.stroke(); };
  const word = (t, y, px, weight = 600, hue = INK) => { do c.font = `${weight} ${px}px "Shantell Sans"`; while (c.measureText(t).width > 550 && --px > 16); c.fillStyle = hue; c.fillText(t, 315, y); };
  shape(round(630, 820, 62, 315, 410), '#fffdf6', false); c.save(); c.clip(); shape([[-9, -9], [640, -9], [640, 204], [-9, 204]], job.hue); word(job.at, 172, 104, 800);
  if (front) {
    c.save(); shape(round(270, 262, 26, 315, 366), job.pale); c.clip();                                   // the photo: whoever drives the jeep
    oval(315, 520, 122, 78, '#ffffff'); shape([[290, 420], [340, 420], [344, 466], [286, 466]], skin); oval(315, 372, 62, 74, skin); oval(315, 338, 69, 52, '#1a1a2e', Math.PI * .94, Math.PI * 2.06); shape(round(56, 38, 12, 283, 374), '#22284f'); shape(round(56, 38, 12, 347, 374), '#22284f'); c.beginPath(); c.arc(315, 398, 24, .5, 2.64); c.stroke();
    c.restore(); shape(round(270, 262, 26, 315, 366)); c.stroke();
    word('Azim Abdulla', 566, 60, 800); word(job.role, 616, 36); word(job.when, 662, 34); c.fillStyle = INK; for (let i = 0, x = 130; x < 500; i++) { const thick = [5, 9, 4, 13, 6, 4, 10][i % 7]; c.fillRect(x, 702, thick, 74); x += thick + [6, 5, 10, 6, 8][i % 5]; }
  } else {
    word(job.big, 392, 112, 800); job.small.forEach((t, i) => word(t, 460 + i * 48, 40)); c.translate(315, 678); c.rotate(-.11); c.strokeStyle = '#f0386b'; c.lineWidth = 9; shape(round(392, 100, 16)); c.stroke(); c.translate(-315, 0); word('INTERN ' + job.when.slice(-4), 16, 46, 800, '#f0386b');
  }
  c.restore(); c.globalCompositeOperation = 'destination-out'; shape(round(150, 34, 17, 315, 50)); c.fill();                    // the slot the clip goes through
}

export default function badges(s) {
  const Y = x => 12.5 - (1 - (x / 11) ** 2) * .9;
  s.add(kit(k => {
    for (const x of [-11, 11]) k.cyl(.32, .24, 12.7, wood, { x, z: Z }, 10).tube([[x, .1, Z], [x * 1.16, .1, Z + 2.4], [x, 7.6, Z]], .05, INK, {}, 5); k.tube(Array.from({ length: 11 }, (_, i) => { const x = -11 + i * 2.2; return [x, Y(x), Z]; }), .07, INK, {}, 6);
    person(k, { z: -3.9, ry: -Math.PI / 2, shirt: '#ffffff', skin, s: 1.3 }); k.box(3.1, .16, 1.5, '#c98f5c', { z: -2.6, y: 1.35 }); for (const x of [-1.35, 1.35]) k.box(.16, 1.35, 1.3, wood, { x, z: -2.6 });      // a desk between the two
    k.box(1.3, .07, .85, steel, { x: -.1, z: -2.75, y: 1.51 }).box(1.3, .86, .07, steel, { x: -.1, z: -2.3, y: 1.55, rx: .22 }).cyl(.13, .15, .32, '#f0386b', { x: 1.1, z: -2.5, y: 1.51 }, 12);
  }));
  const all = JOBS.map((job, i) => {
    const swing = s.add(new T.Group()), turn = new T.Group(), x = i ? 5 : -5, face = front => board(W, H, (c, w) => side(c, w, job, front), { ppu: 92, glow: .5 }), front = face(true), back = face(false); swing.position.set(x, Y(x), Z); turn.position.y = -HANG - H / 2; front.position.z = .09; back.position.z = -.09; back.rotation.y = Math.PI;
    turn.add(front, back, kit(k => k.cut(round(W, H, .62), .14, '#ffffff', {}, [round(1.5, .34, .17, 0, H / 2 - .5)]))); swing.add(turn, kit(k => { for (const d of [-1, 1]) k.cut([[d * .95, .12], [d * .55, .12], [d * -.1, -2.45], [d * .24, -2.45]], .07, job.hue); k.box(.62, .42, .24, steel, { y: -2.8 }).ring(.38, .07, steel, { y: -3.12 }); }));
    const o = { swing, turn, flip: new Spring(0, 55, 8), big: new Spring(0, 50, 9), sway: new Spring(0, 20, 1.3), held: null };
    s.pick({ size: [W, H + .4, 1.4], at: [x, Y(x) - HANG - H / 2, Z] }, { drag(dx) { o.held = clamp(dx / 280, -.8, .8); }, up() { o.held = null; }, click() { o.flip.to = o.flip.to ? 0 : Math.PI; sfx.tap(); }, hover(v) { o.big.to = v ? 1 : 0; } }); return o;
  }), [a, b] = all, texts = s.$$('[data-card]'); let current = -1;
  return {
    hour: 33, park: -2.6, view: { x: 0, y: 6.8, z: -4.6, yaw: -3, pitch: 5, w: 24.5, h: 17 },
    step(dt, t) {
      const middle = innerHeight * .55, at = texts.findIndex(n => { const r = n.getBoundingClientRect(); return r.top < middle && r.bottom > middle; }); if (at !== current) { if (current >= 0) all[current].flip.to = 0; current = at; if (at >= 0) all[at].flip.to = Math.PI; }        // reading about one turns its badge over
      for (const { sway, held } of all) if (held === null) sway.step(dt); else { const v = sway.v; sway.v += (held - v) * Math.min(1, dt * 12); sway.s = (sway.v - v) / Math.max(dt, .001); }
      const over = a.sway.v - b.sway.v - .3; if (over > 0) { if (Math.abs(a.sway.s - b.sway.s) > .5) sfx.thud(); [a.sway.s, b.sway.s] = [b.sway.s * .85, a.sway.s * .85]; if (a.held === null) a.sway.v -= b.held === null ? over / 2 : over; if (b.held === null) b.sway.v += a.held === null ? over / 2 : over; }
      all.forEach((o, i) => { const v = calm.matches ? 0 : 1; o.turn.rotation.y = o.flip.step(dt); o.swing.rotation.set(Math.sin(t * 1.4 + i * .9) * .05 * v, 0, o.sway.v + Math.sin(t * .9 + i) * .018 * v); o.swing.position.z = Z + clamp(o.big.step(dt) + (i === current ? 1 : 0), 0, 1) * 1.2; });
    },
  };
}
