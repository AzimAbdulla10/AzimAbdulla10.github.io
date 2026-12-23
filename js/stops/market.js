/* Spendly's market: a phone that gets bank messages and ten stalls, one for each kind of spending. */
import { T, Kit, kit, put, board, sign } from '../kit.js';
import { clamp, lerp, sfx, Spring, calm, rnd } from '../base.js';
import { person, SKIN, SHIRTS } from '../world.js';

const MESSAGES = [            // made up: the message, then amount, shop and stall; the ones without go in the sea
  ['You paid ₹350 at Corner Cafe', 350, 'Corner Cafe', 'Food'], ['You paid ₹180 to City Cabs', 180, 'City Cabs', 'Transport'], ['Your login code is 4829. Keep it to yourself.'], ['You paid ₹1,260 at Green Grocer', 1260, 'Green Grocer', 'Groceries'], ['You paid ₹199 to Tune Club', 199, 'Tune Club', 'Subscriptions'],
  ['Your salary has arrived.'], ['You paid ₹35 at Tea Stall', 35, 'Tea Stall', 'Food'], ['You paid ₹420 at Hill Pharmacy', 420, 'Hill Pharmacy', 'Health'], ['You paid ₹640 at Beach Cinema', 640, 'Beach Cinema', 'Entertainment'], ['Half price on shoes, this weekend only!'], ['You paid ₹2,400 at Shoe Shed', 2400, 'Shoe Shed', 'Shopping']];
const HUE = { Groceries: '#6cc06a', Utilities: '#ffcf24', Subscriptions: '#f0386b', Food: '#ff9d5c', Travel: '#4aa8ec', Transport: '#a792f5', Entertainment: '#eb7bc8', Health: '#ff7070', Shopping: '#35c7bd', Other: '#c3cbe0' }, CATEGORIES = Object.keys(HUE), money = v => '₹' + v.toLocaleString('en-IN');
const ROWS = [['Food', 'Groceries', 'Transport', 'Shopping', 'Health'], ['Utilities', 'Travel', 'Entertainment', 'Subscriptions', 'Other']], spot = c => { const r = ROWS[0].includes(c) ? 0 : 1, i = ROWS[r].indexOf(c); return [-5.6 + i * 5.1 + r * .8, r * 2.3, r ? -9.6 : -2.2]; }, dark = '#2d3a6b';
const GOODS = {
  Food: k => k.cyl(.5, .62, .5, '#c9d2e6', {}, 16).cyl(.66, .66, .08, dark, { y: .5 }, 16), Groceries: k => { for (let i = 0; i < 6; i++) k.ball(.24, ['#ff9d5c', '#6cc06a', '#ffcf24'][i % 3], { x: i % 3 * .46 - .46, y: .24, z: i > 2 ? .36 : -.1 }, 10); }, Transport: k => k.ring(.42, .12, dark, { y: .54 }).ball(.12, '#fff', { y: .54 }, 8), Shopping: k => k.box(.8, .8, .45, '#fff').ring(.22, .04, dark, { y: .82 }, Math.PI), Health: k => k.box(.9, .32, .3, '#fff', { y: .32 }).box(.32, .95, .32, '#ff7070'),
  Utilities: k => k.cyl(.2, .26, .3, '#8794b5', {}, 12).ball(.4, '#fff3a0', { y: .62, glow: 1 }, 14), Travel: k => k.box(1.1, .7, .4, '#c4573f').ring(.17, .05, dark, { y: .74 }, Math.PI), Entertainment: k => k.box(1, .55, .2, dark, { y: .1 }).box(1, .16, .2, '#fff', { y: .7, rz: .2 }), Subscriptions: k => k.box(1, .8, .2, '#fff').cut([[-.18, -.22], [.26, 0], [-.18, .22]], .24, '#f0386b', { y: .4 }), Other: k => k.box(.7, .6, .6, '#d9b98a').box(.14, .62, .62, '#f7efdc'),
};

