// The sky islands: seven pieces of land with nothing in between, and everything solid on them. Pure data, no rendering.
// ERIS lands on the home island in the south (+z). The orchard is in the west, the basin in the east and the harbour in the north. Two small
// rocks lie on the way to the harbour, and one island is too far for any jump.
import { MENDS, mendSolid } from '../mend/rules.js';
import { hazardSolids, offHazard } from '../danger/hazards.js';
import { clamp, hash, lerp, noise, random, smooth } from '../level.js';
import { rising } from '../gusts.js';
import { offStation, stationSolids } from '../station/places.js';
import { CELL } from './ballast.js';
import { DIAL, NOTE as NEST_NOTE, PERCH, RINGS as WIND, RING_ISLES, offRings, riseRings, ringSolids } from '../areas/rings.js';

export const EDGE = 74, VOID = -60, FALL = -13;                          // height reported where there is no land, and where ERIS is caught after a fall
export const BASE = { x: 0, z: 18, y: 2 };
export const ISLES = {
  home: { x: 0, z: 15, r: 15.8, y: 2, deep: 11, seed: 1 }, orchard: { x: -31, z: 0, r: 12.6, y: 3.6, deep: 10, seed: 2 }, basin: { x: 33.2, z: -.6, r: 14, y: 1.2, deep: 10, seed: 3 }, harbour: { x: -1, z: -34, r: 15, y: 5, deep: 13, seed: 4 },
  west: { x: -18, z: -19, r: 3.6, y: 4.6, deep: 4, seed: 5 }, east: { x: 17, z: -20.5, r: 3.6, y: 3.4, deep: 4, seed: 6 }, far: { x: -47, z: -36, r: 6, y: 2.4, deep: 6, seed: 7 }, ...RING_ISLES,
};
export const LOOSE = ['orchard', 'basin', 'harbour'];                      // the islands whose engines have lost their ballast
const at = (id, x, z) => ({ x: ISLES[id].x + x, z: ISLES[id].z + z, y: ISLES[id].y });
// The loading floor. x and z are the middle. was: the sockets it had before it was made harder, for saves that had filled those.
export const BOARDS = {
  orchard: { ...at('orchard', 2.4, -1.2), cols: 5, rows: 5, stones: [[0, 0], [4, 0]], sockets: [[1, 3], [2, 3]], posts: [[4, 1], [4, 4], [0, 2], [3, 3]], was: [[2, 1]] },
};
// The harbour's floor has one stone that is too heavy to push, and a balloon to lift it. The basin only has room where a floor could have been. SITES: the paved places
export const DOCK = { ...at('harbour', -.6, 2.2), cols: 6, rows: 6, posts: [], start: [4, 5], sockets: [[1, 1]] };
export const SITES = { ...BOARDS, basin: { ...at('basin', -3.6, -2.6), cols: 6, rows: 5 }, harbour: DOCK };
export const cellAt = (b, c, r) => ({ x: b.x + (c - (b.cols - 1) / 2) * CELL, z: b.z + (r - (b.rows - 1) / 2) * CELL });
export const ENGINES = { home: at('home', 6.5, -8), orchard: at('orchard', -6.2, -4.6), basin: at('basin', -7.5, 5.6), harbour: at('harbour', -9.4, -4.2) };
export const POSTS = { orchard: at('orchard', 2.2, 4.6) }, CLEAR = [at('basin', 2.4, -7.4), at('harbour', -7, 4.6)];       // call posts, and two open spots without one
export const VANE = at('harbour', -7, 4.6);                               // a mast with a ribbon for every layer of wind
export const POND = { ...at('basin', 7, 3.6), r: 4, deep: .85 };
export const COLUMN = { x: POND.x, z: POND.z, r: 2.5, y: POND.y - POND.deep, top: POND.y + 8.4 }, CLASP = { x: POND.x, z: POND.z, y: POND.y + 6.4 };       // the basin's water, which stands over its dry bed, and what holds it up there
export const WHEEL = at('harbour', -1, -9.6), CHART = at('home', -8, -5), CRANE = { ...at('harbour', 8.6, -6.4), yaw: .2, tiers: [[0, 0, 3.8, 4.6], [.1, -.35, 2.5, 8.8]] };
export const QUAY = at('harbour', 9.6, 5), MOORING = at('far', -.6, -.6), GUSTS = [{ ...at('harbour', -11.6, .6), r: 1.5, up: 9 }, { ...at('far', 3.4, 1.2), r: 1.4, up: 11 }];       // rising air, for the glider

