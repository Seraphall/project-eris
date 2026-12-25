// The warm spring under Hoarfell's western glacier: a chasm in front of it, and three columns of ice that share one amount of water. Where everything stands, and how the water moves. No rendering.
// The chasm takes the glider, and the taps are frozen shut for anyone without a heat core.
import { rising } from '../gusts.js';
import { box, carve, cyl, gap, plain } from './area.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const LOCKS = {
  id: 'locks', x: -88, z: 0, y: 3, r: 15, wall: 17, edge: 35, half: 2, pass: [[-41, 1.5, 2], [-49, 1, 3.2], [-60, .5, 4.6], [-72, .5, 2.8], [-76, 0, 3]],
  floor: (x, z, y) => y - 1.1 * Math.max(0, 1 - (Math.hypot(x - POOL.x, z - POOL.z) / POOL.r) ** 4),
};
export const LINES = { x: [-110, -54, 46] };                        // extra lines for the ground mesh, see makeGround
export const POOL = { x: -80.6, z: -7.4, r: 3.6, y: 2.75 };              // a spring that never froze
export const CHASM = { x0: -72.4, x1: -59.2, z: .5, half: 7.5, y: -9 };
export const GUSTS = [{ x: -65.8, z: .5, r: 2.4, y: CHASM.y, up: 19.5 }];      // warm air from below, for the way back up
// --- The ice stair. A column stands one step higher for every measure of water under it, and all of them share six.
export const STEP = 1.6, SHARE = 6;
export const COLUMNS = [{ x: -95.4, z: 0, most: 6 }, { x: -91.6, z: 2.2, most: 2 }, { x: -91.6, z: -2.2, most: 5 }].map(c => ({ ...c, y: LOCKS.y, r: 1.6 }));
export const START = [4, 2, 0];
export const GALLERY = { x: -102, z: 0, y: LOCKS.y, top: 6.4, hx: 4.4, hz: 8 };
export const NOTE = { x: -103, z: 3.4, y: GALLERY.y + GALLERY.top, yaw: 1.9 }, VENT = { x: -100.6, z: -2.6, y: GALLERY.y + GALLERY.top };
// Six taps, one for each way between two columns. Each stands on the outside, closer to the column it takes water from.
const MID = { x: (COLUMNS[0].x + COLUMNS[1].x + COLUMNS[2].x) / 3, z: 0 };
export const TAPS = [[0, 1], [1, 0], [1, 2], [2, 1], [2, 0], [0, 2]].map(([from, to]) => {
  const p = COLUMNS[from], q = COLUMNS[to], mx = (p.x + q.x) / 2, mz = (p.z + q.z) / 2, d = Math.hypot(q.x - p.x, q.z - p.z), ux = (q.x - p.x) / d, uz = (q.z - p.z) / d, side = (mx - MID.x) * -uz + (mz - MID.z) * ux > 0 ? 1 : -1; return { from, to, x: mx - uz * side * 2 - ux * .85, z: mz + ux * side * 2 - uz * .85, y: LOCKS.y, yaw: Math.atan2(ux, uz) };
});

export const columns = COLUMNS.map((c, i) => cyl('icestair', c, 0, 0, c.r, -1, .25 + START[i] * STEP, { grab: true }));
export const stand = level => level * STEP + (level ? 0 : .25);       // how high a column's top is above the floor
export const lockSolids = [
  box('icegallery', { ...GALLERY, yaw: 0 }, 0, 0, GALLERY.hx * 2, GALLERY.hz * 2, -1, GALLERY.top, { grab: true }), ...columns, ...TAPS.map(t => cyl('warmtap', t, 0, 0, .24, -.5, 1.15)),
  box('stele', NOTE, 0, 0, 1.1, .4, -.5, 1.75), cyl('springvent', VENT, 0, 0, .7, -.5, 1.1), ...[[-78, 8.5, 1.3], [-88, 11.8, 1.2], [-89.5, -11.5, 1.5], [-76.6, -11.4, .9]].map(([x, z, r]) => cyl('iceboulder', { x, z, y: LOCKS.y }, 0, 0, r, -1, r * .9)),
];
export const shapeLocks = (h, x, z) => {
  h = carve(h, x, z, LOCKS); const mid = (CHASM.x0 + CHASM.x1) / 2, half = (CHASM.x1 - CHASM.x0) / 2, k = smooth(half + .5, half - .5, Math.abs(x - mid)) * smooth(CHASM.half + 1.5, CHASM.half, Math.abs(z - CHASM.z)); return h + (Math.min(h, CHASM.y) - h) * k;
};
const inChasm = b => b.x > CHASM.x0 - 1 && b.x < CHASM.x1 + 1 && Math.abs(b.z - CHASM.z) < CHASM.half + 2;
// The chasm has no way out on foot. Whoever drops too far is carried back to where it last stood.
export const keepLocks = b => { if (!b.carry && b.y < CHASM.y + 5 && inChasm(b)) { const s = b.safe.y != null && !inChasm(b.safe) ? b.safe : { x: -56, z: .8, y: 4.4 }; b.gliding = false; b.trap = null; b.carry = { from: [b.x, b.y, b.z], to: { x: s.x, y: s.y, z: s.z }, t: 0 }; } };
export const riseLocks = rising(GUSTS);
export const offLocks = (x, z) => gap(LOCKS, x, z) > LOCKS.r + 8 && !(x < -39 && x > -76 && Math.abs(z - .8) < (x < -56 ? 10 : 3.6));

export function makeStair(saved) {
  const o = plain(saved), at = Array.isArray(o.at) ? o.at : [], fine = at.length === 3 && at.every((n, i) => Number.isInteger(n) && n >= 0 && n <= COLUMNS[i].most) && at[0] + at[1] + at[2] === SHARE;
  const s = {
    at: fine ? [...at] : [...START], open: !!o.open, save: () => ({ at: [...s.at], open: s.open }),
    // Water runs until one column has none left or the other is full. Returns how much went.
    pour(from, to) { const n = Math.min(s.at[from], COLUMNS[to].most - s.at[to]); s.at[from] -= n; s.at[to] += n; return n; },
    get stair() { return s.at[0] === 3 && s.at[1] + s.at[2] === 3 && s.at[1] > 0 && s.at[2] > 0; },
  }; return s;
}
