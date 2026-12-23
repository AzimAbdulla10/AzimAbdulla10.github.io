/* Placement Watch as a seaside post office: gulls bring the mail and the board keeps what matters. */
import { T, Kit, kit, put, board, sign } from '../kit.js';
import { clamp, lerp, sfx, calm, rnd, ease } from '../base.js';
import { person, SKIN } from '../world.js';

const STAGES = ['Shortlisted', 'Talk', 'Online Test', 'Interview', 'Offered', 'Update'], HUE = { Shortlisted: '#ffcf24', Talk: '#c9b6ff', 'Online Test': '#8fd3f5', Interview: '#ff9db5', Offered: '#8fdc8f', Update: '#d8deee' }, red = '#e2324f', dark = '#2d3a6b';
// made up: company, stage, what the letter says; the ones with no company go in the basket
const ROUNDS = [
  [['Northwind Robotics', 'Online Test', 'Online test with Northwind Robotics'], ['', '', 'Library books due on Friday'], ['', '', 'Canteen menu for this week']],
  [['Bluefin Systems', 'Shortlisted', 'Shortlist from Bluefin Systems'], ['', '', 'Bus times on Saturday']],
  [['Kestrel Motors', 'Interview', 'Interview with Kestrel Motors'], ['', '', 'Club meeting moved to 6 pm'], ['Paperboat Labs', 'Talk', 'Talk by Paperboat Labs']],
  [['Tidewater Analytics', 'Offered', 'Good news from Tidewater Analytics'], ['', '', 'Lost water bottle']],
  [['Marigold Studio', 'Update', 'Marigold Studio has moved its hall'], ['', '', 'Power cut on Sunday morning']],
];
const LETTERS = [['Shortlisted', 'Shortlist from'], ['Online Test', 'Online test with'], ['Interview', 'Interview with'], ['Offered', 'Good news from']];      // what comes from a company you name, in turn