// --- Shape. An island is a ring of corners round its middle, drawn as flat triangles, and heightAt gives exactly the height of those.
const SEG = 40, RINGS = 12, TAU = Math.PI * 2;
const near = (p, x, z) => Math.hypot(x - p.x, z - p.z);
// Bridges: from one island's rim to the next. They hang in pieces until the island named first has its weight back.
const LINKS = [['orchard', 'home'], ['orchard', 'west'], ['basin', 'home'], ['basin', 'east'], ['harbour', 'west'], ['harbour', 'east']];
const wobble = (i, a) => i.r * (1 + .07 * Math.sin(a * 3 + i.seed * 1.7) + .045 * Math.sin(a * 5 + i.seed * 4.1) + (hash(i.seed, Math.round(a / TAU * SEG) % SEG) - .5) * .05);
const FLAT = [[BASE, 7.6, 3], ...Object.values(ENGINES).map(p => [p, 1.8, 2]), ...[...Object.values(POSTS), ...CLEAR].map(p => [p, 1, 1.5]), [CHART, 2, 2], [MENDS.sky, 1.6, 1.5], [CRANE, 3.2, 2], [WHEEL, 2.6, 2], [QUAY, 1.2, 1.5], [MOORING, 3.6, 1.5], [DIAL, 13.4, 1], [PERCH, 2.6, 1], [NEST_NOTE, 1.4, 1.5]];
function rise(id, x, z, k) {       // k: 0 in the middle, 1 at the rim
  const i = ISLES[id]; let h = i.y + ((noise(x * .17 + i.seed * 9, z * .17 + 5) - .45) * 1.7 + (noise(x * .5, z * .5 + i.seed) - .5) * .35) * smooth(1, .8, k) * smooth(2, 8, i.r);
  const flat = (d, r, soft, y) => { h = lerp(h, y, smooth(r + soft, r, d)); };
  for (const [p, r, soft] of FLAT) if (p.y === i.y) flat(near(p, x, z), r, soft, p.y);
  const b = SITES[id]; if (b) flat(Math.max(0, Math.hypot(Math.max(0, Math.abs(x - b.x) - b.cols * CELL / 2), Math.max(0, Math.abs(z - b.z) - b.rows * CELL / 2))), .9, 1.8, b.y);
  if (id === 'basin') { flat(near(POND, x, z), POND.r + .3, 1.6, i.y); h -= POND.deep * smooth(POND.r, POND.r - 1.7, near(POND, x, z)); } return h;
}
export const meshes = Object.fromEntries(Object.entries(ISLES).map(([id, i]) => {
  const rim = [...Array(SEG)].map((_, j) => { const a = j / SEG * TAU, r = wobble(i, a); return [Math.cos(a) * r, Math.sin(a) * r]; });
  const grid = [...Array(RINGS + 1)].map((_, k) => rim.map(([x, z]) => rise(id, i.x + x * k / RINGS, i.z + z * k / RINGS, k / RINGS)));
  return [id, { rim, grid }];
}));
export const seg = SEG, rings = RINGS;
// Where a point is on an island: { j: slice, u, v: shares of the two corners' directions, s: 0 in the middle and 1 on the rim }
function slice(id, x, z) {
  const i = ISLES[id], { rim } = meshes[id], dx = x - i.x, dz = z - i.z; let j = Math.floor((Math.atan2(dz, dx) / TAU + 1) * SEG) % SEG;
  const [ax, az] = rim[j], [bx, bz] = rim[(j + 1) % SEG], det = ax * bz - az * bx, u = (dx * bz - dz * bx) / det, v = (ax * dz - az * dx) / det; return { j, u, v, s: u + v };
}
export function isleAt(x, z, pad = 0) { for (const id in ISLES) if (near(ISLES[id], x, z) < ISLES[id].r * 1.2 + pad && slice(id, x, z).s * ISLES[id].r < ISLES[id].r + pad) return id; return ''; }
export function heightAt(x, z) {
  const id = isleAt(x, z); if (!id) return VOID; const { j, u, v, s } = slice(id, x, z), { grid } = meshes[id], k = Math.min(RINGS - 1, Math.floor(s * RINGS)), n = (j + 1) % SEG;
  const a = grid[k][j], b = grid[k][n], c = grid[k + 1][j], d = grid[k + 1][n], U = u * RINGS, V = v * RINGS;       // corners a (k, 0), b (0, k), c (k + 1, 0), d (0, k + 1)
  if (!k) return a + (c - a) * U + (d - a) * V;
  // two triangles, a c d and a d b
  const out = U + V - k; if (V <= out * (k + 1)) { const wd = V / (k + 1), wc = out - wd; return a + (c - a) * wc + (d - a) * wd; }
  const wd = out, wb = (V - wd * (k + 1)) / k; return a + (d - a) * wd + (b - a) * wb;
}
// Is a spot inside the rock of an island? The camera stays out of it.
export function inside(x, y, z) { const id = isleAt(x, z, .25); if (!id) return false; const i = ISLES[id], h = heightAt(x, z), { s } = slice(id, x, z); return y < (h === VOID ? i.y : h) + .22 && y > i.y - 1 - i.deep * (1 - Math.min(1, s)); }
// The rim next to a body that has jumped short of it: ERIS can catch hold there
export function rimAt(b) {
  const id = isleAt(b.x, b.z, .42); if (!id) return null; const i = ISLES[id], { j, s } = slice(id, b.x, b.z); if (s < .97) return null; const { rim } = meshes[id], [ax, az] = rim[j], [bx, bz] = rim[(j + 1) % SEG], l = Math.hypot(bx - ax, bz - az), nx = (bz - az) / l, nz = -(bx - ax) / l;       // the rim runs from a to b, with the way out on this side
  const t = clamp(((b.x - i.x - ax) * (bx - ax) + (b.z - i.z - az) * (bz - az)) / (l * l), .02, .98), x = i.x + ax + (bx - ax) * t, z = i.z + az + (bz - az) * t; return { nx, nz, x, z, top: heightAt(x - nx * .3, z - nz * .3), half: 0 };
}

