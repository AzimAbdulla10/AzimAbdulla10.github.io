/* Live Packet NIDS as a harbour. Boats are packets, berths are ports, and the tower lights up when something is wrong. */
import { Kit, kit, put, dye, word, WHITE, GREY, INK, YELLOW } from '../kit.js';
import { clamp, lerp, ease, calm } from '../base.js';

const PORTS = [22, 25, 53, 80, 110, 143, 443, 3306, 8080, 8443], X = i => -12.6 + i * 2.8, DOCK = -1, FAR = -40, ROW = 2.9, TOWER = [7.8, -18.2], OUT = 5, DOWN = .9, MAX = 56, UP = Math.PI / 2, any = (a, b) => a + Math.random() * (b - a);
const CROWD = [1, 3, 4, 5].flatMap((n, row) => Array.from({ length: n }, (_, i) => ({ berth: 3, dx: (i - (n - 1) / 2) * 1.5, row })));
/** Staged: the boats that come, after how many of them the tower lights up, and its words. */
const VISIT = {
  scan: [() => PORTS.map((_, i) => ({ berth: i, wait: i * .34, stay: .5 })), 6, 'A port scan', 'Port scan, trying every port'],
  flood: [() => CROWD.map((b, i) => ({ ...b, wait: i * .13 })), 10, 'A SYN flood', 'SYN flood, crowding one port'],
  slow: [() => [4, 8, 1, 6, 3, 9, 0, 5, 7, 2].map((berth, i) => ({ berth, wait: i * .42 })), 10, 'A slow DDoS', 'Slow DDoS, filling every port'],
  odd: [() => [{ berth: 5, odd: true }], 1, 'Something strange', 'Strange traffic, unlike the rest'],
};

