/* Small shared helpers. */
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
/** The same random number for the same input, so the coast looks the same on every visit. */
export const rnd = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** Something with weight: chases its target and overshoots a little. */
export class Spring { constructor(v = 0, k = 90, d = 11) { Object.assign(this, { v, to: v, s: 0, k, d }); } step(dt) { if (calm.matches) return this.v = this.to; for (let i = 0; i < 2; i++) { this.s += ((this.to - this.v) * this.k - this.s * this.d) * dt / 2; this.v += this.s * dt / 2; } return this.v; } }

// ---------- sound, silent until switched on ----------
let ac, loud = false, bed;
export const sfx = {
  get on() { return loud; },
  set on(v) { loud = v; if (v) { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); surf(); } if (bed) bed.gain.setTargetAtTime(v ? .05 : 0, ac.currentTime, .4); },
  hit(f, long, gain, type = 'square', to = f, wait = 0) { if (!loud) return; const t = ac.currentTime + wait, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0004, t + long); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + long); },
  noise(long, gain, cut, kind = 'bandpass') { if (!loud) return; const t = ac.currentTime, n = ac.sampleRate * long | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = kind; f.frequency.value = cut; g.gain.value = gain; s.connect(f).connect(g).connect(ac.destination); s.start(t); },
  tick() { this.noise(.02, .2, 3000); }, tap() { this.hit(420, .06, .08, 'triangle', 240); }, thud() { this.noise(.12, .6, 300); this.hit(90, .18, .25, 'sine', 42); }, ding(f = 1200) { this.hit(f, .8, .08, 'sine'); this.hit(f * 2.4, .4, .04, 'sine'); }, horn() { for (const w of [0, .17]) { this.hit(392, .13, .09, 'square', 385, w); this.hit(494, .13, .07, 'square', 486, w); } }, splash() { this.noise(.5, .5, 1500); }, coin() { this.hit(1900, .2, .06, 'sine'); this.hit(3100, .28, .04, 'sine'); }, saw() { this.hit(300, .7, .05, 'sawtooth', 560); this.noise(.7, .4, 3200); },
};
function surf() { if (bed) return; const n = ac.sampleRate * 8, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < n; i++) { v = (v + .03 * (Math.random() * 2 - 1)) / 1.03; d[i] = v * 9 * (.35 + .65 * Math.sin(i / n * Math.PI * 2) ** 2); } const s = ac.createBufferSource(); s.buffer = b; s.loop = true; bed = ac.createGain(); bed.gain.value = 0; s.connect(bed).connect(ac.destination); s.start(); }
