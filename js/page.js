/* The page's own small things: sliders that show how far along they are, and the window for pictures and films. */
import { $, $$, calm } from './base.js';
document.documentElement.classList.add('drawn');

$$('input').forEach(i => { if (/checkbox|radio/.test(i.type)) i.checked = i.defaultChecked; else i.value = i.defaultValue; });      // Firefox brings old positions back after a reload, the scenes start fresh
const fill = i => { const v = (i.value - i.min) / (i.max - i.min); i.style.setProperty('--v', v); if (i.max === '1') i.setAttribute('aria-valuetext', `${Math.round(v * 100)} percent`); }; $$('[type=range]').forEach(fill);
addEventListener('input', e => { if (e.target.type === 'range') fill(e.target); });
/** A finger that lands on a slider may only want to scroll: what it moves counts once it goes along the line or lets go. */
let thumb = null; const count = () => { const t = thumb; thumb = null; if (t?.to) { t.i.value = t.to; t.i.dispatchEvent(new Event('input', { bubbles: true })); } }, drop = () => { if (thumb) thumb.i.value = thumb.v; thumb = null; };
addEventListener('pointerdown', e => { drop(); thumb = e.pointerType !== 'mouse' && e.target.matches('.slide input') ? { i: e.target, v: e.target.value, x: e.clientX, y: e.clientY } : null; }, true);
addEventListener('pointermove', e => { if (thumb && Math.abs(e.clientX - thumb.x) > Math.max(6, Math.abs(e.clientY - thumb.y))) count(); }, true); addEventListener('pointerup', count, true);
addEventListener('pointercancel', drop, true); addEventListener('input', e => { if (thumb?.i === e.target) { thumb.to = e.target.value; e.stopPropagation(); } }, true);
/** What stands beside a slider is what a screen reader says for it: 15:15, not 15.25. */
$$('.slide').forEach(l => { const i = $('input', l), o = $('output', l); if (!o) return; const tell = () => i.setAttribute('aria-valuetext', o.textContent); o.setAttribute('aria-live', 'off'); new MutationObserver(tell).observe(o, { childList: true }); tell(); });
export const setSlide = (i, v) => { i.value = v; fill(i); };

/** Pausing does what the system's own setting for less motion does. */
const pause = $('#pause'); pause.addEventListener('click', () => { calm.paused = document.documentElement.classList.toggle('calm'); pause.title = calm.paused ? 'Play the motion' : 'Pause the motion'; });

const menu = $('#route'), old = !menu.hidePopover; if (old) { $('#where').addEventListener('click', () => menu.classList.toggle('open')); addEventListener('pointerdown', e => { if (!e.target.closest('#route, #where')) menu.classList.remove('open'); }); }      // Safari 16 has no popover yet
const film = $('#film'), hole = $('div', film), show = (title, ...nodes) => { $('#film-t').textContent = title; hole.replaceChildren(...nodes); film.showModal(); hole.scrollLeft = nodes[1] ? 0 : (hole.scrollWidth - hole.clientWidth) / 2; };
document.addEventListener('click', e => {
  const reel = e.target.closest('[data-film]'), look = e.target.closest('[data-shots]'), stop = e.target.closest('#route a');
  if (reel) { const v = document.createElement('video'); Object.assign(v, { controls: true, playsInline: true, poster: `media/${reel.dataset.film}.webp`, src: `media/${reel.dataset.film}.mp4` }); show(reel.dataset.title, v); v.play().catch(() => {}); }
  if (look) show(look.dataset.title, ...JSON.parse(look.dataset.shots).map(([src, alt, w, h]) => Object.assign(new Image(w, h), { src: `media/${src}.webp`, alt, className: w > h * 1.5 ? 'wide' : '' })));
  const r = film.getBoundingClientRect(); if (e.target === film && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) film.close();
  if (stop) old ? menu.classList.remove('open') : menu.matches(':popover-open') && menu.hidePopover();
});
film.addEventListener('close', () => { $('video', hole)?.pause(); hole.replaceChildren(); }); addEventListener('popstate', () => film.close());
