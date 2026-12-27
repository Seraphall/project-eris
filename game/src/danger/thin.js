// Thin ground on Sedgemere: dried mud over a hollow. A plate holds ERIS for a moment, cracks, and gives way under anything that stands still.
// The hollow has a slope back up. No rendering; thin-view.js draws it.

// way: which way the slope out leads. r: how far the mud reaches. rise: how long that slope is, and `from` where it begins, past the edge of the mud. lip: where the ground drops away, from the same edge. half: half its width
// The first is a dry lake with an old cistern under it, see cistern.js: a door stands in the way out, and past the far shore is a shelf in the hills.
const RISE = 7.6; export const DEPTH = 3.8, HOLDS = 1.15, WEAK = .5, JOLT = .55, BACK = 26;       // metres down; seconds a plate holds, and a weak one, how much of that a landing takes, and how far away ERIS has to be before it dries over again
export const PANS = [{ lake: true, x: 37.5, z: -28.5, y: 2.9, r: 8, way: -.3, rise: 6.4, from: 1.9, lip: .4, half: 2 }, { x: 12.5, z: 36, y: .1, r: 4.8, way: 3.25, rise: RISE, from: -1.4, lip: -.1, half: 1.15 }].map(p => ({ ...p, dx: Math.sin(p.way), dz: Math.cos(p.way) }));
export const LAKE = PANS[0];
const SILL = .45, CELL = .92, smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// Where a spot lies: u along the way out, v to its side, d from the middle. And back again
export const into = (p, x, z) => { const X = x - p.x, Z = z - p.z; return { u: X * p.dx + Z * p.dz, v: X * p.dz - Z * p.dx, d: Math.hypot(X, Z) }; };
export const spot = (p, u, v) => ({ x: p.x + u * p.dx + v * p.dz, z: p.z + u * p.dz - v * p.dx });
export const SHELF = { ...spot(LAKE, -LAKE.r - 2.3, 0), r: 2.5 };
function sink(h, p, { u, v, d }) {
  h += (p.y - DEPTH - h) * smooth(p.r + p.lip, p.r + p.lip - .8, d);
  const floor = p.y - DEPTH + DEPTH * Math.min(1, Math.max(0, (u - p.r - p.from) / p.rise)); return u > 0 && u < p.r + p.from + p.rise + .6 && floor < h ? h + (floor - h) * smooth(p.half + 1, p.half, Math.abs(v)) : h;
}
export const shapeThin = (h, x, z) => {
  for (const p of PANS) { if (p.lake) continue; const at = into(p, x, z); if (at.d > 24) continue; h += (p.y - h) * smooth(p.r + 5, p.r + 1.6, at.d); h = sink(h, p, at); }
  return h;
};
// The lake is cut out of the hills, so it comes after them. Around its far half they stand right up to the mud, and the only way to the shelf is across.
// They come down again on the outside, short of the turbine in the west.
export const shapeLake = (h, x, z) => {
  const p = LAKE, at = into(p, x, z); if (at.d > 24) return h; const far = smooth(-1, 4, -at.u); h += (p.y - h) * smooth(p.r + 5 - 2.4 * far, p.r + 1.6 - 1.9 * far, at.d);
  h = Math.max(h, h + (p.y + 6 - h) * far * smooth(p.r + .1, p.r + 2.4, at.d) * smooth(p.r + 9.5, p.r + 5, at.d)); h += (p.y - h) * smooth(SHELF.r + 1, SHELF.r, Math.hypot(x - SHELF.x, z - SHELF.z)); const cut = sink(h, p, at);
  // In front of the shelf the shore slopes down gently to the top of the cistern's wall, so that ERIS can still get up there when the mud along it has gone
  const front = at.u < 0 ? smooth(3, 2.2, Math.abs(at.v)) : 0; return front ? cut + (p.y - SILL * smooth(p.r + 1.5, p.r + .3, at.d) - (DEPTH - SILL) * smooth(p.r + .1, p.r - .6, at.d) - cut) * front * smooth(p.r + 2.4, p.r + 1.4, at.d) : cut;
};
// More lines for the ground there, see makeGround
export const LAKE_LINES = { x: [27, 48, 26], z: [-42, -12, 38] };
export const offThin = (x, z, pad = 1.4) => PANS.every(p => { const { u, v, d } = into(p, x, z); return d > p.r + pad && !(u > 0 && u < p.r + p.from + p.rise + pad && Math.abs(v) < p.half + 1 + pad); }) && Math.hypot(x - SHELF.x, z - SHELF.z) > SHELF.r + pad;
// Bulbs have found the damp at the bottom
export const BULBS = PANS.flatMap(p => (p.lake ? [[-5.6, 3], [-4.6, -4.6], [2.2, 6]] : [[-1.9, 1.1], [-1.2, -2]]).map(([u, v]) => { const q = spot(p, u, v); return [q.x, q.z]; }));
// Six-sided plates in rows. They are solid, so ERIS walks on them and animals go around.
const hexes = p => { const out = [], w = CELL * Math.sqrt(3), n = Math.ceil(p.r / CELL); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const lx = (i + (j & 1) / 2) * w, lz = j * CELL * 1.5; if (Math.hypot(lx, lz) < p.r + .6) out.push({ x: p.x + lx, z: p.z + lz }); } return out; };
const field = PANS.map(hexes), nearest = (u, v) => { const q = spot(LAKE, u, v), d = h => Math.hypot(h.x - q.x, h.z - q.z); return field[0].reduce((a, b) => d(b) < d(a) ? b : a); };
// On the lake, the heads of the cistern's pillars come up through the mud and never give way. Here and there it has fallen in already, and some plates are thinner than the rest.
export const PILLARS = [[4.4, -2.8], [1.4, 2.2], [-1.6, -3], [-4.4, 1.4], [4, 4.8], [-2, 5.4], [.6, -6], [-5.2, -3.8]].map(([u, v]) => nearest(u, v));
const HOLES = [[5.4, .4], [2, -.8], [-1.2, .2], [-2.6, 2.8], [-4.4, -1.4], [1.6, 5]].map(([u, v]) => nearest(u, v)), thinner = h => { const s = Math.sin(h.x * 12.9 + h.z * 78.2) * 43758.5; return s - Math.floor(s) > .74; };
export const plates = PANS.flatMap((p, pan) => field[pan].filter(h => !PILLARS.includes(h) && !HOLES.includes(h)).map(h => ({ type: 'cyl', kind: 'plate', pan, ...h, r: CELL * 1.04, y0: p.y - .22, y1: p.y + .03, holds: p.lake && thinner(h) ? WEAK : HOLDS })));

