/* HydroTwin's network. The height of a column is the water pressure there. Break a pipe and a ring goes looking for it. */
import { Kit, kit, put, dye, word, WHITE, GREY, YELLOW } from '../kit.js';
import { clamp, lerp, rnd, Spring, calm, stacked } from '../base.js';
import { setSlide } from '../page.js';
import { day, JUNCTIONS, PLACES, PIPES } from '../../engine/water.js';

const PIPE = '#757c8a', UP = Math.PI / 2, RAIL = 6.5, railX = h => -11.2 + h;
const at = id => { const [x, y] = PLACES[id]; return id === '9' ? [-18.2, -7.6] : id === '2' ? [2.4, -13.2] : [(x - 45) * .48, 3 - (y - 10) * .177]; };

export default function water(s) {
  // the pipes, the reservoir, the pump and the tank's frame
  const [rx, rz] = at('9'), [tx, tz] = at('2'), links = [...PIPES, ['9', '10', 16]].map(([a, b, w], i) => ({ a: a === '9' ? [rx + 2.2, rz] : at(a), b: at(b), r: .09 + w * .013, off: rnd(i) }));
  s.add(kit(k => {
    for (const { a, b, r } of links) k.tube([[a[0], .3, a[1]], [b[0], .3, b[1]]], r, PIPE, {}, 14);
    for (const j of JUNCTIONS) k.cyl(1, 1, .5, WHITE, { x: at(j)[0], z: at(j)[1] }, 48);
    k.cyl(2.3, 2.3, .5, WHITE, { x: rx, z: rz }, 64).cyl(1.95, 1.95, .06, '#5d6573', { x: rx, z: rz, y: .5, r: 0 }, 64).box(1.3, 1.3, 1.5, WHITE, { x: (rx + at('10')[0]) / 2 - .4, z: rz });
    k.cyl(1.9, 1.9, .16, WHITE, { x: tx, z: tz, y: 2.6 }, 56).cyl(1.9, 1.9, .16, WHITE, { x: tx, z: tz, y: 6.2 }, 56).cyl(.26, .26, 2.6, PIPE, { x: tx, z: tz }); for (let i = 0; i < 4; i++) { const a = i * UP + UP / 2; k.cyl(.07, .07, 6.3, WHITE, { x: tx + Math.cos(a) * 1.7, z: tz + Math.sin(a) * 1.7 }, 12); }
    k.box(railX(24) - railX(0) + .5, .07, .09, GREY, { x: (railX(0) + railX(24)) / 2, z: RAIL, y: .1, r: 0 }); for (let h = 0; h < 25; h++) k.box(.05, h % 6 ? .24 : .5, .05, GREY, { x: railX(h), z: RAIL, r: 0 });
  }));
  JUNCTIONS.forEach(j => { const m = s.add(word(j, 1.5, .8, { bg: null, fg: WHITE, size: .95 })); m.rotation.x = -UP; m.position.set(at(j)[0] - 1.8, .06, at(j)[1] + 1.05); const fit = () => m.scale.setScalar(stacked.matches ? 1.6 : 1.1); fit(); stacked.addEventListener('change', fit); });
  const level = s.add(kit(k => k.cyl(1.45, 1.45, 1, WHITE, { r: .01 }, 48))); level.position.set(tx, 2.78, tz);
  const columns = new Kit().cyl(.62, .62, 1, WHITE, { tint: 1, r: .01 }, 40).many(9), high = JUNCTIONS.map(() => new Spring(4, 34, 9)); s.add(columns);
  const beads = new Kit().cyl(1, 1, .3, WHITE, { rz: UP, r: 0 }, 14).many(links.length * 3, undefined, false); s.add(beads);
  // the leak
  const pool = s.add(kit(k => k.cyl(1, 1, .03, '#8b93a3', { r: 0 }, 64), undefined, false)), drops = s.add(new Kit().ball(.12, WHITE, {}, 8).many(40, undefined, false));
  // the ring that looks for it, and the knob that is the time of day
  const ring = s.add(kit(k => k.ring(1.42, .075, YELLOW, { rx: UP }))), rideX = new Spring(at('22')[0], 70, 15), rideZ = new Spring(at('22')[1], 70, 15), knob = s.add(kit(k => k.cyl(.42, .42, .34, YELLOW, {}, 40)));

  const q = s.$, box = q('#w-at'), found = s.tag('', [0, 0, 0]), clock = s.tag('', [0, 0, RAIL + .5], 'under'); let spot = '22', size = 0, size0 = 0, now, hour = 9, run = false, was, open = null, hops = [], wait = 0; found.on = false;
  box.innerHTML = JUNCTIONS.map(j => `<label><input type="radio" name="w-at" value="${j}"><span>${j}</span></label>`).join('');
  const setSize = v => { size = v; setSlide(q('#w-size'), v); q('#w-size-t').textContent = !v ? 'None' : v < 70 ? 'Small' : v < 140 ? 'Medium' : 'Big'; };
  const solve = () => { now = day(spot, size); box.querySelector(`[value="${spot}"]`).checked = !!size; const it = size && spot; if (it !== was) { was = it; open = null; } };
  const breakIt = j => { spot = j; if (!size) setSize(110); solve(); }, setRun = on => { run = on; q('#w-run').textContent = on ? 'Stop' : 'Run the day'; };
  box.addEventListener('click', e => { if (e.target.value) breakIt(e.target.value); }); q('#w-size').addEventListener('input', e => { setSize(+e.target.value); solve(); }); q('#w-run').addEventListener('click', () => { if (!run) hour = 0; setRun(!run); });
  JUNCTIONS.forEach(j => s.pick({ size: [2.4, 5.6, 2.4], at: [at(j)[0], 2.8, at(j)[1]] }, { down: () => { size0 = size; }, click: () => breakIt(j), drag: (dx, dy) => { if (Math.abs(dy) > 6) { spot = j; setSize(clamp(Math.round((size0 + dy * .8) / 5) * 5, 0, 200)); solve(); } } }));
  const slide = () => { const p = s.under(.3); if (p) { setRun(false); hour = clamp(p.x - railX(0), 0, 23.99); } }; s.pick({ size: [27, 1.6, 2.2], at: [railX(12), .6, RAIL] }, { down: slide, drag: slide });
  /** Opens or shuts the leak and says so. */
  function look(leak) {
    open = leak; found.on = false; wait = .25; hops = leak ? [...JUNCTIONS].sort((a, b) => rnd(a * 7 + size) - rnd(b * 7 + size)).filter(j => j !== spot).slice(0, 4).concat(spot) : [];
    q('#w-say').textContent = !size ? 'No leaks. Pick a pipe to break.' : leak ? 'Looking for it.' : 'The pipe breaks at 04:00.';
  }
  setSize(0); solve();
  return {
    sun: [-75, 34], pool: 44, park: -15.4, view: { x: -2.6, y: 1.6, z: -3.4, yaw: -15, pitch: 31, w: 37, h: 21 },
    leave() { setRun(false); },
    step(dt, t) {
      if (run && (hour += dt * 2.2) >= 24) { hour = 23.99; setRun(false); }
      const a = Math.floor(hour), f = hour - a, mix = row => lerp(row[a], row[a + 1], f), noon = Math.sin(hour / 24 * Math.PI), leak = !!size && hour >= 4; if (leak !== open) look(leak);
      s.sun[0] = -75 + (hour - 12) * 6; s.sun[1] = 13 + 21 * noon; s.power = .5 + .5 * noon; knob.position.set(railX(hour), .02, RAIL); clock.at.x = railX(hour); const say = `${String(a).padStart(2, 0)}:${f < .5 ? '00' : '30'}`; if (say !== clock.was) clock.say(clock.was = say);
      JUNCTIONS.forEach((j, i) => { high[i].to = Math.max(.6, mix(now.p.map(r => r[i])) / 95 * 5.4); put(columns, i, { x: at(j)[0], z: at(j)[1], s: [1, high[i].step(dt), 1] }); const c = found.on && j === spot ? YELLOW : WHITE; if (columns[j] !== c) dye(columns, i, columns[j] = c); });
      level.scale.y = .1 + clamp((mix(now.tank) - 28) / 18) * 3.2;
      // the ring: a slow round while all is well, a quick search when it isn't
      if ((wait -= dt) <= 0) { if (leak) { if (hops.length) { const [x, z] = at(hops.shift()); rideX.to = x; rideZ.to = z; wait = .34; } else if (!found.on && Math.hypot(rideX.v - rideX.to, rideZ.v - rideZ.to) < .4) { found.on = true; found.say('Found it'); q('#w-say').textContent = `Found it, at number ${spot}.`; } } else { const [x, z] = at(JUNCTIONS[calm.matches ? 5 : Math.floor(t / 2.4) % 9]); rideX.to = x; rideZ.to = z; wait = .2; } }
      ring.position.set(rideX.step(dt), .62, rideZ.step(dt)); found.at.set(at(spot)[0], high[JUNCTIONS.indexOf(spot)].v + .3, at(spot)[1]);
      pool.visible = drops.visible = leak; if (leak) { const [x, z] = at(spot), L = mix(now.leak), r = .9 + Math.sqrt(L) * .12; pool.position.set(x + .7, 0, z + .5); pool.scale.set(r * 1.3, 1, r); for (let i = 0; i < 40; i++) { const life = (t * (1 + rnd(i) * .4) + rnd(i + 9)) % 1, dir = rnd(i + 50) * 6.283, far = .8 + life * (.5 + rnd(i + 70) * r * .8), top = .6 + Math.sqrt(L) * .13; put(drops, i, !calm.matches && i < 8 + size / 6 && { x: x + Math.cos(dir) * far, y: .4 + 4 * top * life * (1 - life), z: z + Math.sin(dir) * far, s: .6 + rnd(i + 3) * .7 }); } }
      links.forEach((l, i) => { const flow = mix(now.flow.map(r => r[i])), v = flow / (l.r * l.r * 900); if (!calm.matches) l.off = ((l.off + v * dt * .06) % 1 + 1) % 1; const dx = l.b[0] - l.a[0], dz = l.b[1] - l.a[1]; for (let k = 0; k < 3; k++) { const u = (l.off + k / 3) % 1; put(beads, i * 3 + k, Math.abs(flow) > .4 && u > .05 && u < .95 && { x: l.a[0] + dx * u, y: .3, z: l.a[1] + dz * u, ry: Math.atan2(-dz, dx), s: [1, l.r + .035, l.r + .035] }); } });
    },
  };
}
