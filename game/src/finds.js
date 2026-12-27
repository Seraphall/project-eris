// Small finds that need a tool from another world: three deep holes in quiet water, and a ring of seeds in Sedgemere. Where they are and how the
// water holds ERIS up. No rendering, so levels and tests can use it; finds-view.js draws them. None of them is needed to heal a planet.
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

// x, z, r: the hole. top: the surface of the water. deep: how far down its floor is. id: what lies on the bottom.
export const POOLS = {
  meadow: { id: 'yearstones', x: 0, z: -106, r: 3.7, top: 16.6, deep: 6 },
  forest: { id: 'drinkroot', x: -8.6, z: 88, r: 3.1, top: 2.85, deep: 5.4 },
  ice: { id: 'bottomlily', x: 28, z: -4.6, r: 3.7, top: -.05, deep: 5.6 },
};
export const RING = { x: -15, z: -32, r: 2.1 };                       // the seeds in Sedgemere
const HELD = .95;                                                     // how deep ERIS sinks without a dive seal. Toward the rim the water carries it higher, over the slope
const far = (p, x, z) => Math.hypot(x - p.x, z - p.z);
export const dig = (h, x, z, p) => { const k = smooth(p.r, p.r - 1.5, far(p, x, z)); return k ? h + (p.top - p.deep - h) * k : h; };
export const inPool = (p, x, z) => far(p, x, z) < p.r;
// For a planet's `sea` and `keep`, see physics.js. open(): is there open water?
export const seaOf = (p, open = () => true) => (x, z) => inPool(p, x, z) && open() ? p.top : -99;
// Without the dive seal ERIS floats, and drifts back to the rim. The rim is steep under water, so whoever swims out is lifted over it.
export function holdUp(b, p, heightAt, open = () => true) {
  const d = far(p, b.x, b.z); if (b.carry || d > p.r + 1.5 || !open()) return false;
  const e = .3, h = heightAt(b.x, b.z), steep = Math.hypot(heightAt(b.x + e, b.z) - heightAt(b.x - e, b.z), heightAt(b.x, b.z + e) - heightAt(b.x, b.z - e)) > e * 1.6; if (h > p.top - HELD && !steep) return false;       // it can stand here
  const at = Math.max(p.top - HELD, h + .13), nx = d > .01 ? (b.x - p.x) / d : 1, nz = d > .01 ? (b.z - p.z) / d : 0, out = b.vx * nx + b.vz * nz; if (b.y > at + .02) return false;
  if (b.diver || b.dares) { if (b.y > p.top - 1.3 && out > .3) { b.y = at; b.vy = Math.max(0, b.vy); } return false; }
  if (out < 2) { b.vx += nx * (2 - out); b.vz += nz * (2 - out); } b.y = at; b.vy = Math.max(0, b.vy); b.gliding = b.grounded = false; return p.held = true;
}
