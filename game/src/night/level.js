// The night forest: ground shape, everything solid in it, and where light can travel. Pure data, no rendering.
import { POOLS, holdUp, seaOf } from '../finds.js';
import { MENDS, even, mendSolid } from '../mend/rules.js';
import { hazardSolids, offHazard } from '../danger/hazards.js';
import { clamp, lerp, makeGround, noise, random, smooth } from '../level.js';
import { nicheSolid, offStation, stationSolids } from '../station/places.js';
import { CROWN, LINES, crownSolids, offCrown, shapeCrown } from '../areas/crown.js';

export const EDGE = 60;
export const BASE = { x: 1, z: 21, y: .5 };
export const COURT = { x: 25, z: 15, y: .6, r: 8.5, yaw: -1.1 };       // stepped ruins, with the moonwell on top
export const TOP = 4.4;                                                 // height of the tower above the court
// Ground that the ancient lamps keep lit
export const GROVES = [{ id: 'near', x: 0, z: -9, r: 12.5, y: 1.1 }, { id: 'west', x: -31, z: -7, r: 12, y: 1.5 }, { id: 'east', x: 29, z: -24, r: 12, y: 1.7 }];
const [NEAR, WEST, EAST] = GROVES;
const rim = (g, p) => { const d = Math.hypot(p.x - g.x, p.z - g.z); return { x: g.x + (p.x - g.x) / d * g.r, z: g.z + (p.z - g.z) / d * g.r }; };       // the edge of a grove, on the side facing p

