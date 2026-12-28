// The first planet's valley: ground shape and everything solid in it. Pure data, so the physics tests can use it without a renderer.
import { POOLS, holdUp, seaOf } from './finds.js';
import { MENDS, even, mendSolid } from './mend/rules.js';
import { enter, land } from './land.js';
import { stationSolids } from './station/places.js';
import { hollowSolids, offHollow, shapeHollow } from './hollow/rules.js';
import { GORGE, LINES, gorgeSolids, offGorge, shapeGorge } from './areas/gorge.js';
import { LAKE_LINES, offThin, plates, shapeLake, shapeThin } from './danger/thin.js';
import { cisternSolids } from './danger/cistern.js';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export function random(seed) { return () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, z) {
  const i = Math.floor(x), k = Math.floor(z), u = smooth(0, 1, x - i), v = smooth(0, 1, z - k);
  return lerp(lerp(hash(i, k), hash(i + 1, k), u), lerp(hash(i, k + 1), hash(i + 1, k + 1), u), v);
}

// --- The valley. Water comes down from the spring in the north (-z) and runs south through stone channels.
export const EDGE = 60;                                         // nobody gets further out than this
export const COURT = { x: 27, z: 17, r: 9, yaw: .45, y: .5 };   // ruins to climb
export const BASE = { x: 9, z: 13, y: .35 };                    // where ERIS's pod stands
export const SPRING = { x: 0, z: -44, y: 3.5 };
export const TURBINE = { x: 17, z: -35, y: 2.6 };
export const PONDS = [                                          // y is the rim; the bed is DEEP lower
  { id: 'east', x: 20, z: -9, r: 7.5, y: 1.1, pump: [26.6, -14] }, { id: 'west', x: -28, z: -3, r: 8, y: .75, pump: [-33, -10.4] }, { id: 'south', x: -8, z: 27, r: 8, y: 0, pump: [-15.6, 31.5] },
];
export const DEEP = 1.05, FULL = .22;                           // bed depth, and how far below the rim a full pond stands
export const pondLevel = (p, k) => p.y - DEEP + .06 + (DEEP - .06 - FULL) * k;
export const DECK = .62;                                        // how high the deck of a gate lies over its channels, so that the water runs through under it
export const GATES = { a: { x: 0, z: -33, y: 3 }, b: { x: -2, z: -17, y: 2.1 } }, TANK = { x: -11, z: -5, y: 1.45, r: 1.45 };       // the tank feeds the buried pipes
const G = g => g === 'tank' ? [TANK.x, TANK.z, TANK.y] : [GATES[g].x, GATES[g].z, GATES[g].y];
// Each channel is a line of [x, z, height] points running downhill
export const CHANNELS = [
  { id: 'source', from: 'spring', to: 'a', path: [[SPRING.x, SPRING.z, SPRING.y], G('a')] },
  { id: 'mill', from: 'a', side: 0, to: 'turbine', path: [G('a'), [8, -32.5, 2.85], [TURBINE.x - 2.6, TURBINE.z, TURBINE.y]] },
  { id: 'main', from: 'a', side: 1, to: 'b', path: [G('a'), [-2.5, -25, 2.55], G('b')] },
  { id: 'toEast', from: 'b', side: 0, to: 'east', path: [G('b'), [7, -15.5, 1.6], [13.4, -11.6, 1.15]] },
  { id: 'toTank', from: 'b', side: 1, to: 'tank', path: [G('b'), [-6.5, -11, 1.75], G('tank')] },
];
// The pipe from the tank to the south pond lies under the ground. at: how far along it something is. Two side pipes run off into dry ground.
export const PIPE = { id: 'pipe', path: [G('tank'), [-10, 4, .95], [-6.5, 12, .5], [-7.4, 19.8, .06]] };
const DRY = { id: 'dry', path: [G('tank'), [-16, -5.5, 1.1], [-20.8, -4, .8]] };       // the bed of a channel that is long gone
for (const c of [...CHANNELS, PIPE, DRY]) { c.legs = c.path.slice(1).map((q, i) => { const p = c.path[i], len = Math.hypot(q[0] - p[0], q[1] - p[1]); return { p, q, len }; }); c.length = c.legs.reduce((n, l) => n + l.len, 0); }
export function along(c, k) {       // point and direction at a share of a channel's length
  let d = k * c.length; for (const l of c.legs) { if (d <= l.len || l === c.legs.at(-1)) { const t = d / l.len; return { x: lerp(l.p[0], l.q[0], t), z: lerp(l.p[1], l.q[1], t), y: lerp(l.p[2], l.q[2], t), dx: (l.q[0] - l.p[0]) / l.len, dz: (l.q[1] - l.p[1]) / l.len }; } d -= l.len; }
}
// Four old valves without handles. The first and the last stand on the pipe itself, the other two on the side pipes. side: which way a side pipe leaves
export const VALVES = [{ at: .16 }, { at: .38, side: -1 }, { at: .58, side: 1 }, { at: .8 }].map(v => { const p = along(PIPE, v.at), s = v.side || 0; return { ...v, x: p.x - p.dz * s * 2.4, z: p.z + p.dx * s * 2.4, from: p, end: s && { x: p.x - p.dz * s * 6.5, z: p.z + p.dx * s * 6.5 } }; });
// How a shut valve is turned: its bar, along local x, lies across the pipe it belongs to. Opening it turns it a quarter, along the pipe.
export const barYaw = v => { const { dx, dz } = v.from; return v.side ? Math.atan2(-dz, dx) : Math.atan2(dx, dz); };
// The west pond had a spring of its own, on a cliff across the water. The hill on the near side is the only place to glide there from.
export const CLIFF = { x: -41, z: -2.2, y: 4.4, hx: 3.4, hz: 3.2 }, HILL = { x: -34, z: 18, y: 7.6, r: 2.2, fall: .64 };
const CLIFFS = [[CLIFF.x, CLIFF.z, CLIFF.hx, CLIFF.hz, CLIFF.y], [-47.2, -2.5, 3.6, 7.6, 10.4], [-42.2, 3.6, 3, 2.6, 6.6], [-42.6, -8.2, 3.2, 2.8, 7.4]];
export function nearChannel(x, z) {  // distance to the closest channel, and its height there
  let best = 99, y = 0;
  for (const c of [...CHANNELS, DRY, PIPE]) for (const { p, q, len } of c.legs) { const t = clamp(((x - p[0]) * (q[0] - p[0]) + (z - p[1]) * (q[1] - p[1])) / (len * len)), d = Math.hypot(x - lerp(p[0], q[0], t), z - lerp(p[1], q[1], t)); if (d < best) { best = d; y = lerp(p[2], q[2], t); } }
  return [best, y];
}

