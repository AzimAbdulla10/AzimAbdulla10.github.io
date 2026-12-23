/* Drives the trip: the page scrolls as a page, and the camera and the jeep follow it from stop to stop. */
import { T, Kit, put } from './kit.js';
import { Pen, SKY, U } from './ink.js';
import { $, $$, clamp, lerp, ease, calm, sfx, Spring, el, rnd } from './base.js';
import { GAP, stopX, road, coast, ground, plant, lamps, shores, Day, jeep } from './world.js';
import { STOPS } from './stops.js';
import './paper.js';

const pointer = { x: 0, y: 0, seen: false, still: 0 }, canvas = $('#sea'), tags = $('#tags'), sections = $$('[data-stop]'), N = sections.length, LONG = stopX(N - 1), root = document.documentElement;
const phone = matchMedia('(max-width: 900px)');
let pen; try { pen = new Pen(canvas); } catch (e) { root.classList.add('still'); console.info('No WebGL here, so the road stays a page.'); }

// ---------- the world ----------
const scene = new T.Scene(), camera = new T.PerspectiveCamera(36, 1, 1, 6000), land = ground(scene, LONG), day = new Day(land), drift = shores(scene, LONG), ray = new T.Raycaster(), hits = [], live = [];
const free = (x, z) => { const near = Math.abs((x + GAP / 2) - Math.floor((x + GAP / 2) / GAP) * GAP - GAP / 2); return near > (z > 13 ? 27 : 23) && Math.abs(z - road(x)) > 4.6 && z > coast(x) + 2.5; };
plant(scene, LONG, free); lamps(scene, LONG);

const stops = sections.map((node, i) => {
  const g = new T.Group(); g.position.x = stopX(i); scene.add(g); const mine = [], notes = [];
  const s = {
    i, node, g, day, camera, pen, pointer, $: q => $(q, node), $$: q => $$(q, node), add: (...m) => { g.add(...m); return m[0]; },
    setHour(h) { held = h; holder = i; clock.value = h % 24; dirty = 2; }, freeHour() { held = null; dirty = 2; },
    /** Something to point at. where: a box size and place, or a mesh. what: { click, drag, hover, name }. */
    pick(where, what) { let m = where; if (!m.isObject3D) { m = new T.Mesh(new T.BoxGeometry(...where.size), new T.MeshBasicMaterial()); m.position.set(...where.at); m.visible = false; g.add(m); } m.userData.do = what; m.userData.stop = i; mine.push(m); hits.push(m); return m; },
    /** A note that hangs on a point in the scene. */
    tag(html, at, name = '') { const n = el(`<div class="tag ${name}">${html}</div>`); tags.append(n); const t = { n, at: new T.Vector3(...at), on: true }; notes.push(t); return t; },
  };
  return Object.assign(s, { hour: 12, view: {}, park: 0, notes, mine }, STOPS[node.dataset.stop]?.(s) || {});
});

// ---------- where the page is, as a number: 2.5 is half way from stop 2 to stop 3 ----------
let marks = [], W = 0, H = 0, box = { x: 0, y: 0, w: 1, h: 1 }, middle = 0;
function measure() {
  const r = canvas.getBoundingClientRect(), y = scrollY; W = r.width; H = r.height; marks = sections.map(s => { const b = s.getBoundingClientRect(); return [b.top + y, b.bottom + y]; }); middle = phone.matches ? H + (innerHeight - H) * .45 : innerHeight * .5;
  if (phone.matches) box = { x: 0, y: 52, w: W, h: H - 84 }; else { const c = $('.caption').getBoundingClientRect(), left = c.right + 24; box = { x: left, y: 74, w: W - left - 24, h: H - 110 }; }
  camera.aspect = W / H; camera.setViewOffset(W, H, W / 2 - (box.x + box.w / 2), H / 2 - (box.y + box.h / 2), W, H); pen?.size(W, H); dirty = 3;
}
function progress() { const m = scrollY + middle; if (m <= marks[0][1]) return [0, clamp((m - marks[0][0]) / (marks[0][1] - marks[0][0]))]; for (let i = 0; i < N; i++) { const [a, b] = marks[i]; if (m <= b) return m >= a ? [i, (m - a) / (b - a)] : [i - 1 + (m - marks[i - 1][1]) / (a - marks[i - 1][1]), .5]; } return [N - 1, 1]; }

