/* Timbr's mill: the log on the bench has the size you give it, and the board on the wall is the bill. */
import { T, Kit, kit, put, dye, board, sign } from '../kit.js';
import { clamp, lerp, sfx, Spring, calm, rnd } from '../base.js';
import { person, SKIN } from '../world.js';
import { setSlide } from '../paper.js';

const LOOK = { Teak: ['#8a5636', '#dda25f', '#b97b43'], Coconut: ['#9c8b7a', '#c98a5c', '#8a5437'], Others: ['#6d7a58', '#ecd3a0', '#c9a66a'] }, dark = '#2d3a6b', BLADE = 3.4, BENCH = -1.7, FT = .56;

export default function mill(s) {
  s.add(kit(k => {
    k.box(32, .3, 13, '#e6d3ae', { x: 0, z: -4.6 }); for (const x of [-13.4, -4.6, 4.2, 13]) k.box(.45, 8.4, .45, '#8d5f3c', { x, z: -10.6, y: .3 }).box(.45, 7.2, .45, '#8d5f3c', { x, z: -5.4, y: .3 });
    k.in({ x: -.2, y: 7.5, z: -8 }).cut([[-3.9, -.15], [0, 2.3], [3.9, -.15], [3.9, .2], [0, 2.7], [-3.9, .2]], 29.5, '#e0603f', { ry: Math.PI / 2 }).out(); for (let i = 0; i < 18; i++) k.in({ x: -14 + i * 1.62, y: 7.5, z: -8 }).cut([[0, 2.72], [3.95, .22], [3.95, .36], [0, 2.9]], .2, '#b9452f', { ry: -Math.PI / 2 }).out();
    k.box(27, 7, .2, '#f2dfb9', { x: -.2, z: -10.9, y: .3 }); for (let i = 0; i < 13; i++) k.box(.09, 7, .1, '#caa878', { x: -13 + i * 2.15, z: -10.76, y: .3 }); for (let i = 0; i < 7; i++) k.cyl(.42 + rnd(i) * .3, .42 + rnd(i) * .3, 5.6, ['#8a5636', '#9c8b7a', '#6d7a58'][i % 3], { x: -12 + i % 4 * 1.25 + (i > 3 ? .6 : 0), z: -7, y: .75 + (i > 3 ? 1 : 0), rx: Math.PI / 2 }, 14);
    for (const x of [-10.5, -6.5, -2.5, 6.6, 10.6]) k.box(.35, 1.3, 2, '#8d5f3c', { x, z: BENCH, y: .3 }).cyl(.2, .2, 2.3, '#c9d2e6', { x, z: BENCH - 1.15, y: 1.75, rx: Math.PI / 2 }, 10); for (const d of [.9, -.9]) k.box(24, .22, .3, '#b98350', { x: 0, z: BENCH + d, y: 1.35 });
    k.box(1.7, 2.3, 1.3, '#ffcf24', { x: BLADE, z: BENCH - 2.3, y: .3 }).cyl(.16, .16, 2, dark, { x: BLADE, z: BENCH - 1.6, y: 2.1, rx: Math.PI / 2 }, 10); person(k, { x: 12.6, z: BENCH + .3, y: .3, ry: Math.PI, shirt: '#ffffff', legs: '#2a86cf', skin: SKIN[2], s: 1.2 }); k.cyl(.36, .32, .3, '#ffcf24', { x: 12.6, z: BENCH + .3, y: 2.3 }, 14);
  }));
  const shop = s.add(sign('TIMBER MILL', 7, 2.3, { bg: '#ffcf24' })); shop.position.set(-8.4, 9, -3.9); s.add(kit(k => k.box(7.4, 2.6, .16, dark, { x: -8.4, y: 7.7, z: -4.03 })));
  const saw = s.add(kit(k => { const n = 26, p = []; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + .62) / n * 6.2832; p.push([Math.cos(a) * 1.95, Math.sin(a) * 1.95], [Math.cos(b) * 2.25, Math.sin(b) * 2.25]); } k.cut(p, .08, '#dfe6f3').cyl(.5, .5, .12, '#f0386b', { rx: Math.PI / 2, z: -.06 }, 18); for (let i = 0; i < 3; i++) k.box(.26, .8, .11, '#b4c0da', { x: Math.cos(i * 2.094) * 1.1, y: Math.sin(i * 2.094) * 1.1 - .4, z: -.055 }); })); saw.position.set(BLADE, 2.2, BENCH);

  // one log per wood, scaled to the size on the sliders
  const logs = Object.fromEntries(Object.entries(LOOK).map(([w, [bark, face, ring]]) => { const g = s.add(new T.Group()), body = kit(k => k.cyl(1, 1, 1, bark, { rz: -Math.PI / 2 }, 26)), ends = [0, 1].map(e => { const m = kit(k => { k.cyl(.93, .93, .04, face, { rz: -Math.PI / 2, x: -.02 }, 26); for (const r of w === 'Coconut' ? [] : [.72, .5, .28]) k.add(new T.TorusGeometry(r, .022, 5, 26).rotateY(Math.PI / 2), ring, { x: e ? .03 : -.03 }); if (w === 'Coconut') for (let i = 0; i < 24; i++) { const a = i * 2.4, r = Math.sqrt(i / 24) * .82; k.box(.07, .07, .07, ring, { x: 0, y: Math.sin(a) * r, z: Math.cos(a) * r }); } k.cyl(.09, .09, .08, ring, { rz: -Math.PI / 2, x: -.04 }, 8); }); g.add(m); return m; }); g.add(body); return [w, { g, body, ends }]; }));
  const planks = Object.fromEntries(Object.entries(LOOK).map(([w, [, face]]) => { const m = new Kit().box(1, 1, 1, face).many(5); m.visible = false; s.add(m); return [w, m]; })), pile = new Kit().box(1, 1, 1, '#ffffff', { tint: 1 }).many(60), dust = new Kit().box(.16, .16, .16, '#f0cf94').many(50); s.add(pile, dust); let piled = [];
  const tape = s.add(kit(k => k.ring(1, .05, '#f0386b', { ry: Math.PI / 2 })));
  const paper = s.add(board(8.4, 7.4, write, { ppu: 64 })); paper.position.set(19.5, 7.3, -4.4); paper.rotation.y = -.25; s.add(kit(k => k.in({ x: 19.5, z: -4.4, ry: -.25 }).box(8.9, 7.9, .2, '#8d5f3c', { y: 3.35, z: -.14 }).box(.35, 3.5, .35, '#8d5f3c', { x: -3.4, z: -.14 }).box(.35, 3.5, .35, '#8d5f3c', { x: 3.4, z: -.14 }).out()));

  const q = s.$, len = q('#t-len'), wide = q('#t-wide'), say = q('#t-say'), note = s.tag('<span class="hot"></span>', [-4, 4.2, BENCH]); let wood = 'Teak', sold = [], job = null, L = new Spring(12, 120, 13), G = new Spring(4.5, 120, 13), was = 0;
  q('#t-wood').innerHTML = Object.keys(LOOK).map(w => `<label><input type="radio" name="t-wood" value="${w}"${w === wood ? ' checked' : ''}><span>${w}</span></label>`).join('');
  function write(c, W, H) {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); c.fillStyle = '#141a3c'; const line = (a, b, y, size = 25, bold = 600) => { c.font = `${bold} ${size}px "Shantell Sans"`; c.textAlign = 'left'; c.fillText(a, 34, y); c.textAlign = 'right'; c.fillText(b, W - 34, y); }, rule = y => { for (let x = 34; x < W - 34; x += 18) c.fillRect(x, y, 10, 3); };
    c.textAlign = 'center'; c.font = '800 37px "Shantell Sans"'; c.fillText('TIMBR RECEIPT', W / 2, 54); rule(76); if (!sold.length) { c.font = '600 27px "Shantell Sans"'; c.fillText('Nothing sawn yet', W / 2, 220); return; }
    sold.slice(-4).forEach((w, i) => { line(w === 'Others' ? 'Other wood' : w, 'sawn', 126 + i * 56, 30, 700); }); if (sold.length > 4) { c.textAlign = 'center'; c.font = '600 19px "Shantell Sans"'; c.fillText(`and ${sold.length - 4} more`, W / 2, 344); }
    rule(362); line('Bill', 'ready', 436, 40, 800);
  }
  const name = w => w === 'Others' ? 'other wood' : w.toLowerCase(), words = () => { L.to = +len.value; G.to = +wide.value; note.n.firstChild.textContent = 'Pull the log to size it'; if (!job) say.textContent = `A log of ${name(wood)}, ready to saw.`; };
  for (const i of [len, wide]) i.addEventListener('input', words); q('#t-wood').addEventListener('change', e => { wood = e.target.value; sfx.tap(); words(); });
  const start = () => { if (job) return; job = { t: 0, wood, length: +len.value, wide: +wide.value }; sfx.saw(); }; q('#t-saw').addEventListener('click', start); q('#t-new').addEventListener('click', () => { sold = []; piled = []; restack(); paper.redraw(); sfx.tap(); words(); }); s.pick({ size: [5, 5.4, 3], at: [BLADE, 2.4, BENCH] }, { click: start });
  s.pick({ size: [14, 3.4, 3.4], at: [-4.6, 2.6, BENCH] }, { down: g => { g.l = +len.value; g.g = +wide.value; }, drag: (dx, dy, g) => { setSlide(len, clamp(Math.round((g.l + dx / 22) * 2) / 2, 4, 24)); setSlide(wide, clamp(Math.round((g.g - dy / 34) * 4) / 4, 1, 9)); words(); } });
  words();
  const thick = g => .17 * g;

  return {
    hour: 14, park: 15, view: { x: 4.5, y: 7, z: -4, yaw: -5, pitch: 10, w: 38.5, h: 20 },
    step(dt, t) {
      const l = L.step(dt) * FT, r = thick(G.step(dt)), y = 1.75 + r; let u = 0;
      if (job) { job.t += dt / (calm.matches ? .02 : 1.7); u = clamp(job.t); if (job.t >= 1) { const w = Math.min(job.length * FT, 13), h = thick(job.wide), n = piled.length; for (let i = 0; i < 4; i++) piled.push({ w: w * .55, d: .55 + h * .5, h: .16 + h * .12, face: LOOK[job.wood][1] }); if (piled.length > 24) piled = piled.slice(-24); restack(n); sold.push(job.wood); say.textContent = 'Sawn, stacked and on the receipt.'; job = null; paper.redraw(); sfx.thud(); was = calm.matches ? 0 : .001; } }
      saw.rotation.z -= dt * (job ? 22 : 1.2); saw.position.y = 2.2; const end = BLADE - .2, x0 = end - l; was = was > 0 ? Math.min(1, was + dt * 2.6) : 0; const grown = was || 1; if (was === 1) was = 0;
      for (const [w, o] of Object.entries(logs)) { o.g.visible = w === (job?.wood || wood); if (!o.g.visible) continue; const left = Math.max(.01, l * (1 - u)) * grown; o.g.position.set(end - left, y, BENCH); o.body.scale.set(left, r, r); o.body.position.x = 0; o.ends[0].scale.set(1, r, r); o.ends[1].scale.set(1, r, r); o.ends[1].position.x = left; o.g.rotation.x = job ? 0 : Math.sin(t * .4) * .04; }
      for (const [w, m] of Object.entries(planks)) { m.visible = !!job && w === job.wood; if (m.visible) for (let i = 0; i < 5; i++) { const h = r * 2 / 5, a = -r + h * (i + .5); put(m, i, { x: BLADE + l * u / 2 + .3, y: y + a, z: BENCH, s: [Math.max(.01, l * u), h * .86, 2 * Math.sqrt(Math.max(.01, r * r - a * a))] }); } }
      tape.position.set(end - l * .62, y, BENCH); tape.scale.setScalar(r + .05); tape.visible = !job; note.at.set(x0 + l / 2 - .5, y + r + .4, BENCH);
      for (let i = 0; i < 50; i++) { const v = (t * 1.6 + rnd(i)) % 1; put(dust, i, job && { x: BLADE + (rnd(i + 5) - .7) * 4 * v, y: y + r * .5 + 3 * v * (1 - v) * rnd(i + 8) * 2 - v * 1.4, z: BENCH + .4 + rnd(i + 3) * 2.4 * v, ry: i, s: 1.3 - v }); }
    },
  };
  function restack() { for (let i = 0; i < 60; i++) { const p = piled[i]; if (!p) { put(pile, i, null); continue; } const col = Math.floor(i / 8), row = i % 8; let y = .3; for (let k = i - row; k < i; k++) y += piled[k].h + .06; put(pile, i, { x: 8.6 + col * .4 + (rnd(i) - .5) * .4, y, z: -5.6 - col * 1.8 + (row % 2) * .1, s: [p.w, p.h, p.d] }); dye(pile, i, p.face); } }
}
