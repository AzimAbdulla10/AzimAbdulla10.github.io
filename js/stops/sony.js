/* Sony Headphone Control: an elephant in big headphones, a train that won't stop passing, and six posts that bend the sound. */
import { T, Kit, kit, put } from '../kit.js';
import { paint } from '../ink.js';
import { clamp, lerp, sfx, Spring, calm, rnd } from '../base.js';
import { PRESETS, BANDS, Listening } from '../../engine/headphones.js';

const grey = '#9aa8c4', deep = '#8493b3', pink = '#f6b7c4', shell = '#22284f', silver = '#eef1f8', posts = [...BANDS.map(f => f < 1000 ? f : `${f / 1000}k`), 'Clear Bass'];
const postX = i => -9 + i * 3.1 + (i === 5 ? 1.2 : 0), postY = v => 2.35 + v * .16;

export default function sony(s) {
  s.add(kit(k => {
    k.box(64, .3, 3.2, '#d9c7a2', { z: -11.4 }); for (let i = -20; i <= 20; i++) k.box(.5, .16, 2.6, '#8d7052', { x: i * 1.55, z: -11.4, y: .3 }); for (const z of [-12.2, -10.6]) k.box(64, .2, .16, '#5b6485', { z, y: .46 });
    for (let i = 0; i < 6; i++) k.cyl(.5, .42, .35, '#ffffff', { x: postX(i), z: 2.4 }, 14).box(.2, 3.9, .2, '#ffffff', { x: postX(i), z: 2.4, y: .3 }).box(.9, .1, .1, shell, { x: postX(i), z: 2.54, y: postY(0) - .05 });
  }));

  // the elephant, facing us a little to the left
  const beast = new T.Group(); beast.position.set(1.4, 0, -4.8); beast.rotation.y = -.42; s.add(beast);
  beast.add(kit(k => { k.ball(3.1, grey, { y: 4.1, z: -1.6, s: [1.04, .95, 1.25] }, 26); for (const [x, z] of [[-1.7, 1], [1.7, 1], [-1.7, -3.7], [1.7, -3.7]]) { k.cyl(.92, .98, 3.1, x < 0 ? deep : grey, { x, z }, 18); for (const a of [-.5, 0, .5]) k.ball(.24, '#f4ecd9', { x: x + Math.sin(a) * .85, z: z + Math.cos(a) * .85, y: .2 }, 8); }
    k.tube([[0, 4.8, -5.3], [.2, 4, -5.8], [.1, 2.7, -5.7]], .1, deep, {}, 7).ball(.22, shell, { x: .1, y: 2.5, z: -5.7 }, 8); k.box(5.1, .14, 3.3, '#f0386b', { y: 6.3, z: -1.7, s: [.82, 1, 1] }).box(4.3, .16, 2.7, '#ffcf24', { y: 6.42, z: -1.7, s: [.82, 1, 1] }); }));
  const head = new T.Group(); head.position.set(0, 5.6, 2.1); beast.add(head);
  head.add(kit(k => { k.ball(2.1, grey, { s: [1, 1.08, .96] }, 24).ball(1.05, grey, { x: -.72, y: 1.25, z: .1, same: true }, 16).ball(1.05, grey, { x: .72, y: 1.25, z: .1, same: true }, 16); for (const x of [-1, 1]) k.tube([[x * .85, -1, 1.5], [x * 1.12, -1.8, 2.3], [x * 1, -1.9, 3.1]], .2, '#fffdf2', {}, 9).ball(.2, '#fffdf2', { x: x * 1, y: -1.9, z: 3.1 }, 8); }));
  const eyes = [-1, 1].map(x => { const e = new T.Group(); e.position.set(x * 1.02, .32, 1.6); e.rotation.y = x * .5; const open = kit(k => k.ball(.3, '#ffffff', { s: [1, 1, .5] }, 12).ball(.17, '#141a3c', { z: .13 }, 10)), shut = kit(k => k.tube([[-.32, .06, .1], [0, -.12, .16], [.32, .06, .1]], .05, '#141a3c', {}, 6)); e.add(open, shut); head.add(e); return { open, shut }; });
  const ears = [-1, 1].map(x => { const e = new T.Group(); e.position.set(x * 1.9, .5, -.3); e.add(kit(k => k.cut([[0, 1.1], [.9, 1.9], [2.1, 1.6], [2.5, .3], [2, -1.2], [.9, -2.2], [.2, -1.1]], .16, deep, { s: [x, 1, 1] }).cut([[.35, .8], [1, 1.35], [1.8, 1.15], [2.05, .2], [1.6, -.9], [.9, -1.5], [.45, -.7]], .2, pink, { s: [x, 1, 1] }))); head.add(e); return e; });
  const trunk = []; let up = head; for (let i = 0; i < 9; i++) { const g = new T.Group(); g.position.set(0, i ? -.62 : -.55, i ? 0 : 1.75); g.add(kit(k => k.ball(.655 - i * .045, grey, { same: i > 0 }, 16).cyl(.62 - i * .045, .655 - i * .045, .64, grey, { y: -.64, same: true }, 16))); up.add(g); trunk.push(g); up = g; }
  // headphones: band, cushions, cups
  const cans = new T.Group(); head.add(cans); cans.add(kit(k => { k.add(new T.TorusGeometry(2.55, .23, 10, 40, Math.PI), shell, { y: .35, z: -.25, s: [1, 1.1, 1] }).add(new T.TorusGeometry(2.4, .2, 8, 24, 1.5), '#4a5277', { y: .42, z: -.25, rz: Math.PI / 2 - .75, s: [1, 1.09, 1] }); for (const x of [-1, 1]) k.cyl(1.12, 1.12, .45, '#4a5277', { x: x * (x < 0 ? 2.05 : 2.05), y: .1, z: -.25, rz: Math.PI / 2 * -x }, 26).cyl(1.24, 1.02, .55, shell, { x: x * 2.45, y: .1, z: -.25, rz: Math.PI / 2 * -x }, 26).cyl(.62, .62, .06, silver, { x: x * 3, y: .1, z: -.25, rz: Math.PI / 2 * -x }, 22); }));

  // the train
  const train = new T.Group(); train.position.z = -11.4; s.add(train); train.add(kit(k => { for (let c = 0; c < 4; c++) { const x = -c * 9.4, front = c === 0; k.box(8.8, 3.5, 2.7, front ? '#f0386b' : '#2a86cf', { x, y: 1.1 }).box(8.84, .5, 2.74, '#ffe066', { x, y: 1.7 }).box(9, .35, 2.9, '#e9eef8', { x, y: 4.6 }); for (let w = 0; w < (front ? 2 : 6); w++) k.box(.95, 1, 2.8, '#dff2fb', { x: x + (front ? 1.6 : -3.5) + w * 1.4, y: 2.8, glow: 1 }); for (const w of [-3, -1.8, 1.8, 3]) k.cyl(.5, .5, 2.4, shell, { x: x + w, y: 1, z: -1.2, rx: Math.PI / 2 }, 14); if (front) k.cyl(.3, .3, .2, '#fff6cf', { x: 4.4, y: 2.2, rz: -Math.PI / 2, glow: 1 }, 14).box(.7, .7, 2.2, '#c22b55', { x: 4.6, y: 1.1 }); } }));
  const waves = Array.from({ length: 9 }, (_, i) => { const m = kit(k => k.add(new T.TorusGeometry(1, .045, 6, 40), '#ffffff', { glow: 1 }), paint()); m.userData.noShadow = true; s.add(m); return m; });
  const shield = kit(k => k.add(new T.TorusGeometry(1, .02, 6, 60), '#f0386b', { glow: 1 })); shield.userData.noShadow = true; s.add(shield); const bubble = new Spring(0, 60, 9);
  const notes = new Kit().ball(.24, '#ffcf24', { glow: 1, s: [1.2, .9, .7] }, 10).box(.08, 1, .08, '#141a3c', { x: .22 }).box(.4, .16, .08, '#141a3c', { x: .4, y: .84 }).many(10); notes.userData.noShadow = true; s.add(notes);

  // the six posts
  const q = s.$, ears2 = new Listening(), say = q('#h-say'), list = q('#h-preset'), rows = q('#h-bands'), modes = s.$$('[name="h-mode"]'), note = s.tag('<span></span>', [0, 11.6, -4]); let vals = [0, 0, 0, 0, 0, 0], mode = 'off', from = 0; note.on = false;
  list.innerHTML = [...Object.keys(PRESETS), 'Custom'].map(n => `<option>${n}</option>`).join(''); rows.innerHTML = posts.map((p, i) => `<label><input type="range" min="-10" max="10" value="0" data-i="${i}" aria-label="${i < 5 ? `${BANDS[i]} hertz` : p}"><span>${p}</span></label>`).join('');
  const knobs = posts.map((_, i) => { const g = s.add(kit(k => k.ball(.62, i < 5 ? '#ffcf24' : '#f0386b', {}, 18).ball(.2, '#ffffff', { x: -.2, y: .24, z: .44 }, 8))); g.position.set(postX(i), postY(0), 2.4); const sp = new Spring(postY(0), 220, 17), fill = s.add(kit(k => k.box(.32, 1, .32, i < 5 ? '#ffcf24' : '#f0386b'))); fill.position.set(postX(i), postY(0), 2.4); s.pick({ size: [2.4, 4.6, 1.6], at: [postX(i), 2.4, 2.4] }, { down: () => { from = vals[i]; }, drag: (dx, dy) => band(i, clamp(Math.round(from - dy / 9), -10, 10)), hover: v => { g.scale.setScalar(v ? 1.14 : 1); } }); return { g, sp, fill }; });
  function tell(words) { say.textContent = `${words}.`; note.n.firstChild.textContent = words; note.on = true; clearTimeout(note.id); note.id = setTimeout(() => { note.on = false; }, 1700); }
  function show() { vals.forEach((v, i) => { knobs[i].sp.to = postY(v); rows.children[i].firstChild.value = v; }); ears2.set({ bands: vals.slice(0, 5), bass: vals[5], mode }); }
  function band(i, v) { if (vals[i] === v) return; vals[i] = v; list.value = 'Custom'; sfx.tick(); show(); tell(`${i < 5 ? `${BANDS[i]} Hz` : 'Clear Bass'} ${v > 0 ? 'up' : v ? 'down' : 'flat'}`); }
  rows.addEventListener('input', e => band(+e.target.dataset.i, +e.target.value)); list.addEventListener('change', () => { const p = PRESETS[list.value]; if (!p) return tell('Drag the dots'); vals = [...p]; show(); sfx.tap(); tell(`${list.value} preset`); });
  const setMode = m => { mode = m; modes.forEach(r => { r.checked = r.value === m; }); bubble.to = m === 'cancel' ? 1 : 0; ears2.set({ mode }); sfx.tap(); tell({ cancel: 'Noise cancelling on', off: 'Noise control off', ambient: 'Ambient sound on' }[m]); }; modes.forEach(r => r.addEventListener('change', () => setMode(r.value)));
  s.pick({ size: [7, 8, 6], at: [1, 5, -3] }, { click: () => setMode({ off: 'cancel', cancel: 'ambient', ambient: 'off' }[mode]) });
  const play = q('#h-play'); play.addEventListener('click', () => { ears2.on ? ears2.stop() : ears2.start(); play.firstChild.data = ears2.on ? 'Stop the music' : 'Play the music'; play.setAttribute('aria-pressed', ears2.on); });
  say.textContent = 'Pick a mode and watch the elephant.';

  let beat = 0; const ear = new T.Vector3(1.4, 6, -3.6), HUES = { cancel: '#9fe0ff', off: '#ffffff', ambient: '#ffcf24' };
  return {
    hour: 10.5, park: 13, view: { x: .1, y: 6.6, z: -3, yaw: 8, pitch: 9, w: 28, h: 19 },
    leave() { if (ears2.on) play.click(); },
    step(dt, t) {
      const lv = ears2.levels(6), loud = lv[0] * .6 + lv[1] * .4; beat += ((ears2.on ? loud : 0) - beat) * Math.min(1, dt * 14); const still = calm.matches, x = still ? 6 : ((t * 9) % 96) - 34, near = Math.max(0, 1 - Math.abs(x - 14 - 1) / 26), hurt = still ? 0 : near * { cancel: 0, off: .7, ambient: 1 }[mode]; train.position.x = x; train.position.y = still ? 0 : Math.sin(t * 22) * .02;
      head.rotation.set(Math.sin(t * 1.5) * .02 + beat * .16, Math.sin(t * .7) * .06, hurt * Math.sin(t * 26) * .025); trunk.forEach((g, i) => { g.rotation.x = -.1 - i * .035 - beat * .07 - hurt * .05; g.rotation.z = Math.sin(t * (ears2.on ? 3.1 : 1.2) - i * .45) * (.05 + beat * .09); });
      ears.forEach((e, i) => { e.rotation.y = (i ? -1 : 1) * (.55 + Math.sin(t * (ears2.on ? 6.2 : 2)) * (.12 + beat * .3) + hurt * .5); }); const shut = mode === 'cancel' || Math.sin(t * .9) > .985; eyes.forEach(e => { e.open.visible = !shut; e.shut.visible = shut; e.open.scale.setScalar(1 + hurt * .25); });
      cans.scale.setScalar(1 + beat * .02); knobs.forEach((k, i) => { const y = k.g.position.y = k.sp.step(dt); k.fill.position.y = Math.min(y, postY(0)); k.fill.scale.y = Math.max(.02, Math.abs(y - postY(0))); k.g.scale.z = 1 + (ears2.on ? lv[i] * .3 : 0); });
      // rings of noise leave the train and only die when noise cancelling is on
      const src = new T.Vector3(clamp(x - 12, -14, 14), 3, -10); waves.forEach((w, i) => { const u = (t * .42 + i / 9) % 1, far = u * 1.05, stop = mode === 'cancel' ? .52 : 1; w.visible = !still && near > .12 && far < stop; if (!w.visible) return; w.position.lerpVectors(src, ear, far); w.lookAt(ear.x, ear.y, ear.z); w.scale.setScalar(.5 + u * 2.6); w.material.uniforms.uTint.value.set(HUES[mode]); });
      const b = bubble.step(dt); shield.visible = b > .03; shield.position.set(ear.x, ear.y - .2, ear.z - .6); shield.quaternion.copy(s.camera.quaternion); shield.scale.setScalar(Math.max(.01, b * 4.9 + Math.sin(t * 3) * .05));
      for (let i = 0; i < 10; i++) { const u = (t * .35 + i / 10) % 1; put(notes, i, ears2.on && { x: ear.x + (i % 2 ? 3 : -3.6) + Math.sin(t * 2 + i) * .5 + (i % 2 ? u : -u) * 2.4, y: ear.y + .5 + u * 4.6, z: ear.z + 1, rz: Math.sin(t * 3 + i) * .3, s: (1 - u) * (.8 + lv[i % 6]) }); }
    },
  };
}