function shape(x, z) {
  let h = .8 - z * .052 + (noise(x * .085 + 40, z * .085 + 9) - .45) * 2.4 + (noise(x * .33, z * .33) - .5) * .35;
  const flat = (p, r, soft) => { h = lerp(h, p.y, smooth(r + soft, r, Math.hypot(x - p.x, z - p.z))); };
  flat(COURT, COURT.r, 6); flat(BASE, 7.6, 4); flat(TURBINE, 4.5, 5);
  for (const p of PONDS) flat(p, p.r + 1, 5);
  const [d, y] = nearChannel(x, z); h = lerp(h, y, smooth(5, 1.5, d));
  h = Math.max(h, HILL.y + (noise(x * .4 + 7, z * .4) - .5) * .4 * smooth(2, 5, Math.hypot(x - HILL.x, z - HILL.z)) - HILL.fall * Math.max(0, Math.hypot(x - HILL.x, z - HILL.z) - HILL.r));
  for (const p of PONDS) { const d = Math.hypot(x - p.x, z - p.z) + (noise(x * .4, z * .4) - .5) * 1.4; h -= DEEP * smooth(p.r, p.r - 3.4, d); }
  const r = Math.hypot(x, z); h = shapeThin(even(h, x, z, MENDS.meadow), x, z);
  return shapeLake(shapeGorge(shapeHollow(h + smooth(46, 56, r) * (8.5 + 8 * noise(x * .07 + 7, z * .07)) + smooth(66, 110, r) * 26 * noise(x * .05 + 3, z * .05), x, z), x, z), x, z);
}