export default function harbour(s) {
  s.add(kit(k => {
    // the basin, open to the sea, and the quay with its berths
    k.box(28.8, .8, 18.6, INK, { z: -8.9, y: -.77, r: 0 }).box(13, .8, 9, INK, { z: -22.6, y: -.77, r: 0 }).box(29.2, .7, 1.4, WHITE, { z: 1.1 }); for (const a of [-1, 1]) k.box(.4, 1.2, 18.8, WHITE, { x: a * 14.4, z: -9, y: -.75 }).box(8, 1.2, .4, WHITE, { x: a * 10.6, z: TOWER[1], y: -.75 });
    for (let i = 0; i < 11; i++) k.box(.13, .32, 2.9, GREY, { x: X(i) - 1.4, z: -1 });
    k.in({ x: TOWER[0], z: TOWER[1] }).box(2.6, 1.45, 2.6, WHITE, { y: -.75 }).cyl(.52, .4, 4.8, WHITE, { y: .7 }).cyl(1.3, 1.3, .16, WHITE, { y: 5.5 }).cyl(.95, .95, 1, INK, { y: 5.66, r: 0 }).cyl(1.3, 1.3, .16, WHITE, { y: 6.66 }).cyl(.07, .07, .4, GREY, { y: 6.8 }).out();
  }));
  PORTS.forEach((p, i) => { const m = s.add(word(String(p), 2.8, 1.5, { bg: null, fg: WHITE, size: p > 999 ? .58 : .68 })); m.rotation.x = -UP; m.position.set(X(i), .02, 2.95); });
  const [dim, lit] = [[GREY, 0], [YELLOW, 1]].map(([c, glow]) => { const m = s.add(kit(k => k.ball(.46, c, { glow }))); m.position.set(TOWER[0], 7.55, TOWER[1]); return m; });
  const hull = [[-.55, 1.15], [.55, 1.15], [.55, -.2], [0, -1.25], [-.55, -.2]], hulls = s.add(new Kit().cut(hull, .55, WHITE, { rx: -UP, y: .275, tint: 1 }).box(.64, .42, .72, WHITE, { y: .55, z: -.55, tint: 1 }).many(MAX)), drums = s.add(new Kit().cyl(1.2, 1.2, 1.5, WHITE, { tint: 1 }, 48).cyl(.5, .5, 1, WHITE, { y: 1.5, tint: 1 }, 32).many(3)); for (const m of [hulls, drums]) for (let i = 0; i < m.count; i++) put(m, i, null);

  const q = s.$, say = q('#n-say'), ask = q('#n-send'), note = s.tag('', [TOWER[0], 8.1, TOWER[1]]), boats = Array(MAX).fill(null), at = i => boats.filter(b => b && !b.out && b.berth === i); let job = null, gap = 1, odd = 0;
  function send({ berth, dx = 0, wait = 0, ...o }, z = DOCK) {
    const i = boats.indexOf(null); if (i < 0) return; const x = X(berth) + dx, lane = o.job?.flood ? x + 1.4 : x * .46, b = boats[i] = { berth, x, z, lane, px: lane, pz: FAR, t: -wait, stay: Infinity, long: o.job ? 3.6 : 6.5, k: odd, ...o }; if (b.odd) { odd = (odd + 1) % 3; put(hulls, i, null); } tint(b, i, WHITE);
  }
  const tint = (b, i, c) => b.odd ? dye(drums, b.k, c) : dye(hulls, i, c), far = b => b.out ? b.from * (b.job ? 1 : 1 - clamp(b.t / OUT) ** 1.6) : 1 - (1 - clamp(b.t / b.long)) ** 1.8;
  const go = b => { b.from = far(b); b.t = 0; b.out = true; }, away = () => boats.forEach(b => { if (b?.job && !b.out) go(b); });
  /** Where a boat is, u of the way in from the sea: through the gap first, then to its berth. No two ways in cross, and on its way out it keeps to the right of them. */
  const spot = (b, u) => { const z = lerp(FAR, b.z, u), a = ease(clamp((z + 17.8) / (b.z + 15.5))); return [lerp(b.lane, b.x, a) + (b.out && !b.job ? lerp(.65, 1.4, a) * ease(clamp((1 - u) * 8)) : 0), z]; };
  function fire() {
    if (job && !job.seen) return; ask.setAttribute('aria-disabled', true); away(); const [list, need, name, words] = VISIT[q('[name="n-kind"]:checked').value]; job = { need, name, words, flood: list === VISIT.flood[0], got: 0, seen: 0 };
    const rank = PORTS.map((_, i) => at(i).length), clear = job.flood ? Math.max(0, ...boats.map(b => b?.out && !b.job ? 2 - b.t : 0)) : 0; list().forEach(o => send({ ...o, wait: (o.wait || 0) + clear, job }, DOCK - (rank[o.berth] + (o.row || 0)) * ROW - (o.odd ? .1 : 0))); say.textContent = `${name} is on its way.`;
  }
  ask.addEventListener('click', fire); s.pick({ size: [29, .6, 19], at: [0, .3, -9] }, { click: fire }); s.pick({ size: [3, 8.6, 3], at: [TOWER[0], 4.3, TOWER[1]] }, { click: fire });
  [1, 6, 8].forEach((berth, i) => send({ berth, stay: 1 + i * 1.4, wait: -5 - i * .8 }));
  return {
    sun: [-70, 34], pool: 46, park: 8, view: { x: .9, y: 2.8, z: -6.4, yaw: -13, pitch: 31, w: 33.5, h: 22 },
    step(dt) {
      const still = calm.matches; if (!still && (gap -= dt) < 0) { gap = 1.7; const open = PORTS.map((_, i) => i).filter(i => i < 9 && !boats.some(b => b && (b.berth === i || b.out && b.berth === i - 1)) && !(job?.flood && i < 7)); if (open.length && boats.filter(b => b && !b.job).length < 6) send({ berth: open[Math.floor(any(0, open.length))], stay: any(1.5, 3.5) }); }
      boats.forEach((b, i) => {
        if (!b) return; const ahead = b.t < 0 || b.in || b.out ? 99 : Math.min(99, ...boats.map(o => o && !o.in && !o.out && o.pz > b.pz && Math.abs(o.px - b.px) < 1.2 ? o.pz - b.pz : 99)); // slower behind another that is still coming in
        b.t += still ? 99 : dt * clamp((ahead - 2.5) / 1.5); if (b.out && b.t > (b.job ? DOWN : OUT)) { put(b.odd ? drums : hulls, b.odd ? b.k : i, null); boats[i] = null; return; }
        if (!b.out && b.t > b.long) { if (!b.in) { b.in = true; if (b.job && b.job === job) job.got++; } if (!still && b.t > b.long + b.stay && (b.job || !job && !boats.some(o => o && !o.in && !o.out && o.berth === b.berth + 1))) go(b); }
        const u = far(b), [x, z] = spot(b, u), [x2, z2] = spot(b, u + .01), turn = b.out && !b.job ? -Math.PI * ease(clamp((b.t / OUT - .16) * 3)) : 0; b.px = x; b.pz = z;
        put(b.odd ? drums : hulls, b.odd ? b.k : i, { x, y: lerp(-.72, .03, clamp((z + 33) / 6)) - (b.out && b.job ? ease(clamp(b.t / DOWN)) * 1.1 : 0), z, ry: Math.atan2(x2 - x, z2 - z) + turn, s: clamp(u * 9) });
      });
      if (job && !job.seen && job.got >= job.need) { job.seen = 3; ask.setAttribute('aria-disabled', false); note.say(job.words); say.textContent = `${job.name}, and the alarm went off.`; boats.forEach((b, i) => { if (b?.job === job) tint(b, i, YELLOW); }); }
      if (job?.seen > 0 && !still && (job.seen -= dt) <= 0) { away(); job.seen = -1; }
      if (job?.seen < 0 && !boats.some(b => b?.job)) { job = null; say.textContent = 'Only ordinary traffic again.'; }
      note.on = lit.visible = !!job?.seen; dim.visible = !lit.visible;
    },
  };
}