const VIEW = { x: 0, y: 4, z: -2, yaw: 0, pitch: 11, w: 34, h: 26 }, tall = Math.tan(18 * Math.PI / 180) * 2, look = new T.Vector3();
const reach = v => Math.max(v.h / tall * H / box.h, v.w / tall * H / box.w);
function aim(p, within) {
  const i = Math.min(N - 1, Math.floor(p)), j = Math.min(N - 1, i + 1), f = p - i, t = ease(f), a = { ...VIEW, ...stops[i].view }, b = { ...VIEW, ...stops[j].view }, k = key => lerp(a[key], b[key], t), rise = Math.sin(f * Math.PI), yaw = (k('yaw') + (within - .5) * 5 * (1 - rise)) * Math.PI / 180, pitch = (k('pitch') + rise * 3) * Math.PI / 180, far = lerp(reach(a), reach(b), t) * (1 + rise * .12);
  look.set(lerp(stopX(i) + a.x, stopX(j) + b.x, t), k('y'), k('z')); camera.position.set(look.x + Math.sin(yaw) * Math.cos(pitch) * far, look.y + Math.sin(pitch) * far, look.z + Math.cos(yaw) * Math.cos(pitch) * far); camera.lookAt(look); camera.updateMatrixWorld(); return i + (f > .5 ? 1 : 0);
}

// ---------- the jeep ----------
const ride = jeep(); scene.add(ride.group); let faced = 1, turn = new Spring(0, 60, 11), was = null;
function drive(p, dt, t) { const i = Math.min(N - 1, Math.floor(p)), j = Math.min(N - 1, i + 1), x = lerp(stopX(i) + stops[i].park, stopX(j) + stops[j].park, ease(p - i)), v = was === null ? 0 : x - was; was = x; if (Math.abs(v) > .01) faced = Math.sign(v); turn.to = faced > 0 ? 0 : Math.PI; const g = ride.group; g.position.set(x, 0, road(x) - 1.45); g.rotation.y = turn.step(dt) - .02 * Math.cos(x * .019 + .6); ride.wheels.forEach(w => { w.rotation.z -= Math.abs(v) / .57; }); ride.body.position.y = calm.matches ? 0 : Math.sin(t * 34) * .008 + Math.min(.05, Math.abs(v) * .12) * Math.sin(x * 2.4); }

// ---------- controls that belong to the whole coast ----------
const clock = $('#hour'), clockT = $('#hour-t'), hhmm = h => { const q = Math.round(h * 4) % 96; return `${String(q >> 2).padStart(2, '0')}:${String(q % 4 * 15).padStart(2, '0')}`; }; let held = null, holder = -1, hour = null;      // the hour someone set, and the stop that set it
clock.addEventListener('input', () => { held = +clock.value; holder = -1; dirty = 2; }); $('#auto').addEventListener('click', () => { held = null; dirty = 2; sfx.tap(); });
$('#rain').addEventListener('change', e => { rain = e.target.checked ? 1 : 0; sfx.tap(); dirty = 2; }); $('#sound').addEventListener('change', e => { sfx.on = e.target.checked; sfx.tap(); }); let rain = 0, wet = 0;
$('#horn').addEventListener('click', () => { sfx.horn(); birds.scare = 1; ride.body.rotation.z = .06; setTimeout(() => { ride.body.rotation.z = 0; }, 120); dirty = 2; });
const kGull = new Kit(); kGull.cut([[0, 0], [.7, .34], [1.5, .1], [.75, .16]], .3, '#fff').cut([[0, 0], [-.7, .34], [-1.5, .1], [-.75, .16]], .3, '#fff').ball(.2, '#fff', { s: [.7, .7, 1.8] }, 8); const birds = { m: kGull.many(16), scare: 0, off: 0 }; scene.add(birds.m);

// ---------- pointing at things ----------
const at = new T.Vector2(); let over = null, grip = null;
const find = e => { const r = canvas.getBoundingClientRect(); at.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(at, camera); return ray.intersectObjects(hits.filter(h => h.userData.stop === here && !h.userData.off), false)[0]; };
canvas.addEventListener('pointermove', e => { dirty = Math.max(dirty, 1); if (grip) return grip.do.drag?.(e.clientX - grip.x, e.clientY - grip.y, grip); const h = find(e), m = h?.object || null; if (m !== over) { over?.userData.do.hover?.(false); over = m; m?.userData.do.hover?.(true); canvas.style.cursor = m ? (m.userData.do.drag ? 'grab' : 'pointer') : ''; } });
canvas.addEventListener('pointerdown', e => { const h = find(e); if (!h) return; const d = h.object.userData.do; grip = { do: d, x: e.clientX, y: e.clientY, point: h.point }; d.down?.(grip); if (d.drag) { canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; } });
addEventListener('pointerup', e => { if (grip && Math.hypot(e.clientX - grip.x, e.clientY - grip.y) < 8) grip.do.click?.(grip); grip?.do.up?.(); grip = null; canvas.style.cursor = ''; dirty = 2; });
addEventListener('pointercancel', () => { grip?.do.up?.(); grip = null; });       // the finger turned out to be scrolling

addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); Object.assign(pointer, { x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2, seen: true, still: 0 }); }, { passive: true });

