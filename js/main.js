/* Drives the trip: the page scrolls as a page, and the camera, the jeep and the sun follow it from stop to stop. */
import { T } from './kit.js';
import { Lens, FADE, U } from './light.js';
import { $, $$, clamp, lerp, ease, calm, stacked, Spring, el } from './base.js';
import { GAP, CLEAR, BEND, stopX, road, ground, lamps, islands, light, jeep } from './world.js';
import { STOPS } from './stops.js';
import './page.js';

const pointer = { x: 0, y: 0, seen: false, still: 0 }, canvas = $('#model'), tags = $('#tags'), film = $('#film'), sections = $$('[data-stop]'), N = sections.length, LONG = stopX(N - 1), root = document.documentElement;
let lens; try { lens = new Lens(canvas); } catch (e) { root.classList.add('still'); console.info('No 3D here, so the coast stays a page.', e); }

// ---------- the world ----------
const FOV = 24, scene = new T.Scene(), camera = new T.PerspectiveCamera(FOV, 1, 8, 1600), ray = new T.Raycaster(), hits = [];
ground(scene, LONG); lamps(scene, LONG, x => Math.abs(x - Math.round(x / GAP) * GAP) > CLEAR); islands(scene, LONG);

const stops = sections.map((node, i) => {
  const g = new T.Group(); g.position.x = stopX(i); scene.add(g); const notes = [];
  const s = {
    i, node, g, camera, lens, pointer, $: q => $(q, node), $$: q => $$(q, node), add: (...m) => { g.add(...m); return m[0]; },
    /** Something to point at. where: a box size and place, or a mesh. what: { click, drag, down, up, hover }. */
    pick(where, what) { let m = where; if (!m.isObject3D) { m = new T.Mesh(new T.BoxGeometry(...where.size), new T.MeshBasicMaterial()); m.position.set(...where.at); m.visible = false; g.add(m); } m.userData.do = what; m.userData.stop = i; hits.push(m); return m; },
    /** Where the pointer meets the flat plane at height y, measured from this stop. */
    under(y = 0) { ray.setFromCamera(pointer, camera); const { origin: o, direction: d } = ray.ray, t = (y - o.y) / d.y; return t > 0 ? new T.Vector3(o.x + d.x * t - g.position.x, y, o.z + d.z * t) : null; },
    /** A few words on a thin line, over a point in the scene or, with 'under', below it. */
    tag(words, at, under = '') { const n = el(`<p class="tag ${under}"><span></span></p>`); n.firstChild.textContent = words; tags.append(n); const t = { n, at: new T.Vector3(...at), on: true, up: under ? 0 : -100, say(w) { n.firstChild.textContent = w; }, flash(w, long = 2200) { t.say(w); t.on = true; clearTimeout(t.id); t.id = setTimeout(() => { t.on = false; }, long); } }; notes.push(t); return t; },
  };
  return Object.assign(s, { sun: [-60, 38], pool: 40, power: 1, view: {}, park: 0, notes }, STOPS[node.dataset.stop]?.(s) || {});
});

