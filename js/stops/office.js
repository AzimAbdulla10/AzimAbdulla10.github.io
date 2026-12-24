/* Attendance: a day at an office door. Whoever is in has a light on upstairs and a bar that grows along the hours. */
import { T, Kit, kit, put, dye, word, WHITE, GREY, INK, YELLOW } from '../kit.js';
import { clamp, Spring, stacked } from '../base.js';
import { figure } from '../world.js';
import { setSlide } from '../page.js';

const FRONT = -7.4, RAIL = 6.6, PLAN = [8.75, 12.5, 13.25, 17.75], HOUR = 1.1, hourX = h => (h - 13) * HOUR, rowZ = i => 2.5 - i * 1.3;
// everyone's comings and goings, where they wait outside, and their window. The first one is you
const PEOPLE = [[PLAN, 3.7, 12], [[7.75, 12, 12.75, 16.5], -3.4, 2], [[9.25, 13.5, 14.25, 18.5], 6.2, 15], [[8.25, 17], -5.6, 10], [[10, 14, 15, 19.25], -7.9, 5]];
const clockface = h => `${String(Math.floor(h)).padStart(2, 0)}:${String(h % 1 * 60).padStart(2, 0)}`, words = h => [h >= 1 && `${Math.floor(h)} h`, (h % 1 || !h) && `${h % 1 * 60} min`].filter(Boolean).join(' ');

