/* The sound of the headphones stop. Each curve is five bands, then the bass. */
export const PRESETS = { Off: [0, 0, 0, 0, 0, 0], Bright: [0, 0, 2, 4, 6, 0], Excited: [1, 0, 1, 3, 5, 6], Mellow: [0, -1, -2, -4, -6, -3], Relaxed: [-1, -2, -4, -5, -7, 0],
  Vocal: [2, 4, 3, 1, -2, -5], 'Treble Boost': [0, 0, 2, 6, 10, 0], 'Bass Boost': [0, 0, 0, 0, 0, 7], Speech: [4, 3, 1, 2, -10, -10] };
export const BANDS = [400, 1000, 2500, 6300, 16000];

/** Music and a street, made with Web Audio, through the same five bands and Clear Bass. Starts only on a click. */
export class Listening {
  constructor() { this.mode = 'off'; this.bands = [0, 0, 0, 0, 0]; this.bass = 0; this.on = false; }
  start() {
    if (this.on) return; this.on = true;
    const c = this.c ||= new (window.AudioContext || window.webkitAudioContext)(); c.resume();
    if (!this.out) {
      const g = this.out = c.createGain(), squash = c.createDynamicsCompressor(); g.gain.value = 0; this.ears = c.createAnalyser(); this.ears.fftSize = 512; this.ears.smoothingTimeConstant = .8; g.connect(this.ears).connect(squash).connect(c.destination);
      this.low = c.createBiquadFilter(); this.low.type = 'lowshelf'; this.low.frequency.value = 110; let last = this.low;
      this.eq = BANDS.map((f, i) => { const b = c.createBiquadFilter(); b.type = i === 4 ? 'highshelf' : 'peaking'; b.frequency.value = i === 4 ? 11000 : f; b.Q.value = .9; last.connect(b); return last = b; });
      this.music = c.createGain(); this.music.gain.value = .5; this.music.connect(this.low); last.connect(g);
      const n = c.sampleRate * 6, buf = this.hiss = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0); let b = 0;
      for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b = (b + .02 * w) / 1.02; d[i] = b * 2.6 * (.75 + .25 * Math.sin(i / c.sampleRate * Math.PI * 2 / 3)) + w * .035; }
      const s = c.createBufferSource(); s.buffer = buf; s.loop = true; this.muffle = c.createBiquadFilter(); this.muffle.type = 'lowpass'; this.street = c.createGain(); s.connect(this.muffle).connect(this.street).connect(g); s.start();
      this.apply();
    }
    this.out.gain.setTargetAtTime(.8, c.currentTime, .08); this.next = c.currentTime + .08; this.step = 0; this.timer = setInterval(() => this.fill(), 60);
  }
  stop() { if (!this.on) return; this.on = false; clearInterval(this.timer); this.out.gain.setTargetAtTime(0, this.c.currentTime, .06); setTimeout(() => { if (!this.on) this.c.suspend(); }, 400); }
  set(what) { Object.assign(this, what); this.apply(); }
  apply() {
    if (!this.out) return; const t = this.c.currentTime, [loud, cut] = { off: [.85, 1500], cancel: [.05, 420], ambient: [1.25, 14000] }[this.mode];
    this.street.gain.setTargetAtTime(loud, t, .12); this.muffle.frequency.setTargetAtTime(cut, t, .12);
    this.low.gain.setTargetAtTime(this.bass, t, .04); this.eq.forEach((b, i) => b.gain.setTargetAtTime(this.bands[i], t, .04));
  }
  /* Eight bars of a slow groove: electric piano chords, bass, brushed drums. */
  fill() {
    const c = this.c, tick = 60 / 92 / 4;
    while (this.next < c.currentTime + .25) {
      const s = this.step++ % 128, bar = s >> 4, q = s & 15, t = this.next + (q & 1 ? tick * .18 : 0), root = [50, 43, 48, 45, 50, 43, 48, 48][bar], chord = [[62, 65, 69, 72, 76], [59, 65, 69, 74, 76], [60, 64, 67, 71, 74], [61, 67, 70, 72, 77], [62, 65, 69, 72, 77], [59, 65, 69, 71, 76], [60, 64, 67, 71, 76], [58, 64, 67, 70, 74]][bar];
      if (q === 0 || q === 7 || q === 10 && bar & 1) chord.forEach((m, i) => this.tone(m, t + i * .006, q ? .5 : 1.5, .07, 'sine', 2));
      if (q === 0 || q === 6 || q === 11) this.tone(root - (q === 11 ? -7 : 0) - 12, t, .42, .3, 'triangle', 0);
      if (q === 0 || q === 10) this.thump(t); if (q === 4 || q === 12) this.brush(t, .16, 1800, .13); if (!(q & 1)) this.brush(t, q % 4 ? .035 : .06, 8000, .04);
      const tune = [, , 81, , 79, , 76, , , 74, , , 72, , , ,, , 71, , 74, , , 76, , , 69, , , , , ,][s & 31]; if (tune && bar % 4 > 1) this.tone(tune, t, .7, .06, 'sine', 3);
      this.next += tick;
    }
  }
  tone(m, t, long, loud, type, bell) {
    const c = this.c, f = 440 * 2 ** ((m - 69) / 12), g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + long); g.connect(this.music);
    const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.connect(g); o.start(t); o.stop(t + long);
    if (bell) { const p = c.createOscillator(), h = c.createGain(); p.frequency.value = f * bell; h.gain.setValueAtTime(loud * .5, t); h.gain.exponentialRampToValueAtTime(.0006, t + long * .35); p.connect(h).connect(this.music); p.start(t); p.stop(t + long * .4); }
  }
  thump(t) { const c = this.c, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(44, t + .12); g.gain.setValueAtTime(.55, t); g.gain.exponentialRampToValueAtTime(.001, t + .26); o.connect(g).connect(this.music); o.start(t); o.stop(t + .3); }
  brush(t, loud, cut, long) { const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.hiss; f.type = 'highpass'; f.frequency.value = cut; g.gain.setValueAtTime(loud * 4, t); g.gain.exponentialRampToValueAtTime(.001, t + long); s.connect(f).connect(g).connect(this.music); s.start(t, Math.random() * 5, long + .05); }
  levels(n) { if (!this.on || !this.ears) return Array(n).fill(0); const d = this.bins ||= new Uint8Array(this.ears.frequencyBinCount); this.ears.getByteFrequencyData(d); return Array.from({ length: n }, (_, i) => d[Math.min(d.length - 1, Math.floor(2 ** (i / n * 7.4)))] / 255); }
}