// --- Weight. hold is set by the planet: 0 while an island is loose, 1 once its engine has its ballast back
export const hold = { orchard: 0, basin: 0, harbour: 0 }, LIGHT = .34;
export const looseAt = (x, z) => LOOSE.reduce((k, id) => Math.max(k, (1 - hold[id]) * smooth(ISLES[id].r + 11, ISLES[id].r + 8, near(ISLES[id], x, z))), 0);
export const pull = (x, z) => 1 - (1 - LIGHT) * looseAt(x, z);
export const gustAt = rising(GUSTS);

// --- Solids, in the same form as on the other planets
const solids = [], solid = o => { solids.push(o); return o; }, cyl = (kind, p, r, y0, y1, o) => solid({ type: 'cyl', kind, x: p.x, z: p.z, r, y0, y1, ...o });
export const bridges = LINKS.map(([from, to]) => {
  const p = ISLES[from], q = ISLES[to], d = Math.hypot(q.x - p.x, q.z - p.z), ux = (q.x - p.x) / d, uz = (q.z - p.z) / d, edge = (id, s) => { const i = ISLES[id]; let r = i.r * .7; while (isleAt(i.x + ux * s * r, i.z + uz * s * r) === id) r += .05; return r; };
  const a = edge(from, 1) - 1.1, b = d - edge(to, -1) + 1.1, A = { x: p.x + ux * a, z: p.z + uz * a, y: p.y + .06 }, B = { x: p.x + ux * b, z: p.z + uz * b, y: q.y + .06 }, up = B.y > A.y ? 1 : -1;
  const box = solid({ type: 'box', kind: 'bridge', x: (A.x + B.x) / 2, z: (A.z + B.z) / 2, yaw: Math.atan2(-uz * up, ux * up), hx: (b - a) / 2, hz: 1.05, y0: Math.min(A.y, B.y) - .5, low: Math.min(A.y, B.y), y1: Math.max(A.y, B.y), off: true });
  return { by: from, to, a: A, b: B, len: b - a, solid: box };
});
// The rims where a bridge arrives are level with it
for (const { by, to, a, b } of bridges) for (const [id, p] of [[by, a], [to, b]]) { const i = ISLES[id], { rim, grid } = meshes[id]; rim.forEach(([x, z], j) => { for (let k = 1; k <= RINGS; k++) grid[k][j] = lerp(grid[k][j], i.y, smooth(3.4, 1.9, near(p, i.x + x * k / RINGS, i.z + z * k / RINGS))); }); }
export const floors = {}, stones = {};
for (const id in BOARDS) {
  const b = BOARDS[id]; floors[id] = solid({ type: 'box', kind: 'floor', x: b.x, z: b.z, yaw: 0, hx: b.cols * CELL / 2 + .15, hz: b.rows * CELL / 2 + .15, y0: b.y - .6, y1: b.y + .08 });
  for (const [c, r] of b.posts) { const p = cellAt(b, c, r); cyl('post', p, .42, b.y - .5, b.y + 1.35); }
  stones[id] = b.stones.map(([c, r], i) => { const p = cellAt(b, c, r); return solid({ type: 'box', kind: 'ballast', x: p.x, z: p.z, yaw: 0, hx: .56, hz: .56, y0: b.y + .2, y1: b.y + 1.42, board: id, i }); });
}
for (const id in ENGINES) cyl('engine', ENGINES[id], 1.15, ENGINES[id].y - .6, ENGINES[id].y + 4.4);
floors.harbour = solid({ type: 'box', kind: 'floor', x: DOCK.x, z: DOCK.z, yaw: 0, hx: DOCK.cols * CELL / 2 + .15, hz: DOCK.rows * CELL / 2 + .15, y0: DOCK.y - .6, y1: DOCK.y + .08 }); cyl('vane', VANE, .14, VANE.y - .5, VANE.y + 3);
// The balloon's deck, and the stone that hangs under it. h: how high it is. gone: is the stone in its socket?
export const DECK = { half: 1.35, over: 1.95 }, deck = solid({ type: 'box', kind: 'deck', grab: true, x: 0, z: 0, yaw: 0, hx: DECK.half, hz: DECK.half, y0: 0, y1: 0 }), load = solid({ type: 'box', kind: 'ballast', x: 0, z: 0, yaw: 0, hx: .75, hz: .75, y0: 0, y1: 0 });
export function setBalloon(x, z, h, gone) { const y = DOCK.y + .2 + h; Object.assign(load, { x, z, y0: y - .05, y1: y + 1.4, off: gone }); Object.assign(deck, { x, z, y0: y + DECK.over - .25, y1: y + DECK.over }); return y; }
{ const p = cellAt(DOCK, ...DOCK.start); setBalloon(p.x, p.z, 0, false); }
for (const id in POSTS) cyl('callpost', POSTS[id], .32, POSTS[id].y - .5, POSTS[id].y + 1.5);
const from = (p, lx, lz) => { const c = Math.cos(p.yaw), s = Math.sin(p.yaw); return [p.x + lx * c + lz * s, p.z - lx * s + lz * c]; };
for (const [lx, lz, w, top] of CRANE.tiers) { const [x, z] = from(CRANE, lx, lz); solid({ type: 'box', kind: 'block', grab: true, climb: true, x, z, yaw: CRANE.yaw, hx: w / 2, hz: w / 2, y0: CRANE.y - .8, y1: CRANE.y + top }); }
const [LX, LZ] = from(CRANE, .1, -.8); export const LEDGER = { x: LX, z: LZ, y: CRANE.y + CRANE.tiers[1][3] }; cyl('ledger', LEDGER, .3, LEDGER.y - .5, LEDGER.y + 1.2);
cyl('wheel', WHEEL, 1.5, WHEEL.y - .5, WHEEL.y + 2.6); cyl('chart', CHART, 1.25, CHART.y - .5, CHART.y + .75); cyl('quay', QUAY, .5, QUAY.y - .5, QUAY.y + 1.7);
for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + .6; cyl('clamp', { x: MOORING.x + Math.cos(a) * 3, z: MOORING.z + Math.sin(a) * 3 }, .4, MOORING.y - .5, MOORING.y + 2.4); }
export const dome = { type: 'cyl', kind: 'dome', x: BASE.x + 4.9, z: BASE.z - 1.4, r: 2.45, y0: BASE.y - 1, y1: BASE.y + 2.6, off: true };
solids.push({ type: 'cyl', kind: 'pod', x: BASE.x, z: BASE.z, r: 1.25, y0: BASE.y - 1, y1: BASE.y + 2.5 }, dome, ...stationSolids(BASE));