// Ground mesh lines sit close together near the middle and spread out toward the hills. more: { x: [from, to, n], z: ... } puts n lines in a stretch
// instead, for an area past the hills, or in each of a list of stretches. Triangles there and everywhere else keep the direction they had.
export function makeGround(shape, more = {}) {
  const N = 128, EVEN = [...Array(N + 1)].map((_, i) => { const u = i / N * 2 - 1; return u * 46 + Math.sign(u) * Math.abs(u) ** 5 * 74; });
  const extra = m => (!m ? [] : Array.isArray(m[0]) ? m : [m]).reduce((lines, [a, b, n]) => { const kept = lines.filter(v => v < a || v > b), k = n + (lines.length - kept.length - n & 1); return [...kept, ...[...Array(k)].map((_, i) => a + (b - a) * (i + .5) / k)].sort((p, q) => p - q); }, EVEN);
  const LINES = extra(more.x), DEPTHS = extra(more.z), GRID = LINES.map(x => DEPTHS.map(z => shape(x, z)));
  function cell(LINES, v) { let a = 0, b = LINES.length - 1; while (b - a > 1) { const m = a + b >> 1; if (LINES[m] <= v) a = m; else b = m; } return a; }
  // Height of the drawn triangles, not of the smooth shape behind them, so feet meet the surface exactly.
  function heightAt(x, z) {
    const i = cell(LINES, x), j = cell(DEPTHS, z), u = clamp((x - LINES[i]) / (LINES[i + 1] - LINES[i])), v = clamp((z - DEPTHS[j]) / (DEPTHS[j + 1] - DEPTHS[j]));
    const a = GRID[i][j], b = GRID[i + 1][j], c = GRID[i][j + 1], d = GRID[i + 1][j + 1];
    if ((i + j) % 2) return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
    return u > v ? a + (b - a) * u + (d - b) * v : a + (c - a) * v + (d - c) * u;
  }
  return { terrain: { lines: LINES, depths: DEPTHS, grid: GRID }, heightAt };
}
export const { terrain, heightAt } = makeGround(shape, { x: LAKE_LINES.x, z: [LINES.z, LAKE_LINES.z] });

// Solids. `grab` means ERIS can hold its edges and climb up. box: half sizes hx, hz, turned by yaw, from y0 up to y1. A ramp is a box whose top runs from `low` at local -x up to y1 at +x.
const solids = [];
const place = (lx, lz) => { const c = Math.cos(COURT.yaw), s = Math.sin(COURT.yaw); return [COURT.x + lx * c + lz * s, COURT.z - lx * s + lz * c]; };
function block(lx, lz, w, d, top, o = {}) { const [x, z] = place(lx, lz); solids.push({ type: 'box', kind: 'block', grab: true, x, z, yaw: COURT.yaw, hx: w / 2, hz: d / 2, y0: COURT.y - .6, y1: COURT.y + top, ...o }); }
block(0, 0, 5, 4.4, 2.4);                                    // main terrace
block(-5, 0, 5, 2, 2.4, { low: COURT.y });                   // ramp up
[[0, -4.4, .27], [0, -3.85, .54], [0, -3.3, .81], [0, -2.75, 1.08]].forEach(([x, z, h]) => block(x - 1.4, z + .3, 2, .56, h));   // stairs
block(1.5, -3.1, 1.6, 1.6, 1.7);                             // hop from the stairs, then onto the terrace
block(5.9, 0, 2.6, 3, 2.4);                                  // gap jump
block(5.9, 4.1, 1.7, 1.7, 3.2);
block(2.6, 5.4, 1.5, 1.5, 3.9);
block(-1.2, 5.6, 2.4, 2.4, 4.6);                             // lookout
const pillar = (x, z, r, h, lean) => solids.push({ type: 'cyl', kind: 'pylon', x, z, r, y0: heightAt(x, z) - .6, y1: heightAt(x, z) + h, lean });
pillar(...place(-4.2, -4.6), .75, 8.5, .07); pillar(...place(8.6, -3.4), .7, 5, -.1); pillar(-20, -24, 1, 11, .05); pillar(-26, -19, .8, 6, -.09); pillar(9, -26, .8, 7, .08);


