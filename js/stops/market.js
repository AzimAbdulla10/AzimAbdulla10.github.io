/* Spendly. A bank message on a phone becomes a coin, and the coin goes to the tray where it belongs. */
import { Kit, kit, put, dye, board, word, T, WHITE, INK, YELLOW, FONT } from '../kit.js';
import { clamp, lerp, ease, Spring, calm } from '../base.js';

const MESSAGES = [            // made up: the message, then amount, shop and tray; the ones without are no payment
  ['You paid ₹350 at Corner Cafe', 350, 'Corner Cafe', 'Food'], ['You paid ₹180 to City Cabs', 180, 'City Cabs', 'Transport'], ['Your login code is 4829. Keep it to yourself.'], ['You paid ₹1,260 at Green Grocer', 1260, 'Green Grocer', 'Groceries'], ['You paid ₹199 to Tune Club', 199, 'Tune Club', 'Subscriptions'],
  ['Your salary has arrived.'], ['You paid ₹35 at Tea Stall', 35, 'Tea Stall', 'Food'], ['You paid ₹420 at Hill Pharmacy', 420, 'Hill Pharmacy', 'Health'], ['You paid ₹640 at Beach Cinema', 640, 'Beach Cinema', 'Entertainment'], ['Half price on shoes, this weekend only!'], ['You paid ₹2,400 at Shoe Shed', 2400, 'Shoe Shed', 'Shopping']];
const START = { Food: 9, Groceries: 13, Transport: 6, Shopping: 10, Travel: 16, Health: 3, Utilities: 5, Entertainment: 4, Subscriptions: 2, Other: 1 }, NAMES = Object.keys(START), MOST = 18;      // the full trays stand in the back row, so they hide nobody
const UP = Math.PI / 2, THICK = .27, W = 5, H = 10.2, PX = -12, PZ = -4.6, TURN = .16, spot = c => { const i = NAMES.indexOf(c), back = i < 5; return [(back ? -3.6 : -6) + (i % 5) * 4.9, back ? -10 : -2.2]; };
const round = (w, h, r) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([a, b], q) => Array.from({ length: 11 }, (_, i) => { const t = (q + i / 10) * UP; return [a * (w / 2 - r) + Math.cos(t) * r, b * (h / 2 - r) + Math.sin(t) * r]; }));