// Room for a plant: away from the rim, the base, the floors, the bridges and the machines
const film = (x, z) => z > BASE.z - 2 && Math.abs(x - BASE.x + 3) < 6;
export const rimGap = (x, z) => { const id = isleAt(x, z); return id ? (1 - slice(id, x, z).s) * ISLES[id].r : -1; };
export const open = (x, z, pad = .1, rim = .7) => rimGap(x, z) > rim && near(BASE, x, z) > 2.4 && near(dome, x, z) > 2.9 && offStation(BASE, x, z) && near(POND, x, z) > POND.r - .4 && near(CRANE, x, z) > 3.4 && near(MOORING, x, z) > 1 && near(QUAY, x, z) > 1.9 && near(WHEEL, x, z) > 2.6 && near(CHART, x, z) > 2
  && Object.values(floors).every(f => Math.abs(x - f.x) > f.hx + .8 || Math.abs(z - f.z) > f.hz + .8) && bridges.every(b => near(b.a, x, z) > 1.8 && near(b.b, x, z) > 1.8) && solids.every(s => s.type === 'box' || near(s, x, z) > s.r + pad);
const rnd = random(83), clear = (x, z, pad) => near(BASE, x, z) > 8.6 && !film(x, z) && open(x, z, pad, 1.4) && [...Object.values(ENGINES), ...Object.values(POSTS), ...CLEAR, CHART, WHEEL, QUAY].every(p => near(p, x, z) > 2.8) && GUSTS.every(p => near(p, x, z) > 3) && near(POND, x, z) > POND.r + 1
  && Object.values(SITES).every(b => Math.abs(x - b.x) > b.cols * CELL / 2 + 1.1 || Math.abs(z - b.z) > b.rows * CELL / 2 + 1.1) && bridges.every(b => near(b.a, x, z) > 3 && near(b.b, x, z) > 3);
