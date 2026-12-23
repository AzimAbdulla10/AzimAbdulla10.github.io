/* Live Packet NIDS as a harbour at night: boats are packets, berths are ports, and three lamps watch. */
import { T, Kit, kit, put, dye, board, sign } from '../kit.js';
import { clamp, lerp, sfx, calm, rnd } from '../base.js';
import { person, SKIN } from '../world.js';
import { setSlide } from '../paper.js';

const PORTS = [22, 53, 80, 443, ...Array.from({ length: 22 }, (_, i) => 1000 + i), 31337], X = p => { const i = PORTS.indexOf(p); return -14.6 + (i < 0 ? 26 : i) * 1.36; }, QUAY = -11.5, TOWER = [-19.2, -6.4], SAIL = 2.4, dark = '#2d3a6b', MAX = 240;
const LAMPS = [['Rules', '#ffcf24'], ['Known', '#7be08a'], ['Strange', '#ff7aa8']], WHAT = { scan: 'A port scan', flood: 'A SYN flood', slow: 'A slow DDoS', odd: 'Strange traffic' }, NAME = ['the fixed rules', 'the model for known attacks', 'the model for anything strange'];

const any = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
/** Staged: how many boats come, the berth each one makes for, and the lamp that lights. */
const VISIT = { scan: [22, i => 1000 + i, 0], flood: [160, () => 80, 0], slow: [12, () => 80, 1], odd: [50, () => 31337, 2] };

