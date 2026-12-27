// Thin ground on Sedgemere: dried mud over a hollow. A plate holds ERIS for a moment, cracks, and gives way under anything that stands still.
// The hollow has a slope back up. No rendering; thin-view.js draws it.

// way: which way the slope out leads. r: how far the mud reaches
export const PANS = [{ x: 33, z: -25, y: 2.9, r: 4.8, way: .1 }, { x: 12.5, z: 36, y: .1, r: 4.8, way: 3.25 }].map(p => ({ ...p, dx: Math.sin(p.way), dz: Math.cos(p.way) }));
export const DEPTH = 3.8, RISE = 7.6, HOLDS = 1.15, JOLT = .55, BACK = 26;       // metres down and how long the slope out is; seconds a plate holds, how much of that a landing takes, and how far away ERIS has to be before it dries over again
const CELL = .92, HALF = 1.15, smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// Where a spot lies: u along the way out, v to its side, d from the middle
const into = (p, x, z) => { const X = x - p.x, Z = z - p.z; return { u: X * p.dx + Z * p.dz, v: X * p.dz - Z * p.dx, d: Math.hypot(X, Z) }; };
export const shapeThin = (h, x, z) => {
  for (const p of PANS) {
    const { u, v, d } = into(p, x, z); if (d > 24) continue; h += (p.y - h) * smooth(p.r + 5, p.r + 1.6, d);
    h -= DEPTH * smooth(p.r - .1, p.r - .9, d);
    const floor = p.y - DEPTH + DEPTH * Math.min(1, Math.max(0, (u - p.r + 1.4) / RISE)); if (u > 0 && u < p.r + RISE + 2 && floor < h) h += (floor - h) * smooth(HALF + 1, HALF, Math.abs(v));
  }
  return h;
};
export const offThin = (x, z, pad = 1.4) => PANS.every(p => { const { u, v, d } = into(p, x, z); return d > p.r + pad && !(u > 0 && u < p.r + RISE + pad && Math.abs(v) < HALF + 1 + pad); });
// Two bulbs have found the damp at the bottom of each hollow
export const BULBS = PANS.flatMap(p => [[-1.9, 1.1], [-1.2, -2]].map(([u, v]) => [p.x + u * p.dx + v * p.dz, p.z + u * p.dz - v * p.dx]));
// Six-sided plates in rows. They are solid, so ERIS walks on them and animals go around.
export const plates = PANS.flatMap((p, pan) => { const out = [], w = CELL * Math.sqrt(3), n = Math.ceil(p.r / CELL); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const lx = (i + (j & 1) / 2) * w, lz = j * CELL * 1.5; if (Math.hypot(lx, lz) < p.r + .6) out.push({ type: 'cyl', kind: 'plate', pan, x: p.x + lx, z: p.z + lz, r: CELL * 1.04, y0: p.y - .22, y1: p.y + .03 }); } return out; });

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
        const was = s.k[i]; s.k[i] = Math.min(1, was + dt / HOLDS + (body.landed > 3 ? JOLT : 0)); if (was < .25 && s.k[i] >= .25) out.push({ crack: i });
        if (s.k[i] >= 1) { const fall = list.flatMap((p, j) => !p.off && Math.hypot(p.x - list[i].x, p.z - list[i].z) < CELL * 1.9 ? [j] : []); for (const j of fall) { list[j].off = true; s.k[j] = 1; } out.push({ fall }); list.forEach((p, j) => { if (!p.off && Math.hypot(p.x - list[i].x, p.z - list[i].z) < CELL * 3.6) s.k[j] = Math.max(s.k[j], .4); }); }
      }
      PANS.forEach((p, pan) => { if (Math.hypot(body.x - p.x, body.z - p.z) < BACK) return; let any = false; list.forEach((q, i) => { if (q.pan === pan && s.k[i]) { any ||= q.off; q.off = false; s.k[i] = 0; } }); if (any) out.push({ back: pan }); });
      return out;
    },
    reset() { list.forEach((p, i) => { p.off = false; s.k[i] = 0; }); },
  };
  s.reset(); return s;
}