export default function office(s) {
  // the building: a front wall with real openings, dark behind them
  const panes = [];
  for (let f = 0; f < 2; f++) for (let i = -4; i < 5; i++) if (f || i) panes.push([i * 1.98, .95 + f * 2.75]);
  s.add(kit(k => {
    k.cut([[-9.2, 0], [-.95, 0], [-.95, 2.4], [.95, 2.4], [.95, 0], [9.2, 0], [9.2, 5.9], [-9.2, 5.9]], .34, WHITE, { z: FRONT }, panes.map(([x, y]) => [[x - .65, y], [x + .65, y], [x + .65, y + 1.45], [x - .65, y + 1.45]]));
    for (const x of [-9.03, 9.03]) k.box(.34, 5.9, 5.2, WHITE, { x, z: FRONT - 2.75 }); k.box(18.4, 5.9, .3, WHITE, { z: FRONT - 5.4 }).box(19.6, .24, 6.9, GREY, { z: FRONT - 2.5, y: 5.9 });
    k.box(17.6, .1, 5, INK, { z: FRONT - 2.8, y: 5.75, r: 0 }).box(3, 5.7, .1, INK, { z: FRONT - 1.7, r: 0 }); for (const x of [-1, 1]) k.box(.1, 2.8, 1.5, INK, { x, z: FRONT - .95, r: 0 });
    k.box(2.9, .1, 1.5, GREY, { z: FRONT + .9 });
    k.box(.3, 1.15, .22, WHITE, { x: 2.1, z: FRONT + 1.5 }).box(.42, .5, .1, WHITE, { x: 2.1, z: FRONT + 1.6, y: 1.05, rx: -.35 }).box(.3, .34, .04, INK, { x: 2.1, z: FRONT + 1.66, y: 1.13, rx: -.35, r: 0 });
    // the hours on the ground
    k.box(hourX(20) - hourX(6) + .5, .07, .09, GREY, { z: RAIL, y: .1, r: 0 }); for (let h = 6; h < 21; h++) k.box(.05, h % 6 ? .24 : .5, .05, GREY, { x: hourX(h), z: RAIL, r: 0 });
    PEOPLE.forEach((_, i) => k.box(hourX(20) - hourX(6), .02, .05, '#5d6573', { z: rowZ(i), r: 0 }));
  }));
  // who it is on the left, and how long you've worked at the end of your row
  let total = ''; const write = (words, side, i, color) => { const m = s.add(word(words, 5, 1.2, { bg: null, fg: color, size: .78, align: side < 0 ? 'right' : 'left' })), fit = () => { const big = stacked.matches ? 1.35 : 1; m.scale.setScalar(big); m.position.set(side * (hourX(20) + .4 + 2.5 * big), .02, rowZ(i)); }; m.rotation.x = -Math.PI / 2; fit(); stacked.addEventListener('change', fit); return m; }, sum = write(() => total, 1, 0, WHITE); write('You', -1, 0, WHITE); write('Team', -1, 2.5, GREY);
  const glass = s.add(new Kit().box(1.5, 1.65, .06, WHITE, { tint: 1, glow: 1, r: 0 }).many(panes.length, undefined, false)); panes.forEach(([x, y], i) => { put(glass, i, { x, y: y - .1, z: FRONT - .22 }); dye(glass, i, INK); });
  // a bar for every stretch of time inside, eight for the others and the rest for you
  const bars = s.add(new Kit().box(1, .45, .6, WHITE, { x: .5, tint: 1, r: 0 }).many(38)); for (let i = 0; i < 38; i++) dye(bars, i, i < 8 ? WHITE : YELLOW);
  const crowd = s.add((k => { figure(k); return k; })(new Kit()).many(4)), you = s.add(kit(k => figure(k, YELLOW))), knob = s.add(kit(k => k.cyl(.42, .42, .34, YELLOW, {}, 40))), spot = new T.Vector3();
  const team = PEOPLE.map(([day, x, light]) => ({ day, light, in: null, walk: new Spring(0, 5, 4.5), path: new T.CatmullRomCurve3([[x, -4.7], [Math.sign(x) * 1.5, -4.8], [0, -5.9], [0, -9.9]].map(([a, b]) => new T.Vector3(a, 0, b))) })), me = team[0];

  const q = s.$, bar = q('#p-hour'), clock = s.tag('', [0, 0, RAIL + .5], 'under'); const sun = [0, 0]; let hour = 15.5, shown = null, run = false, said;
  const setRun = on => { run = on; q('#p-day').textContent = on ? 'Stop' : 'Run a whole day'; }, go = h => { setRun(false); hour = h; };
  /** Punches at the time it is now. Whatever came later that day hasn't happened yet. */
  function punch() { setRun(false); hour = Math.floor(hour * 4) / 4; const before = me.day.filter(h => h <= hour); if (before.at(-1) === hour) before.pop(); else before.push(hour); me.day = before; shown = null; }
  bar.addEventListener('input', () => go(+bar.value)); q('#p-punch').addEventListener('click', punch); q('#p-day').addEventListener('click', () => { if (run) return setRun(false); me.day = PLAN; hour = 6; setRun(true); });
  s.pick({ size: [6.4, 3.2, 3.4], at: [1.9, 1.6, -5.4] }, { click: punch }); const slide = () => { const p = s.under(.3); if (p) go(clamp(Math.round((p.x - hourX(6)) / HOUR * 4) / 4 + 6, 6, 20)); }; s.pick({ size: [21, 1.6, 2.4], at: [0, .6, RAIL] }, { down: slide, drag: slide });

  /** Everything that depends on the time of day alone, so it's right in both directions. */
  function show() {
    shown = hour; const now = Math.floor(hour * 4) / 4, noon = Math.sin((hour - 5) / 16 * Math.PI); let n = 0, worked = 0;
    sun[0] = -75 + (hour - 12) * 6; sun[1] = 12 + 23 * noon; s.power = .42 + .58 * noon; knob.position.set(hourX(hour), .02, RAIL); clock.at.x = hourX(hour); clock.say(clockface(now)); setSlide(bar, now); q('#p-hour-t').textContent = clockface(now);
    [...team.slice(1), me].forEach((p, i) => { n = Math.min(8, i * 2); for (let j = 0; j < (p === me ? 60 : 4); j += 2) { const a = p.day[j], b = Math.min(hour, p.day[j + 1] ?? 20), on = a < hour; put(bars, n++, on && { x: hourX(a), z: rowZ((i + 1) % 5), s: [hourX(b) - hourX(a), 1, 1] }); if (on && p === me) worked += b - a; } });
    const so = worked ? words(Math.floor(worked * 4) / 4) : ''; if (so !== total) { total = so; sum.redraw(); }
    for (const p of team) { const inside = p.day.filter(h => h <= hour).length % 2 === 1; if (inside === p.in) continue; p.in = inside; p.walk.to = +inside; }
    const last = me.day.filter(h => h <= hour).at(-1), say = me.in ? `You came in at ${clockface(last)}.` : last ? `You left at ${clockface(last)}${total && ` after ${total}`}.` : 'You are not in yet.'; if (say !== said) { q('#p-say').textContent = said = say; q('#p-punch').textContent = me.in ? 'Punch out' : 'Punch in'; }
  }
  show(); team.forEach(p => { p.walk.v = p.walk.to; }); shown = null;
  return {
    sun, pool: 46, park: 11.7, view: { x: 2, y: 1.4, z: -2.6, yaw: -14, pitch: 30, w: 33.5, h: 21 },
    leave() { setRun(false); }, busy: () => run,
    step(dt) {
      if (run && (hour += dt * .75) >= 20) go(20); if (hour !== shown) show();
      team.forEach((p, i) => { const u = clamp(p.walk.step(dt)), on = u > .86; p.path.getPointAt(u, spot); if (i) put(crowd, i - 1, u < .99 && spot); else { you.visible = u < .99; you.position.copy(spot); } if (on !== p.lit) { p.lit = on; dye(glass, p.light, !on ? INK : i ? GREY : YELLOW); } });
    },
  };
}