// --- The path of light. Beams run at HIGH metres above the ground between these places.
export const HIGH = 2.35;
const m1 = { x: 4, z: 8.5, y: .7 }, m2 = { x: NEAR.x, z: NEAR.z, y: 1.1 }, m3 = { x: -15.5, z: -18, y: 1.5 }, m4 = { x: 15.5, z: -10.5, y: 1.4 };
export const EYES = { near: { ...rim(NEAR, m1), y: .9 }, west: { ...rim(WEST, m3), y: 1.6 }, east: { ...rim(EAST, m4), y: 1.6 } };
// Standing stones where a beam that is pointed the wrong way ends
export const STONES = [{ x: -15, z: 13, y: .8 }, { x: 18, z: -.5, y: 1.1 }, { x: -3, z: -30, y: 2 }, { x: -14, z: -36, y: 2.4 }, { x: -20, z: 3, y: 1.2 }, { x: 13, z: -34, y: 2.2 }];
const [s0, s1, s2, s3, s4, s5] = STONES;
// A mirror clicks between its stops. A stop is another mirror, an eye, or a stone.
export const MIRRORS = {
  m1: { ...m1, stops: [s0, { ...EYES.near, eye: 'near' }, s1] },
  m2: { ...m2, stops: [s2, { ...m3, mirror: 'm3' }, { ...m4, mirror: 'm4' }], split: [1, 2] },       // split: where the light goes once the prism is in
  m3: { ...m3, stops: [s3, { ...EYES.west, eye: 'west' }, s4] },
  m4: { ...m4, stops: [s5, s1, { ...EYES.east, eye: 'east' }] },
};
export const WELL = { x: COURT.x, z: COURT.z, y: COURT.y + TOP };
// The eastern mirror stands on the roof of a notched tower, in the way of the light. A lever up there makes the tower fold into itself, which sets the mirror down at the height of the beams.
export const FOLLY = { x: m4.x, z: m4.z, y: m4.y, yaw: .5, half: 1.5, tall: 6.2, low: .9 };
// The bare tree the veilswifts can move to, out of the lamplight
export const ROOST = { x: -34, z: -21, y: 1.15, r: .3, tall: 3.1, limbs: [[.4, 2.05, 1.9], [2.5, 2.45, 1.8], [4.6, 2.85, 1.6]] };       // limbs: which way they point, how high, and how long
// The big lamp in each grove. The middle one stands beside the mirror.
export const LAMPS = [{ grove: 'near', x: NEAR.x - 4.5, z: NEAR.z + 3.6 }, { grove: 'west', x: WEST.x, z: WEST.z }, { grove: 'east', x: EAST.x, z: EAST.z }].map(l => ({ ...l, tall: 6.4, r: .55 }));
// Light carries on through an eye to whatever is behind it
export const BEHIND = { near: { ...m2, mirror: 'm2' }, west: { ...LAMPS[1], y: WEST.y }, east: { ...LAMPS[2], y: EAST.y } };
// A tower with smooth walls and no edge to hold. Its two tiers rise 5.6 and 10.4 metres, with a sky glass on top. The way up is a row of jumps, see ROUTE.
export const TOWER = { x: -19, z: 28, y: 1, r: 4.6, yaw: 1.9, tiers: [[0, 0, 6.4, 5.6], [0, -1.4, 3.4, 10.4]] };
// The jumps, in order: once around the lower tier, and then over the terrace on top of it to the roof. Whoever falls from the upper half lands on the terrace.
// x, z: in the tower's own space, where +z is the front that looks at the base. top: above its foot. down: how thick a ledge is; without it, a column that stands on what is below it. from: what that is
// slide: a ledge that draws back into the wall and comes out again. That is the way it comes out, and `lag` is how far into its round it starts.
export const ROUTE = [
  { x: -2.1, z: 3.8, hx: .8, hz: .6, top: .9 }, { x: .9, z: 3.8, hx: .7, hz: .6, top: 1.75 }, { x: 4.2, z: 3.9, hx: .65, hz: .65, top: 2.6 },
  { x: 3.8, z: .7, hx: .6, hz: .7, top: 3.3, down: .45 }, { x: 3.9, z: -3.3, hx: .7, hz: .8, top: 3.3 }, { x: .6, z: -3.85, hx: .7, hz: .65, top: 4, down: .45 }, { x: -3.45, z: -3.875, hx: .75, hz: .625, top: 4.2 }, { x: -3.85, z: -.6, hx: .65, hz: .7, top: 4.7, down: .45 },
  { x: -2.35, z: 2.3, hx: .55, hz: .55, top: 7.4, from: 5.6 }, { x: 0, z: .85, hx: .7, hz: .55, top: 8.2, down: .4, slide: [0, 1], lag: 0 }, { x: 2.6, z: 1.9, hx: .5, hz: .5, top: 8.9, from: 5.6 }, { x: 2.25, z: -.9, hx: .55, hz: .7, top: 9.5, down: .4, slide: [1, 0], lag: 2.95 },
];
// A sliding ledge's round in seconds: out (its light blinks three times in the last `warn` of that), on its way in, gone, and on its way out. Returns { k: how far out it is, 0 to 1, dark: is its light off in a blink? }
export const SLIDE = { out: 3.4, warn: 1, move: .6, gone: 1.3 }, ROUND = SLIDE.out + SLIDE.gone + SLIDE.move * 2;
export function slideAt(t) {
  const { out, warn, move, gone } = SLIDE; t %= ROUND; if (t < out) return { k: 1, dark: t > out - warn && (t - out + warn) / warn * 3 % 1 < .5 }; t -= out;
  return { k: t < move ? 1 - smooth(0, move, t) : t < move + gone ? 0 : smooth(0, move, t - move - gone), dark: false };
}
export const NICHE = { x: 41, z: 12, y: 2.2, yaw: -1.86 };                // a stone niche whose door listens for the sound emitter
export const SEEDS = { x: 28, z: 28, r: 2.1 };                         // a ring of seeds that sleep until something warms them
export const HOLE = { x: -36.5, z: -1.5, y: 1.5 };                     // the glintmoles' burrow in the western grove
export const DEN = { x: 5.5, z: -5, r: 2.2 };                          // the one in the middle grove, with their collection beside it
// Where each glintmole lives. It comes out when that grove is dark. The first two are in the middle, the grove that takes no tools, so the prism can be had before either of the far ones.
export const DENS = [{ ...DEN, grove: 'near' }, { ...DEN, grove: 'near' }, { ...HOLE, grove: 'west' }];
export const offDen = (x, z) => Math.hypot(x - DEN.x, z - DEN.z) > DEN.r;       // keeps plants off it. Used on what has been scattered already, so that the other plants stay where they were

