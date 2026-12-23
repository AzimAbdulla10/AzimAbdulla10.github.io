/* The end of the road: a lighthouse whose beam follows you, and a message in a bottle that opens your mail app. */
import { T, Kit, kit, sign } from '../kit.js';
import { SKY } from '../ink.js';
import { clamp, lerp, sfx, calm, rnd } from '../base.js';
import { person, SKIN } from '../world.js';

const MAIL = 'azim.abdulla.me@gmail.com', red = '#e2324f', dark = '#2d3a6b', HOUSE = [8.5, -25], TOP = 17.2;

export default function light(s) {
  s.add(kit(k => {
    const [x, z] = HOUSE; for (let i = 0; i < 16; i++) k.ball(1.6 + rnd(i) * 1.7, i % 2 ? '#8a93a8' : '#a2abc0', { x: x + Math.cos(i * 2.4) * (2 + rnd(i + 4) * 5.6), z: z + Math.sin(i * 2.4) * (1.5 + rnd(i + 5) * 3.6), y: -.4 + rnd(i + 8) * .5, s: [1.3, .75, 1] }, 9);
    k.cyl(4.4, 4, 1.2, '#cfd5e4', { x, z, y: .9 }, 30); let r = 3; for (let i = 0; i < 6; i++) { k.cyl(r, r - .27, 2.3, i % 2 ? '#ffffff' : red, { x, z, y: 2 + i * 2.3 }, 30); r -= .27; } k.cyl(2.1, 2.1, .35, dark, { x, z, y: 15.8 }, 30).cyl(1.05, 1.05, 2, '#fff3a0', { x, z, y: 16.15, glow: 1 }, 20).cyl(1.7, .15, 1.7, red, { x, z, y: 18.1 }, 26).ball(.25, '#ffcf24', { x, z, y: 19.9 }, 10); for (let i = 0; i < 12; i++) k.cyl(.05, .05, 1, dark, { x: x + Math.cos(i * .5236) * 2, z: z + Math.sin(i * .5236) * 2, y: 16.1 }, 6); for (let i = 0; i < 4; i++) k.cyl(.07, .07, 2, dark, { x: x + Math.cos(i * 1.571 + .7) * 1.15, z: z + Math.sin(i * 1.571 + .7) * 1.15, y: 16.15 }, 6);
    k.box(1.3, 2.2, .3, dark, { x, z: z + 3, y: 2 }); for (const y of [6, 10.6]) k.box(.7, 1, .3, '#ffe58a', { x: x - .1, z: z + 2.62 - (y - 6) * .11, y, glow: 1 });
    for (let i = 0; i < 17; i++) k.box(3, .22, .86, i % 2 ? '#c98f5c' : '#d6a06c', { x: -7.5, z: -5 - i * .98, y: 1.25 }); for (let i = 0; i < 5; i++) for (const d of [-1.3, 1.3]) k.cyl(.16, .16, 3.4, '#8d5f3c', { x: -7.5 + d, z: -5.6 - i * 3.9, y: -1.2 }, 8); person(k, { x: -8.4, z: -18.6, y: 1.45, ry: Math.PI / 2, shirt: '#f0386b', skin: SKIN[1], s: 1.2 });
    k.box(.2, 3.4, .2, '#8d5f3c', { x: -.8, z: -2.2 }).box(.2, 3.4, .2, '#8d5f3c', { x: 5.8, z: -2.2 });
  }));
  const end = s.add(sign('End of the road', 7.6, 1.6, { bg: '#ffcf24', glow: .6 })); end.position.set(2.5, 3, -2.05); s.add(kit(k => k.box(7.9, 1.9, .16, dark, { x: 2.5, y: 2.05, z: -2.18 })));
  const bottle = s.add(kit(k => k.cyl(.55, .55, 1.5, '#a8e6d8', { glow: .7 }, 18).cyl(.55, .22, .5, '#a8e6d8', { y: 1.5, glow: .7, same: true }, 18).cyl(.22, .22, .5, '#a8e6d8', { y: 2, glow: .7, same: true }, 14).cyl(.25, .25, .34, '#c98f5c', { y: 2.4 }, 12).cyl(.3, .3, 1.15, '#ffffff', { y: .2, z: .33, glow: 1 }, 12))), REST = [-6.6, 1.5, -20.4]; let sail = null;
  const q = s.$, text = q('#c-text'), say = q('#c-say'), copy = q('#c-copy');
  q('#c-form').addEventListener('submit', e => { e.preventDefault(); sail = 0; sfx.splash(); say.textContent = 'Your mail app should open now. If it doesn\'t, my address is below.'; setTimeout(() => { location.href = `mailto:${MAIL}?subject=${encodeURIComponent('Hello from the coast road')}&body=${encodeURIComponent(text.value)}`; }, calm.matches ? 0 : 900); });
  copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(MAIL); copy.firstChild.data = 'Copied'; sfx.ding(); } catch { say.textContent = MAIL; } setTimeout(() => { copy.firstChild.data = 'Copy my email address'; }, 2200); });
  s.pick({ size: [3, 3.6, 3], at: [REST[0], 2.8, REST[2]] }, { click: () => { sfx.tap(); text.focus(); } }); s.pick({ size: [7, 20, 7], at: [HOUSE[0], 10, HOUSE[1]] }, { click: () => { bright = bright ? 0 : 1; sfx.tap(); } });
  const spot = new T.Vector3(); let bright = 1, glow = 0, angle = 2.6;
  return {
    hour: 42.75, park: 13, view: { x: 0, y: 9.4, z: -13, yaw: 0, pitch: 7, w: 38, h: 24 }, leave() { SKY.uBeam.value.w = 0; },
    step(dt, t, off) {
      if (sail !== null) { sail += dt; const u = clamp(sail / 7), hop = clamp(sail / .8); bottle.position.set(lerp(REST[0], -1, hop) - u * 6, hop < 1 ? REST[1] + Math.sin(hop * Math.PI) * 3 - hop * 1.7 : -.35 + Math.sin(t * 2.2) * .16, REST[2] - hop * 1.5 - u * 60); bottle.rotation.set(0, 0, hop * -1.25 + Math.sin(t * 1.7) * .12); if (sail > 9) sail = null; } else { bottle.position.set(...REST); bottle.rotation.set(0, .4, 0); }
      if (!s.pen) return; const p = s.pointer; spot.set(HOUSE[0], TOP, HOUSE[1]).add(s.g.position).project(s.camera); const x = spot.x * .5 + .5, y = spot.y * .5 + .5, want = calm.matches ? 2.7 : p.seen && p.still < 4 ? Math.atan2((p.y * .5 + .5 - y), (p.x * .5 + .5 - x) * s.camera.aspect) : 2.7 + Math.sin(t * .35) * .5; let d = (want - angle + Math.PI * 3) % (Math.PI * 2) - Math.PI; angle += d * Math.min(1, dt * 4); glow += ((off < .6 ? bright : 0) - glow) * Math.min(1, dt * 5); SKY.uBeam.value.set(x, y, angle, glow);
    },
  };
}