export default function post(s) {
  s.add(kit(k => {
    k.box(34, .3, 10, '#ece2cc', { x: .5, z: -5 }).box(10, 6.2, 5.6, '#fff6ec', { x: -12, z: -7.4, y: .3 }).box(10.6, .5, 6.2, red, { x: -12, z: -7.4, y: 6.5 }).box(4.6, 2.4, 4, '#fff6ec', { x: -12, z: -7.6, y: 7 }).hip(5.6, 1.9, 5, red, { x: -12, z: -7.6, y: 9.4 }).box(2.4, 3.3, .14, dark, { x: -14, z: -4.56, y: .3 }).box(4, 2.2, .14, '#a9d9ee', { x: -10, z: -4.56, y: 1.6, glow: .9 }).box(4.5, .25, .8, red, { x: -10, z: -4.4, y: 1.35 }).box(10.4, .22, 1.4, red, { x: -12, z: -4, y: 4.1 });
    k.cyl(.75, .75, .35, dark, { x: -5.4, z: -3.4, y: .3 }, 22).cyl(.62, .62, 2.3, red, { x: -5.4, z: -3.4, y: .6 }, 22).cyl(.78, .7, .28, red, { x: -5.4, z: -3.4, y: 2.9 }, 22).ball(.68, red, { x: -5.4, z: -3.4, y: 3.15, s: [1, .5, 1] }, 18).box(.72, .13, .1, dark, { x: -5.4, z: -2.8, y: 2.45 });
    k.box(18.6, 8.8, .35, '#8d5f3c', { x: 8, z: -6.4, y: 1.6 }); for (const x of [.4, 15.6]) k.box(.45, 2, .45, '#8d5f3c', { x, z: -6.4 }); k.gable(19.6, 1.5, 2.4, red, { x: 8, z: -6.3, y: 10.4 }); k.box(5.4, .2, 2, '#c98f5c', { x: 3.4, z: -1.6, y: 1.9 }); for (const [x, z] of [[1, -2.4], [5.8, -2.4], [1, -.8], [5.8, -.8]]) k.box(.18, 1.6, .18, '#8d5f3c', { x, z, y: .3 }); person(k, { x: 7.2, z: -1.7, y: .3, ry: Math.PI, shirt: '#2a86cf', skin: SKIN[1], s: 1.12 });
    k.cyl(1, .8, 1.5, '#c9b896', { x: 11.4, z: -1.4, y: .3 }, 16).cyl(.86, .86, .1, '#5d5344', { x: 11.4, z: -1.4, y: 1.72 }, 16);
  }));
  const name = s.add(sign('POST', 4.2, 2, { bg: red, fg: '#ffffff' })); name.position.set(-12, 8.2, -5.55);
  const found = [], q = s.$, say = q('#m-say'), find = q('#m-find'), note = s.tag('<span class="hot"></span>', [3.4, 3.6, -1.6]), bin = s.tag('<span></span>', [11.4, 2.6, -1.4]); note.on = bin.on = false; let round = 0, sent = 0, flying = [];
  const wall = s.add(board(18, 8.2, draw, { ppu: 52 })); wall.position.set(8, 6, -6.2);
  function draw(c, W, H) {
    c.fillStyle = '#e7c08c'; c.fillRect(0, 0, W, H); const w = (W - 40) / 6, want = find.value.trim().toLowerCase(); STAGES.forEach((st, i) => { const x = 20 + i * w; c.fillStyle = HUE[st]; c.beginPath(); c.roundRect(x + 4, 14, w - 8, 44, 10); c.fill(); c.strokeStyle = '#141a3c'; c.lineWidth = 4; c.stroke(); c.fillStyle = '#141a3c'; c.textAlign = 'center'; c.font = '800 21px "Shantell Sans"'; c.fillText(st, x + w / 2, 44);
      found.filter(f => f.stage === st).slice(-4).reverse().forEach((f, k) => { const hit = !want || `${f.company} ${f.stage} ${f.subject}`.toLowerCase().includes(want), y = 78 + k * 86; c.save(); c.translate(x + w / 2, y + 36); c.rotate((rnd(f.n * 3) - .5) * .09); c.globalAlpha = hit ? 1 : .22; c.fillStyle = hit && want ? '#ffcf24' : '#ffffff'; c.fillRect(-w / 2 + 9, -36, w - 18, 74); c.lineWidth = 3.500; c.strokeRect(-w / 2 + 9, -36, w - 18, 74); c.fillStyle = '#141a3c'; const words = f.company.split(' '), rows = words.length > 1 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : words; rows.forEach((r, n) => { let z = 22; do c.font = `700 ${z}px "Shantell Sans"`; while (c.measureText(r).width > w - 30 && --z > 11); c.fillText(r, 0, (n - (rows.length - 1) / 2) * 25 + 11, w - 26); }); c.fillStyle = red; c.beginPath(); c.arc(0, -34, 6, 0, 7); c.fill(); c.restore(); }); });
    if (!found.length) { c.fillStyle = '#141a3c'; c.font = '700 30px "Shantell Sans"'; c.fillText('Nothing pinned yet', W / 2, H / 2 + 30); }
  }
  const mails = new Kit().box(1.5, 1, .07, '#ffffff').cut([[-.75, .5], [.75, .5], [0, -.08]], .1, '#dfe6f3', { y: .5 }).cyl(.1, .1, .12, red, { y: .42, rx: Math.PI / 2, z: -.02 }, 10).many(6), wings = new Kit().ball(.34, '#ffffff', { s: [.9, .8, 1.9] }, 12).ball(.24, '#ffffff', { z: .7, y: .16 }, 10).cut([[-.09, 0], [.09, 0], [0, -.3]], .1, '#ffb35c', { z: 1.02, y: .12, rx: -Math.PI / 2 }).many(6), flaps = [1, -1].map(x => new Kit().cut([[0, -.3], [1.7, -.05], [1.75, .2], [.8, .42], [0, .34]], .06, '#ffffff', { rx: Math.PI / 2, s: [x, 1, 1] }).cut([[1.35, -.1], [1.75, -.04], [1.76, .2], [1.4, .27]], .08, dark, { rx: Math.PI / 2, s: [x, 1, 1] }).many(6)); s.add(mails, wings, ...flaps);
  function deliver(list) { flying.filter(f => !f.done).forEach(settle); flying = list.map(([company, stage, subject], i) => ({ subject, mine: !!company, t: -i * .55, i, r: { company, stage }, from: [22 + i * 3, 15 + i, -14], table: [2.2 + i * 1.3, 2.25, -1.6] })); }
  function settle(f) { f.done = true; if (!f.mine) { bin.n.firstChild.textContent = 'Not for me'; bin.on = true; clearTimeout(bin.id); bin.id = setTimeout(() => { bin.on = false; }, 1700); sfx.tap(); return; } found.push({ ...f.r, subject: f.subject, n: found.length }); wall.redraw(); sfx.thud(); say.textContent = `${f.r.company}, ${f.r.stage.toLowerCase()}. ${f.r.stage === 'Offered' ? 'That is the one you want.' : 'Pinned to the board.'}`; }
  q('#m-next').addEventListener('click', () => { s.setHour((s.day.hour + 1) % 24); deliver(ROUNDS[round++ % ROUNDS.length]); say.textContent = 'Reading the new mail.'; sfx.ding(); }); const own = () => { const v = q('#m-text').value.trim(); if (v) { const [stage, words] = LETTERS[sent++ % 4]; deliver([[v, stage, `${words} ${v}`]]); say.textContent = 'On its way.'; } }; q('#m-send').addEventListener('click', own); q('#m-text').addEventListener('keydown', e => { if (e.key === 'Enter') own(); });
  find.addEventListener('input', () => wall.redraw()); s.pick({ size: [2.4, 4, 2.4], at: [-5.4, 2.2, -3.4] }, { click: own }); let first = true;
  return {
    hour: 16.75, park: 18, view: { x: .3, y: 7.4, z: -5, yaw: 6, pitch: 9, w: 36, h: 20 },
    enter() { if (first) { first = false; setTimeout(() => deliver(ROUNDS[round++]), 500); } },
    step(dt, t) {
      for (let i = 0; i < 6; i++) {
        const f = flying[i]; let bird = null, mail = null; if (f) {
          f.t += dt * (calm.matches ? 40 : 1); const T1 = 1.5, T2 = 2.3, T3 = 3.1, to = f.mine ? [8 - 9 + 20 / 52 + (STAGES.indexOf(f.r.stage) + .5) * 2.92, 7.6, -5.9] : [11.4, 1.9, -1.4], arc = (a, b, u, h) => ({ x: lerp(a[0], b[0], u), y: lerp(a[1], b[1], u) + Math.sin(u * Math.PI) * h, z: lerp(a[2], b[2], u) }), drop = [f.table[0], 6, f.table[2]];
          if (f.t < 0) ; else if (f.t < T1) { bird = arc(f.from, drop, ease(f.t / T1), -1.5); mail = { ...bird, y: bird.y - 1.3 }; } else if (f.t < T2) { const u = (f.t - T1) / (T2 - T1); mail = { x: drop[0], y: lerp(4.7, f.table[1], Math.min(1, u * u * 2)), z: drop[2], rx: Math.min(1, u * 1.6) * -1.35 }; } else if (f.t < T3) { const u = ease((f.t - T2) / (T3 - T2)); if (!f.said) { f.said = true; note.n.firstChild.textContent = f.subject; note.on = true; clearTimeout(note.id); note.id = setTimeout(() => { note.on = false; }, 1500); } mail = { ...arc(f.table, to, u, 2.6), rz: u * 6.283 }; } else if (!f.done) settle(f);
          if (f.t >= T1 && f.t < T1 + 1.6) { const u = (f.t - T1) / 1.6; bird = arc(drop, [-26, 17, -16], u, 0); }
        }
        const face = bird && (f.t < 1.5 ? -1.75 : -1.9), flap = Math.sin(t * 13 + i) * .55; put(wings, i, bird && { ...bird, ry: face, s: 1.25 }); flaps.forEach((m, k) => put(m, i, bird && { ...bird, ry: face, rz: (k ? -1 : 1) * flap, s: 1.25 })); put(mails, i, mail);
      }
    },
  };
}
