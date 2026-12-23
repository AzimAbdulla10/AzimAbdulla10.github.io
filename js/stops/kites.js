/* Skills as kites. Each string is tied to a project I used that skill in. */
import { T, Kit, kit, put, dye, board, sign } from '../kit.js';
import { clamp, lerp, sfx, Spring, calm, rnd } from '../base.js';
import { person, SKIN } from '../world.js';

const PEGS = { hydro: ['HydroTwin AI', 'hydrotwin', 'HydroTwin'], attend: ['Attendance Analytics', 'attendance', 'Attendance'], sony: ['Sony Headphone Control', 'sony', 'Headphones'], spendly: ['Spendly', 'spendly', 'Spendly'], timbr: ['Timbr', 'timbr', 'Timbr'], leave: ['Leave Management', 'leave', 'Leave'], place: ['Placement Watch', 'placement', 'Placement'], nids: ['Live Packet NIDS', 'nids', 'Packets'], oct: ['Retinal Disease Prediction', 'retina', 'Eye scans'], work: ['my internships', 'internships', 'Internships'] };
const SKILLS = { Python: 'hydro attend leave nids oct', Swift: 'sony', Kotlin: 'spendly', Flutter: 'timbr place', Dart: 'timbr place', TypeScript: 'hydro', React: 'hydro', JavaScript: 'leave work', SQL: 'attend leave work', 'Scikit-learn': 'hydro nids', TensorFlow: 'oct', Pandas: 'hydro nids', NumPy: 'hydro nids oct', FastAPI: 'hydro', Flask: 'leave work', MySQL: 'leave work', SQLite: 'hydro timbr place nids', Frappe: 'attend work', ERPNext: 'attend work', PySide6: 'attend work', 'Gemini API': 'hydro leave', 'WNTR/EPANET': 'hydro' };
const HUES = ['#f0386b', '#ffcf24', '#35c7bd', '#ff9d5c', '#4aa8ec', '#b5dd52', '#c9a0f5'], keys = Object.keys(PEGS), names = Object.keys(SKILLS), PX = i => -18 + i * 4, dark = '#2d3a6b', TAIL = 5;

