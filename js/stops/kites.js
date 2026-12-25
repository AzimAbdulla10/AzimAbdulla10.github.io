/* Skills as kites. Pick one and its lines run down to the projects it was used in. */
import { T, Kit, kit, put, dye, word, WHITE, YELLOW } from '../kit.js';
import { ease, Spring, calm, stacked } from '../base.js';

const PEGS = { hydro: ['HydroTwin AI', 'hydrotwin', 'HydroTwin'], attend: ['Attendance Analytics', 'attendance', 'Attendance'], sony: ['Sony Headphone Control', 'sony', 'Headphones'], spendly: ['Spendly', 'spendly', 'Spendly'], leave: ['Leave Management', 'leave', 'Leave'], timbr: ['Timbr', 'timbr', 'Timbr'], place: ['Placement Watch', 'placement', 'Placement'], nids: ['Live Packet NIDS', 'nids', 'Packets'], oct: ['Retinal Disease Prediction', 'retina', 'Eye scans'], work: ['my internships', 'internships'] };
const SKILLS = { Python: 'hydro attend leave nids oct work', Swift: 'sony', Kotlin: 'spendly', Flutter: 'timbr place', Dart: 'timbr place', TypeScript: 'hydro', React: 'hydro', JavaScript: 'leave work', SQL: 'attend leave work', 'Scikit-learn': 'hydro nids', TensorFlow: 'oct', Pandas: 'hydro nids', NumPy: 'hydro nids oct', FastAPI: 'hydro', Flask: 'leave work', MySQL: 'leave work', SQLite: 'hydro timbr place nids', Frappe: 'attend work', ERPNext: 'attend work', PySide6: 'attend work', 'Gemini API': 'hydro leave work', 'WNTR/EPANET': 'hydro' };
const names = Object.keys(SKILLS), pegs = Object.keys(PEGS).slice(0, 9), pegAt = i => [(i - 4) * 3.05, i % 2 ? -.4 : 2.6];
/** Rows of six and five, each one higher and further out than the one before. */
const HOME = names.map((_, i) => { const n = i % 11, long = n < 6, row = Math.floor(i / 11) * 2 + (long ? 0 : 1); return [((long ? n : n - 6) - (long ? 2.5 : 2)) * 4.75, 4.7 + row * 3.5, -4 - row * 3.3]; });

export default function kites(s) {
  const sail = new T.BufferGeometry(); sail.setAttribute('position', new T.Float32BufferAttribute([0, 1.05, 0, -1.2, 0, -.3, 0, -2.1, 0, 0, 1.05, 0, 0, -2.1, 0, 1.2, 0, -.3], 3)); sail.computeVertexNormals();
  const sails = s.add(new Kit().add(sail, WHITE, { tint: 1 }).many(22)), near = names.map(() => new Spring(0, 34, 11.5));
  const lines = s.add(new Kit().cyl(1, 1, 1, YELLOW, { r: 0 }, 8).many(5, undefined, false));
  s.add(kit(k => pegs.forEach((_, i) => k.cyl(.36, .36, .6, WHITE, { x: pegAt(i)[0], z: pegAt(i)[1], r: 0 }, 32)))); const tops = s.add(new Kit().cyl(.36, .36, .22, WHITE, { tint: 1, r: 0 }, 32).many(9));
  const marks = pegs.map((p, i) => { const [x, z] = pegAt(i), m = s.add(word(PEGS[p][2], 5.6, 1.3, { bg: null, fg: WHITE, size: .68 })); m.rotation.x = -Math.PI / 2; m.position.set(x, .02, z + (i % 2 ? 1.7 : 1.4)); put(tops, i, { x, z, y: .6 }); dye(tops, i, WHITE); return m; });

  const q = s.$, list = q('#k-list'), say = q('#k-say'), note = s.tag('', [0, 0, 0]), hint = s.tag('', [0, 0, 0]); let over = -1, picked, ends = [], down = 0, landed = true;
  list.innerHTML = names.map(n => `<label><input type="radio" name="k" value="${n}"><span>${n}</span></label>`).join(''); list.addEventListener('change', e => choose(e.target.value));
  names.forEach((n, i) => s.pick({ size: [3, 4.4, .6], at: [HOME[i][0], HOME[i][1] + .1, HOME[i][2]] }, { click: () => choose(n), hover: on => { over = on ? i : -1; if (on) hint.say(n); } }));
  function choose(n) {
    if (n === picked) return; picked = n; const to = SKILLS[n].split(' '); ends = to.map(p => pegs.indexOf(p)).filter(i => i >= 0); down = 0; landed = false; note.say(n);
    names.forEach((k, i) => { near[i].to = k === n ? 1 : 0; dye(sails, i, k === n ? YELLOW : '#757c8a'); }); pegs.forEach((_, i) => dye(tops, i, WHITE)); list.querySelector(`[value="${n}"]`).checked = true;
    say.textContent = `I used ${/ API$/.test(n) ? 'the ' : ''}${n} in `; to.forEach((p, i) => { const a = document.createElement('a'); a.href = '#' + PEGS[p][1]; a.textContent = PEGS[p][0]; say.append(i ? i === to.length - 1 ? ' and ' : ', ' : '', a); }); say.append('.');
  }
  choose('Python');
  return {
    sun: [-74, 42], pool: 58, park: 8, view: { x: .4, y: 6.4, z: -4, yaw: -7, pitch: 24, w: 32, h: 27 },
    step(dt, t) {
      const w = calm.matches ? 0 : 1; hint.on = over >= 0 && names[over] !== picked; down = calm.matches ? 1 : Math.min(1, down + dt / .8);
      marks.forEach((m, i) => { const big = stacked.matches ? 1.15 : 1; m.visible = big === 1 || ends.includes(i); m.scale.set(big, big * 1.4, 1); });      // a phone has room for the names that matter now
      names.forEach((n, i) => {
        const v = near[i].step(dt), [hx, hy, hz] = HOME[i], x = hx + Math.sin(t * .55 - hx * .05) * .16 * w, y = hy + (i > 16 ? 0 : v * 1.2) + Math.sin(t * .4 - hx * .05) * .1 * w, z = hz + v * 2.8, big = .5 + v * .7;
        put(sails, i, { x, y, z, rx: -.1, rz: -.13 + Math.sin(t * .55 - hx * .05 + .6) * .025 * w, s: big }); if (i === over) hint.at.set(x, y + 1.3 * big, z);
        if (n !== picked) return; note.at.set(x, y + 1.3 * big, z); const fx = x - .27 * big, fy = y - 2.07 * big, fz = z + .2; for (let j = 0; j < 5; j++) { if (!(j in ends)) { put(lines, j, null); continue; } const [px, pz] = pegAt(ends[j]), dx = px - fx, dy = .82 - fy, dz = pz - fz, long = Math.hypot(dx, dy, dz); put(lines, j, { x: fx, y: fy, z: fz, rx: Math.acos(dy / long), ry: Math.atan2(dx, dz), s: [.045, long * ease(down), .045] }); }
      });
      if (!landed && down === 1) { landed = true; ends.forEach(i => dye(tops, i, YELLOW)); }
    },
  };
}