export default function market(s) {
  s.add(kit(k => {
    k.cut(round(W, H, .75), .6, WHITE, { x: PX, y: H / 2, z: PZ, ry: TURN });
    for (const c of NAMES) { const [x, z] = spot(c); k.cyl(1.7, 1.7, .34, WHITE, { x, z }, 56).cyl(1.5, 1.5, .02, '#5d6573', { x, z, y: .34, r: 0 }, 56); }
  }));
  const trays = NAMES.map(c => { const [x, z] = spot(c), m = word(c, 4.8, 1, { bg: null, fg: WHITE, size: .72, ppu: 80 }); m.rotation.x = -UP; m.scale.y = 1.5; m.position.set(x, .02, z + 2.55); s.add(m); return s.pick({ size: [4.4, 4, 5], at: [x, 1.8, z + .6] }, { click: () => move(c) }); });      // drawn long, like letters on a road, so they read from here
  const glass = s.add(board(W - .4, H - .4, face, { ppu: 90, glow: 1 })); glass.position.set(PX + Math.sin(TURN) * .31, H / 2, PZ + Math.cos(TURN) * .31); glass.rotation.y = TURN; s.pick({ size: [W + .6, H + .4, 1.6], at: [PX, H / 2, PZ] }, { click: () => send() });
  const disc = new Kit().cyl(1.12, 1.12, THICK - .02, WHITE, { tint: 1 }, 32), stacks = disc.many(NAMES.length * MOST), coin = s.add(kit(k => k.cyl(1.12, 1.12, THICK - .02, YELLOW, {}, 48))); s.add(stacks);

  const q = s.$, say = q('#s-say'), pick = q('#s-cat'), learned = {}, coins = NAMES.flatMap(c => Array(START[c]).fill(c)), dim = new Spring(0, 30, 11), ready = new Spring(1, 40, 13), from = new T.Vector3(), to = new T.Vector3(), over = new T.Vector3(); let at = 0, last = null, fly = null, drawn = 0, wait = 0; pick.innerHTML = NAMES.map(c => `<option>${c}</option>`).join('');
  const money = v => '₹' + v.toLocaleString('en-IN'), high = c => .36 + coins.filter(v => v === c).length * THICK;
  function face(c, w, h) {
    c.clearRect(0, 0, w, h); c.fillStyle = INK; c.beginPath(); c.roundRect(0, 0, w, h, 50); c.fill(); c.fillStyle = `rgb(${[93, 101, 115].map(v => Math.round(lerp(255, v, dim.v)))})`; c.font = `500 66px ${FONT}`; c.textBaseline = 'alphabetic';
    let row = '', y = 128; for (const t of MESSAGES[at][0].split(' ')) { if (row && c.measureText(row + t).width > w - 76) { c.fillText(row, 42, y); row = ''; y += 80; } row += t + ' '; } c.fillText(row, 42, y);
  }
  /** Every coin on its stack. Only the newest one is yellow. */
  function stack() { const n = {}; for (let i = 0; i < stacks.count; i++) { const c = coins[i]; if (!c) { put(stacks, i, null); continue; } const [x, z] = spot(c); n[c] = (n[c] || 0) + 1; put(stacks, i, { x, z, y: .36 + (n[c] - 1) * THICK }); dye(stacks, i, last && !fly && i === coins.length - 1 ? YELLOW : WHITE); } }
  const go = (x, y, z, cat, turn, words) => { const [tx, tz] = spot(cat); from.set(x, y, z); to.set(tx, high(cat), tz); over.set(lerp(x, tx, .62), Math.max(y, to.y) + 6.5, lerp(z, tz, .62)); fly = { t: 0, turn, cat, words }; stack(); if (calm.matches) land(); };
  function land() { const { cat, words } = fly; fly = null; coins.push(cat); if (coins.filter(c => c === cat).length > MOST) coins.splice(coins.indexOf(cat), 1); stack(); pick.value = cat; q('#s-move').hidden = false; say.textContent = words; }
  /** Nothing left to move: the newest coin is one of many again. */
  const rest = words => { last = null; stack(); q('#s-move').hidden = true; say.textContent = words; };
  function send() {
    if (fly) land(); const [, amount, shop, tray] = MESSAGES[at]; if (!shop) { rest('Not a payment, so nothing is added.'); dim.to = 1; ready.to = 0; return; }
    const cat = learned[shop] || tray; last = { shop, cat }; go(PX + Math.sin(TURN) * .32, 2, PZ + Math.cos(TURN) * .32, cat, UP, `${money(amount)} at ${shop} goes to ${cat}.`); ready.v = ready.to = 0; wait = calm.matches ? .01 : 1.4;
  }
  function move(c) { if (fly) land(); if (!last || last.cat === c) return; const old = last.cat, [x, z] = spot(old); coins.pop(); last.cat = learned[last.shop] = c; go(x, high(old), z, c, 0, `Moved to ${c}. The next one from ${last.shop} goes there too.`); }
  const show = i => { at = i; dim.v = dim.to = drawn = 0; ready.to = 1; q('#s-text').textContent = MESSAGES[at][0]; glass.redraw(); };
  q('#s-send').addEventListener('click', send); q('#s-next').addEventListener('click', () => { if (fly) land(); rest(''); show((at + 1) % MESSAGES.length); }); pick.addEventListener('change', () => move(pick.value)); show(0); stack();
  return {
    sun: [-36, 43], pool: 42, park: -10.5, view: { x: 1, y: 1.4, z: -4.4, yaw: -10, pitch: 31, w: 34, h: 21 },
    leave() { if (fly) land(); },
    step(dt) {
      for (const m of trays) m.userData.off = !last;
      if (Math.abs(dim.step(dt) - drawn) > .03) { drawn = dim.v; glass.redraw(); }
      if (wait > 0 && (wait -= dt) <= 0 && MESSAGES[at][2]) ready.to = 1;
      const out = ready.step(dt), u = fly ? clamp((fly.t += dt) / 1.7) : 0;
      if (fly) { const e = ease(u), f = 1 - e; coin.position.set(f * f * from.x + 2 * f * e * over.x + e * e * to.x, f * f * from.y + 2 * f * e * over.y + e * e * to.y, f * f * from.z + 2 * f * e * over.z + e * e * to.z); coin.rotation.set(fly.turn * (1 - ease(clamp(u * 1.5))), TURN * (1 - e), 0, 'YXZ'); if (u === 1) land(); }
      if (!fly) { const d = .32 - (1 - out) * .4; coin.position.set(PX + Math.sin(TURN) * d, 2, PZ + Math.cos(TURN) * d); coin.rotation.set(UP, TURN, 0, 'YXZ'); }
    },
  };
}