export default function kites(s) {
  s.add(kit(k => { keys.forEach((_, i) => k.cyl(.16, .12, 2.1, '#8d5f3c', { x: PX(i), z: -6 - i % 2 * 1.5, rz: (rnd(i) - .5) * .14 }, 8).cyl(.2, .2, .22, HUES[i % 7], { x: PX(i), z: -6 - i % 2 * 1.5, y: 1.8 }, 10)); for (const [x, z, c, a] of [[-12.4, -2.4, '#f0386b', 1.9], [6, -1.8, '#ffcf24', 1.4], [14.6, -3, '#2a86cf', 1.7]]) person(k, { x, z, ry: a, shirt: c, skin: SKIN[Math.abs(x) % 4 | 0], s: 1.05 }); }));
  keys.forEach((key, i) => { const b = s.add(sign(PEGS[key][2], 3.7, .92, { bg: '#ffffff', size: .72 })); b.position.set(PX(i), .72 + i % 2 * .02, -5.3 - i % 2 * 1.5); b.rotation.x = -.22; s.pick({ size: [3.8, 2.4, 1.4], at: [PX(i), 1.2, -5.6 - i % 2 * 1.5] }, { click: () => choose(key) }); });
  const all = names.map((n, i) => {
    const hue = HUES[i % 7], row = i % 3, col = Math.floor(i / 3), home = [-17.6 + col * 5.05 + row * 1.5, 12.2 + row * 5 + rnd(i) * 1.6, -15 - row * 4 - rnd(i + 5) * 3];
    const m = s.add(board(5.2, 5.4, (c, W, H) => { c.clearRect(0, 0, W, H); const p = [[W / 2, 4], [W - 4, H * .4], [W / 2, H - 4], [4, H * .4]], path = q => { c.beginPath(); q.forEach(([x, y], j) => j ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); }; path(p); c.fillStyle = hue; c.fill(); path([p[0], p[1], [W / 2, H * .4]]); c.fillStyle = 'rgba(255,255,255,.28)'; c.fill(); path([p[3], [W / 2, H * .4], p[2]]); c.fill(); c.strokeStyle = '#141a3c'; c.lineWidth = 3; c.beginPath(); c.moveTo(W / 2, 4); c.lineTo(W / 2, H - 4); c.moveTo(4, H * .4); c.lineTo(W - 4, H * .4); c.stroke(); const h = H * .2; c.fillStyle = '#ffffff'; c.fillRect(W * .14, H * .4 - h / 2, W * .72, h); c.strokeRect(W * .14, H * .4 - h / 2, W * .72, h); c.fillStyle = '#141a3c'; c.textAlign = 'center'; c.textBaseline = 'middle'; let z = h * .72; do c.font = `800 ${z}px "Shantell Sans"`; while (c.measureText(n).width > W * .68 && --z > 9); c.fillText(n, W / 2, H * .4 + 2); }, { ppu: 46, both: true }));
    s.pick(m, { click: () => choose(n), hover: v => { near = v ? i : -1; } }); return { n, m, home, near: new Spring(0, 40, 8), pos: new T.Vector3(...home), hue };
  });
  const ties = names.flatMap((n, i) => SKILLS[n].split(' ').map(p => [i, keys.indexOf(p)])), strings = new Kit().cyl(1, 1, 1, '#5d78b4', { quiet: 1 }, 5).many(ties.length), lit = new Kit().cyl(1, 1, 1, '#f0386b', { quiet: 1, glow: 1 }, 6).many(ties.length), bows = new Kit().cut([[-.3, .2], [0, 0], [-.3, -.2]], .06, '#ffffff', { tint: 1 }).cut([[.3, .2], [0, 0], [.3, -.2]], .06, '#ffffff', { tint: 1 }).many(names.length * TAIL); s.add(strings, lit, bows); for (const m of [strings, lit, bows]) m.userData.noShadow = true; names.forEach((_, i) => { for (let j = 0; j < TAIL; j++) dye(bows, i * TAIL + j, HUES[(i + j + 2) % 7]); });

  const q = s.$, list = q('#k-list'), say = q('#k-say'), wind = q('#k-wind'); let picked = 'Python', near = -1, blow = 1, live = new Set();
  list.innerHTML = names.map(n => `<label><input type="radio" name="k" value="${n}"${n === picked ? ' checked' : ''}><span>${n}</span></label>`).join(''); list.addEventListener('change', e => choose(e.target.value));
  function choose(key, quiet) {
    picked = key; const skill = key in SKILLS; if (!quiet) sfx.tap(); live = new Set(ties.flatMap(([a, b], i) => (skill ? names[a] === key : keys[b] === key) ? [i] : [])); const on = new Set([...live].map(i => ties[i][0])); all.forEach((k, i) => { k.near.to = on.has(i) ? skill ? 1 : .55 : 0; }); list.querySelectorAll('input').forEach(r => { r.checked = r.value === key; });
    say.textContent = ''; if (!skill) { say.textContent = `${PEGS[key][0][0].toUpperCase() + PEGS[key][0].slice(1)}: ${[...on].map(i => names[i]).join(', ')}.`; return; }
    say.append(`I used ${key} in `); const to = SKILLS[key].split(' '); to.forEach((p, i) => { const a = document.createElement('a'); a.href = '#' + PEGS[p][1]; a.textContent = PEGS[p][0]; say.append(i ? i === to.length - 1 ? ' and ' : ', ' : '', a); }); say.append('.');
  }
  const words = () => { blow = +wind.value; q('#k-wind-t').textContent = blow < .15 ? 'Dead calm' : blow < .8 ? 'Light air' : blow < 1.7 ? 'Breeze' : blow < 2.5 ? 'Strong' : 'Hold on'; }; wind.addEventListener('input', words); words(); choose(picked, true);
  const a = new T.Vector3(), b = new T.Vector3(), up = new T.Vector3(0, 1, 0), quat = new T.Quaternion(), mid = new T.Vector3(), size = new T.Vector3(), M = new T.Matrix4(), rope = (mesh, i, r) => { mid.addVectors(a, b).multiplyScalar(.5); size.subVectors(b, a); const long = size.length(); quat.setFromUnitVectors(up, size.normalize()); mesh.setMatrixAt(i, M.compose(a, quat, size.set(r, long, r))); mesh.instanceMatrix.needsUpdate = true; };
  return {
    hour: 31.2, park: 12, view: { x: .6, y: 11, z: -9, yaw: 3, pitch: 3, w: 42, h: 25 }, get wind() { return blow; },
    step(dt, t) {
      const w = calm.matches ? 0 : .25 + blow * .75, low = clamp(1 - blow / .35);                              // no wind, and they sink
      all.forEach((k, i) => { const n = k.near.step(dt), [x, y, z] = k.home, f = .5 + blow * .55; k.pos.set(lerp(x, x * .82, n) + Math.sin(t * f + i * 2.1) * .7 * w, lerp(y, y * .9, n) + Math.sin(t * f * 1.4 + i) * .55 * w - low * (y - 4.5 - rnd(i) * 3), lerp(z, -7.5, n * .8) + Math.cos(t * f * .8 + i) * .5 * w); k.m.position.copy(k.pos); k.m.rotation.set(-.12 + Math.sin(t * f + i) * .06 * w, Math.sin(t * f * .9 + i) * .14 * w, Math.sin(t * f * 1.2 + i * 1.3) * .13 * w); k.m.scale.setScalar(1 + n * .22 + (near === i ? .1 : 0));
        for (let j = 0; j < TAIL; j++) put(bows, i * TAIL + j, { x: k.pos.x + Math.sin(t * f * 2.4 - j * .8 + i) * .16 * j * w + (j + 1) * .1 * blow, y: k.pos.y - 2.75 * (1 + n * .22) - j * .72, z: k.pos.z, rz: Math.PI / 2 + Math.sin(t * f * 2.4 - j * .8 + i) * .4, s: 1.15 }); });
      ties.forEach(([k, p], i) => { const at = all[k].pos; a.set(PX(p), 1.95, -6 - p % 2 * 1.5); b.set(at.x, at.y - .55, at.z - .1); const on = live.has(i); rope(strings, i, on ? .0001 : .028); rope(lit, i, on ? .085 : .0001); });
    },
  };
}
