/* Leave Management as December on a beach: a parasol on every day you want off. The request runs to the manager, then to the admin, and they open. */
import { T, Kit, kit, put, dye, word, WHITE, GREY, YELLOW } from '../kit.js';
import { LIGHT, paint } from '../light.js';
import { clamp, lerp, ease, Spring, calm } from '../base.js';

const UP = Math.PI / 2, X = n => -13.4 + n % 7 * 3.35, Z = n => -12.2 + Math.floor(n / 7) * 3.75, SIDE = 8.2, UNDER = 1.95, LINE = Z(15) + UNDER, DESK = [10.9, 15.2];      // the 1st is a Tuesday, so day n stands at place n in weeks from Monday
const START = 'Pick the first and last day you want off, then ask.';
/** The roof is one cone that is squeezed or spread, so its sides are measured again in the picture. */
const cloth = paint({ frag: LIGHT + 'void main() { vec3 n = normalize(cross(dFdx(vW), dFdy(vW))); if (dot(n, cameraPosition - vW) < 0.) n = -n; oC = vec4(lit(vC, n, 0.), 1.); }' });

export default function leave(s) {
  const flat = (text, w, h, x, z, o) => { const m = s.add(word(text, w, h, { bg: null, fg: WHITE, ...o })); m.rotation.x = -UP; m.position.set(x, .02, z); };
  for (let n = 1; n < 32; n++) flat(String(n), 1.8, 1.2, X(n), Z(n) + 1.05, { size: .9 }); ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach((d, i) => flat(d, 1.6, 1.2, X(i), Z(1) - 2.6, { size: .9, fg: '#8b93a3' })); ['Manager', 'Admin'].forEach((w, i) => flat(w, 4.4, 1.4, DESK[i], LINE + 1.45, { size: .8 }));
  s.add(kit(k => {
    k.box(DESK[1] - SIDE, .03, .07, GREY, { x: (DESK[1] + SIDE) / 2, z: LINE, r: 0 }).box(.07, .03, Z(28) - Z(1) + .07, GREY, { x: SIDE, z: LINE, r: 0 });
    for (const x of DESK) k.cyl(.62, .62, .14, WHITE, { x, z: LINE - 1 }).cyl(.1, .1, 4, WHITE, { x, z: LINE - 1 }, 20);
  }));
  const plates = s.add(new Kit().cyl(.95, .95, .16, WHITE, { rx: UP - .5, tint: 1 }, 56).many(2)); DESK.forEach((x, i) => put(plates, i, { x, y: 4, z: LINE - 1 }));
  const poles = new Kit().cyl(.05, .05, 1, WHITE, { r: 0 }, 12).many(31), roofs = new Kit().cyl(1, 0, 1, YELLOW, { y: -1 }, 10).many(31, cloth); s.add(poles, roofs);
  const ball = s.add(kit(k => k.ball(.36, YELLOW, { y: .36 }))), days = Array.from({ length: 31 }, () => ({ up: new Spring(0, 40, 11), wide: new Spring(0, 22, 9.6) }));

  const q = s.$, from = q('#l-from'), to = q('#l-to'), ok = q('#l-ok'), note = s.tag('', [0, 5.1, LINE - 1]), P = new T.Vector3();
  let a, b, stage, first = 0, clock = 0, path;      // stage: 0 choosing, 1 on the way to the manager, 2 to the admin, 3 approved
  for (const l of [from, to]) l.innerHTML = Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}">${i + 1} December</option>`).join('');
  const span = () => a === b ? `${a} December` : `${a} to ${b} December`, line = (...p) => { const c = new T.CurvePath(); for (let i = 1; i < p.length; i++) c.add(new T.LineCurve3(new T.Vector3(p[i - 1][0], 0, p[i - 1][1]), new T.Vector3(p[i][0], 0, p[i][1]))); return c; };
  const second = line([DESK[0], LINE], [DESK[1], LINE]);
  /** Takes the request one step further and says so. */
  function reach(n, words) {
    stage = n; clock = 0; ok.setAttribute('aria-disabled', !!n); DESK.forEach((_, i) => dye(plates, i, n > i + 1 ? YELLOW : WHITE)); note.on = n > 1; if (n > 1) { note.say(n > 2 ? 'Approved' : 'The manager says yes'); note.at.x = DESK[n - 2]; }
    q('#l-say').textContent = words || [`${span()}. Now ask for leave.`, 'Sent to the manager.', 'The manager said yes. Now the admin.', `Approved. You're off ${a === b ? 'on' : 'from'} ${span()}.`][n];
  }
  function choose(x, y, words) { a = x; b = y; from.value = a; to.value = b; reach(0, words); }
  from.addEventListener('change', () => { first = 0; choose(+from.value, Math.max(+from.value, b)); }); to.addEventListener('change', () => { first = 0; choose(Math.min(a, +to.value), +to.value); });
  ok.addEventListener('click', () => { if (stage) return; first = 0; const z = Z(b) + UNDER; path = line([X(b), z], [SIDE, z], [SIDE, LINE], [DESK[0], LINE]); reach(calm.matches ? 3 : 1); }); q('#l-new').addEventListener('click', () => { first = 0; choose(14, 18, START); });
  for (let n = 1; n < 32; n++) s.pick({ size: [3.2, 1.2, 3.5], at: [X(n), .6, Z(n) + .3] }, { click: () => { const one = first; first = one ? 0 : n; one ? choose(Math.min(one, n), Math.max(one, n)) : choose(n, n, `From ${n} December. Now tap the last day.`); } });
  choose(14, 18, START);
  return {
    sun: [-66, 42], pool: 46, park: -9.2, view: { x: 1, y: .4, z: -4.4, yaw: 4, pitch: 37, w: 34.5, h: 22 },
    step(dt) {
      clock += dt; const way = stage === 1 ? path : second, long = stage === 1 ? Math.max(1.6, path.getLength() / 9) : 1.3, u = stage > 2 ? 1 : ease(clamp((clock - (stage === 2 ? .8 : 0)) / long));
      ball.visible = stage > 0; if (stage) { way.getPointAt(u, P); ball.position.copy(P); ball.scale.setScalar(stage === 1 ? clamp(clock * 4) : 1); } if (stage && stage < 3 && u === 1) reach(stage + 1);
      const gap = Math.min(.24, 2.4 / (b - a + 1));
      days.forEach(({ up, wide }, i) => { const n = i + 1, on = n >= a && n <= b; up.to = on ? 1 : 0; wide.to = on && stage === 3 && (calm.matches || clock > .3 + (n - a) * gap) ? 1 : 0; const u = clamp(up.step(dt)), v = clamp(wide.step(dt)), r = lerp(.2, .72, v) * u; put(poles, i, u > .04 && { x: X(n), z: Z(n), s: [1, 1.25 * u, 1] }); put(roofs, i, u > .04 && { x: X(n), y: 1.17 * u, z: Z(n), s: [r, lerp(.92, .32, v) * u, r] }); });
    },
  };
}