// list: the plates' solids, which it switches off and on
export function makeThin(list = plates) {
  const s = {
    list, k: list.map(() => 0), under: -1,       // k: how close each plate is to giving way, 0 to 1
    // body: { x, y, z, grounded, landed }. Returns what happened: { crack: i } when a plate begins to go, { fall: [i, ...] } when some have gone, { back: pan }
    step(dt, body, idle = false) {
      const out = [], on = !idle && body.grounded ? list.findIndex(p => !p.off && Math.abs(body.y - p.y1) < .12 && Math.hypot(body.x - p.x, body.z - p.z) < p.r) : -1; s.under = on;
      if (on >= 0) {
        // The closest plate carries it
        let i = on; list.forEach((p, j) => { if (!p.off && Math.hypot(body.x - p.x, body.z - p.z) < Math.hypot(body.x - list[i].x, body.z - list[i].z)) i = j; }); s.under = i;
        const was = s.k[i]; s.k[i] = Math.min(1, was + dt / list[i].holds + (body.landed > 3 ? JOLT : 0)); if (was < .25 && s.k[i] >= .25) out.push({ crack: i });
        if (s.k[i] >= 1) { const fall = list.flatMap((p, j) => !p.off && Math.hypot(p.x - list[i].x, p.z - list[i].z) < CELL * 1.9 ? [j] : []); for (const j of fall) { list[j].off = true; s.k[j] = 1; } out.push({ fall }); list.forEach((p, j) => { if (!p.off && Math.hypot(p.x - list[i].x, p.z - list[i].z) < CELL * 3.6) s.k[j] = Math.max(s.k[j], .4); }); }
      }
      PANS.forEach((p, pan) => { if (Math.hypot(body.x - p.x, body.z - p.z) < BACK) return; let any = false; list.forEach((q, i) => { if (q.pan === pan && s.k[i]) { any ||= q.off; q.off = false; s.k[i] = 0; } }); if (any) out.push({ back: pan }); });
      return out;
    },
    reset() { list.forEach((p, i) => { p.off = false; s.k[i] = 0; }); },
  };
  s.reset(); return s;
}