export default function market(s) {
  s.add(kit(k => {
    k.box(29.5, .3, 6.4, '#f4e6c6', { x: 4.6, z: -2.2 }).box(30, 2.3, 6, '#ead7b2', { x: 5.4, z: -9.4 }); for (let i = 0; i < 3; i++) k.box(3.4, .6 * (3 - i), .5, '#f4e6c6', { x: -7.5, z: -6.2 + i * .5 });
    CATEGORIES.forEach((c, n) => { const [x, y, z] = spot(c), hue = HUE[c]; k.in({ x, y: y + .3, z }); k.box(3.9, 1.35, 1.6, '#c98f5c', { z: .1 }).box(4.1, .16, 1.9, '#f7efdc', { z: .1, y: 1.35 }); for (const px of [-1.85, 1.85]) k.box(.14, 4, .14, '#8d5f3c', { x: px, z: -.7 }).box(.14, 3.35, .14, '#8d5f3c', { x: px, z: 1.15 }); k.box(3.7, 2.4, .1, '#fbf3df', { z: -.75, y: 1.4 });
      for (let i = 0; i < 7; i++) k.cut([[-1.05, 3.95], [1.6, 3.1], [1.6, 2.78], [1.52, 2.82], [-1.05, 3.8]], .62, i % 2 ? '#ffffff' : hue, { ry: -Math.PI / 2, x: -1.86 + i * .62 }); person(k, { x: -1.1, z: -.35, y: .15, ry: -Math.PI / 2, shirt: SHIRTS[n % 6], skin: SKIN[n % 4], s: .98 }); k.in({ x: 1.2, z: .1, y: 1.52 }); GOODS[c](k); k.out().out(); });
    k.in({ x: -14.6, z: -2.2, ry: .3 }).cut(round(2.95, 5.7, .75), .5, '#1b2247', { y: 6.1 }).box(3, .5, 2.6, dark, { z: -.1 }).box(1.1, .2, .1, '#4a5277', { y: 11.15, z: .27 }).out();
  }));
  CATEGORIES.forEach(c => { const [x, y, z] = spot(c), b = s.add(sign(c, 3.9, .82, { bg: '#ffffff', size: .74 })); b.position.set(x, y + 4.35, z - .1); s.add(kit(k => k.box(4.1, 1, .12, HUE[c], { x, y: y + 3.85, z: z - .19 }))); s.pick({ size: [4.4, 5, 3], at: [x, y + 2.5, z] }, { click: () => move(c) }); });
  const screen = s.add(board(5.2, 10.2, face, { ppu: 58, glow: .8 })); screen.position.set(-14.6 + Math.sin(.3) * .27, 6.1, -2.2 + Math.cos(.3) * .27); screen.rotation.y = .3; s.pick({ size: [6, 11.6, 1.5], at: [-14.6, 6.1, -2.2] }, { click: () => send() });
  const coins = new Kit().cyl(.46, .46, .15, '#ffd23f', {}, 18).cyl(.3, .3, .03, '#f0a92b', { y: .15 }, 16).many(330), flyer = kit(k => k.cyl(1, 1, .28, '#ffd23f', { rx: Math.PI / 2, z: -.14 }, 26).cyl(.7, .7, .34, '#f0a92b', { rx: Math.PI / 2, z: -.17 }, 24).box(.2, .8, .4, '#ffd23f', { y: -.4, z: 0 })), letter = kit(k => k.box(1.7, 1.1, .1, '#ffffff').box(1.3, .12, .12, '#8fa0cc', { y: .7 }).box(.9, .12, .12, '#8fa0cc', { y: .4 })), splash = kit(k => k.add(new T.TorusGeometry(1, .08, 6, 30).rotateX(Math.PI / 2), '#ffffff')); s.add(coins, flyer, letter, splash); flyer.visible = letter.visible = splash.visible = false;

  const q = s.$, text = q('#s-text'), say = q('#s-say'), pick = q('#s-cat'), learned = {}, sum = {}, hop = Object.fromEntries(CATEGORIES.map(c => [c, new Spring(1, 160, 9)])), note = s.tag('<span class="hot"></span>', [0, 0, 0]); let at = 0, last = null, fly = null, got; note.on = false; pick.innerHTML = CATEGORIES.map(c => `<option>${c}</option>`).join('');
  function face(c, W, H) {
    c.fillStyle = '#eaf4fb'; c.fillRect(0, 0, W, H); c.fillStyle = '#141a3c'; c.textAlign = 'center'; c.font = '800 34px "Shantell Sans"'; c.fillText('Spendly', W / 2, 62); if (!got) { c.font = '700 27px "Shantell Sans"'; c.fillText('Tap to send', W / 2, H / 2); return; }
    const card = (y, h, hue) => { c.fillStyle = hue; c.beginPath(); c.roundRect(20, y, W - 40, h, 22); c.fill(); c.strokeStyle = '#141a3c'; c.lineWidth = 5; c.stroke(); c.fillStyle = '#141a3c'; }, fit = (t, y, size, weight = 700) => { do c.font = `${weight} ${size}px "Shantell Sans"`; while (c.measureText(t).width > W - 66 && --size > 14); c.fillText(t, W / 2, y); };
    card(96, 150, '#ffffff'); c.font = '600 19px "Shantell Sans"'; const words = got.text.split(' '); let row = '', y = 132; for (const w of words) { if (c.measureText(row + w).width > W - 76) { c.fillText(row, W / 2, y); row = ''; y += 25; if (y > 230) break; } row += w + ' '; } if (y <= 230) c.fillText(row, W / 2, y);
    if (!got.shop) { card(290, 150, '#ff9db5'); fit('Not an expense', 376, 34, 800); return; } card(290, 250, HUE[got.cat]); fit(money(got.amount), 378, 62, 800); fit(got.shop, 432, 34); fit(got.cat, 492, 30, 800);
  }
  function send() {
    if (fly) land(); const [t, amount, shop, stall] = MESSAGES[at]; got = { text: t, amount, shop }; q('#s-move').hidden = !shop; if (!shop) { last = null; say.textContent = 'Not a payment, so it goes in the sea.'; fly = { bad: true, t: 0, from: [-12.4, 6, -2], to: [-9, .3, -30] }; sfx.tap(); }
    else { const cat = got.cat = learned[shop] || stall; last = { amount, shop, cat }; pick.value = cat; say.textContent = `${money(amount)} at ${shop}. That's ${cat}.`; go([-12.4, 6, -2], cat); } screen.redraw();
  }
  const go = (from, cat) => { const [x, y, z] = spot(cat); fly = { t: 0, from, to: [x + .1, y + 2 + height(cat), z + .55], cat }; sfx.tick(); };
  const height = c => count(c) * .18, count = c => clamp(Math.ceil(Math.sqrt(sum[c] || 0) / 5.4), 0, 33), add = (c, v) => { sum[c] = (sum[c] || 0) + v; };
  function land() { const f = fly; fly = null; flyer.visible = letter.visible = false; if (f.bad) { splash.position.set(f.to[0], .15, f.to[2]); splash.userData.t = 0; sfx.splash(); return; } add(f.cat, last.amount); hop[f.cat].s = 5; sfx.coin(); stack(); const [x, y, z] = spot(f.cat); note.at.set(x, y + 5.6, z); note.n.firstChild.textContent = `${money(last.amount)} ${last.shop}`; note.on = true; clearTimeout(note.id); note.id = setTimeout(() => { note.on = false; }, 2600); }
  function move(c) { if (!last || last.cat === c) { hop[c].s = 4; sfx.tap(); return; } if (fly) land(); const old = last.cat; add(old, -last.amount); last.cat = got.cat = c; learned[last.shop] = c; pick.value = c; const [x, y, z] = spot(old); stack(); go([x, y + 3, z + .6], c); say.textContent = `Moved to ${c}. The next one goes there by itself.`; screen.redraw(); }
  function stack() { let i = 0; for (const c of CATEGORIES) { const [x, y, z] = spot(c), n = count(c); for (let k = 0; k < 33; k++, i++) put(coins, i, k < n && { x: x + .1 + (rnd(i) - .5) * .09, y: y + 1.81 + k * .18 * hop[c].v, z: z + .55 + (rnd(i + 40) - .5) * .09 }); } }
  text.textContent = MESSAGES[0][0]; q('#s-send').addEventListener('click', send); q('#s-next').addEventListener('click', () => { at = (at + 1) % MESSAGES.length; text.textContent = MESSAGES[at][0]; sfx.tick(); }); pick.addEventListener('change', () => move(pick.value));
  Object.assign(sum, { Food: 740, Groceries: 1880, Transport: 460, Utilities: 1140, Shopping: 2300, Health: 90, Travel: 3100 }); stack(); splash.userData.t = 9; let first = true;
  return {
    hour: 12, park: 19, view: { x: -.5, y: 7.4, z: -4, yaw: -7, pitch: 13, w: 38, h: 20 },
    enter() { if (first) { first = false; setTimeout(send, 700); } },
    step(dt, t) {
      let busy = false; for (const h of Object.values(hop)) { h.to = 1; h.step(dt); if (Math.abs(h.s) > .02) busy = true; } if (busy) stack();
      if (fly) { fly.t += dt / (calm.matches ? .01 : fly.bad ? 1.5 : .95); const u = clamp(fly.t), m = fly.bad ? letter : flyer; m.visible = true; m.position.set(lerp(fly.from[0], fly.to[0], u), lerp(fly.from[1], fly.to[1], u) + Math.sin(u * Math.PI) * 5, lerp(fly.from[2], fly.to[2], u)); m.rotation.set(fly.bad ? u * 5 : 0, fly.bad ? u * 3 : u * 12.566, 0); m.scale.setScalar(fly.bad ? 1.4 : lerp(1.15, .5, u)); if (u >= 1) land(); }
      const w = splash.userData; w.t += dt; splash.visible = w.t < 1.2; if (splash.visible) splash.scale.setScalar(.5 + w.t * 3);
    },
  };
}
const round = (w, h, r) => { const p = []; for (const [x, y, a] of [[w - r, h - r, 0], [r - w, h - r, 1], [r - w, r - h, 2], [w - r, r - h, 3]]) for (let i = 0; i <= 5; i++) { const t = (a + i / 5) * Math.PI / 2; p.push([x + Math.cos(t) * r, y + Math.sin(t) * r]); } return p; };