// Water works. Channels are low enough to step onto.
export const CURB = .22;
for (const c of CHANNELS) for (const { p, q, len } of c.legs) solids.push({ type: 'box', kind: 'channel', x: (p[0] + q[0]) / 2, z: (p[1] + q[1]) / 2, yaw: Math.atan2(-(q[1] - p[1]), q[0] - p[0]), hx: len / 2, hz: .72, y0: q[2] - 1.5, low: p[2] + CURB, y1: q[2] + CURB });
for (const id in GATES) { const g = GATES[id]; solids.push({ type: 'cyl', kind: 'gate', x: g.x, z: g.z, r: 1.5, y0: g.y - 1, y1: g.y + DECK }, { type: 'cyl', kind: 'vane', x: g.x, z: g.z, r: .3, y0: g.y - 1, y1: g.y + DECK + 1.45 }, ...CHANNELS.filter(c => c.from === id).map(c => { const [, [x, z]] = c.path, yaw = Math.atan2(x - g.x, z - g.z); return { type: 'box', kind: 'vane', x: g.x + Math.sin(yaw) * 1.72, z: g.z + Math.cos(yaw) * 1.72, yaw, hx: .7, hz: .12, y0: g.y - 1, y1: g.y + 1.4 }; })); }
solids.push({ type: 'cyl', kind: 'tank', x: TANK.x, z: TANK.z, r: TANK.r, y0: TANK.y - 1, y1: TANK.y + .75 });
for (const v of VALVES) { v.y = heightAt(v.x, v.z); solids.push({ type: 'cyl', kind: 'valve', x: v.x, z: v.z, r: .42, y0: v.y - .5, y1: v.y + 1.1 }); }
for (const [x, z, hx, hz, y1] of CLIFFS) solids.push({ type: 'box', kind: 'cliff', x, z, yaw: 0, hx, hz, y0: -.6, y1 });
for (const p of PONDS) solids.push({ type: 'cyl', kind: 'pump', x: p.pump[0], z: p.pump[1], r: 1, y0: p.y - 1, y1: p.y + 3.2 });
solids.push({ type: 'box', kind: 'turbine', x: TURBINE.x, z: TURBINE.z, yaw: 0, hx: 2.4, hz: 1.5, y0: TURBINE.y - 1, y1: TURBINE.y + 5 });
export const pod = { type: 'cyl', kind: 'pod', x: BASE.x, z: BASE.z, r: 1.25, y0: BASE.y - 1, y1: BASE.y + 2.5 }, dome = { type: 'cyl', kind: 'dome', x: BASE.x + 4.9, z: BASE.z - 1.4, r: 2.45, y0: BASE.y - 1, y1: BASE.y + 2.6, off: true };
solids.push(pod, dome, ...stationSolids(BASE));
const [TX, TZ] = place(-1.2, 6.35); export const tablet = { type: 'cyl', kind: 'tablet', x: TX, z: TZ, r: .45, y0: COURT.y + 4.6, y1: COURT.y + 5.9 };
solids.push(tablet);
const ROOM = along(PIPE, .555);       // trees keep clear of the middle of the pipe

const clear = (x, z, gap) => Math.hypot(x - BASE.x, z - BASE.z) > 9 && Math.hypot(x - COURT.x, z - COURT.z) > COURT.r + 2 && Math.hypot(x - TURBINE.x, z - TURBINE.z) > 6.5 && nearChannel(x, z)[0] > 2.6
  && PONDS.every(p => Math.hypot(x - p.x, z - p.z) > p.r + 1.8) && Math.hypot(x - ROOM.x, z - ROOM.z) > 6 && solids.every(s => s.type === 'box' || s.kind === 'valve' || Math.hypot(x - s.x, z - s.z) > s.r + gap);
const rnd = random(11);
function scatter(n, gap, max, make) { let tries = 0; for (let got = 0; got < n && tries++ < n * 40;) { const a = rnd() * Math.PI * 2, r = 6 + (max - 6) * Math.sqrt(rnd()), x = Math.cos(a) * r, z = Math.sin(a) * r; if (clear(x, z, gap)) { solids.push(make(x, z, heightAt(x, z))); got++; } } }
scatter(34, 4.5, 45, (x, z, y) => { const size = .8 + rnd() * .55; return { type: 'cyl', kind: 'tree', crown: [1.5, 3.2, 5.2], x, z, r: .24 * size, y0: y - .5, y1: y + 5 * size, ground: y, size, turn: rnd() * 6.3 }; });
scatter(30, 2, 44, (x, z, y) => { const size = .45 + rnd() ** 2 * 1.1; return { type: 'cyl', kind: 'rock', x, z, r: size * .86, y0: y - size, y1: y + size * .62, ground: y, size, turn: rnd() * 6.3 }; });
// Is a spot free of the top of the hill, the cliff, and the way between them?
export const offSpring = (x, z) => Math.hypot(x - HILL.x, z - HILL.z) > 7 && CLIFFS.every(([cx, cz, hx, hz]) => Math.abs(x - cx) > hx + 1.2 || Math.abs(z - cz) > hz + 1.2);
// The hidden corner comes last and clears its own room, so every other tree and rock stays where it was
for (let i = solids.length; i--;) if ((solids[i].kind === 'tree' || solids[i].kind === 'rock') && !(offHollow(solids[i].x, solids[i].z) && offGorge(solids[i].x, solids[i].z) && offSpring(solids[i].x, solids[i].z) && offThin(solids[i].x, solids[i].z))) solids.splice(i, 1);
solids.push(...hollowSolids(heightAt), ...gorgeSolids, mendSolid(MENDS.meadow), ...plates, ...cisternSolids);
export { solids };
// The valley is where ERIS stands until another planet is entered
export const VALLEY = { heightAt, solids, edge: EDGE, base: BASE, dome, areas: [GORGE], sea: seaOf(POOLS.meadow), keep: b => { holdUp(b, POOLS.meadow, heightAt); } };
if (!land.heightAt) enter(VALLEY);
