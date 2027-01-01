// What stands in the way between the camera and something the player wants to target, or between ERIS and what it scans. No renderer needed.
import { heightAt, land } from './land.js';

// Where a line enters and leaves a solid, in metres from `eye` along `way` (length 1), or null when it misses. A tree counts once for its trunk and once for its crown.
const slab = (o, d, lo, hi, span) => { if (Math.abs(d) < 1e-9) return o > lo && o < hi; const a = (lo - o) / d, b = (hi - o) / d; span[0] = Math.max(span[0], Math.min(a, b)); span[1] = Math.min(span[1], Math.max(a, b)); return span[0] < span[1]; };
function tube(eye, way, x, z, r, y0, y1) {
  const ox = eye.x - x, oz = eye.z - z, a = way.x * way.x + way.z * way.z, b = ox * way.x + oz * way.z, c = ox * ox + oz * oz - r * r, span = [0, Infinity];
  if (a < 1e-9) { if (c > 0) return null; } else { const q = b * b - a * c; if (q <= 0) return null; const s = Math.sqrt(q); span[0] = Math.max(0, (-b - s) / a); span[1] = (-b + s) / a; }
  return span[0] < span[1] && slab(eye.y, way.y, y0, y1, span) ? span : null;
}
export function through(s, eye, way) {
  if (s.type === 'cyl') return tube(eye, way, s.x, s.z, s.r, s.y0, s.y1);
  const c = Math.cos(s.yaw || 0), n = Math.sin(s.yaw || 0), dx = eye.x - s.x, dz = eye.z - s.z, ox = dx * c - dz * n, oz = dx * n + dz * c, wx = way.x * c - way.z * n, wz = way.x * n + way.z * c, span = [0, Infinity];
  if (!slab(ox, wx, -s.hx, s.hx, span) || !slab(oz, wz, -s.hz, s.hz, span)) return null;
  if (s.low == null) return slab(eye.y, way.y, s.y0, s.y1, span) ? span : null;
  const k = (s.y1 - s.low) / (2 * s.hx);       // a ramp: measured from its sloping top
  return slab(eye.y - s.low - (ox + s.hx) * k, way.y - wx * k, -1e6, 0, span) && slab(eye.y, way.y, s.y0, 1e6, span) ? span : null;
}
// The leaves of a tree. Its solid is only the trunk, and `crown` says where the leaves are for a tree of size 1: [how wide, from, to, how far it leans over]
function crown(s, eye, way) { if (!s.crown) return null; const [r, low, high, lean = 0] = s.crown, k = s.size; return tube(eye, way, s.x + Math.sin(s.turn) * lean * k, s.z + Math.cos(s.turn) * lean * k, r * k, s.ground + low * k, s.ground + high * k); }

// Is this solid the target itself, or a part of it? Then it can't hide the target.
// beam: for the scanner, a platform that the target stands on is never a part of it.
const part = (s, t, r, beam) => { if (beam && s.grab && t.y > s.y1 && s.id !== t.id && s.kind !== t.id) return false; const d = Math.hypot(s.x - t.x, s.z - t.z), wide = s.type === 'cyl' ? s.r : Math.max(s.hx, s.hz); return t.y > s.y0 - .3 && t.y < s.y1 + .9 && (s.id && s.id === t.id || s.kind === t.id && d < r + wide || d < Math.max(.3, r, wide * .5) && wide < r * 2 + .6); };

// Does something solid cover the target t on the way from `eye` to the point p? r: how wide the target is, because what is that close to it doesn't cover it.
// What the camera itself is in, such as the leaves of a low tree, covers nothing.
// beam: is it the scanner's beam? See part().
// faded: the solids that are see-through right now. Walls of a ship's room (`shell`) are left out, because the ship knows which room can be seen.
export function covered(eye, p, t, r = .45, faded = null, beam = false) {
  const x = p.x - eye.x, y = p.y - eye.y, z = p.z - eye.z, far = Math.hypot(x, y, z) || 1e-6, way = { x: x / far, y: y / far, z: z / far }, end = far - r - .15;
  return land.solids.some(s => {
    if (s.off || s.shell || s.clear || faded?.get(s) > .5) return false; const hit = through(s, eye, way), top = crown(s, eye, way);
    return (hit && hit[0] > 0 && hit[0] < end && hit[1] - hit[0] > .08 || top && top[0] > 0 && top[0] < end) && !part(s, t, r, beam);
  });
}
// Does the ground itself rise between the camera and the target?
export function buried(eye, t) {
  for (let i = 1; i < 16; i++) { const k = i / 17, x = eye.x + (t.x - eye.x) * k, z = eye.z + (t.z - eye.z) * k; if (heightAt(x, z) > eye.y + (t.y + .3 - eye.y) * k) return true; }
  return false;
}

// --- The scanner. Its beam starts at ERIS's hand, so what the camera or even ERIS's eyes can see may still be blocked, and nothing counts as see-through.
const SOME = .45, TOP = .3, THICK = .12;       // THICK: how far the beam reaches below its middle, so that it doesn't scrape along the edge of a platform
export const RANGE = 1.5, LIFT = 1.5, LENS = .95;       // in metres: how far the scanner reaches at most, how much further it reaches straight up and down, so that what sits high up or flies can be scanned from below, and how high ERIS holds it
// The part of the target that a beam from `lens` can get to: its middle, its top or either side, or null. size: [how wide, how far it goes up from its middle], as for tapping
export function beamTo(lens, t, [r = SOME, up = TOP] = []) {
  if (buried(lens, t)) return null; const dx = t.x - lens.x, dz = t.z - lens.z, d = Math.hypot(dx, dz) || 1, sx = -dz / d * r * .8, sz = dx / d * r * .8, low = { x: lens.x, y: lens.y - THICK, z: lens.z };
  for (const [x, y, z] of [[0, 0, 0], [0, up * .8, 0], [sx, 0, sz], [-sx, 0, -sz]]) { const p = { x: t.x + x, y: t.y + y, z: t.z + z }; if (!covered(lens, p, t, r, null, true) && !covered(low, { ...p, y: p.y - THICK }, t, r, null, true)) return p; } return null;
}
export const clearTo = (lens, t, size) => !!beamTo(lens, t, size);
// Is the target close enough? Measured to the nearest part of it, and height only counts past LIFT. reach: how far off its middle may be, for things that take less than RANGE. more: metres to spare, for a scan that has begun
export function inRange(lens, t, [r = SOME, up = TOP, down = TOP] = [], reach = 4.8, more = 0) {
  const side = Math.max(0, Math.hypot(t.x - lens.x, t.z - lens.z) - r), tall = Math.max(0, t.y - down - lens.y, lens.y - t.y - up); return Math.hypot(side, Math.max(0, tall - LIFT)) <= Math.min(RANGE, reach - r) + more;
}
// Is it too deep for a scanner that isn't sealed? Not in water that ERIS can stand in, and not while a part of it sticks out. water: height of the surface there
export const WADE = 1;
export const tooDeep = (t, water, [, up = TOP] = []) => water - t.y > WADE && water > t.y + up;
