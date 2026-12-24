/* The page's own small things: sliders that show how far along they are, and the window for pictures and films. */
import { $, $$ } from './base.js';
document.documentElement.classList.add('drawn');

$$('input').forEach(i => { if (/checkbox|radio/.test(i.type)) i.checked = i.defaultChecked; else i.value = i.defaultValue; });      // Firefox brings old positions back after a reload, the scenes start fresh
const fill = i => i.style.setProperty('--v', (i.value - i.min) / (i.max - i.min)); $$('[type=range]').forEach(fill);
addEventListener('input', e => { if (e.target.type === 'range') fill(e.target); });
export const setSlide = (i, v) => { i.value = v; fill(i); };

const film = $('#film'), hole = $('div', film), show = (title, ...nodes) => { $('#film-t').textContent = title; hole.replaceChildren(...nodes); film.showModal(); };
document.addEventListener('click', e => {
  const reel = e.target.closest('[data-film]'), look = e.target.closest('[data-shots]'), stop = e.target.closest('#route a');
  if (reel) { const v = document.createElement('video'); Object.assign(v, { controls: true, playsInline: true, poster: `media/${reel.dataset.film}.webp`, src: `media/${reel.dataset.film}.mp4` }); show(reel.dataset.title, v); v.play().catch(() => {}); }
  if (look) show(look.dataset.title, ...JSON.parse(look.dataset.shots).map(([src, alt, w, h]) => Object.assign(new Image(w, h), { src: `media/${src}.webp`, alt, className: w > h * 1.5 ? 'wide' : '' })));
  const r = film.getBoundingClientRect(); if (e.target === film && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) film.close();
  if (stop && $('#route').matches(':popover-open')) $('#route').hidePopover();
});
film.addEventListener('close', () => { $('video', hole)?.pause(); hole.replaceChildren(); });
