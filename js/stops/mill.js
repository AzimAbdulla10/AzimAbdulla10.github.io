/* Timbr. Pull the tape to size the log, saw it, and its line is on the bill. */
import { T, Kit, kit, put, dye, board, WHITE, PALE, GREY, INK, YELLOW, FONT } from '../kit.js';
import { clamp, lerp, ease, rnd, Spring, calm } from '../base.js';
import { setSlide } from '../page.js';

const TONE = { Teak: PALE, Coconut: GREY, Others: WHITE }, UP = Math.PI / 2, TURN = .58, X = .6, Z = -5.2, FT = .6, IN = .22, END = 6.6, TOP = 1.2, BLADE = 2.1, REST = END + 2.5, CUT = 2.6, SLIDE = 1.9, LAYERS = 5;

/** The end of a log, seen from the front. Every wood has its own rings; coconut has none, only specks. */
function grain(c, w, wood) {
  c.clearRect(0, 0, w, w); c.translate(w / 2, w / 2); c.scale(w / 2, w / 2); c.fillStyle = TONE[wood]; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.fillStyle = c.strokeStyle = '#5d6573';
  if (wood === 'Coconut') { for (let i = 0; i < 260; i++) { const a = i * 2.39996, r = Math.sqrt(i / 260) * .93; c.beginPath(); c.arc(Math.cos(a) * r, Math.sin(a) * r, .012 + .012 * r, 0, 7); c.fill(); } return; }
  const n = wood === 'Teak' ? 11 : 5, seed = wood === 'Teak' ? 1 : 4; for (let i = 1; i <= n; i++) { const r = (i - .35 + rnd(i + seed) * .3) / (n + .3) * .97, off = (1 - r) * .1; c.lineWidth = i % 4 ? .014 : .024; c.beginPath(); for (let k = 0; k <= 80; k++) { const a = k / 80 * Math.PI * 2, q = r * (1 + .022 * Math.sin(a * 3 + seed) + .014 * Math.sin(a * 5 + i * .3)); c.lineTo(off + Math.cos(a) * q, off * .6 + Math.sin(a) * q); } c.stroke(); }
}

