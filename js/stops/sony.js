/* The headphones. The pins around them are the sound in the room: noise rolls in from the left, and the headphones decide how much of it gets close. */
import { T, Kit, kit, put, dye, WHITE, GREY, INK, YELLOW } from '../kit.js';
import { clamp, lerp, ease, calm, Spring } from '../base.js';
import { setSlide } from '../page.js';
import { PRESETS, BANDS, Listening } from '../../engine/headphones.js';

const UP = Math.PI / 2, MID = -6, STEP = .7, NEAR = 1.9, REACH = 8.2, BASS = 5, ORDER = [BASS, 0, 1, 2, 3, 4], names = [...BANDS.map(f => f < 1000 ? f : `${f / 1000}k`), 'Clear Bass'];
const MODES = { cancel: ['Noise cancelling', 0], ambient: ['Ambient', .45], off: ['Off', 1] };

/** A smooth skin over a row of closed rings. */
function skin(rings) {
  const n = rings[0].length, g = new T.BufferGeometry(), corners = []; for (let i = 1; i < rings.length; i++) for (let j = 0; j < n; j++) { const a = (i - 1) * n, b = i * n, k = (j + 1) % n; corners.push(a + j, a + k, b + k, a + j, b + k, b + j); }
  g.setAttribute('position', new T.Float32BufferAttribute(rings.flat(2), 3)); g.setIndex(corners); g.computeVertexNormals(); return g;
}
const oval = (n, e, fn) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, r = v => Math.sign(v) * Math.abs(v) ** (2 / e); return fn(r(Math.cos(a)), r(Math.sin(a))); });
/** One side of an ear cup: how far out from the head, and how far in from its edge. */
const cup = steps => skin(steps.map(([out, inset, size = 1]) => oval(56, 2.3, (y, z) => [out, y * (1.68 - inset) * size, z * (1.34 - inset) * size])));
/** A piece of the arch between two angles, thick and wide as told, closed at its ends. */
const arch = (from, to, thick, wide, inset = 0) => skin(Array.from({ length: 51 }, (_, i) => { const u = clamp((i - 1) / 48), a = lerp(from, to, u) * Math.PI / 180, x = Math.cos(a), y = Math.sin(a), nx = x * 3.9, ny = y * 2.78, l = Math.hypot(nx, ny), end = i % 50 ? 1 : .001; return oval(24, 3, (p, q) => { const d = p * thick * end - inset; return [x * 2.78 + nx / l * d, 4.75 + y * 3.9 + ny / l * d, -q * wide(u) * end]; }); }));

