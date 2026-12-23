/* A made-up day for the fountains, drawn from waves and distances. Nothing here is solved or trained. */
export const JUNCTIONS = ['10', '11', '12', '13', '21', '22', '23', '31', '32'];
export const PLACES = { 9: [10, 70], 10: [20, 70], 11: [30, 70], 12: [50, 70], 13: [70, 70], 21: [30, 40], 22: [50, 40], 23: [70, 40], 31: [30, 10], 32: [50, 10], 2: [50, 90] };
//                    from, to, how wide it is drawn
export const PIPES = [['10', '11', 16], ['11', '12', 16], ['12', '13', 11], ['21', '22', 11], ['22', '23', 11], ['31', '32', 7], ['2', '12', 16], ['11', '21', 11], ['12', '22', 11], ['13', '23', 7], ['21', '31', 7], ['22', '32', 7]];
const wave = (h, top) => Math.cos((h - top) * Math.PI / 12), far = (a, b) => Math.hypot(PLACES[a][0] - PLACES[b][0], PLACES[a][1] - PLACES[b][1]) / 25;

/** 25 hours of fountain heights, flows and the tank, with a pipe that gives way at 04:00 when `size` isn't 0. */
export function day(heat, weekend, at, size) {
  const hours = [...Array(25).keys()], hole = h => size && h >= 4 ? Math.sqrt(size / 200) : 0, pull = h => Math.min(1, 1.15 * hole(h)), pump = h => h < 6 || h > 11 && h < 22 || hole(h) > .3;
  return {
    use: hours.slice(0, 24).map(h => 2.2 + .42 * wave(h, weekend ? 14 : 12) + (heat - 28) * .02),
    p: hours.map(h => JUNCTIONS.map((j, i) => (84 + 5 * wave(h, 3) - i % 3 * 2 - (heat - 28) * .25) * (1 - .95 * pull(h) / (1 + far(j, at) ** 2)))),
    flow: hours.map(h => [...PIPES.map(([a, , w], i) => i === 6 ? 60 * wave(h, 9) + 70 * hole(h) : w * w * (.14 + .05 * wave(h, 12 + i)) + (a === at ? -100 : 40) * hole(h) * w / 16), pump(h) ? 120 : 0]),
    tank: hours.map(h => 38.5 + 4 * wave(h, 5) - 12 * hole(h) * Math.min(1, (h - 3) / 4)), pump: hours.map(pump), leak: hours.map(h => 300 * hole(h)),
  };
}