export default function mill(s) {
  const rig = s.add(new T.Group()), add = m => { rig.add(m); return m; }, grab = (size, what) => { const m = add(new T.Mesh(new T.BoxGeometry(...size), new T.MeshBasicMaterial())); m.visible = false; return s.pick(m, what); }; rig.position.set(X, 0, Z); rig.rotation.y = TURN;
  // the rail, the saw on it, two trestles
  add(kit(k => { k.box(20.4, .16, .22, GREY, { z: -3.1 }).box(20.4, .16, .22, GREY, { z: -2.3 }); for (let i = 0; i < 11; i++) k.box(.22, .08, 1.5, '#757c8a', { x: i * 2 - 10, z: -2.7, r: 0 }); }));
  const post = add(kit(k => k.box(1.9, .4, 1.3, WHITE, { y: .16 }).box(.5, 6.2, .42, WHITE, { y: .5 }))), saw = add(kit(k => { const n = 54, p = []; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + .75) / n * 6.2832; p.push([Math.cos(a) * (BLADE - .13), Math.sin(a) * (BLADE - .13)], [Math.cos(b) * BLADE, Math.sin(b) * BLADE]); } k.cut(p, .07, GREY, { r: 0 }).cyl(.55, .55, .14, '#757c8a', { rx: UP, z: -.07 }).cyl(.15, .15, 2.9, '#757c8a', { rx: UP, z: -2.8 }, 24).box(.12, .5, .16, WHITE, { y: .05, z: 0, r: 0 }); }));
  const trestles = [0, 1].map(() => add(kit(k => { k.box(.34, .26, 2.9, GREY, { y: TOP - .26 }); for (const z of [-1.1, 1.1]) for (const d of [-1, 1]) k.tube([[d * .06, TOP - .2, z], [d * .42, 0, z + Math.sign(z) * .16]], .06, GREY, {}, 10); })));
  // the log: its body, and the end that faces us
  const bark = add(kit(k => k.cyl(1, 1, 1, WHITE, { rz: -UP, r: 0 }, 72))), planks = new Kit().box(1, 1, 1, WHITE, { tint: 1, r: 0 }).many(5 * (LAYERS + 1)); add(planks);
  const ends = Object.fromEntries(Object.keys(TONE).map(w => { const m = add(board(2, 2, (c, W) => grain(c, W, w), { ppu: 256 })); m.rotation.y = -UP; return [w, m]; }));
  // what is yellow: the tape with its tab, and the band around the log
  const tape = add(kit(k => k.box(1, .04, .42, YELLOW, { x: .5, r: 0 }))), tab = add(kit(k => k.box(.2, .95, 1.1, YELLOW))), band = add(kit(k => k.cyl(1, 1, .3, YELLOW, { rz: -UP, r: 0 }, 72))), marks = add(new Kit().box(.045, .05, 1, INK, { r: 0 }).many(24, undefined, false));
  const sheet = s.add(board(6, 7.6, write, { ppu: 100 })); sheet.position.set(-6.4, 5.4, -12); sheet.rotation.y = -.16; const back = s.add(kit(k => k.box(6, 7.6, .14, WHITE, { y: -3.8, z: -.08 }).box(.14, 5.4, .14, GREY, { x: -2.4, y: -5.4, z: -.24 }).box(.14, 5.4, .14, GREY, { x: 2.4, y: -5.4, z: -.24 }))); back.position.copy(sheet.position); back.rotation.y = sheet.rotation.y;

  const q = s.$, len = q('#t-len'), wide = q('#t-wide'), say = q('#t-say'), L = new Spring(+len.value, 70, 16), G = new Spring(+wide.value, 70, 16), grow = new Spring(1, 26, 10), note = s.tag('', [0, 0, 0]); let wood = 'Teak', sold = [{ wood: 'Teak', length: 12, wide: 4 }, { wood: 'Coconut', length: 18, wide: 3.5 }], pile = [], job = null, held = 0, want = [+len.value, +wide.value];
  q('#t-wood').innerHTML = Object.keys(TONE).map(w => `<label><input type="radio" name="t-wood" value="${w}"${w === wood ? ' checked' : ''}><span>${w}</span></label>`).join('');
  const name = w => w === 'Others' ? 'Other wood' : w;
  function write(c, W, H) {
    c.fillStyle = WHITE; c.fillRect(0, 0, W, H); c.fillStyle = INK; c.textBaseline = 'alphabetic'; c.font = `600 74px ${FONT}`; c.fillText('Bill', 44, 108); c.fillRect(44, 146, W - 88, 4); const rows = sold.slice(-7);
    rows.forEach((v, i) => { const y = 222 + i * 74; c.fillStyle = INK; c.font = `500 44px ${FONT}`; c.textAlign = 'left'; c.fillText(name(v.wood), 44, y); c.textAlign = 'right'; c.fillText(`${v.length} ft × ${v.wide} in`, W - 44, y); c.fillStyle = GREY; c.fillRect(44, y + 22, W - 88, 2); });
  }
  const tell = () => { want = [+len.value, +wide.value]; q('#t-len-t').textContent = `${len.value} ft`; q('#t-wide-t').textContent = `${wide.value} in`; note.say(`${len.value} ft × ${wide.value} in`); }, size = (l, g) => { setSlide(len, clamp(Math.round(l * 2) / 2, 4, 24)); setSlide(wide, clamp(Math.round(g * 4) / 4, 1, 9)); tell(); };
  for (const i of [len, wide]) i.addEventListener('input', tell); q('#t-wood').addEventListener('change', e => { wood = e.target.value; if (!job) say.textContent = `${name(wood)}, ready to saw.`; });
  /** Where the pointer is along the log. */
  const along = () => { const p = s.under(.4); return p ? (p.x - X) * Math.cos(TURN) - (p.z - Z) * Math.sin(TURN) : null; }, pull = { down: () => { held = (along() ?? 0) + len.value * FT; }, drag: () => { const u = along(); if (u !== null) size((held - u) / FT, +wide.value); } };
  const body = grab([1, 1, 1], pull), hook = grab([2.6, 2.6, 3.4], pull), belt = grab([1.5, 1, 1], { down: () => { held = +wide.value; }, drag: (dx, dy) => size(+len.value, held + (dx - dy) / 34) }), blade = grab([4.6, 5.4, 4], { click: () => start() });
  function start() { if (job) return; job = { t: 0, wood, length: +len.value, wide: +wide.value }; say.textContent = 'Sawing.'; if (calm.matches) finish(); }
  function finish() { pile.push(job); if (pile.length > LAYERS) pile.shift(); sold.push(job); job = null; stack(); sheet.redraw(); grow.v = 0; say.textContent = 'On the bill.'; }
  /** Every plank that is lying on the stack, one layer for each log. */
  const lie = (i, row, v) => ({ x: END - v.length * FT / 2, y: .06 + row * .29, z: 6.2 + (i - 2) * .74, rx: UP, s: [v.length * FT, .66, .24] }), stack = () => { for (let i = 0; i < 5 * LAYERS; i++) { const v = pile[Math.floor(i / 5)]; put(planks, i, v && flat(lie(i % 5, Math.floor(i / 5), v))); if (v) dye(planks, i, TONE[v.wood]); } };
  const flat = o => ({ ...o, y: o.y + .12 * Math.sin(o.rx), z: o.z - .33 * Math.sin(o.rx) });
  q('#t-saw').addEventListener('click', start); q('#t-new').addEventListener('click', () => { if (job) { job = null; grow.v = 0; } sold = []; pile = []; stack(); sheet.redraw(); say.textContent = 'A new bill, still empty.'; }); tell(); stack();
  return {
    sun: [-52, 37], pool: 42, park: 4.5, view: { x: .4, y: 1.2, z: -4, yaw: -12, pitch: 30, w: 27.5, h: 21 },
    leave() { if (job) finish(); },
    step(dt) {
      if (!job) { [L.to, G.to] = want; grow.to = 1; } else if ((job.t += dt) >= CUT + SLIDE) finish();
      const l = L.step(dt) * FT, full = G.step(dt) * IN, r = Math.max(.01, full * grow.step(dt)), u0 = END - l, y = TOP + r, kind = job?.wood || wood;
      const e = job ? ease(clamp(job.t / CUT)) * (1 - ease(clamp((job.t - CUT) / SLIDE))) : 0, at = lerp(REST, u0 - 2.4, e), cut = job ? job.t < CUT ? clamp(at, u0, END) : u0 : END, whole = Math.max(.001, cut - u0);
      const high = Math.max(TOP + BLADE + .05, TOP + full * 2 + .25); saw.position.set(at, high, 0); saw.rotation.z = at * 1.6; post.position.set(at, 0, -2.7);
      bark.visible = whole > .01; bark.position.set(u0, y, 0); bark.scale.set(whole, r, r); for (const w in ends) { ends[w].visible = w === kind && bark.visible; ends[w].position.set(u0 - .012, y, 0); ends[w].scale.setScalar(r); }
      trestles[0].position.x = u0 + .55; trestles[1].position.x = END - .55;
      for (let i = 0; i < 5; i++) { if (!job || cut >= END) { put(planks, 5 * LAYERS + i, null); continue; } const h = r * 2 / 5, a = (i - 2) * h, k = ease(clamp((job.t - CUT - (4 - i) * .12) / 1.35)), b = lie(i, Math.min(pile.length, LAYERS - 1), job), n = END - cut; put(planks, 5 * LAYERS + i, flat({ x: lerp(cut + n / 2, b.x, k), y: lerp(y - Math.sqrt(r * r - a * a) * .94, b.y, k) + Math.sin(k * Math.PI) * 1.3, z: lerp(a * 1.14, b.z, k), rx: UP * k, s: [n, lerp(1.88 * Math.sqrt(r * r - a * a), .66, k), lerp(h * .86, .24, k)] })); dye(planks, 5 * LAYERS + i, TONE[job.wood]); }
      tape.position.set(u0, .01, 2.9); tape.scale.x = l; tab.position.set(u0 - .1, 0, 2.9); for (let i = 0; i < 24; i++) put(marks, i, i * FT < l && { x: END - i * FT, y: .012, z: 2.9 + (i % 6 ? .12 : 0), s: [1, 1, i % 6 ? .18 : .42] });
      const on = job ? .9 : 1.02; band.position.set(u0 + 1.25, y, 0); band.scale.set(1, r * on, r * on); band.visible = !job; hook.position.set(u0, .8, 2.9); body.position.set(END - l / 2, y, 0); body.scale.set(l, r * 2, r * 2); belt.position.set(u0 + 1.25, y, 0); belt.scale.set(1, r * 2.3 + .3, r * 2.3 + .3); blade.position.set(at, high - .3, -1.4);
      note.at.set(X + (u0 + 1.4) * Math.cos(TURN), y + r + .05, Z - (u0 + 1.4) * Math.sin(TURN)); note.on = !job;
    },
  };
}