function scatter(id, n, pad, make) { let tries = 0; const i = ISLES[id]; for (let got = 0; got < n && tries++ < n * 90;) { const a = rnd() * TAU, r = i.r * Math.sqrt(rnd()), x = i.x + Math.cos(a) * r, z = i.z + Math.sin(a) * r; if (clear(x, z, pad)) { solids.push(make(x, z, heightAt(x, z), id)); got++; } } }
const tree = (x, z, y, id) => { const size = .8 + rnd() * .45; return { type: 'cyl', kind: 'tree', crown: [1.1, 2.6, 4], x, z, r: .22 * size, y0: y - .5, y1: y + 4.6 * size, ground: y, size, turn: rnd() * TAU, id }; }, rock = (x, z, y) => { const size = .35 + rnd() ** 2 * .8; return { type: 'cyl', kind: 'rock', x, z, r: size * .86, y0: y - size, y1: y + size * .62, ground: y, size, turn: rnd() * TAU }; };
for (const [id, n, m] of [['home', 7, 6], ['orchard', 7, 5], ['basin', 4, 6], ['harbour', 5, 7], ['far', 1, 2]]) { scatter(id, n, 2.2, tree); scatter(id, m, 1.1, rock); }
for (let i = solids.length; i--;) if ((solids[i].kind === 'tree' || solids[i].kind === 'rock') && !offRings(solids[i].x, solids[i].z)) solids.splice(i, 1);
for (let i = solids.length; i--;) if (['tree', 'rock', 'kelp'].includes(solids[i].kind) && !offHazard('sky', solids[i].x, solids[i].z)) solids.splice(i, 1);       // see danger/hazards.js
solids.push(...ringSolids, mendSolid(MENDS.sky), ...hazardSolids('sky', heightAt));
export { solids };
// While the basin's water hangs in the air, its surface is column.top. It carries a body with a dive seal, and pushes anything else back out: column.pushed says it just did.
export const column = { top: COLUMN.top, pushed: false };
const inColumn = (x, z, pad = 0) => column.top > -50 && near(COLUMN, x, z) < COLUMN.r + pad;
const keep = b => { if (b.diver || b.dares || b.carry || !inColumn(b.x, b.z, .2) || b.y > column.top + .2) return; const dx = b.x - COLUMN.x, dz = b.z - COLUMN.z, d = Math.hypot(dx, dz) || 1, r = COLUMN.r + .2; b.x = COLUMN.x + (d < .01 ? 1 : dx / d) * r; b.z = COLUMN.z + dz / d * r; b.vx += dx / d * 1.6; b.vz += dz / d * 1.6; column.pushed = true; };
export const SKY_LAND = { heightAt, solids, edge: EDGE, base: BASE, dome, fall: FALL, keep, sea: (x, z) => inColumn(x, z) ? column.top : -99, inside, rim: rimAt, pull, rise: b => gustAt(b) || riseRings(b), areas: [WIND] };
