// The water of the tipping cup: how full the trough is, where the surface lies and how the water falls. No rendering, so tests can use it.
// Everything follows from the time in the round, so there is no state to keep. Lengths are in metres, seen from the side: z runs toward the mouth.
import { clamp, lerp, smooth } from '../level.js';

export const TIP = 6, PIVOT = 1.3, POOL = .14;                 // seconds in a round, height of the axle, height of the water below
export const BACK = -.44, LIP = .72, FEED = { z: -.08, y: 1.83, v: .35 };        // where the inside of the trough starts and ends, and where the spout lets go of its water
const G = 7.5, FULL = .05;                          // FULL: how high the water stands when it is about to tip, measured from the axle
const line = pts => z => { let i = 1; while (i < pts.length - 1 && z > pts[i][0]) i++; const [a, p] = pts[i - 1], [b, q] = pts[i]; return lerp(p, q, clamp((z - a) / (b - a))); };
export const floor = line([[-.5, -.1], [.12, -.1], [LIP, 0]]), rim = line([[-.5, .15], [.15, .14], [LIP, .07]]), half = line([[-.5, .095], [.15, .125], [LIP, .085]]);        // half: half the width inside

const part = t => ((t % TIP) + TIP) % TIP / TIP;
export const tipped = t => { const u = part(t); return smooth(.6, .7, u) * (1 - smooth(.86, .96, u)); };       // 0 upright, 1 tipped over
export const angle = t => -.16 + tipped(t) * .85;
const OUT = [.655, .85], gone = u => clamp((u - OUT[0]) / (OUT[1] - OUT[0]));
export const share = t => { const u = part(t); return u < OUT[0] ? (u + .1) / (OUT[0] + .1) : u < .9 ? 1 - smooth(...OUT, u) : (u - .9) / (OUT[0] + .1); };        // how much of a full load is in the trough
// How much runs over the mouth, 0 to 1. While the trough is down, what comes out of the spout runs straight through.
export const flow = t => { const u = part(t), k = gone(u); return Math.max(4 * k * (1 - k), .13 * smooth(.67, .7, u) * (1 - smooth(.86, .9, u))); };

export const place = (z, y, a) => [y * Math.sin(a) + z * Math.cos(a), PIVOT + y * Math.cos(a) - z * Math.sin(a)];       // from the trough to the machine: [z, y]
export const N = 16, ALONG = [...Array(N)].map((_, i) => lerp(BACK, LIP, i / (N - 1)));
const over = (z, h, a) => clamp((h + z * Math.sin(a)) / Math.cos(a), floor(z), rim(z) - .012);        // a level surface, seen from the tilted trough
export const volume = (h, a) => ALONG.reduce((sum, z) => sum + (over(z, h, a) - floor(z)) * half(z), 0);
const LOAD = volume(FULL, angle(0));
// Height of the surface at each step along the trough. Where there is no water it lies just under the metal.
export function surface(t) {
  const a = angle(t), want = share(t) * LOAD, q = flow(t); let lo = -.7, hi = .7; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if (volume(m, a) < want) lo = m; else hi = m; }
  return ALONG.map(z => { const f = floor(z), y = Math.max(over(z, lo, a), f + Math.sqrt(q) * .045 * smooth(BACK, .3, z)); return y > f + .002 ? y : f - .012; });
}
// Water that left the mouth at time t, s seconds later. Water keeps the way it was going, so the stream bends when the trough swings.
export function fallen(t, s) { const a = angle(t), way = a - .17, v = .25 + .5 * tipped(t), [z, y] = place(LIP, floor(LIP) + .02, a), vz = Math.cos(way) * v, vy = -Math.sin(way) * v; return { z: z + vz * s, y: y + vy * s - G * s * s / 2, vz, vy: vy - G * s }; }
export function airtime(t) { const { y, vy } = fallen(t, 0); return (vy + Math.sqrt(vy * vy + 2 * G * (y - POOL))) / G; }        // until it meets the pool
// How long the water that lands at time t has been in the air
export function aloft(t) { let s = airtime(t); for (let i = 0; i < 9; i++) s = airtime(t - s); return s; }
export const thick = t => { const q = flow(t); return smooth(.015, .03, q) * q ** .4; };        // of the stream: full bodied from the start, and it ends in a trickle
export const fed = s => ({ z: FEED.z + FEED.v * s, y: FEED.y - G * s * s / 2, vz: FEED.v, vy: -G * s });