const PATHS = [[WELL, m1], ...Object.values(MIRRORS).flatMap(m => m.stops.map(s => [m, s])), ...Object.entries(EYES).map(([k, e]) => [e, BEHIND[k]])];
// Distance to the closest line that light can take, and the ground height under it
export function nearPath(x, z) {
  let best = 99, y = 0;
  for (const [p, q] of PATHS) { const dx = q.x - p.x, dz = q.z - p.z, t = clamp(((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz)), d = Math.hypot(x - p.x - dx * t, z - p.z - dz * t); if (d < best) { best = d; y = lerp(p === WELL ? COURT.y : p.y, q.y, t); } }
  return [best, y];
}

function shape(x, z) {
  let h = 1.4 - z * .024 + (noise(x * .08 + 12, z * .08 + 31) - .45) * 3 + (noise(x * .31 + 5, z * .31) - .5) * .4;
  const flat = (p, r, soft) => { h = lerp(h, p.y, smooth(r + soft, r, Math.hypot(x - p.x, z - p.z))); };
  for (const g of GROVES) flat(g, g.r * .45, g.r * .7);
  const [d, y] = nearPath(x, z); h = lerp(h, y, smooth(6, 1.8, d));
  flat(COURT, COURT.r, 5); flat(BASE, 7.6, 4); flat(HOLE, 1.5, 3); flat(TOWER, TOWER.r, 4); flat(NICHE, 3, 3);
  const r = Math.hypot(x, z); h = even(h, x, z, MENDS.forest);
  return shapeCrown(h + smooth(46, 56, r) * (8.5 + 9 * noise(x * .07 + 17, z * .07 + 4)) + smooth(66, 110, r) * 24 * noise(x * .05 + 9, z * .05), x, z);
}
export const { terrain, heightAt } = makeGround(shape, LINES);

// --- Solids, in the same form as the meadow's
const solids = [];
export const place = (lx, lz) => { const c = Math.cos(COURT.yaw), s = Math.sin(COURT.yaw); return [COURT.x + lx * c + lz * s, COURT.z - lx * s + lz * c]; };
function block(lx, lz, w, d, top) { const [x, z] = place(lx, lz); solids.push({ type: 'box', kind: 'block', grab: true, x, z, yaw: COURT.yaw, hx: w / 2, hz: d / 2, y0: COURT.y - .6, y1: COURT.y + top }); }
export const STEPS = [[-1.2, 5, .85], [2, 5.1, 1.75], [4.9, 3.4, 2.65], [5, .2, 3.55], [0, 0, TOP], [-4.7, -.4, TOP]];       // the way up, then across to the tablet
STEPS.forEach(([x, z, h], i) => { const w = i === 4 ? 5 : 2.4; block(x, z, w, w, h); });
const spire = (lx, lz) => { const c = Math.cos(TOWER.yaw), s = Math.sin(TOWER.yaw); return [TOWER.x + lx * c + lz * s, TOWER.z - lx * s + lz * c]; };
for (const [lx, lz, w, top] of TOWER.tiers) { const [x, z] = spire(lx, lz); solids.push({ type: 'box', kind: 'block', sheer: true, x, z, yaw: TOWER.yaw, hx: w / 2, hz: w / 2, y0: TOWER.y - .6, y1: TOWER.y + top }); }
const [GX, GZ] = spire(0, -2), GY = TOWER.y + TOWER.tiers.at(-1)[3]; export const SKYGLASS = { x: GX, z: GZ, y: GY };
const cyl = (kind, p, r, y0, y1, o) => { const s = { type: 'cyl', kind, x: p.x, z: p.z, r, y0, y1, ...o }; solids.push(s); return s; };
const [PX, PZ] = place(-4.9, -.5); export const plate = cyl('tablet', { x: PX, z: PZ }, .45, COURT.y + TOP, COURT.y + TOP + 1.3);
solids.push(nicheSolid(NICHE));
cyl('skyglass', SKYGLASS, .5, GY, GY + 1.5);
cyl('well', WELL, .95, WELL.y - .5, WELL.y + 2.4);
for (const k in MIRRORS) cyl('mirror', MIRRORS[k], .4, MIRRORS[k].y - .5, MIRRORS[k].y + 3.2);
for (const k in EYES) cyl('eye', EYES[k], .62, EYES[k].y - .5, EYES[k].y + 3.4);
for (const s of STONES) cyl('stone', s, .8, s.y - .6, s.y + 3.6, { lean: (s.x % 3) * .03 });
for (const l of LAMPS) cyl('lamp', l, l.r, heightAt(l.x, l.z) - .5, heightAt(l.x, l.z) + l.tall);
for (const g of GROVES) for (let i = 0; i < 6; i++) {       // a ring of small lamps in each grove, clear of the light's path
  const a = i / 6 * 6.283 + g.x, l = { grove: g.id, x: g.x + Math.cos(a) * g.r * .68, z: g.z + Math.sin(a) * g.r * .68, tall: 3.5, r: .2 }; if (nearPath(l.x, l.z)[0] < 1.3) continue; LAMPS.push(l); cyl('lamp', l, l.r, heightAt(l.x, l.z) - .5, heightAt(l.x, l.z) + l.tall);
}
export const dome = { type: 'cyl', kind: 'dome', x: BASE.x + 4.9, z: BASE.z - 1.4, r: 2.45, y0: BASE.y - 1, y1: BASE.y + 2.6, off: true };
solids.push({ type: 'cyl', kind: 'pod', x: BASE.x, z: BASE.z, r: 1.25, y0: BASE.y - 1, y1: BASE.y + 2.5 }, dome, ...stationSolids(BASE));

// Room for a plant: away from the base, the ruins, the machines, the path of light and other round solids
const film = (x, z) => z > BASE.z - 2 && Math.abs(x - BASE.x + 3) < 6;       // where the landing is filmed from
const vacant = (x, z, gap = .1, path = 1) => Math.hypot(x - BASE.x, z - BASE.z) > 2.4 && Math.hypot(x - dome.x, z - dome.z) > 2.9 && Math.hypot(x - COURT.x, z - COURT.z) > COURT.r - .5 && Math.hypot(x - HOLE.x, z - HOLE.z) > 2.2 && nearPath(x, z)[0] > path && solids.every(s => s.type === 'box' || Math.hypot(x - s.x, z - s.z) > s.r + gap);
export const open = (x, z, gap, path) => vacant(x, z, gap, path) && offStation(BASE, x, z) && Math.hypot(x - TOWER.x, z - TOWER.z) > TOWER.r + .3 && Math.hypot(x - NICHE.x, z - NICHE.z) > 2.6 && Math.hypot(x - SEEDS.x, z - SEEDS.z) > SEEDS.r + .6 && Math.hypot(x - FOLLY.x, z - FOLLY.z) > 2.7 && Math.hypot(x - ROOST.x, z - ROOST.z) > 1.4 && offCrown(x, z);
const rnd = random(23), clear = (x, z, gap) => Math.hypot(x - BASE.x, z - BASE.z) > 9 && !film(x, z) && Math.hypot(x - COURT.x, z - COURT.z) > COURT.r + 1.5 && Math.hypot(x - HOLE.x, z - HOLE.z) > 5 && vacant(x, z, gap, 3.1);
function scatter(n, gap, max, make) { let tries = 0; for (let got = 0; got < n && tries++ < n * 40;) { const a = rnd() * Math.PI * 2, r = 5 + (max - 5) * Math.sqrt(rnd()), x = Math.cos(a) * r, z = Math.sin(a) * r; if (clear(x, z, gap)) { if (Math.hypot(x - TOWER.x, z - TOWER.z) > TOWER.r + 3.5 && Math.hypot(x - NICHE.x, z - NICHE.z) > 5) solids.push(make(x, z, heightAt(x, z))); got++; } } }
scatter(74, 3.6, 47, (x, z, y) => { const size = .95 + rnd() * .7; return { type: 'cyl', kind: 'tree', crown: [1.4, 2.2, 5.2], x, z, r: .3 * size, y0: y - .5, y1: y + 5 * size, ground: y, size, turn: rnd() * 6.3 }; });
scatter(26, 1.8, 45, (x, z, y) => { const size = .45 + rnd() ** 2 * 1.2; return { type: 'cyl', kind: 'rock', x, z, r: size * .86, y0: y - size, y1: y + size * .62, ground: y, size, turn: rnd() * 6.3 }; });
// The last crown comes last and clears the way to it, so every other tree and rock stays where it was
for (let i = solids.length; i--;) if ((solids[i].kind === 'tree' || solids[i].kind === 'rock') && !offCrown(solids[i].x, solids[i].z)) solids.splice(i, 1);
for (let i = solids.length; i--;) if (['tree', 'rock', 'kelp'].includes(solids[i].kind) && !offHazard('forest', solids[i].x, solids[i].z)) solids.splice(i, 1);       // see danger/hazards.js
solids.push(...crownSolids, mendSolid(MENDS.forest), ...hazardSolids('forest', heightAt));
cyl('roost', ROOST, ROOST.r, ROOST.y - .5, ROOST.y + ROOST.tall);
const folly = { type: 'box', kind: 'folly', grab: true, climb: true, x: FOLLY.x, z: FOLLY.z, yaw: FOLLY.yaw, hx: FOLLY.half, hz: FOLLY.half, y0: FOLLY.y - .6, y1: FOLLY.y + FOLLY.tall }, post = solids.find(s => s.kind === 'mirror' && s.x === m4.x && s.z === m4.z); solids.push(folly);
// How far the tower has folded, from 0 to 1. Returns the height of its roof.
export function setFolly(k) { folly.y1 = FOLLY.y + lerp(FOLLY.tall, FOLLY.low, smooth(0, 1, k)); folly.climb = k < 1; post.y0 = folly.y1 - .1; post.y1 = folly.y1 + 2.3; return folly.y1; }
export const atLever = () => ({ x: FOLLY.x + Math.sin(FOLLY.yaw + .785) * 1.45, z: FOLLY.z + Math.cos(FOLLY.yaw + .785) * 1.45 });
setFolly(0);
// The jumps up the tall tower come last too, so that nothing else has moved
const jumps = ROUTE.map(r => { const [x, z] = spire(r.x, r.z); return { type: 'box', kind: r.slide ? 'slider' : 'block', way: true, grab: true, x, z, yaw: TOWER.yaw, hx: r.hx, hz: r.hz, y0: TOWER.y + (r.down ? r.top - r.down : r.from ?? -1.2), y1: TOWER.y + r.top }; }); solids.push(...jumps);
export const offRoute = (x, z) => jumps.every(s => Math.hypot(x - s.x, z - s.z) > Math.hypot(s.hx, s.hz) + .2);       // keeps plants off them. Like offDen, for what has been scattered already
// The ledges that slide, each with its solid. setSlider puts one k of the way out, and below half it can't be stood on or held.
export const SLIDERS = ROUTE.flatMap((r, i) => r.slide ? [{ ...r, solid: jumps[i] }] : []);
export function setSlider({ x, z, hx, hz, slide: [nx, nz], solid }, k) { const back = (1 - k) * (2 * (nx ? hx : hz) + .1); [solid.x, solid.z] = spire(x - nx * back, z - nz * back); solid.off = k < .5; }
export { solids };
export const FOREST_LAND = { heightAt, solids, edge: EDGE, base: BASE, dome, areas: [CROWN], sea: seaOf(POOLS.forest), keep: b => { holdUp(b, POOLS.forest, heightAt); } };
