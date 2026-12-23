/* HydroTwin's network as nine fountains, with small palms that point to the broken pipe. */
import { T, Kit, kit, put, dye, sign } from '../kit.js';
import { paint } from '../ink.js';
import { clamp, lerp, rnd, sfx, Spring, calm } from '../base.js';
import { setSlide } from '../paper.js';
import { day, JUNCTIONS, PLACES, PIPES } from '../../engine/water.js';

const HUE = { 10: '#ff7d9c', 11: '#ff9d5c', 12: '#ffd23f', 13: '#d8483f', 21: '#ffffff', 22: '#3ad6cf', 23: '#4aa8ec', 31: '#a792f5', 32: '#f29be0', Normal: '#6cbf6a' };
const at = id => { const [x, y] = PLACES[id]; return id === '9' ? [-18.8, -7.6] : id === '2' ? [2.4, -13] : [(x - 45) * .48, 3.4 - (y - 10) * .183]; };
const blue = '#3d9be0', stone = '#f4ecd9';

export default function water(s) {
  s.add(kit(k => {
    k.box(34, .3, 19.5, stone, { x: -3.6, z: -4.6 }).box(11.6, .3, 13.4, '#d8edb0', { x: 19.6, z: -3.4 });
    for (const [a, b, wide] of [...PIPES, ['9', '10', 16]]) { const [x0, z0] = at(a), [x1, z1] = at(b), r = .1 + wide * .015; k.tube([[x0, .72, z0], [x1, .72, z1]], r, blue, {}, 12); const n = Math.hypot(x1 - x0, z1 - z0), t = Math.atan2(z0 - z1, x1 - x0); for (const f of n > 5 ? [.3, .7] : []) k.box(.24, .55, .5, '#c9b896', { x: lerp(x0, x1, f), z: lerp(z0, z1, f), y: .3, ry: t }); }
    for (const j of JUNCTIONS) { const [x, z] = at(j); k.cyl(1.15, 1.28, .62, stone, { x, z, y: .3 }, 24).cyl(1.06, 1.06, .04, '#7fd0ea', { x, z, y: .92 }, 24).cyl(.2, .14, .5, '#c9b896', { x, z, y: .9 }).box(.1, 1.2, .1, '#2d3a6b', { x: x - 1.45, z: z + 1.2, y: .3 }); }
    const [rx, rz] = at('9'); k.cyl(2.5, 2.7, 1.5, stone, { x: rx, z: rz }, 28).cyl(2.35, 2.35, .05, '#5fbbe6', { x: rx, z: rz, y: 1.48 }, 28);
    const [tx, tz] = at('2'); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.tube([[tx + a * 1.5, .3, tz + b * 1.5], [tx + a * 1.1, 4.3, tz + b * 1.1]], .16, '#2d3a6b', {}, 7); k.tube([[tx - 1.3, 2.3, tz + 1.3], [tx + 1.3, 2.3, tz + 1.3]], .09, '#2d3a6b', {}, 6).cyl(2.2, 2.2, 3, '#ffffff', { x: tx, z: tz, y: 4.3 }, 28).cyl(2.4, .2, 1.1, '#f0386b', { x: tx, z: tz, y: 7.3 }, 28).cyl(.2, .2, 4, blue, { x: tx, z: tz, y: .3 });
    const px = (at('9')[0] + at('10')[0]) / 2 + .7; k.box(1.7, 1.7, 1.9, '#ffcf24', { x: px, z: rz + .1, y: .3 }).gable(2.1, .8, 2.3, '#c4573f', { x: px, z: rz + .1, y: 2 });
  }));
  JUNCTIONS.forEach(j => { const [x, z] = at(j), b = s.add(sign(j, 1.25, .8, { bg: HUE[j] })); b.position.set(x - 1.45, 1.75, z + 1.27); });
  const level = s.add(kit(k => k.box(.9, 1, .1, blue))); level.position.set(at('2')[0], 4.5, at('2')[1] + 2.2); const wheel = s.add(kit(k => k.ring(.5, .09, '#2d3a6b').box(.9, .1, .1, '#2d3a6b', { y: -.05 }).box(.1, .9, .1, '#2d3a6b', { y: -.45 }))); wheel.position.set((at('9')[0] + at('10')[0]) / 2 + .7, 1.2, at('9')[1] + 1.15);

  // fountains: a column of water and the skirt it falls in
  const skirt = new T.LatheGeometry([[.03, 1], [.2, 1.045], [.42, .99], [.62, .8], [.74, .52]].map(p => new T.Vector2(...p)), 18), jets = JUNCTIONS.map((j, i) => {
    const m = paint({ side: T.DoubleSide }), g = new Kit().cyl(.13, .09, 1, '#e4f6fd', { glow: .5 }, 10).add(skirt, '#c6eafa', { glow: .5 }).mesh(m), [x, z] = at(j); g.position.set(x, 1.2, z); g.userData.noShadow = true; s.add(g);
    s.pick({ size: [2.7, 6, 2.7], at: [x, 3.2, z] }, { down: () => { size0 = size; }, click: () => { spot = j; if (!size) setSize(90); sfx.splash(); solve(); }, drag: (dx, dy) => { if (Math.abs(dy) > 6) { spot = j; setSize(clamp(Math.round((size0 - dy * .8) / 5) * 5, 0, 200)); solve(); } } });
    return { g, m, high: new Spring(4, 40, 9), i };
  });
  // the burst
  const burst = new T.Group(); s.add(burst); const puddle = kit(k => k.disc(1, '#7fd0ea', { y: .34 })); burst.add(puddle); const drops = new Kit().ball(.13, '#e4f6fd', { glow: .5 }, 7).many(44); drops.userData.noShadow = true; burst.add(drops);
  const crack = kit(k => k.cut([[-1, 0], [-.4, .2], [-.6, .8], [.1, .3], [.7, 1], [.6, .2], [1.1, 0], [.4, -.3], [.5, -.9], [-.1, -.35], [-.7, -.8], [-.45, -.2]], .05, '#2d3a6b', { rx: -Math.PI / 2, y: .36 })); burst.add(crack);
  // water moving in the pipes
  const beads = new Kit().cyl(1, 1, .34, '#ffffff', { rz: Math.PI / 2 }, 10).many(96), links = [...PIPES, ['9', '10', 16]].map(([a, b, w], i) => ({ a: at(a), b: at(b), r: .12 + w * .015, i: i === 12 ? 12 : i, off: rnd(i) })); s.add(beads); beads.userData.noShadow = true;
  // the palms
  const trees = new Kit().cyl(.09, .07, .62, '#a98a68', {}, 6).ball(.42, '#ffffff', { y: .9, tint: 1, s: [1, .85, 1] }, 9).many(100), order = Array.from({ length: 100 }, (_, i) => i), sway = order.map(() => 0); s.add(trees); order.forEach(i => { dye(trees, i, HUE.Normal); });
  const tree = (i, hop = 0) => put(trees, i, { x: 14.7 + i % 10 * 1.09 + (rnd(i) - .5) * .25, y: .3, z: 2.3 - Math.floor(i / 10) * 1.27 + (rnd(i + 200) - .5) * .25, s: [1 + hop * .25, 1 - hop * .3 + rnd(i + 90) * .3, 1 + hop * .25] }); order.forEach(i => tree(i));
  // the day's demand, one post an hour
  const label = s.add(sign('Water used, hour by hour', 7.4, .85, { bg: '#ffffff', size: .66 })); label.position.set(-7.1, .62, 6.35); label.rotation.x = -.35;
  const posts = new Kit().box(.5, 1, .5, '#ffffff', { tint: 1 }).many(24), postX = h => -15.4 + h * .72; s.add(posts); s.pick({ size: [17.6, 3, 1.4], at: [postX(11.5), 1.4, 6.05 - .9] }, { click: g => { s.setHour(clamp(Math.round((g.point.x - s.g.position.x - postX(0)) / .72), 0, 23)); sfx.tick(); } });

  const q = s.$, note = s.tag('<span></span>', [19.6, 2.8, -4]), hint = s.tag('<span class="hot"></span>', [0, 5, 0]), box = q('#w-at'); let spot = '22', size = 0, size0 = 0, now, hourWas = -1, run = null, busy = 0;
  box.innerHTML = JUNCTIONS.map(j => `<label><input type="radio" name="w-at" value="${j}"${j === spot ? ' checked' : ''}><span style="--c:${HUE[j]}">${j}</span></label>`).join('');
  const setSize = v => { size = v; setSlide(q('#w-size'), v); q('#w-size-t').textContent = !v ? 'None' : v < 70 ? 'Small' : v < 140 ? 'Medium' : 'Big'; };
  box.addEventListener('change', e => { spot = e.target.value; if (!size) setSize(90); sfx.splash(); solve(); }); q('#w-size').addEventListener('input', e => { setSize(+e.target.value); solve(); });
  q('#w-temp').addEventListener('input', e => { q('#w-temp-t').textContent = e.target.value < 21 ? 'Cool' : e.target.value < 33 ? 'Warm' : 'Hot'; solve(); }); q('#w-week').addEventListener('change', () => { sfx.tap(); solve(); });
  q('#w-run').addEventListener('click', () => { run = run === null ? 0 : null; if (run === null) s.freeHour(); q('#w-run').firstChild.data = run === null ? 'Run the day' : 'Stop'; sfx.tap(); });
  function solve() {
    now = day(+q('#w-temp').value, q('#w-week').checked, spot, size); box.querySelector(`[value="${spot}"]`).checked = true; hourWas = -1; now.use.forEach((v, i) => put(posts, i, { x: postX(i), z: 5.15, y: .3, s: [1, v, 1] }));
  }
  function read(h) {
    hourWas = h; const open = size && h >= 4; for (let i = 0; i < 100; i++) { if (sway[i] <= 0) sway[i] = .001 + rnd(i) * .3; dye(trees, i, HUE[!open ? 'Normal' : rnd(i * 3 + h) < .6 + size / 600 ? spot : JUNCTIONS[rnd(i + h * 7) * 9 | 0]]); } busy = 1.2; for (let i = 0; i < 24; i++) dye(posts, i, i === h ? '#f0386b' : i > 17 || i < 6 ? '#8fb7e8' : '#ffffff');
    note.n.firstChild.textContent = open ? 'Found it' : 'All is well'; hint.on = !!open; if (open) { const [x, z] = at(spot); hint.at.set(x, 6.6, z); hint.n.firstChild.textContent = 'Burst pipe here'; }
    const say = !size ? 'No leaks. Break something.' : !open ? 'The pipe gives way at 04:00. Move the sun past that.' : `Found it, at number ${spot}.`, p = q('#w-say'); if (p.textContent !== say) p.textContent = say;
  }
  solve();
  return {
    hour: 8, park: 5, view: { x: 1.6, y: 3.2, z: -3.6, yaw: -11, pitch: 26, w: 45, h: 22 },
    leave() { if (run !== null) q('#w-run').click(); },
    step(dt, t) {
      if (run !== null) { run += dt * 2.2; if (run >= 24) q('#w-run').click(); else s.setHour(run); }
      const h = s.day.hour, a = Math.floor(h), f = h - a, near = a, mix = row => lerp(row[a], row[a + 1], f); if (near !== hourWas) read(near);
      const open = size && h >= 4; jets.forEach(j => { const p = lerp(now.p[a][j.i], now.p[a + 1][j.i], f), v = j.high.to = clamp(p, 1, 99) / 95 * 5, y = Math.max(.08, j.high.step(dt)) * (calm.matches ? 1 : 1 + Math.sin(t * 9 + j.i * 2) * .018); j.g.scale.set(1 + (1 - y / 6) * .5, y, 1 + (1 - y / 6) * .5); j.m.uniforms.uTint.value.set(p < 70 && v ? '#ff9db5' : '#ffffff'); });
      burst.visible = !!open; if (open) { const [x, z] = at(spot), L = mix(now.leak), r = 1.4 + Math.sqrt(L) * .13; burst.position.set(x + 1.7, 0, z + .5); puddle.scale.set(r * 1.25, 1, r); crack.scale.setScalar(.4 + size / 200); for (let i = 0; i < 44; i++) { const n = clamp(size / 200 * 44, 10, 44), life = (t * (1.1 + rnd(i) * .4) + rnd(i + 9)) % 1, dir = rnd(i + 50) * 6.283, far = life * (.5 + rnd(i + 70) * r * .9), top = 1.2 + Math.sqrt(L) * .24; put(drops, i, i < n && { x: Math.cos(dir) * far, y: .5 + 4 * top * life * (1 - life), z: Math.sin(dir) * far * .8, s: .7 + rnd(i + 3) + size / 260 }); } }
      const lvl = mix(now.tank), full = clamp((lvl - 28) / 18); level.scale.y = .1 + full * 2.5; if (now.pump[Math.round(h) % 25]) wheel.rotation.z -= dt * 4;
      links.forEach((l, i) => { const q0 = mix(now.flow.map(r => r[l.i])), v = q0 / (l.r * l.r * 900); if (!calm.matches) l.off = ((l.off + v * dt * .06) % 1 + 1) % 1; const n = 7, dx = l.b[0] - l.a[0], dz = l.b[1] - l.a[1], ry = Math.atan2(-dz, dx); for (let k = 0; k < n; k++) { const u = (l.off + k / n) % 1; put(beads, i * n + k, Math.abs(q0) > .4 && u > .06 && u < .94 && { x: l.a[0] + dx * u, y: .72, z: l.a[1] + dz * u, ry, s: [1, l.r + .035, l.r + .035] }); } });
      if (busy > 0) { busy -= dt; for (let i = 0; i < 100; i++) if (sway[i] > 0) { sway[i] -= dt; const w = sway[i] < .25 ? Math.sin(clamp(sway[i] / .25) * Math.PI) : 0; tree(i, calm.matches ? 0 : w); } }
    },
  };
}
