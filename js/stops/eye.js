/* The eye clinic: a big model eye, a drawn slice of its retina, and four bars that answer the sliders. */
import { T, Kit, kit, board, sign } from '../kit.js';
import { clamp, sfx, Spring, calm } from '../base.js';
import { person, SKIN } from '../world.js';
import { setSlide } from '../paper.js';

const NAMES = ['CNV', 'DME', 'Drusen', 'Normal'], HUE = ['#ff7aa8', '#6cc9f0', '#ffcf24', '#7be08a'], SICK = { 'Nothing wrong': {}, Drusen: { drusen: .85 }, 'Fluid (DME)': { cysts: .85 }, 'New vessels (CNV)': { growth: .85 } }, dark = '#2d3a6b', EYE = [-9.4, 6, -4.6];

export default function eye(s) {
  s.add(kit(k => {
    k.box(38, .3, 10, '#e3def4', { x: .3, z: -4.4 }).cyl(3.1, 2.6, .7, dark, { x: EYE[0], z: EYE[2], y: .3 }, 30).cyl(.55, .45, 1.8, dark, { x: EYE[0], z: EYE[2], y: 1 }, 16).add(new T.TorusGeometry(4, .22, 10, 48), '#ffcf24', { x: EYE[0], y: EYE[1], z: EYE[2] });
    k.box(9.2, 9.2, .5, dark, { x: 2.6, z: -5.6, y: 1.5 }).box(.5, 1.4, .5, dark, { x: -.8, z: -5.6, y: .3 }).box(.5, 1.4, .5, dark, { x: 6, z: -5.6, y: .3 }).tube([[-1.9, 2.4, -5.4], [-3.6, .9, -4.6], [-5.4, .8, -4], [-6.6, 1, -4.2]], .1, dark, {}, 7);
    NAMES.forEach((_, i) => k.cyl(1, .92, .7, '#ffffff', { x: 9.7 + i * 2.75, z: -4, y: .3 }, 24)); person(k, { x: -3.6, z: -1.2, y: .3, ry: Math.PI / 2 + .5, shirt: '#ffffff', legs: '#ffffff', skin: SKIN[0], s: 1.15 });
  }));
  const ball = s.add(new T.Group()); ball.position.set(...EYE); ball.add(kit(k => {
    k.ball(3.5, '#ffffff', { glow: .55 }, 40).add(new T.SphereGeometry(3.56, 40, 12, 0, 6.2832, 0, .56).rotateX(Math.PI / 2), '#3f7fd8', { glow: .55 }).add(new T.SphereGeometry(3.6, 34, 10, 0, 6.2832, 0, .43).rotateX(Math.PI / 2), '#6cc9f0', { glow: .55 }).add(new T.SphereGeometry(3.64, 30, 8, 0, 6.2832, 0, .24).rotateX(Math.PI / 2), '#101a40').add(new T.SphereGeometry(3.69, 14, 6, 0, 6.2832, 0, .085).rotateX(Math.PI / 2 - .24).rotateY(-.2), '#ffffff', { glow: 1 });
    for (let i = 0; i < 9; i++) { const a = i * .698, at = (r, w) => [Math.cos(a + w) * Math.sin(r) * 3.53, Math.sin(a + w) * Math.sin(r) * 3.53, Math.cos(r) * 3.53]; k.tube([at(2.1, 0), at(1.75, .1), at(1.35, -.06), at(1.02, .08)], .045, '#ff7a94', {}, 5); if (i % 2) k.tube([at(1.6, .04), at(1.35, .22), at(1.15, .26)], .035, '#ff7a94', {}, 5); } k.cyl(.9, .7, 1.4, '#ffb3bf', { rx: -Math.PI / 2, z: -3.3 }, 18);
  })); const gaze = [new Spring(0, 50, 8), new Spring(0, 50, 8)];
  s.pick({ size: [7, 7, 7], at: EYE }, { click: () => { gaze[0].s += 7; sfx.tap(); const n = (Object.keys(SICK).indexOf(now) + 1) % 4; choose(Object.keys(SICK)[n]); } });
  const pic = document.createElement('canvas'); pic.width = pic.height = 448; const screen = s.add(board(8.5, 8.5, (c, W, H) => { c.drawImage(pic, 0, 0, W, H); }, { ppu: 60, glow: 1 })); screen.position.set(2.6, 6.1, -5.3);
  const bars = NAMES.map((n, i) => { const x = 9.7 + i * 2.75, m = s.add(kit(k => k.cyl(.72, .72, 1, HUE[i], { glow: .9 }, 24))), p = s.add(sign(n, 2.4, .8, { bg: HUE[i], glow: .9 })); m.position.set(x, 1, -4); p.position.set(x, .75, -2.8); p.rotation.x = -.3; return { m, h: new Spring(.04, 60, 9), x }; });

  const q = s.$, say = q('#e-say'), sick = q('#e-sick'), keys = ['drusen', 'cysts', 'growth'], eyeNow = { drusen: 0, cysts: 0, growth: 0, grain: 1 }, note = s.tag('<span class="hot"></span>', [0, 0, 0]); let worker, busy = false, again = false, awake = false, now = 'Nothing wrong'; note.on = false;
  sick.innerHTML = Object.keys(SICK).map((n, i) => `<label><input type="radio" name="e-sick" value="${n}"${i ? '' : ' checked'}><span>${n}</span></label>`).join('');
  const show = () => keys.forEach(k => setSlide(q('#e-' + k), eyeNow[k]));
  function ask() { if (!worker) return; if (busy) { again = true; return; } busy = true; worker.postMessage(eyeNow); }
  function choose(n) { now = n; Object.assign(eyeNow, { drusen: 0, cysts: 0, growth: 0 }, SICK[n]); sick.querySelectorAll('input').forEach(r => { r.checked = r.value === n; }); show(); ask(); }
  sick.addEventListener('change', e => { sfx.tap(); choose(e.target.value); }); [...keys, 'grain'].forEach(k => q('#e-' + k).addEventListener('input', e => { eyeNow[k] = +e.target.value; ask(); }));
  /** Staged: the bars follow the sliders. The trained model isn't in this page. */
  function answer() {
    const { growth, cysts, drusen } = eyeNow, v = [growth, cysts, drusen, Math.max(.05, .9 - 3 * Math.max(growth, cysts, drusen))].map(x => x + .05), all = v.reduce((a, b) => a + b), best = v.indexOf(Math.max(...v)); bars.forEach((b, i) => { b.h.to = .04 + v[i] / all * 5.4; });
    note.on = true; note.n.firstChild.textContent = NAMES[best]; note.at.set(bars[best].x, 1.6 + v[best] / all * 5.4, -4); say.textContent = `This one shows ${['new blood vessels (CNV)', 'fluid (DME)', 'drusen', 'a healthy eye'][best]}.`;
  }
  function hear({ data }) {
    const c = pic.getContext('2d'), im = c.createImageData(448, 448), d = im.data; for (let i = 0; i < data.length; i++) { const v = data[i]; d[i * 4] = 14 + v * .945; d[i * 4 + 1] = 18 + v * .93; d[i * 4 + 2] = 44 + v * .827; d[i * 4 + 3] = 255; } c.putImageData(im, 0, 0); screen.redraw(); if (awake) answer();
    busy = false; if (again) { again = false; ask(); }
  }
  const start = () => { if (worker) return; worker = new Worker(new URL('../eye-worker.js', import.meta.url), { type: 'module' }); worker.onmessage = hear; ask(); setTimeout(() => { awake = true; sfx.ding(); if (now === 'Nothing wrong' && !keys.some(k => eyeNow[k])) choose('New vessels (CNV)'); else ask(); }, 1200); }; show();
  return {
    hour: 21, park: -14, view: { x: .4, y: 7.4, z: -4, yaw: -4, pitch: 9, w: 38, h: 19 }, enter: start,
    step(dt, t) {
      const p = s.pointer, still = calm.matches; gaze[0].to = still ? .25 : p.seen ? clamp((p.x + .1) * .85, -.75, .9) : Math.sin(t * .6) * .4 + .2; gaze[1].to = still ? 0 : p.seen ? clamp(p.y * -.6, -.45, .5) : Math.sin(t * .43) * .16; ball.rotation.y = gaze[0].step(dt); ball.rotation.x = gaze[1].step(dt); bars.forEach(b => { b.m.scale.y = Math.max(.02, b.h.step(dt)); });
    },
  };
}
