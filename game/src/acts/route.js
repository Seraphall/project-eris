// Finding a way on foot across a planet, around trees, rocks, walls and deep water. For animals that come from further off than they can see, see stage.js. No rendering.
import { covers, topAt } from '../physics.js';

const CELL = .6, WIDE = 4, MOST = 6000;       // metres from one step to the next, and across a patch of the map. MOST: steps to try before it settles for getting as close as it can
const STEP = .5, LOW = .35, HEAD = .7;       // how far up or down one step goes, what is low enough to walk over, and how much room there has to be above
const patch = (x, z) => (Math.floor(x / WIDE) + 500) * 1000 + Math.floor(z / WIDE) + 500, cell = (i, j) => (i + 5000) * 10000 + j + 5000;

// from, to: { x, y, z }. height, wet: the ground and the water on it. draft: how deep a swimmer lies, or null for one that walks. wade: how deep a walker goes in.
// pad: how much room it needs to either side. stop: how close to `to` is close enough. keep: somebody it doesn't walk through, { x, z }.
// Returns { pts, left }: the corners of the way, starting at `from`, and how many metres are left at the end of it.
export function findWay(from, to, { height, wet, solids, draft = null, wade = .4, pad = .3, stop = .5, keep = null }) {
  const map = new Map(); for (const s of solids) { if (s.off) continue; const r = (s.r || Math.hypot(s.hx, s.hz)) + pad; for (let x = Math.floor((s.x - r) / WIDE); x <= Math.floor((s.x + r) / WIDE); x++) for (let z = Math.floor((s.z - r) / WIDE); z <= Math.floor((s.z + r) / WIDE); z++) { const k = patch(x * WIDE, z * WIDE); if (!map.has(k)) map.set(k, []); map.get(k).push(s); } }
  // How high it would stand there when it comes from a height of y, or null when it can't
  const tread = (x, z, y) => {
    let top = height(x, z); if (keep && Math.hypot(x - keep.x, z - keep.z) < .7) return null; const near = map.get(patch(x, z)) || [], sea = wet(x, z);
    for (const s of near) if (covers(s, x, z, .05)) { const h = topAt(s, x, z); if (h <= y + .4 && h > top) top = h; }
    if (top < -40) return null; if (draft !== null) top = Math.max(top, sea - draft); else if (sea - top > wade) return null;
    return Math.abs(top - y) > STEP || near.some(s => covers(s, x, z, pad) && topAt(s, x, z) > top + LOW && s.y0 < top + HEAD) ? null : top;
  };
  const straight = (p, q) => { const d = Math.hypot(q.x - p.x, q.z - p.z), n = Math.max(1, Math.ceil(d / .3)); let { y } = p; for (let i = 1; i <= n; i++) { y = tread(p.x + (q.x - p.x) * i / n, p.z + (q.z - p.z) * i / n, y); if (y === null) return false; } return Math.abs(y - q.y) < STEP; };

  const gap = (x, z) => Math.hypot(x - to.x, z - to.z), first = { i: Math.round(from.x / CELL), j: Math.round(from.z / CELL), y: from.y, cost: 0, back: null }, best = new Map([[cell(first.i, first.j), first]]), heap = [];
  const push = (n, f) => { let k = heap.push({ n, f }) - 1; while (k) { const up = k - 1 >> 1; if (heap[up].f <= heap[k].f) break; [heap[up], heap[k]] = [heap[k], heap[up]]; k = up; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; for (let k = 0; ;) { let m = k; for (const c of [2 * k + 1, 2 * k + 2]) if (c < heap.length && heap[c].f < heap[m].f) m = c; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top.n; };
  let end = first, left = gap(from.x, from.z); push(first, left);
  for (let count = 0; heap.length && count < MOST && left > stop; count++) {
    const n = pop(); if (n.done) continue; n.done = true; const d = n === first ? gap(from.x, from.z) : gap(n.i * CELL, n.j * CELL); if (d < left) { left = d; end = n; } if (left <= stop) break;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) {
      if (!a && !b) continue; const i = n.i + a, j = n.j + b, k = cell(i, j), old = best.get(k), cost = n.cost + CELL * (a && b ? 1.414 : 1); if (old && (old.done || old.cost <= cost)) continue;
      const y = tread(i * CELL, j * CELL, n.y); if (y === null) continue; const m = { i, j, y, cost, back: n }; best.set(k, m); push(m, cost + gap(i * CELL, j * CELL));
    }
  }
  const all = []; for (let n = end; n; n = n.back) all.unshift(n === first ? { ...from } : { x: n.i * CELL, y: n.y, z: n.j * CELL }); const last = all[all.length - 1]; if (stop <= 1 && left <= stop && straight(last, to)) { all.push({ ...to }); left = 0; }
  // Only the corners count: from each point straight on to the furthest one that can be walked to
  const pts = [all[0]]; for (let i = 0; i < all.length - 1;) { let j = Math.min(all.length - 1, i + 16); while (j > i + 1 && !straight(all[i], all[j])) j--; pts.push(all[j]); i = j; }
  return { pts, left };
}