export default function harbour(s) {
  s.add(kit(k => {
    k.box(50, 1.5, 4.2, '#d8cdb6', { x: 2, z: QUAY + 1.6 }).box(50.4, .3, .7, '#f7efdc', { x: 2, z: QUAY - .4, y: 1.5 }); PORTS.forEach((p, i) => k.box(.24, .3, 5, '#a87449', { x: X(p) + .67, z: QUAY - 2.8, y: .45 }).cyl(.12, .12, 1.4, '#8d5f3c', { x: X(p) + .67, z: QUAY - 5.1 }, 8)); k.box(.24, .3, 5, '#a87449', { x: X(22) - .67, z: QUAY - 2.8, y: .45 });
    k.box(5.6, 1, 5.6, '#d8cdb6', { x: TOWER[0], z: TOWER[1] }).cyl(2.1, 1.5, 7.6, '#ffffff', { x: TOWER[0], z: TOWER[1], y: 1 }, 26).cyl(1.95, 1.83, 1.5, '#e2324f', { x: TOWER[0], z: TOWER[1], y: 2.9 }, 26).cyl(2.3, 2.3, .35, dark, { x: TOWER[0], z: TOWER[1], y: 8.6 }, 26); for (let i = 0; i < 10; i++) k.cyl(.05, .05, 1, dark, { x: TOWER[0] + Math.cos(i * .628) * 2.1, z: TOWER[1] + Math.sin(i * .628) * 2.1, y: 8.9 }, 6); k.box(3.4, 5, 2, '#eef2fb', { x: TOWER[0], z: TOWER[1], y: 8.9 }).hip(4.6, 1.7, 3.4, '#e2324f', { x: TOWER[0], z: TOWER[1], y: 13.9 }).box(1, 2, .1, dark, { x: TOWER[0], z: TOWER[1] + 2.2, y: 1 });
    for (const [x, y, c] of [[14.6, .1, '#f0386b'], [18, .1, '#2a86cf'], [16.2, 2.7, '#ffcf24']]) { k.box(3.2, 2.6, 2.4, c, { x, y, z: -3.4 }); for (let i = 0; i < 5; i++) k.box(.09, 2.2, .1, dark, { x: x - 1.2 + i * .6, y: y + .2, z: -2.18, same: i > 0 }); } k.box(.6, 12.4, .6, '#ffcf24', { x: 21.6, z: -5.4 }).box(12, .5, .5, '#ffcf24', { x: 17.4, z: -5.4, y: 11.6 }).box(.5, 2.2, .5, '#ffcf24', { x: 21.6, z: -5.4, y: 12.4 }).tube([[21.6, 14.5, -5.4], [12, 12, -5.4]], .06, dark, {}, 5).tube([[16.2, 11.6, -5.4], [16.2, 5.4, -3.6]], .05, dark, {}, 5); person(k, { x: -16.1, z: QUAY + .6, y: 1.5, ry: Math.PI * .8, shirt: '#ffcf24', skin: SKIN[3], s: 1.15 }); person(k, { x: TOWER[0] + 1.5, z: TOWER[1] + 1.5, y: 8.95, ry: -.6, shirt: '#2a86cf', skin: SKIN[0], s: .95 });
  }));
  const row = s.add(board(37.4, 1.1, (c, W, H) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); c.fillStyle = '#141a3c'; c.textAlign = 'center'; const u = W / 37.4; PORTS.forEach((p, i) => { c.font = `800 ${u * (p > 9999 ? .38 : p > 999 ? .47 : .66)}px "Shantell Sans"`; c.fillText(p, (X(p) + 15.62) * u, H * .7); if (i) c.fillRect((X(p) - .68 + 15.62) * u - 1, 0, 3, H); }); }, { ppu: 50, glow: .75 })); row.position.set(-15.62 + 18.7, .85, QUAY + 3.75);
  const lamps = LAMPS.map(([name, hue], i) => { const y = 12.9 - i * 1.55, on = kit(k => k.cyl(.62, .62, .2, hue, { rx: Math.PI / 2, glow: 1 }, 22)), off = kit(k => k.cyl(.62, .62, .2, '#54608c', { rx: Math.PI / 2 }, 22)), g = s.add(new T.Group()); g.position.set(TOWER[0] - .9, y, TOWER[1] + 1.02); g.add(on, off); const p = s.add(sign(name, 1.95, .62, { bg: '#eef2fb', glow: .7 })); p.position.set(TOWER[0] + .58, y, TOWER[1] + 1.05); return { on, off, t: 0, g }; });
  const boats = new Kit().cut([[-1, .55], [1, .55], [.62, 0], [-.62, 0]], .7, '#ffffff', { tint: 1, ry: Math.PI / 2 }).cut([[0, .6], [0, 1.9], [.85, .72]], .08, '#ffffff', { ry: -Math.PI / 2, tint: 1 }).box(.07, 1.5, .07, dark, { y: .5 }).ball(.13, '#fff3a0', { y: .75, z: .95, glow: 1 }, 7).many(MAX); s.add(boats); boats.userData.noShadow = true; for (let i = 0; i < MAX; i++) { put(boats, i, null); dye(boats, i, '#ffffff'); }
  const q = s.$, note = s.tag('<span></span>', [TOWER[0] + 3.4, 15.6, TOWER[1]]), gap = q('#n-gap'), say = q('#n-say'), now = () => performance.now() / 1000, slot = Array(MAX).fill(null); let queue = [], next = 0, job = null, quiet = 0, spare = 0, kind = 'scan', first = true;
  const tell = n => { const b = note.n.firstChild; b.className = n.level ? 'bad' : 'hot'; b.innerHTML = `<b>${n.title}</b><br>${n.rows.join('<br>')}`; note.on = true; say.textContent = `${n.title}. ${n.rows.join('. ')}.`; }; note.on = false;
  const step = () => 10 ** +gap.value, words = () => { const g = step(); q('#n-gap-t').textContent = g < .05 ? 'All at once' : g < .15 ? 'Steady' : 'One by one'; }; gap.addEventListener('input', words);
  s.$$('[name="n-kind"]').forEach(r => r.addEventListener('change', () => { kind = r.value; setSlide(gap, { scan: -1.7, flood: -2, slow: -1, odd: -2 }[kind]); words(); sfx.tap(); }));
  function fire() {
    const g = step(), t = now() + .1, [n, berth, lamp] = VISIT[kind]; queue = queue.filter(p => !p.hot).concat(Array.from({ length: n }, (_, i) => ({ t: t + i * g, dport: berth(i), sport: any(1024, 65535), hot: true, wide: kind === 'flood' }))).sort((a, b) => a.t - b.t); const missed = !lamp && g > .35; job = { kind, lamp, missed, ring: missed ? Infinity : t + .4 + Math.min(2, n * g * .4), end: t + Math.min(n * g, missed ? 12 : Infinity) + SAIL + .6 };
    lamps.forEach(l => { l.t = 0; }); tell({ title: `${WHAT[kind]} is coming`, rows: ['Watch the tower'] }); sfx.horn();
  }
  function ring({ kind, lamp }) { lamps[lamp].t = 6; sfx.ding(kind === 'flood' ? 520 : 740); tell({ level: 'HIGH', title: WHAT[kind], rows: [`Spotted by ${NAME[lamp]}`] }); }
  q('#n-send').addEventListener('click', fire); s.pick({ size: [6, 14, 6], at: [TOWER[0], 7, TOWER[1]] }, { click: fire }); words();
  return {
    hour: 19.7, park: 16, view: { x: -1.2, y: 6.6, z: -8, yaw: 3, pitch: 19, w: 45, h: 22 },
    enter() { if (first) { first = false; setTimeout(fire, 1500); } },
    step(dt, t) {
      const T0 = now(); if (T0 - quiet > 1) { queue = queue.filter(p => p.t > T0 - .5); if (job) fire(); } quiet = T0;
      if (T0 > next) { next = T0 + 1.5; const dport = [443, 80, 53, 22][any(0, 3)], sport = any(49152, 65535); for (let i = any(3, 5); i--;) queue.push({ t: T0 + i * .09, dport, sport }); queue.sort((a, b) => a.t - b.t); }
      while (queue.length && queue[0].t <= T0) { const p = queue.shift(), i = spare = (spare + 1) % MAX; const far = p.hot ? 0 : rnd(p.sport); slot[i] = { p, t: T0, x0: p.hot ? 14 : -30 + far * 64, x: X(p.dport) + (p.wide ? (rnd(i) - .5) * 5 : 0), deep: p.wide ? rnd(i + 7) * 7 : 0, side: rnd(i + 3) }; dye(boats, i, p.hot ? '#ff6d86' : '#ffffff'); } if (job?.ring < T0) { ring(job); job.ring = Infinity; }
      for (let i = 0; i < MAX; i++) { const b = slot[i]; if (!b) continue; const u = (T0 - b.t) / SAIL; if (u > 2.5) { slot[i] = null; put(boats, i, null); continue; } const k = clamp(u), e = 1 - (1 - k) ** 1.6, gone = u > 2.1 ? 1 - (u - 2.1) / .4 : 1, z = lerp(-62, QUAY - 3.4 - b.deep, e); put(boats, i, { x: lerp(b.x0, b.x, Math.min(1, e * 1.15)), y: -.12 + Math.sin(t * 3 + i) * .07 - (1 - gone) * .8, z, ry: Math.PI + (k < 1 ? Math.atan2(b.x - b.x0, -58) * -.5 : 0), rz: Math.sin(t * 2.4 + i) * .06, s: (calm.matches ? 1 : Math.min(1, u * 6)) * gone * 1.05 }); }
      lamps.forEach(l => { l.t = Math.max(0, l.t - dt); const on = l.t > 0 && (l.t < 4.5 || calm.matches || Math.sin(t * 16) > -.2); l.on.visible = on; l.off.visible = !on; l.g.scale.setScalar(on ? 1.12 : 1); });
      if (job && T0 > job.end) { if (job.missed) tell({ title: 'Nobody noticed', rows: ['They came too slowly'] }); job = null; }
    },
  };
}