export default function sony(s) {
  const phones = s.add(kit(k => {
    k.cyl(1.5, 1.5, .16, GREY, {}, 72).cyl(.1, .1, 8, '#8b93a3', { y: .1 }, 20).cyl(.17, .17, 1.3, '#8b93a3', { y: 8.1, z: -.65, rx: UP }, 24);
    k.add(arch(14, 166, .13, u => .3 + .36 * Math.sin(u * Math.PI)), WHITE).add(arch(48, 132, .13, u => .34 + .22 * Math.sin(u * Math.PI), .22), INK);
    for (const side of [0, 1]) { k.add(arch(side ? 158 : -14, side ? 194 : 22, .075, () => .17), '#8b93a3'); k.in({ x: side ? -2.68 : 2.68, y: 3.3, ry: side * Math.PI + (side ? .12 : -.12) }).add(cup([[-.24, .66, .001], [-.24, .66], [-.56, .62], [-.7, .5], [-.76, .32], [-.7, .14], [-.54, .04], [-.12, .04], [0, .1]]), INK).add(cup([[-.02, .3], [-.02, .03], [.03, 0], [.42, 0], [.58, .05], [.7, .17], [.78, .36], [.82, .6], [.84, .9], [.84, .9, .001]]), WHITE).out(); }
  })); phones.position.z = MID; phones.rotation.y = .62;

  // the pins, thin enough to move by the hundred
  const pins = []; for (let z = MID - 9.8; z < 4; z += STEP) for (let x = -13.3; x < 13.4; x += STEP) { const r = Math.hypot(x, z - MID); if (r > NEAR) pins.push({ x, z, r, lit: false }); }
  const field = s.add(new Kit().add(new T.BoxGeometry(.16, 1, .16).translate(0, .5, 0), WHITE, { tint: 1 }).many(pins.length)); pins.forEach((p, i) => { put(field, i, p); dye(field, i, WHITE); });

  const q = s.$, ears = new Listening(), list = q('#h-preset'), rows = q('#h-bands'), modes = s.$$('[name="h-mode"]'), play = q('#h-play'), note = s.tag('', [0, 9.1, MID]); note.on = false;
  let vals = [0, 0, 0, 0, 0, 0], mode = 'cancel'; const noise = new Spring(0, 14, 7.5), front = new Spring(0, 9, 6), high = ORDER.map(() => new Spring(0, 160, 22)), tell = words => { q('#h-say').textContent = words; };
  list.innerHTML = [...Object.keys(PRESETS), 'Custom'].map(n => `<option>${n}</option>`).join(''); rows.innerHTML = names.map((n, i) => `<label><input type="range" min="-10" max="10" value="0" data-i="${i}" aria-label="${i < 5 ? `${n} hertz` : n}"><span>${n}</span></label>`).join('');
  const show = () => { vals.forEach((v, i) => setSlide(rows.children[i].firstChild, v)); ears.set({ bands: vals.slice(0, 5), bass: vals[BASS], mode }); };
  const setMode = m => { mode = m; modes.find(r => r.value === m).checked = true; noise.to = MODES[m][1]; show(); tell({ cancel: 'It is quiet around the headphones.', ambient: 'Some of the room comes through.', off: 'All the noise comes through.' }[m]); };
  modes.forEach(r => r.addEventListener('change', () => setMode(r.value))); s.pick({ size: [7.4, 8, 5], at: [0, 5, MID] }, { click() { setMode({ off: 'cancel', cancel: 'ambient', ambient: 'off' }[mode]); note.flash(MODES[mode][0]); } });
  rows.addEventListener('input', e => { const i = +e.target.dataset.i; vals[i] = +e.target.value; list.value = 'Custom'; show(); tell(`${i < 5 ? `${BANDS[i]} hertz` : 'Clear Bass'} is ${vals[i] > 0 ? 'up' : vals[i] ? 'down' : 'flat'}.`); });
  list.addEventListener('change', () => { const p = PRESETS[list.value]; if (p) { vals = [...p]; show(); } tell(p ? `The equalizer is set to ${list.value}.` : 'Move the bands to make your own.'); });
  const music = on => { on ? ears.start() : ears.stop(); front.to = on ? REACH + .4 : 0; play.textContent = on ? 'Stop the music' : 'Play the music'; }; play.addEventListener('click', () => music(!ears.on)); s.$$('[data-film], [data-shots]').forEach(b => b.addEventListener('click', () => { if (ears.on) music(false); }));
  setMode(mode); noise.v = noise.to;

  return {
    sun: [-70, 38], pool: 40, park: 6.6, view: { x: .8, y: 3, z: -3.4, yaw: -13, pitch: 27, w: 32.5, h: 20 },
    leave() { if (ears.on) music(false); },
    busy: () => ears.on,
    step(dt, t) {
      if (calm.matches) t = 4; const heard = ears.levels(29), some = noise.step(dt), lit = front.step(dt);
      ORDER.forEach((band, i) => { high[i].to = vals[band] * .09 + (ears.on ? .7 + heard[[0, 9, 14, 19, 24, 28][i]] * (calm.matches ? 0 : 1.6 + i * .25) : 0); high[i].step(dt); });
      const m = field.instanceMatrix.array; pins.forEach((p, i) => {
        const near = 1 - ease(clamp((p.r - REACH + .5) / .9)), roll = .5 + .5 * Math.sin(p.x * .5 - t * 1.1 + Math.sin(p.z * .33 + t * .17) * 1.3), din = roll * roll * roll * (1.35 + .65 * Math.sin(p.z * .41 - p.x * .17 + t * .31)), a = clamp((p.r - NEAR) / (REACH - NEAR), 0, .999) * 5, k = Math.floor(a), sound = lerp(high[k].v, high[k + 1].v, ease(a - k));
        m[i * 16 + 5] = Math.max(.08, lerp(.55 + din, .14 + some * .36 + din * some + sound, near)); const on = p.r < lit - .2 && near > .5; if (on !== p.lit) dye(field, i, (p.lit = on) ? YELLOW : WHITE);
      }); field.instanceMatrix.needsUpdate = true;
    },
  };
}
