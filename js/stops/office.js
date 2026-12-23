/* Attendance: a door, a punch reader and an office clock that is the sun. Next door, a day worked from home. */
import { T, Kit, kit, put, board, sign } from '../kit.js';
import { clamp, lerp, sfx, calm, ease } from '../base.js';
import { person, SKIN } from '../world.js';

const wall = '#fff3f0', trim = '#f0386b', dark = '#2d3a6b', glass = '#a9d9ee';
const hm = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;

export default function office(s) {
  s.add(kit(k => {
    k.box(24, .3, 11, '#efe6d2', { x: -5, z: -4.4 }).box(17, 9.2, 6, wall, { x: -6.5, z: -8 }).box(17.8, .5, 6.8, trim, { x: -6.5, z: -8, y: 9.2 }).box(17.8, .28, 1.2, trim, { x: -6.5, z: -4.8, y: 3.5 });
    for (let f = 0; f < 2; f++) for (let i = 0; i < 5; i++) { const x = -13 + i * 3.25; if (Math.abs(x + 6.5) < 1.7 && f) continue; if (f === 0 && i === 2) continue; k.box(2, 1.7, .16, glass, { x, z: -4.98, y: f ? 6.2 : 1.1, glow: .9 }).box(2.3, .18, .4, '#ffffff', { x, z: -4.95, y: f ? 5.95 : .85 }); }
    k.box(3.2, 3.1, .1, '#1d2752', { x: -6.5, z: -4.97, y: .3 }).box(.2, 3.2, .3, '#ffffff', { x: -8.15, z: -4.9, y: .3 }).box(.2, 3.2, .3, '#ffffff', { x: -4.85, z: -4.9, y: .3 }).box(4, .16, 1.4, '#d9cfb8', { x: -6.5, z: -4.2, y: .3 });
    k.cyl(1.9, 1.9, .3, dark, { x: -6.5, z: -4.95, y: 6.9, rx: Math.PI / 2 }, 36).cyl(1.68, 1.68, .34, '#ffffff', { x: -6.5, z: -4.95, y: 6.9, rx: Math.PI / 2, glow: 1 }, 36); for (let i = 0; i < 12; i++) k.box(.1, i % 3 ? .2 : .36, .06, dark, { x: -6.5 + Math.sin(i / 6 * Math.PI) * 1.4, y: 6.9 + Math.cos(i / 6 * Math.PI) * 1.4 - (i % 3 ? .1 : .18), z: -4.6, same: i > 0 });
    k.box(.5, 1.5, .4, dark, { x: -3.7, z: -3.7, y: .3 }).box(.7, .9, .5, '#ffffff', { x: -3.7, z: -3.7, y: 1.8, rx: -.25 }).cyl(.2, .2, .1, trim, { x: -3.7, z: -3.36, y: 2.28, rx: Math.PI / 2 - .25, glow: 1 }, 16);
    // the remote house, on stilts by the beach
    k.box(7, .25, 5.4, '#d9b98a', { x: 14.6, z: -6.5, y: 1.1 }); for (const [x, z] of [[11.4, -4.2], [17.8, -4.2], [11.4, -8.8], [17.8, -8.8]]) k.box(.3, 1.2, .3, '#a98a68', { x, z }); k.box(5.4, 3.1, 3.6, '#fff', { x: 14.9, z: -7.3, y: 1.35 }).gable(6.6, 1.9, 5.2, '#c4573f', { x: 14.9, z: -7.1, y: 4.45 }).box(2.2, 1.6, .14, glass, { x: 16, z: -5.46, y: 2.1, glow: .9 }).box(1.1, 2.1, .14, '#2a86cf', { x: 13.4, z: -5.46, y: 1.35 });
    k.box(1.9, .12, .9, '#8d7052', { x: 12.6, z: -4.6, y: 2.2 }).box(.1, .9, .1, '#8d7052', { x: 11.8, z: -4.6, y: 1.35 }).box(.1, .9, .1, '#8d7052', { x: 13.4, z: -4.6, y: 1.35 }).box(.12, 1.3, .8, '#8d7052', { x: 14.3, z: -4.6, y: 1.35 }); person(k, { x: 14, z: -4.6, y: 1.35, ry: Math.PI, shirt: '#ffcf24', skin: SKIN[2], s: .9 });
    for (const x of [3.2, 9.9]) k.cyl(.15, .11, 8.2, '#8d7052', { x, z: -4.4 }, 8).box(1.6, .14, .14, '#8d7052', { x, z: -4.4, y: 7.5 });
  }));
  const over = s.add(sign('OFFICE', 4.2, .95, { bg: trim, fg: '#ffffff', size: .74 })); over.position.set(-6.5, 4.3, -4.15);
  const hands = [[1, .16], [1.42, .1]].map(([long, wide]) => { const h = s.add(kit(k => k.box(wide, long, .06, dark).cyl(.13, .13, .1, trim, { rx: Math.PI / 2, z: -.02 }, 12))); h.position.set(-6.5, 6.9, wide > .12 ? -4.56 : -4.5); return h; });
  s.pick({ size: [3.6, 3.6, .8], at: [-6.5, 6.9, -4.6] }, { down: g => { g.from = s.day.hour; }, drag: (dx, dy, g) => s.setHour(clamp(g.from + dx / 60, 0, 23.98)) });

  // the wire to the remote house, with lights running along it
  const wire = new T.CatmullRomCurve3([[1.8, 8.6, -5], [3.2, 7.6, -4.4], [6.5, 6.9, -4.4], [9.9, 7.6, -4.4], [12, 5.6, -5], [12.6, 2.9, -4.7]].map(p => new T.Vector3(...p))); s.add(new Kit().add(new T.TubeGeometry(wire, 40, .035, 5), dark).mesh());
  const laptop = new T.Group(); laptop.position.set(12.6, 2.32, -4.6); s.add(laptop); laptop.add(kit(k => k.box(.75, .06, .55, '#b9c0d8'))); const lid = kit(k => k.box(.75, .56, .05, '#b9c0d8').box(.64, .44, .06, '#6cc9f0', { y: .06, z: .01, glow: 1 })); lid.position.set(0, .05, -.26); laptop.add(lid); s.pick({ size: [2.4, 2.2, 2], at: [12.6, 2.6, -4.4] }, { click: () => { on.checked = !on.checked; flip(); } });
  const lights = new Kit().ball(.2, '#ff5c8a', { glow: 1 }, 10).many(8); lights.userData.noShadow = true; s.add(lights);

  // whoever is punching: walks up, touches the reader, goes in or out
  const worker = new T.Group(); worker.add(kit(k => person(k, { shirt: '#2a86cf', legs: '#2d3a6b', skin: SKIN[1] }))); s.add(worker); let walk = null, inside = false;
  const OUT = [2.2, -.6], READER = [-2.9, -2.9], DOOR = [-6.4, -4.6], pose = (x, z, ry) => { worker.position.set(x, .3, z); worker.rotation.y = ry; }; pose(...OUT, Math.PI * .75);
  let visits = [], sun = 0, tour = null, dead = 0, live = true; const isIn = () => visits.at(-1)?.to === null;      // a visit is { from, to }, in minutes
  const ruler = s.add(board(16.6, 3.1, draw, { ppu: 60 })); ruler.position.set(-6.5, 12.1, -5.3); s.add(kit(k => { k.box(17, 3.5, .2, dark, { x: -6.5, y: 10.35, z: -5.45 }); for (const x of [-13.5, -6.5, .5]) k.box(.3, 1, .3, dark, { x, y: 9.6, z: -5.5 }); }));

  const q = s.$, on = q('#p-on'), home = q('#p-home'), say = q('#p-say'), note = s.tag('<span class="hot"></span>', [-3.2, 4.5, -3.4]), left = s.tag('<span></span>', [13.2, 6.9, -4.6]); note.on = left.on = false;
  function draw(c, W, H) {
    const X = m => 40 + (m - 360) / 960 * (W - 80); c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); c.fillStyle = '#141a3c'; c.font = '700 26px "Shantell Sans"'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    for (let h = 6; h <= 22; h++) { c.fillRect(X(h * 60) - 1.5, H - 52, 3, h % 2 ? 9 : 16); if (h % 2 === 0) c.fillText(h, X(h * 60), H - 12); } c.fillRect(30, H - 53, W - 60, 3);
    for (const p of visits) { const to = p.to ?? p.from + 26, x = X(p.from), w = Math.max(6, X(to) - x); c.fillStyle = p.to === null ? '#ffe9a8' : '#ffcf24'; c.fillRect(x, 66, w, H - 128); c.strokeStyle = '#141a3c'; c.lineWidth = 4; if (p.to === null) c.setLineDash([10, 9]); c.strokeRect(x, 66, w, H - 128); c.setLineDash([]); c.fillStyle = '#141a3c'; if (w > 120) { c.font = '800 30px "Shantell Sans"'; c.fillText(`${Math.floor((to - p.from) / 60)} h ${String((to - p.from) % 60).padStart(2, '0')}`, x + w / 2, 66 + (H - 128) / 2 + 10); } }
    c.font = '600 22px "Shantell Sans"'; const taps = visits.flatMap(p => p.to === null ? [p.from] : [p.from, p.to]); taps.forEach((m, i) => { const x = X(m); c.fillStyle = '#f0386b'; c.beginPath(); c.arc(x, 48, 9, 0, 7); c.fill(); c.fillStyle = '#141a3c'; if (!i || X(m) - X(taps[i - 1]) > 74) c.fillText(hm(m), clamp(x, 44, W - 44), 30); });
    if (!visits.length) { c.font = '700 34px "Shantell Sans"'; c.fillText('Nobody has punched yet', W / 2, H / 2 + 4); }
  }
  function tell() {
    ruler.redraw(); inside = isIn(); const w = visits.reduce((all, p) => all + (p.to ?? p.from) - p.from, 0); say.textContent = `${inside ? `In at ${hm(visits.at(-1).from)}.` : ''} ${w ? `${Math.floor(w / 60)} h ${w % 60} min today.` : ''}`.trim();
  }
  function punch(m = Math.floor(s.day.hour * 60)) {
    if (m < sun) { visits = []; inside = false; } sun = m; const last = visits.at(-1); if (last) m = Math.max(m, (last.to ?? last.from) + 3); if (m > 1439) return; if (isIn()) last.to = m; else visits.push({ from: m, to: null }); sfx.ding(isIn() ? 1175 : 880); const was = inside; tell(); walk = { t: 0, from: was ? DOOR : OUT, to: was ? OUT : DOOR }; note.n.firstChild.textContent = hm(m); note.on = true; clearTimeout(note.id); note.id = setTimeout(() => { note.on = false; }, 1500);
  }
  q('#p-punch').addEventListener('click', () => punch()); s.pick({ size: [5.5, 4, 3], at: [-5, 2.2, -4] }, { click: () => punch() });
  q('#p-new').addEventListener('click', () => { visits = []; tour = null; sfx.tap(); s.freeHour(); tell(); pose(...OUT, Math.PI * .75); });
  const PLAN = [8.95, 13.05, 13.7, 18.2]; q('#p-day').addEventListener('click', () => { visits = []; tell(); tour = { h: 8.2, next: 0 }; });
  const flip = () => { live = on.checked; sfx.tap(); dead = 0; left.on = false; home.textContent = live ? 'Signed in' : 'Offline'; }; on.addEventListener('change', flip);

  return {
    hour: 9.1, park: 7.5, view: { x: 1.8, y: 6.9, z: -4, yaw: -6, pitch: 9, w: 37, h: 20 },
    leave() { if (tour) { tour = null; s.freeHour(); } },
    step(dt, t) {
      if (tour) { tour.h += dt * (calm.matches ? 9 : 1.9); while (tour && tour.next < PLAN.length && tour.h >= PLAN[tour.next]) { const h = PLAN[tour.next++]; punch(Math.round(h * 60)); } s.setHour(tour.h); if (tour.h > 19) { tour = null; } }
      const h = s.day.hour; hands[0].rotation.z = -h / 12 * Math.PI * 2; hands[1].rotation.z = -(h % 1) * Math.PI * 2;
      if (walk) { walk.t += dt / (calm.matches ? .01 : 1.5); const u = clamp(walk.t), a = u < .5 ? walk.from : READER, b = u < .5 ? READER : walk.to, k = ease(u < .5 ? u * 2 : u * 2 - 1); pose(lerp(a[0], b[0], k), lerp(a[1], b[1], k), Math.atan2(a[1] - b[1], b[0] - a[0])); worker.children[0].position.y = Math.abs(Math.sin(u * 22)) * .1 * (u < 1); if (u >= 1) walk = null; } worker.visible = !(inside && !walk);
      lid.rotation.x += ((live ? -.3 : 1.55) - lid.rotation.x) * Math.min(1, dt * 9); if (!live && dead < 4) { dead += dt; if (dead >= 4) { home.textContent = left.n.firstChild.textContent = 'Signed out'; left.on = true; sfx.ding(520); } }
      for (let i = 0; i < 8; i++) { const u = (t * .34 + i / 3) % 1, k = i < 3 && live; put(lights, i, k && { ...wire.getPoint(1 - u), s: .8 + .5 * Math.max(0, Math.sin(t * 7 + i)) }); }
    },
  };
}