// ---------- the strip map at the top ----------
const strip = $$('#route a'), pin = $('#pin'); let here = -1;
const name = i => { strip.forEach((a, k) => a.toggleAttribute('aria-current', k === i)); $('#where').textContent = strip[i].textContent; };

// ---------- every frame ----------
let p = null, last = 0, drawn = 0, dirty = 3, time = 0, night = false; const spot = new T.Vector3();
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; if (!marks.length) return; time += dt; const [want, within] = progress(), still = calm.matches;
  if (p === null || still) { const to = still ? Math.round(want) : want; if (p !== to) dirty = 2; p = to; } else { const gap = want - p; p += Math.sign(gap) * Math.min(Math.abs(gap) * (1 - Math.exp(-dt * 7)), dt * 9); if (Math.abs(want - p) < 1e-4) p = want; }
  if (still && !dirty && now - drawn < 800) return; drawn = now; if (dirty) dirty--;       // with less motion: only after something changed, plus a slow heartbeat
  const now_ = aim(p, still ? .5 : within); if (now_ !== here) { stops[here]?.leave?.(); if (held !== null && holder === here) held = null; here = now_; name(here); stops[here].enter?.(); }
  const i = Math.min(N - 1, Math.floor(p)), trip = lerp(stops[i].hour, stops[Math.min(N - 1, i + 1)].hour, ease(p - i)), aimAt = held ?? trip; if (hour === null || still) hour = aimAt; else { let d = aimAt - hour; if (held !== null) { d = ((d % 24) + 36) % 24 - 12; } hour += d * (1 - Math.exp(-dt * 5)); } day.set(hour); const dark = U.uGlow.value > .5; if (dark !== night) { night = dark; root.toggleAttribute('data-night', dark); }
  if (held === null) clock.value = hour % 24; clockT.textContent = hhmm(day.hour); $('#auto').hidden = held === null;
  U.uTime.value = still ? 1 : time; wet += (rain - wet) * (1 - Math.exp(-dt * 3)); U.uWind.value = (stops[here].wind ?? 1) + wet * 1.6; pointer.still += dt; if (pen) { SKY.uRain.value = wet * .8; pen.last.material.uniforms.uBoil.value = still ? 0 : 1; day.hang(camera); }
  if (rain) U.uLit.value.multiplyScalar(lerp(1, .84, wet)); drive(p, dt, time); drift(time);
  birds.off = clamp(birds.off + (birds.scare ? dt * .7 : -dt * .12), 0, 1); if (birds.off === 1) birds.scare = 0; for (let k = 0; k < 16; k++) { const a = time * (.25 + rnd(k) * .2) + k * 1.7, away = ease(birds.off) * 40, bx = ride.group.position.x + Math.cos(a) * (12 + rnd(k + 2) * 16 + away) + 6; put(birds.m, k, { x: bx, y: 11 + rnd(k + 4) * 7 + away * .6 + Math.sin(time * 1.1 + k), z: -12 + Math.sin(a) * 9 - away, ry: Math.sin(a) * .7, rz: Math.sin(time * 5 + k * 2) * .22, s: .75 }); }
  stops.forEach((s, k) => { const near = Math.abs(p - k) < 1.05; s.g.visible = near || !!s.always; if (near) s.step?.(dt, time, Math.abs(p - k)); const show = near && Math.abs(p - k) < .3; for (const n of s.notes) { const v = show && n.on; if (v !== n.seen) { n.seen = v; n.n.classList.toggle('on', v); } if (v) { spot.copy(n.at).add(s.g.position).project(camera); const x = (spot.x * .5 + .5) * W, half = n.n.offsetWidth / 2 + 8, inside = clamp(x, Math.min(W / 2, Math.max(0, box.x - 16) + half), Math.max(W / 2, W - half)); n.n.style.setProperty('--tip', `${clamp(x - inside, 28 - half, half - 28).toFixed(1)}px`); n.n.style.transform = `translate(${inside.toFixed(1)}px,${((.5 - spot.y * .5) * H).toFixed(1)}px) translate(-50%,-100%)`; } } });
  pin.style.setProperty('--p', p / (N - 1)); if (pen) { pen.draw(scene, camera, look); if (!still && time > 2 && document.hasFocus()) pen.watch(dt); }
}
new ResizeObserver(measure).observe(document.body); addEventListener('resize', measure); addEventListener('scroll', () => { dirty = Math.max(dirty, 1); }, { passive: true }); phone.addEventListener('change', measure);
for (const e of ['input', 'click', 'submit']) addEventListener(e, () => { dirty = Math.max(dirty, 4); });
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); root.classList.add('still'); });
measure(); requestAnimationFrame(frame); document.fonts.ready.then(measure);
requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('up')));      // from the second frame on: things may fade now, and a lost script no longer brings the plain page
addEventListener('load', () => { if (scrollY < 2) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' }); });      // Safari can lose the jump to a linked stop on a first visit
export { stops, day, scene, camera, pen };
