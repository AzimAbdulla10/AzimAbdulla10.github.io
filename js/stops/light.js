/* The end of the road: a lighthouse, and nearly nothing else is lit. The beam goes where you point, and it follows your message out to sea. */
import { T, kit, word, WHITE, GREY, INK, YELLOW } from '../kit.js';
import { U, RAY, REACH, paint } from '../light.js';
import { clamp, calm } from '../base.js';

const MAIL = 'azim.abdulla.me@gmail.com', HOUSE = [9.5, -9.5], TOP = 13.7;

export default function light(s) {
  const [x, z] = HOUSE, layer = (r, seed) => Array.from({ length: 48 }, (_, i) => { const a = i / 48 * Math.PI * 2, q = r * (1 + .09 * Math.sin(a * 2 + seed) + .06 * Math.sin(a * 3 + seed * 2)); return [Math.cos(a) * q * 1.25, Math.sin(a) * q]; });
  s.add(kit(k => {
    for (let i = 0; i < 3; i++) k.cut(layer(4.9 - i * .95, 1 + i * .5), .45, WHITE, { x: x + i * .1, z, y: .22 + i * .45, rx: -Math.PI / 2, r: .03 });
    k.cyl(1.95, 1.22, 10.6, WHITE, { x, z, y: 1.35, r: .02 }, 64).cyl(1.9, 1.9, .22, WHITE, { x, z, y: 11.95 }, 64).cyl(1.2, 1.2, .3, WHITE, { x, z, y: 12.17 }, 48).cyl(.86, .86, 1.6, YELLOW, { x, z, y: 12.47, glow: 1, r: 0 }, 40).cyl(1.2, 1.2, .16, WHITE, { x, z, y: 14.07 }, 48).cyl(1.12, .02, 1.15, WHITE, { x, z, y: 14.23 }, 48).ring(1.8, .035, GREY, { x, z, y: 12.95, rx: Math.PI / 2 });
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, c = Math.cos(a), d = Math.sin(a); k.cyl(.028, .028, .8, GREY, { x: x + c * 1.8, z: z + d * 1.8, y: 12.15, r: 0 }, 6); if (i % 2) k.cyl(.04, .04, 1.6, INK, { x: x + c * .98, z: z + d * .98, y: 12.47, r: 0 }, 6); }
    k.box(.85, 1.7, .3, INK, { x, z: z + 1.83, y: 1.35, r: .02 }); for (const y of [5.4, 9]) k.box(.42, .8, .3, INK, { x, z: z + 1.84 - (y - 1.35) * .069, y, r: .02 });
  }));
  const hello = s.add(word('Say hello', 17, 4.4, { bg: null, fg: '#7b8290', size: .98, weight: 600 })); hello.rotation.x = -Math.PI / 2; hello.position.set(-6.4, .02, -2.6);
  // a paper boat, drawn up on the beach until there is something to send
  const folds = new T.BufferGeometry(), A = [-1.05, 0, 0], B = [1.05, 0, 0], C = [-2, 1.15, 0], D = [2, 1.15, 0], P = [0, 1.9, 0]; folds.setAttribute('position', new T.Float32BufferAttribute([.75, -.75].flatMap(o => { const M = [0, .8, o], I = [0, .5, o * .5]; return [A, B, M, A, M, C, B, D, M, [-.95, .6, 0], P, I, [.95, .6, 0], I, P]; }).flat(), 3)); folds.computeVertexNormals();
  const boat = s.add(kit(k => k.add(folds, WHITE), paint({ side: T.DoubleSide }))), REST = [-7.5, .02, -13.4]; let sail = null;

  const q = s.$, text = q('#c-text'), say = q('#c-say'), copy = q('#c-copy');
  q('#c-form').addEventListener('submit', e => { e.preventDefault(); sail = 0; say.textContent = 'Your mail app should open now. If it doesn\'t, my address is below.'; setTimeout(() => { location.href = `mailto:${MAIL}?subject=${encodeURIComponent('Hello from your website')}&body=${encodeURIComponent(text.value)}`; }, calm.matches ? 0 : 900); });
  copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(MAIL); copy.textContent = 'Copied'; say.textContent = 'My email address is copied.'; } catch { say.textContent = MAIL; } setTimeout(() => { copy.textContent = 'Copy my email address'; }, 2200); });
  const lamp = new T.Vector3(x, TOP, z), to = new T.Vector3(-6.4, 0, -2.6), spot = to.clone(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(); let glow = 0, held = 0;
  const hold = () => { held = 5; }; s.pick({ size: [90, .1, 60], at: [0, -.1, -20] }, { down: hold, drag: hold, plain: true }); s.pick({ size: [4, 3, 3], at: [REST[0], 1, REST[2]] }, { click: () => { const f = () => text.focus(); addEventListener('click', f, { once: true }); setTimeout(() => removeEventListener('click', f), 500); } });
  return {
    sun: [-118, 26], pool: 46, power: .2, park: -10, view: { x: -.5, y: 5.2, z: -5, yaw: -9, pitch: 17, w: 38, h: 23.4 },
    gone() { U.uBeam.value = RAY.value.w = 0; },
    step(dt, t, off) {
      if (sail !== null && (sail += dt) > 9) sail = null; const u = sail === null ? 0 : clamp(sail / 9), out = u * u * (3 - 2 * u); boat.position.set(REST[0] + out * 9, REST[1] - Math.min(.6, out * 6), REST[2] - out * 62); boat.rotation.set(0, .5 + out * .7, sail === null || calm.matches ? 0 : Math.sin(t * 1.6) * .05);
      const p = s.pointer; held -= dt; if (sail !== null) to.copy(boat.position); else if (held > 0 || p.seen && p.still < 5 && !calm.matches) { const g = s.under(); if (g) to.copy(g).sub(lamp).clampLength(0, 75).add(lamp).setY(0); } else if (!calm.matches) to.set(-6.4 + Math.sin(t * .24) * 6, 0, -2.6 + Math.cos(t * .17));
      spot.lerp(to, calm.matches ? 1 : 1 - Math.exp(-dt * 3.5)); glow += ((off < .6 ? 1 : 0) - glow) * Math.min(1, dt * 4);
      U.uBeamAt.value.copy(lamp).add(s.g.position); U.uBeamTo.value.copy(spot).sub(lamp).normalize(); U.uBeam.value = glow;
      if (!s.lens) return; a.copy(lamp).add(s.g.position).project(s.camera); b.copy(spot).add(s.g.position).project(s.camera); const wide = s.lens.w / s.lens.h, dx = (b.x - a.x) * wide / 2, dy = (b.y - a.y) / 2; const long = Math.hypot(dx, dy); c.setFromMatrixColumn(s.camera.matrixWorld, 0).multiplyScalar(spot.distanceTo(lamp) * .16).add(spot).add(s.g.position).project(s.camera); RAY.value.set(a.x / 2 + .5, a.y / 2 + .5, Math.atan2(dy, dx), glow); REACH.value.set(long, Math.min(.4, Math.atan((c.x - b.x) * wide / 2 / long)));
    },
  };
}
