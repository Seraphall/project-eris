// Areas past the hills: more ground on a planet, reached through a pass that only opens with something made on another one.
// This file shapes the land and keeps the rules they share, with no rendering, so levels and tests can use it. view.js draws them.
//   An area: { id, x, z, r: how wide its floor is, y: how high, wall: how high the cliffs around it stand, edge: how far from the middle ERIS can get,
//   pass: [[x, z, y], ...] from the planet to its floor, half: half the width of the pass, floor(x, z, y): optional, the height of the floor,
//   skirt: how far past the floor the hills around it begin, and how far they are at full height }
// Nothing in an area is needed to heal a planet, or for the ending.
import { land } from '../land.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

export const gap = (p, x, z) => Math.hypot(x - p.x, z - p.z);
// Distance to a line of [x, z, y] points, and the height there
export function nearPath(path, x, z) {
  let best = 999, y = 0; for (let i = 1; i < path.length; i++) { const [ax, az, ay] = path[i - 1], [bx, bz, by] = path[i], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < best) { best = d; y = lerp(ay, by, t); } } return [best, y];
}
// Cuts an area into the hills. h is the height without it.
export function carve(h, x, z, A) {
  const d = gap(A, x, z), [from, full] = A.skirt ?? [24, 9]; if (d < A.r + 26) {
    h = Math.max(h, lerp(h, A.y + A.wall, smooth(A.r + from, A.r + full, d)));                                      // hills high enough on every side
    h = lerp(h, A.floor ? A.floor(x, z, A.y) : A.y, smooth(A.r + 5, A.r, d));
  }
  const [far, y] = nearPath(A.pass, x, z), wide = A.half ?? 1.7; return far < wide + 2 && d > A.r - 1 ? lerp(h, y, smooth(wide + 1.8, wide, far)) : h;
}
export const inArea = (A, p, pad = 0) => gap(A, p.x, p.z) < A.r + 5 + pad;

// --- Solids, in the form every level uses. at: { x, z, y, yaw }; lx and lz are along it and out of it.
export const turned = (at, lx, lz) => { const c = Math.cos(at.yaw || 0), s = Math.sin(at.yaw || 0); return { x: at.x + lx * c + lz * s, z: at.z - lx * s + lz * c }; };
export const box = (kind, at, lx, lz, w, d, from, to, o) => ({ type: 'box', kind, ...turned(at, lx, lz), yaw: at.yaw || 0, hx: w / 2, hz: d / 2, y0: at.y + from, y1: at.y + to, ...o });
export const cyl = (kind, at, lx, lz, r, from, to, o) => ({ type: 'cyl', kind, ...turned(at, lx, lz), r, y0: at.y + from, y1: at.y + to, ...o });

export const plain = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {};

// The air of an area rises next to that of its planet. `land` is what physics reads, and it is a copy of the planet's.
export const joinRise = (of, rise, more) => { land.rise = of.rise = b => rise?.(b) || more(b); };