// ---------- where the page is, as a number: 2.5 is half way from stop 2 to stop 3 ----------
// Beside the model the words stay in their place and only change (.stay in style.css). The page then has one short step from stop to stop, with the jeep parked at either end of it. In a low window they shrink a little for that, by a sixth at most. On a phone or in a lower window they scroll past, as on any page.
const PARKED = .16; let marks = [], W = 0, H = 0, box = { x: 0, y: 0, w: 1, h: 1 }, middle = 0, side = 0, step = 1, stay = false, fresh = true;
const show = i => sections.forEach((s, k) => { s.classList.toggle('off', !calm.matches && k !== i && s.classList.contains('on')); s.classList.toggle('on', k === i); });
/** The jump to a linked stop, on a first visit only: a page that is loaded again goes back to where it was by itself. */
const newcomer = performance.getEntriesByType('navigation')[0]?.type === 'navigate', land = () => { if (newcomer) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' }); };
function measure() {
  const seen = p === null && newcomer && scrollY > 2 && sections.find(s => s.getBoundingClientRect().bottom > innerHeight / 2);      // on a slow line someone may have scrolled already, in the longer page without this script
  const had = stay, words = $('.words'), tall = Math.max(...sections.map(s => { const k = $$('.words > *', s).filter(e => e.offsetHeight > 1), end = k.at(-1); return end.offsetTop + end.offsetHeight - k[0].offsetTop; }));
  stay = !stacked.matches && !root.classList.contains('still') && (innerHeight - 90) / tall > (had ? .83 : .84); root.classList.toggle('stay', stay); const fit = stay ? Math.min(1, (innerHeight - 90) / tall) : 1; root.style.setProperty('--fit', fit.toFixed(4));
  const r = canvas.getBoundingClientRect(), y = scrollY; W = r.width; H = r.height; const high = stacked.matches && H ? H * 2 : innerHeight;      // on a phone the model takes half of the smallest window, so this stays the same when the address bar comes and goes
  marks = sections.map((s, i) => { const b = s.getBoundingClientRect(); return [b.top + y + (i ? high * .2 : 0), b.bottom + y, b.top + y]; }); middle = stacked.matches ? H + (high - H) * .45 : high * .5; step = marks[1][2] - marks[0][2];      // the jeep stands from marks[i][0] to marks[i][1]. It arrives a little after the top of a stop, while the title comes up
  if (stacked.matches) { box = { x: 0, y: 56, w: W, h: Math.max(H * .7, H - 84) }; FADE.value.set(0, 0, .16); } else { side = words.offsetLeft + words.offsetWidth * fit; const left = side + 24; box = { x: left, y: 72, w: W - left - 24, h: H - 112 }; FADE.value.set((side - 90) / W, (side + 110) / W, 0); }
  camera.aspect = W / H; camera.setViewOffset(W, H, W / 2 - (box.x + box.w / 2), H / 2 - (box.y + box.h / 2), W, H); if (lens?.size(W, H)) { fresh = true; if (p !== null) lens.draw(scene, camera, look); } dirty = 3;
  if (stay !== had) p !== null ? hold() : seen ? seen.scrollIntoView({ behavior: 'instant' }) : land(); if (p === null) show(Math.round(progress()[0]));
}
function progress() {
  if (stay) { const x = clamp(scrollY / step, 0, N - 1), i = Math.min(N - 2, Math.floor(x)), f = x - i, g = clamp((f - PARKED) / (1 - 2 * PARKED)); return [i + g, f < PARKED ? .5 + f / PARKED / 2 : f > 1 - PARKED ? .5 - (1 - f) / PARKED / 2 : 1 - g]; }
  const m = scrollY + middle; if (m <= marks[0][1]) return [0, clamp((m - marks[0][0]) / (marks[0][1] - marks[0][0]))]; for (let i = 0; i < N; i++) { const [a, b] = marks[i]; if (m <= b) { if (m >= a) return [i, (m - a) / (b - a)]; const g = (m - marks[i - 1][1]) / (a - marks[i - 1][1]); return [i - 1 + g, 1 - g]; } } return [N - 1, 1];
}
/** Goes back to the place of the last picture, after every height on the page has changed. */
let place = [0, 0, 0, true]; const edge = () => stacked.matches ? H - 12 : 0;      // where a linked stop begins: scroll-padding-top in style.css
function hold() { const [want, within, y, begun] = place, i = Math.floor(want), f = want - i, [a, b, top] = marks[i]; scrollTo({ top: y < 2 ? 0 : stay ? (f ? i + PARKED + f * (1 - 2 * PARKED) : i + (within - .5) * 2 * PARKED) * step : begun ? top - edge() : (f ? lerp(b, marks[i + 1][0], f) : lerp(a, b, within)) - middle, behavior: 'instant' }); }

const nearest = v => Math.ceil(v - .5), VIEW = { x: 0, y: 3, z: -3, yaw: 0, pitch: 18, w: 34, h: 22 }, tall = Math.tan(FOV / 2 * Math.PI / 180) * 2, look = new T.Vector3(), reach = v => Math.max(v.h / tall * H / box.h, v.w / tall * H / box.w), cam = {};
/** From one stop to the next the drive starts and ends slowly. At speed it runs straight on past the stops between. */
let pace = 0; const fast = () => ease(clamp((Math.abs(pace) - 2.5) / 3)), flow = f => lerp(ease(f), f, fast());
/** part: how much of the way to its new place the camera may go now. So on a quick trip past many stops it glides, and doesn't nod at every one. */
function aim(p, within, part = 1) {
  const i = Math.min(N - 1, Math.floor(p)), j = Math.min(N - 1, i + 1), f = p - i, t = flow(f), s = stops[i], e = stops[j], a = { ...VIEW, ...s.view }, b = { ...VIEW, ...e.view }, mix = (m, n) => lerp(m, n, t), rise = Math.sin(f * Math.PI);
  const to = { y: mix(a.y, b.y), z: mix(a.z, b.z), yaw: mix(a.yaw, b.yaw) + (within - .5) * 4 * (1 - rise), pitch: mix(a.pitch, b.pitch) + rise * 4, far: mix(reach(a), reach(b)) * (1 + rise * .1), rise, pool: mix(s.pool, e.pool), power: mix(s.power, e.power) * (1 - rise * .2), from: mix(s.sun[0], e.sun[0]), up: mix(s.sun[1], e.sun[1]) };
  for (const k in to) cam[k] = part < 1 ? lerp(cam[k], to[k], part) : to[k];
  const yaw = cam.yaw * Math.PI / 180, pitch = cam.pitch * Math.PI / 180, far = cam.far; look.set(mix(stopX(i) + a.x, stopX(j) + b.x), cam.y, cam.z); camera.position.set(look.x + Math.sin(yaw) * Math.cos(pitch) * far, look.y + Math.sin(pitch) * far, look.z + Math.cos(yaw) * Math.cos(pitch) * far); camera.lookAt(look); camera.updateMatrixWorld(); U.uFog.value.set(far * 1.12, far * 1.12 + 210); U.uPool.value.set(look.x, look.z, cam.pool, cam.power);
  if (stay) FADE.value.set((side + 100 * cam.rise - 90) / W, (side + 70 * cam.rise + 110) / W, 0);      // what leaves goes dark before it gets behind the words
  return nearest(p);
}

// ---------- the jeep ----------
const ride = jeep(); scene.add(ride.group); let was = null;
/** On the way back it reverses: turning round swept its headlights over the model. */
function drive(p) { const i = Math.min(N - 1, Math.floor(p)), j = Math.min(N - 1, i + 1), x = lerp(stopX(i) + stops[i].park, stopX(j) + stops[j].park, flow(p - i)), v = was === null ? 0 : x - was, g = ride.group; was = x; g.position.set(x, -.16, road(x) - 1.35); g.rotation.y = -1.3 * BEND * Math.cos(x * BEND + .6); ride.wheels.forEach(w => { w.rotation.z -= v / .57; }); const c = Math.cos(g.rotation.y), d = Math.sin(g.rotation.y); U.uHeadAt.value.set(g.position.x + c * 2.1, 1.1, g.position.z - d * 2.1); U.uHeadTo.value.set(c, -.13, -d).normalize(); }

// ---------- pointing at things ----------
const at = new T.Vector2(); let over = null, grip = null;
const find = e => { const r = canvas.getBoundingClientRect(); at.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(at, camera); return ray.intersectObjects(hits.filter(h => h.userData.stop === here && !h.userData.off), false)[0]; };
const hand = (m, grab = 'grab') => { const d = m?.userData.do; canvas.style.cursor = !d || d.plain ? '' : d.drag ? grab : 'pointer'; };
canvas.addEventListener('pointermove', e => { dirty = Math.max(dirty, 1); if (grip) { const x = e.clientX - grip.x, y = e.clientY - grip.y; if (e.pointerId !== grip.id || grip.waits && (Math.abs(x) < 6 || Math.abs(x) < Math.abs(y))) return; if (grip.waits) { grip.waits = false; grip.do.down?.(grip); } return grip.do.drag?.(x, y); } const m = find(e)?.object || null; if (m !== over) { over?.userData.do.hover?.(false); over = m; m?.userData.do.hover?.(true); hand(m); } });
canvas.addEventListener('pointerdown', e => { const h = !grip && !e.button && !e.ctrlKey && find(e); if (!h) return; const d = h.object.userData.do; grip = { id: e.pointerId, do: d, x: e.clientX, y: e.clientY, waits: e.pointerType !== 'mouse' }; if (!grip.waits) d.down?.(); if (d.drag) { canvas.setPointerCapture(e.pointerId); hand(h.object, 'grabbing'); } });      // a finger or a pen may only want to scroll: it takes hold once it moves sideways or taps
addEventListener('pointerup', e => { if (grip && grip.id !== e.pointerId) return; if (grip && Math.hypot(e.clientX - grip.x, e.clientY - grip.y) < 8) { if (grip.waits) grip.do.down?.(grip); grip.do.click?.(); } grip?.do.up?.(); grip = null; if (e.target !== canvas) { over?.userData.do.hover?.(false); over = null; } hand(over); dirty = 2; });
canvas.addEventListener('pointerleave', () => { if (grip) return; over?.userData.do.hover?.(false); over = null; canvas.style.cursor = ''; });
addEventListener('pointercancel', e => { if (grip?.id !== e.pointerId) return; grip.do.up?.(); grip = null; });       // the finger turned out to be scrolling
for (const type of ['pointermove', 'pointerdown']) addEventListener(type, e => { const r = canvas.getBoundingClientRect(); if (r.width) Object.assign(pointer, { x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2, seen: e.pointerType === 'mouse', still: 0 }); }, { passive: true, capture: true });      // a finger that lands doesn't move first

// ---------- the line at the top ----------
const route = $$('#route a'), pin = $('#pin'); let here = -1, shown = -2;
const name = i => { route.forEach((a, k) => k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); $('#where').firstChild.data = route[i].textContent; };

// ---------- every frame ----------
const SPEED = 12; let p = null, last = 0, drawn = 0, dirty = 3, time = 0, count = 0; const unseen = [...stops], spot = new T.Vector3(), sway = new Spring(0, 8, 6), lift = new Spring(0, 8, 6);
let awake = 0; for (const e of ['pointermove', 'pointerdown', 'touchmove', 'scroll', 'input', 'click', 'keydown', 'resize']) addEventListener(e, () => { awake = performance.now(); }, { passive: true, capture: true });
function frame(now) {
  requestAnimationFrame(frame); const rests = now - awake > 15000 && scrollY === place[2] && !stops[nearest(p)].busy?.(); if (rests && now - last < 28) return;      // nobody has touched anything for a while: half as many pictures do, and spare the battery
  const still = calm.matches, dt = still ? Math.min(1, (now - drawn) / 1000) : Math.min(.05, (now - last) / 1000); last = now; if (!marks.length || film.open) return; const [want, within] = progress(); place = [want, within, scrollY, stay ? want % 1 === 0 : Math.abs(marks[Math.floor(want)][2] - scrollY - edge()) < 40];
  const first = p === null;
  if (first || still) { const to = still ? nearest(want) : want; if (p !== to) dirty = 2; p = to; pace = 0; } else { const gap = clamp(p - want, -1.5, 1.5), goal = p - gap, push = (pace + SPEED * gap) * dt, left = Math.exp(-SPEED * dt); p = goal + (gap + push) * left; pace = (pace - SPEED * push) * left; if (Math.abs(want - p) < 1e-4 && Math.abs(pace) < 1e-3) { p = want; pace = 0; } }      // it starts and stops softly, as a weight on a spring does
  if (still && !dirty && now - drawn < 800) return; drawn = now; time += dt; if (dirty) dirty--;       // with less motion: only after something changed, plus a slow heartbeat
  // while the page rests, each stop is drawn once behind this one, so that none has to be loaded on arrival
  if (unseen.length && p === want && ++count % 9 === 0) { const s = unseen.shift(); if (!s.g.visible) { const kept = { ...cam }; s.g.visible = true; aim(s.i, .5); lens?.draw(scene, camera, look); Object.assign(cam, kept); } }
  const now_ = aim(p, still ? .5 : within, first || still || fresh ? 1 : 1 - Math.exp(-dt * lerp(7, 3, fast()))); fresh = false; if (now_ !== here) { stops[here]?.leave?.(); here = now_; name(here); stops[here].enter?.(); }
  const said = nearest(want) === here ? here : -1; if (said !== shown) show(shown = said);      // on a long trip the words wait for the stop where it ends
  sway.to = pointer.seen ? pointer.x * 13 : 0; lift.to = pointer.seen ? pointer.y * 5 : 0; pointer.still += dt; U.uTime.value = still ? 1 : time; drive(p);
  stops.forEach((s, k) => { const near = Math.abs(p - k) < 1.05; if (s.g.visible && !near) s.gone?.(); s.g.visible = near; if (near) s.step?.(dt, time, Math.abs(p - k)); const show = k === shown && Math.abs(p - k) < .3; for (const n of s.notes) { const v = show && n.on; if (v !== n.seen) { n.seen = v; n.n.classList.toggle('on', v); } if (v) { spot.copy(n.at).add(s.g.position).project(camera); const half = n.n.offsetWidth / 2 + 8, x = clamp((spot.x * .5 + .5) * W, half, W - half), y = Math.max((.5 - spot.y * .5) * H, box.y + n.n.offsetHeight); n.n.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,${n.up}%)`; } } });
  const lead = stops.find(s => s.lamp && Math.abs(p - s.i) < 1); light([cam.from, cam.up], [sway.step(dt), lift.step(dt)], lead && Object.assign(lead.lamp, { k: lead.lamp.on * (1 - ease(clamp(Math.abs(p - lead.i) * 1.6))) }));
  pin.style.setProperty('--p', p / (N - 1)); if (lens) { if (!still && !rests && time > 2 && document.hasFocus()) lens.watch(dt); lens.draw(scene, camera, look); }
}
const sizes = new ResizeObserver(measure); sizes.observe(document.body); sizes.observe($('.words > p:not([class])', sections[1]));      // a paragraph too: beside the model the page keeps its height when someone makes the text larger
let low = innerHeight; addEventListener('resize', () => {
  const [, end] = marks[N - 1] || [0, 0], was = stay, w = W, h = low; low = innerHeight; measure(); if (p === null || Math.abs(marks[N - 1][1] - end) <= 1) return; hold();
  const f = document.activeElement, s = low < h && W === w && f.matches('[type=text], textarea') && f.closest('[data-stop]');      // lower but not narrower: that was a keyboard, and the field stays in view
  if (s && Math.abs(sections.indexOf(s) - nearest(place[0])) < (was ? 1 : 2)) (stay ? s : f).scrollIntoView({ block: stay ? 'start' : 'center', behavior: 'instant' });
});
addEventListener('scroll', () => { dirty = Math.max(dirty, 1); if (p === null) show(Math.round(progress()[0])); }, { passive: true }); stacked.addEventListener('change', measure);
// the Tab key brings a stop's words along. A window that is looked at again gives the same control its focus once more: that moves nothing
let held = null; addEventListener('focusin', e => { const s = stay && e.target !== held && e.target.closest('[data-stop]'); held = e.target; if (s && !s.classList.contains('on')) s.scrollIntoView({ behavior: 'instant' }); }); $('main').addEventListener('transitionend', e => { if (e.target.matches('.words')) e.target.parentNode.classList.remove('off'); });      // at once, because typing stops a smooth scroll half way. The camera glides anyway
// one press of Page Down, Page Up or Space is one stop: the browser's own jump is a little longer than a step, so it left some out
let aimed = 0, pressed = -1e4; for (const type of ['wheel', 'click', 'touchmove']) addEventListener(type, () => { pressed = -1e4; }, { passive: true });      // quick presses add up, until something else moves the page
const left = n => { const s = n.closest('[data-stop]'); return s === sections[nearest(scrollY / step)] ? null : s; };      // the stop of a control, if the page has gone on since
addEventListener('beforeinput', e => { if (stay) left(e.target)?.scrollIntoView({ behavior: 'instant' }); });      // someone types on after a look at another stop: the field comes back first
addEventListener('keydown', e => {
  const way = { ' ': e.shiftKey ? -1 : 1, PageDown: 1, PageUp: -1, Home: -N, End: N }[e.key], box = e.target.matches('textarea'); if (!way || !stay || film.open || e.isComposing || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
  const use = e.key === ' ' ? 'button, input:not([type=range]), select, textarea' : way % N ? '[type=range], textarea' : 'input:not([type=radio]), select, textarea'; if ((!left(e.target) || box && e.key === ' ') && e.target.closest(use)) return;      // the control on screen has a use for this key itself
  e.preventDefault(); if (!box) e.target.blur();      // or the next Space would press a button that is out of sight by then. Only a message may go on later
  const now = performance.now(); if (e.repeat && now - pressed < 350) return; aimed = clamp((now - pressed < 900 ? aimed : nearest(scrollY / step)) + way, 0, N - 1); pressed = now; scrollTo({ top: aimed * step, behavior: way % N ? 'auto' : 'instant' });      // the camera takes its time anyway
});
for (const e of ['input', 'click', 'submit']) addEventListener(e, () => { dirty = Math.max(dirty, 4); });
// a phone short of memory can drop the model and give it back later: until then the page is plain, at the same stop
const plain = on => { const s = sections[Math.max(0, here)]; root.classList.toggle('still', on); pointer.seen = false; measure(); fresh = true; s.scrollIntoView({ behavior: 'instant' }); };
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); plain(true); }); canvas.addEventListener('webglcontextrestored', () => plain(false));
measure(); document.fonts.ready.then(measure); document.fonts.addEventListener('loadingdone', measure); (lens ? lens.warm(scene, camera) : Promise.resolve()).then(() => requestAnimationFrame(now => { measure(); last = now; frame(now); canvas.classList.add('on'); }));
requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('up')));      // from the second frame on: things may fade now, and a lost script no longer brings the plain page
addEventListener('load', () => { if (scrollY < 2) land(); });      // Safari can lose the jump to a linked stop on a first visit
export { stops, scene, camera, lens };
