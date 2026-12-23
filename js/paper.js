/* The page's own ink: every panel and button gets a pen line that isn't quite straight, and it boils under the pointer. */
import { $, $$, calm } from './base.js';
const NS = 'http://www.w3.org/2000/svg', w = n => (Math.random() - .5) * n;
/** A box drawn in one stroke, in a 100 by 100 field that stretches to the element. a and b: how far the line may stray across and down. */
function box(a, b, r) {
  const x = v => (v + w(a)).toFixed(2), y = v => (v + w(b)).toFixed(2), rx = r * a, ry = r * b;
  return `M${x(rx)} ${y(0)}C${x(30)} ${y(0)} ${x(68)} ${y(0)} ${x(100 - rx)} ${y(0)}Q${x(100)} ${y(0)} ${x(100)} ${y(ry)}C${x(100)} ${y(32)} ${x(100)} ${y(70)} ${x(100)} ${y(100 - ry)}Q${x(100)} ${y(100)} ${x(100 - rx)} ${y(100)}C${x(66)} ${y(100)} ${x(31)} ${y(100)} ${x(rx)} ${y(100)}Q${x(0)} ${y(100)} ${x(0)} ${y(100 - ry)}C${x(0)} ${y(66)} ${x(0)} ${y(33)} ${x(0)} ${y(ry)}Q${x(0)} ${y(0)} ${x(rx)} ${y(0)}Z`;
}
const drawn = new Map();
function stroke(n) { const s = drawn.get(n), big = n.classList.contains('panel'), stray = big ? 3.2 : 2.4; if (s.W) s.path.setAttribute('d', box(100 * stray / s.W, 100 * stray / s.H, big ? 1.6 : 4.5)); }
const pen = new ResizeObserver(all => { for (const { target: n } of all) { const s = drawn.get(n), W = n.offsetWidth, H = n.offsetHeight; if (!W || s.W === W && s.H === H) continue; s.W = W; s.H = H; stroke(n); } });
for (const n of $$('.panel, .do')) {
  const svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path'); let id;
  for (const [k, v] of Object.entries({ class: 'edge', viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' })) svg.setAttribute(k, v); path.setAttribute('vector-effect', 'non-scaling-stroke'); svg.append(path); n.append(svg); drawn.set(n, { path }); pen.observe(n);
  if (n.classList.contains('do')) { n.addEventListener('pointerenter', () => { if (!calm.matches) id = setInterval(() => stroke(n), 110); }); n.addEventListener('pointerleave', () => clearInterval(id)); }
}
document.documentElement.classList.add('drawn');

// ---------- sliders show how far along they are ----------
$$('input').forEach(i => { if (/checkbox|radio/.test(i.type)) i.checked = i.defaultChecked; else i.value = i.defaultValue; });      // Firefox brings old positions back after a reload, the scenes start fresh
const fill = i => i.style.setProperty('--v', `${(i.value - i.min) / (i.max - i.min) * 100}%`); $$('.slide input').forEach(fill);
addEventListener('input', e => { if (e.target.matches('.slide input')) fill(e.target); });
export const setSlide = (i, v) => { i.value = v; fill(i); };

// ---------- pictures and films ----------
const film = $('#film'), hole = $('div', film), show = (title, node) => { $('#film-t').textContent = title; hole.replaceChildren(node); film.showModal(); };
document.addEventListener('click', e => {
  const shot = e.target.closest('.shots button'), reel = e.target.closest('[data-film]'), stop = e.target.closest('#route a');
  if (shot) { const i = $('img', shot).cloneNode(); i.loading = 'eager'; show(i.alt, i); }
  if (reel) { const v = document.createElement('video'); Object.assign(v, { controls: true, playsInline: true, poster: `media/${reel.dataset.film}.webp`, src: `media/${reel.dataset.film}.mp4` }); show(reel.dataset.title, v); v.play().catch(() => {}); }
  if (e.target === film) film.close();
  if (stop && $('#route').matches(':popover-open')) $('#route').hidePopover();
});
film.addEventListener('close', () => { $('video', hole)?.pause(); hole.replaceChildren(); });
