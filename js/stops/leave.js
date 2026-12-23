/* Leave Management as a beach: one umbrella a day, open when you're off. */
import { T, Kit, kit, put, dye, board, sign } from '../kit.js';
import { clamp, sfx, Spring, calm, rnd } from '../base.js';
import { person, SKIN } from '../world.js';

const X = n => -15.5 + (n - 1) % 7 * 4.1, Z = n => -11.2 + Math.floor((n - 1) / 7) * 3.5;
const HUE = { work: '#ffffff', rest: '#7cc4f2', holiday: '#f0386b', asked: '#ffcf24', signed: '#ff9d5c', off: '#58b96b' };

export default function leave(s) {
  let a = 15, b = 19, stage = 0, off = new Set([2, 3]);      // stage: 0 choosing, 1 with the manager, 2 with the admin, 3 approved
  const mat = s.add(board(29.6, 19.6, sheet, { ppu: 34 })); mat.rotation.x = -Math.PI / 2; mat.position.set(-3.2, .12, -4.3); mat.userData.noShadow = true;
  const poles = new Kit().cyl(.09, .09, 2.9, '#8d5f3c', {}, 8).box(.95, .22, 2, '#f7efdc', { x: 1.05, y: .1, z: .25 }).box(.95, .8, .16, '#f7efdc', { x: 1.05, y: .25, z: -.7, rx: -.5 }).many(31), n8 = 8, ribs = []; for (let i = 0; i < n8; i++) { const a = i / n8 * 6.2832, b = (i + 1) / n8 * 6.2832, p = [[0, .62, 0], [Math.cos(b) * 1.62, 0, Math.sin(b) * 1.62], [Math.cos(a) * 1.62, 0, Math.sin(a) * 1.62]]; ribs.push(p); }
  const tri = list => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(list.flat(2), 3)); g.computeVertexNormals(); return g; };
  const top = new Kit().add(tri(ribs.filter((_, i) => i % 2)), '#ffffff', { tint: 1 }).add(tri(ribs.filter((_, i) => !(i % 2))), '#fffaf0', { tint: .28 }).ball(.1, '#8d5f3c', { y: .66 }, 7).add(tri(ribs.map(r => [r[0], r[2], r[1]].map(([a, b, c]) => [a * .98, b - .05, c * .98]))), '#dfe5f2', { tint: .4 }).many(31); s.add(poles, top);
  s.add(kit(k => { k.box(8.4, .3, 6, '#d9b98a', { x: 19, z: -7.6 }).box(6.8, 4, 3.2, '#ffffff', { x: 19, z: -8.6, y: .3 }).gable(8, 1.8, 5, '#2a86cf', { x: 19, z: -8.4, y: 4.3 }).box(5.4, 1.4, .1, '#1d2752', { x: 19, z: -6.98, y: 1.9 }).box(6, .2, .9, '#8d5f3c', { x: 19, z: -6.6, y: 1.7 }); person(k, { x: 17.4, z: -5.2, y: .3, ry: -Math.PI / 2, shirt: '#ffcf24', skin: SKIN[0], s: 1.15 }); person(k, { x: 20.6, z: -5.2, y: .3, ry: -Math.PI / 2, shirt: '#58b96b', skin: SKIN[3], legs: '#141a3c', s: 1.15 }); }));
  const flags = [[17.4, '#ffcf24', 'Manager'], [20.6, '#58b96b', 'Admin']].map(([x, c, name]) => { const g = s.add(new T.Group()); g.position.set(x + .62, 2.35, -5.05); g.add(kit(k => k.cyl(.05, .05, 2.2, '#8d5f3c', {}, 6).cut([[0, 0], [1.2, .3], [0, .75]], .05, c, { y: 1.4 }))); const plate = s.add(sign(name, 2.5, .62, { bg: c })); plate.position.set(x, .75, -4.35); plate.rotation.x = -.35; return { g, up: new Spring(-1.9, 70, 8) }; });

  const q = s.$, from = q('#l-from'), to = q('#l-to'), ok = q('#l-ok'), say = q('#l-say'), open = Array.from({ length: 31 }, () => new Spring(0, 60, 7)), note = s.tag('<span class="hot"></span>', [0, 0, 0]), office = s.tag('<span></span>', [19, 6.6, -6]); let extra = 0, hover = 0, hop = {};
  for (const l of [from, to]) l.innerHTML = Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}">${i + 1} December</option>`).join('');
  function sheet(c, W, H) { c.fillStyle = '#f9dfae'; c.fillRect(0, 0, W, H); const u = W / 29.6; c.fillStyle = '#141a3c'; c.textAlign = 'center'; c.font = `800 ${u * .98}px "Shantell Sans"`; ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach((d, i) => c.fillText(d, (X(i + 1) + 3.2 + 14.8) * u, u * 1.25)); for (let n = 1; n <= 31; n++) { const st = state(n), x = (X(n) + 18) * u, y = (Z(n) + 14.1) * u; c.fillStyle = { work: '#fbeccb', rest: '#cfe9f8', holiday: '#ffc0d0', asked: '#ffe680', signed: '#ffd0a8', off: '#bfe8b9' }[st]; c.beginPath(); c.roundRect(x - u * 1.85, y - u * 1.55, u * 3.75, u * 3.1, u * .3); c.fill(); c.strokeStyle = '#141a3c'; c.lineWidth = u * .07; c.stroke(); c.fillStyle = '#141a3c'; c.font = `800 ${u * 1.25}px "Shantell Sans"`; c.fillText(n, x - u * 1.02, y + u * 1.32); } }
  const state = n => off.has(n) ? 'holiday' : (n - 1) % 7 > 4 ? 'rest' : n < a || n > b ? 'work' : ['asked', 'asked', 'signed', 'off'][stage];
  function show(words) {
    from.value = a; to.value = b; from.disabled = to.disabled = !!stage; for (let n = 1; n <= 31; n++) { const x = state(n); dye(top, n - 1, HUE[x]); open[n - 1].to = x === 'work' ? 0 : 1; }
    mat.redraw(); ok.firstChild.data = ['Ask for leave', 'Manager signs', 'Admin signs', 'Approved'][stage]; ok.disabled = stage === 3; flags[0].up.to = stage > 1 ? 0 : -1.9; flags[1].up.to = stage > 2 ? 0 : -1.9;
    note.n.firstChild.textContent = a === b ? `${a} December` : `${a} to ${b} December`; note.at.set((X(a) + X(b)) / 2, 4.2, (Z(a) + Z(b)) / 2); office.n.firstChild.textContent = ['Nothing to sign', 'Waiting for the manager', 'Now the admin', 'Approved'][stage]; say.textContent = words || ['Pick the first and last day you want off, then ask.', 'Sent to the manager.', 'The manager has signed. Now the admin.', 'Approved. Tap any umbrella to make it a holiday.'][stage];
  }
  function next() { if (stage === 3) return; stage++; stage === 1 ? sfx.tap() : sfx.thud(); if (stage === 3) sfx.coin(); show(); }
  ok.addEventListener('click', next); s.pick({ size: [8, 5, 5], at: [19, 2.5, -6.6] }, { click: next }); q('#l-new').addEventListener('click', () => { stage = extra = 0; off = new Set([2, 3]); a = 15; b = 19; sfx.tap(); show(); });
  from.addEventListener('change', () => { extra = 0; a = +from.value; b = Math.max(a, b); show(); }); to.addEventListener('change', () => { extra = 0; b = +to.value; a = Math.min(a, b); show(); });
  for (let n = 1; n <= 31; n++) { put(poles, n - 1, { x: X(n), z: Z(n), y: .1 }); s.pick({ size: [3.6, 3.2, 3], at: [X(n) + .3, 1.7, Z(n)] }, { hover: v => { hover = v ? n : 0; }, click: () => { hop[n] = 1; if (stage === 3) { off.add(n); sfx.ding(); return show(`${n} December is a holiday now.`); } if (stage) return; sfx.tap(); if (extra) { a = Math.min(extra, n); b = Math.max(extra, n); extra = 0; } else { a = b = extra = n; } show(extra ? `From ${n} December. Now tap the last day.` : ''); } }); }
  show();
  return {
    hour: 15.5, park: 18, view: { x: 2, y: 3.4, z: -5, yaw: -6, pitch: 30, w: 42, h: 23 },
    step(dt, t) {
      for (let n = 1; n <= 31; n++) { const o = open[n - 1], v = clamp(o.step(dt), 0, 1.25), k = .2 + v * .8; if (hop[n] > 0) hop[n] -= dt * 2.4; const up = calm.matches ? 0 : Math.sin(clamp(hop[n] || 0) * Math.PI) * .5 + (hover === n ? .16 : 0); put(top, n - 1, { x: X(n), z: Z(n), y: 1 + v * 1.9 + up, ry: rnd(n) + v * .5, rz: Math.sin(t * 1.1 + n) * .03, s: [k, 1 + (1 - Math.min(1, v)) * 1.8, k] }); } flags.forEach(f => { f.g.position.y = 2.35 + f.up.step(dt); f.g.visible = f.up.v > -1.8; });
    },
  };
}
