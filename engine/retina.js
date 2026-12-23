/* Draws a cross section of a retina the way an OCT scanner shows one, from a few settings.
   Every picture is made here; none is a patient's scan. */
export const SIZE = 448;
const gauss = (x, m, s) => Math.exp(-((x - m) ** 2) / (2 * s * s));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
export function random(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* Smooth noise on a grid, wrapped, sampled with a stretch in each direction. */
function field(rand, n) {
  const g = Float32Array.from({ length: n * n }, () => rand() * 2 - 1);
  return (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j), a = i & n - 1, b = i + 1 & n - 1, c = (j & n - 1) * n, d = (j + 1 & n - 1) * n;
    return mix(mix(g[c + a], g[c + b], u), mix(g[d + a], g[d + b], u), v);
  };
}

const K = { dn: 11, dh: .008, dv: .006, dw: .022, df: .605, ds: .309, dl: .773, dp: .945, db: -.005, gh: .062, gw: .081, gr: .698, gf: .019, gd: .504, gm: .368, gc: .169, gt: .472 };

/** drusen, cysts and growth run from 0 to 1. Returns SIZE x SIZE grey values. */
export function drawScan({ drusen = 0, cysts = 0, growth = 0, pit = 1, tilt = 0, light = 1, grain = 1, seed = 7, k = K } = {}) {
  const S = SIZE, out = new Uint8ClampedArray(S * S), rand = random(seed), soft = field(rand, 64), fine = field(rand, 128), rough = field(rand, 32);
  const mid = S * (.5 + (rand() - .5) * .06), base = S * .56, bow = S * .035;
  const lumps = Array.from({ length: k.dn }, (_, i) => ({ x: S * (.12 + .76 * (i + .5) / k.dn + (rand() - .5) * .06), h: S * (k.dh + rand() * k.dv), w: S * (k.dw + rand() * .012), at: (i * 5 % k.dn) / k.dn }));
  const holes = Array.from({ length: 16 }, (_, i) => {
    const near = gauss(i, 7.5, 5), x = mid + (i - 7.5) * S * .042 + (rand() - .5) * S * .02;
    return { x, row: i % 3 / 2, rx: S * (.012 + rand() * .013) * (1 + near), ry: S * (.012 + rand() * .016) * (1 + near), at: ((i * 7) % 16) / 16 };
  });
  const lesion = mid + S * .03, column = new Float32Array(S), top = new Float32Array(S), floor = new Float32Array(S), lift = new Float32Array(S), fluid = new Float32Array(S);
  for (let x = 0; x < S; x++) {
    const u = (x - mid) / S, sway = soft(x / 60, 3) * S * .004;
    floor[x] = base + tilt * (x - S / 2) + bow * (4 * u * u - .3) + sway;
    let bump = 0; for (const l of lumps) bump += l.h * smooth((drusen * 1.25 - l.at) * 4) * gauss(x, l.x, l.w);
    const mound = growth * S * k.gh * gauss(x, lesion, S * k.gw) * (1 + k.gr * soft(x / 16, 9));
    lift[x] = bump + mound;
    fluid[x] = growth * S * k.gf * (gauss(x, lesion - S * .15, S * .07) + .7 * gauss(x, lesion + S * .17, S * .06));
    const swell = 1 + cysts * .75 * gauss(x, mid, S * .24) + growth * k.gt * gauss(x, lesion, S * .2);
    const dip = pit * (1 - cysts * .85) * (1 - growth * .5) * mix(1, k.dp, drusen) * S * .058 * gauss(x, mid, S * .05);
    top[x] = floor[x] - lift[x] * k.ds - fluid[x] - (S * (.165 + drusen * k.db) * swell - dip) - S * .012 * gauss(x, mid - S * .24, S * .16) - S * .01 * gauss(x, mid + S * .22, S * .14);
    column[x] = 1 + .16 * soft(x / 11, 21) + .1 * soft(x / 3, 5);
  }
  // inner layers as shares of the thickness: nerve fibre, ganglion, inner nuclear, outer plexiform, outer nuclear
  const wet = Math.max(cysts, growth * k.gc), cuts = [.1, .42, .56, .64, .93], shade = [.72, .52, .3, .5, .24];
  for (let x = 0; x < S; x++) {
    const near = gauss(x, mid, S * .055) * pit * (1 - cysts * .6), y0 = top[x], y1 = floor[x] - lift[x] - fluid[x], thick = y1 - y0;
    const c = [mix(cuts[0] + .05 * Math.abs(x - mid) / S, .02, near), mix(cuts[1], .1, near), mix(cuts[2], .16, near), mix(cuts[3], .24, near), cuts[4]];
    for (let y = 0; y < S; y++) {
      let v;
      const n = fine(x / 1.7, y / 1.35), g = rough(x / 7, y / 4), t = (y - y0) / thick, wob = g * .02;
      if (t < 0) v = .035 + .03 * Math.max(0, n) + .03 * gauss(t, -.03, .02);
      else if (t < 1) {
        const q = t + wob; let i = 0; while (i < 5 && q > c[i]) i++;
        if (i < 5) { const lo = i ? c[i - 1] : 0, e = smooth((q - lo) / .035); v = mix(i ? shade[i - 1] : .5, shade[i], i ? e : 1); }
        else v = mix(.34, .3, smooth((q - .93) / .02));
        if (q > .965) v = mix(v, .86, smooth((q - .965) / .015));                        // the bright line of the light cells
        if (q > .985) v = mix(v, .46, smooth((q - .985) / .012));
        v *= 1 + .16 * g;
        for (const h of holes) if (wet * 1.2 > h.at) {
          const s = smooth((wet * 1.2 - h.at) * 3), cy = y0 + thick * mix(.42, .8, h.row), r = ((x - h.x) / (h.rx * s + 1)) ** 2 + ((y - cy) / (h.ry * s + 1)) ** 2;
          if (r < 1.25) v = mix(.07, v, smooth((r - .75) * 2.2));
        }
      } else if (y < floor[x] - lift[x]) v = .06 + .03 * n;                               // fluid under the retina
      else {
        const d = y - (floor[x] - lift[x]), raised = lift[x], r = S * .013 * (1 - growth * .35 * gauss(x, lesion, S * .06));
        if (d < r) v = .95 * mix(1, k.dl, drusen) - .1 * Math.abs(n) - growth * k.gd * gauss(x, lesion, S * k.gw) * (.6 + Math.abs(g));
        else if (d < raised + r * .6) v = mix(k.df, k.gm, growth) + .2 * g;                 // what sits under the raised layer
        else {
          const e = (d - raised) / S; v = .62 * Math.exp(-e * 8.5) * (1 + .5 * g + .35 * soft(x / 14, y / 9)) + .05;
        }
      }
      const speck = 1 + grain * (.34 * n + .26 * (rand() - .5));
      out[y * S + x] = 255 * light * (v * column[x] * speck + grain * .035 * rand());
    }
  }
  return out;
}
