// The frozen world: ground shape, everything solid, where the hearths and stacks stand and where the wind blows. Pure data, no rendering.
// The ember well is in the middle. West of it is a pine wood, east a frozen lake, north-east a bare shelf, and the winter engine lies in the north (-z).
import { clamp, hash, lerp, makeGround, noise, random, smooth } from '../level.js';
import { covers } from '../physics.js';
import { nicheSolid, offStation, stationSolids } from '../station/places.js';
import { POOLS, dig, holdUp, seaOf } from '../finds.js';
import { MENDS, even, mendSolid } from '../mend/rules.js';
import { hazardSolids, offHazard } from '../danger/hazards.js';
import { LINES, LOCKS, keepLocks, lockSolids, offLocks, riseLocks, shapeLocks } from '../areas/locks.js';

export const EDGE = 60, ICE = 0;                                      // the lake's surface, frozen or not
export const BASE = { x: 1, z: 22, y: 1.2 };
export const EMBERS = { x: 0, z: 5, y: 1.1, r: 1.05, warm: 7 };         // the ember well. warm: how far the ground around it is thawed
// A hearth warms everything within r. Its stack blows along dir, `half` metres to each side and `len` metres far.
export const VALLEYS = {
  west: { x: -33, z: -3, y: 1.2, r: 14, stack: { x: -19, z: -34, y: 3.2, dir: [0, 1], half: 7, len: 66 } },
  east: { x: 42.5, z: 1, y: .75, r: 14, stack: { x: 29, z: 21, y: 1.1, dir: [0, -1], half: 12.5, len: 32 } },
  north: { x: 24, z: -33, y: 5.5, r: 14, stack: { x: 37.5, z: -27, y: 3.8, dir: [-1, 0], half: 17, len: 33 } },
};
export const LAKE = { x: 29, z: 1, r: 11.5 };
export const RUIN = { x: -3, z: -12, y: 1.9, r: 5.6, yaw: .4, top: 2.7 };      // steps up to the sun bowl
export const ENGINE = { x: -8, z: -40.5, y: 3.7, r: 5.4 };              // opens toward +z
export const TOWER = { x: 2.6, z: -40, y: 3.7, r: 4, yaw: 0, tiers: [[0, 0, 5.6, 5.4], [-.3, -.8, 3.4, 9.6]] };       // notched, so it takes grips. The lifting arm is on top.
export const SLATE = { x: -3, z: -34.6 };                               // the fifth star tablet, in front of the engine
export const SLED = { x: -10.5, z: -27, yaw: .7 };
export const CAVE = { x: 17.5, z: 33, y: 1.9, yaw: -2.17 };              // closed by old ice, which only a heat core melts
// What the wind can't get through. A wall in the wood, and standing stones out on the ice.
const lee = [
  { x: -21.9, z: -13, yaw: .04, hx: 3.1, hz: .45, tall: 2.7 }, { x: -14.6, z: -13.3, yaw: -.05, hx: 2.7, hz: .45, tall: 2.3 },
  { x: 21.5, z: 5.5, yaw: .1, hx: 1.25, hz: .45, tall: 2.7 }, { x: 28.6, z: 2.6, yaw: -.12, hx: 1.3, hz: .45, tall: 3 }, { x: 35.6, z: 5, yaw: .08, hx: 1.25, hz: .45, tall: 2.6 },
];
// The eastern hearth lies under a drift, below a shelf of snow. When the shelf comes down it ends as a pile, which is a wall against the wind too.
export const DRIFT = { x: 42.5, z: 1, y: .75, r: 2.15, tall: 1.75 }, SHELF = { x: 50.8, z: 1, y: 9.4 }, PILE = { x: 40.4, z: 6.1, yaw: .06, hx: 3.3, hz: .7, tall: 2.6 };
// The high shelf stands apart, behind a gap that is too wide to jump. inner and outer: where the gap begins and ends, from the hearth. It is narrower on the side of the stack.
export const GAP = { ...VALLEYS.north, inner: 6.6, outer: 14, less: 2.2, y: -3, near: 3.2 }, LANDING = { x: 8.6, z: -33.2, y: GAP.near };
export const RISERS = [[12.1, -32.6, 3.7], [13.95, -34, 4.3], [15.9, -33.1, 4.9]].map(([x, z, y]) => ({ x, z, y, low: GAP.y + .15, r: .78 }));
const round = (x, z) => { const dx = x - GAP.x, dz = z - GAP.z, d = Math.hypot(dx, dz); return [d, GAP.outer - GAP.less * smooth(-.2, .7, dx / (d || 1))]; };
export const inGap = (x, z, pad = 0) => { const [d, out] = round(x, z); return d > GAP.inner - pad && d < out + pad; };
export const onShelf = (x, z) => round(x, z)[0] <= GAP.inner;
const SHADE = 6;                                                      // how far the still air reaches behind them

// A spur of rock behind each stack, so that nobody walks round the back of it
const SPURS = [[-19, -37, -23, -56], [29, 24, 36, 54], [40, -28, 54, -34]];
const along = ([ax, az, bx, bz], x, z) => { const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
function shape(x, z) {
  const r = Math.hypot(x, z), rough = (noise(x * .33 + 9, z * .33 + 4) - .5) * .3; let h = 1.5 - Math.min(0, z + 8) * .062 + (noise(x * .085 + 12, z * .085 + 55) - .45) * 2.3 + rough;
  const flat = (p, q, soft, y = p.y) => { h = lerp(h, y, smooth(q + soft, q, Math.hypot(x - p.x, z - p.z))); };
  flat(LAKE, LAKE.r + 1.5, 6, .5); h -= 1.15 * smooth(LAKE.r + .6, LAKE.r - 3, Math.hypot(x - LAKE.x, z - LAKE.z) + (noise(x * .35, z * .35) - .5) * 1.6);
  for (const id in VALLEYS) { const v = VALLEYS[id]; flat(v, 3, 5); }
  flat(EMBERS, 3, 4); flat(RUIN, RUIN.r, 4); flat(ENGINE, ENGINE.r, 4); flat(TOWER, TOWER.r, 3); flat({ ...SLATE, y: 3.6 }, 1, 2); flat(CAVE, 3, 3); flat(BASE, 7.6, 4);
  for (const s of SPURS) h += 4.4 * smooth(3.2, .9, along(s, x, z) + rough * 2);
  flat(LANDING, 2.2, 3); for (const id in VALLEYS) flat(VALLEYS[id].stack, 1.6, 1);
  { const s = VALLEYS.north.stack; h = lerp(h, s.y, smooth(6.6, 2.6, Math.hypot((x - s.x) * 1.15, z - s.z)) * smooth(-1.2, .6, z - s.z)); }       // the one by the high shelf stands on a rise, with a ramp of snow on the open side
  h += smooth(46, 56, r) * (9 + 9 * noise(x * .07 + 71, z * .07 + 13)) + smooth(66, 110, r) * 30 * noise(x * .05 + 19, z * .05 + 6);
  const [d, out] = round(x, z); if (d < GAP.inner + .5) h = lerp(VALLEYS.north.y, h, smooth(GAP.inner + .3, GAP.inner + .5, d)); h = lerp(h, GAP.y, smooth(GAP.inner - .1, GAP.inner + .8, d) * smooth(out + .1, out - .8, d));
  h = even(h, x, z, MENDS.ice); return shapeLocks(dig(h, x, z, POOLS.ice), x, z);
}
export const { terrain, heightAt } = makeGround(shape, LINES);

// --- Solids, in the same form as on the other planets
const solids = [];
const from = (p, lx, lz) => { const c = Math.cos(p.yaw), s = Math.sin(p.yaw); return [p.x + lx * c + lz * s, p.z - lx * s + lz * c]; };
const cyl = (kind, p, r, y0, y1, o) => { const s = { type: 'cyl', kind, x: p.x, z: p.z, r, y0, y1, ...o }; solids.push(s); return s; };
function block(p, lx, lz, w, d, top, o) { const [x, z] = from(p, lx, lz); solids.push({ type: 'box', kind: 'block', grab: true, x, z, yaw: p.yaw, hx: w / 2, hz: d / 2, y0: p.y - .8, y1: p.y + top, ...o }); }
export const STEPS = [[3.2, 3, .9], [3.5, .5, 1.8], [0, 0, RUIN.top]];      // the way up to the sun bowl
STEPS.forEach(([x, z, h], i) => block(RUIN, x, z, i === 2 ? 4.6 : 2.2, i === 2 ? 4.6 : 2.2, h));
const [BX, BZ] = from(RUIN, -.8, -.7); export const BOWL = { x: BX, z: BZ, y: RUIN.y + RUIN.top }; cyl('sunbowl', BOWL, .95, BOWL.y - .5, BOWL.y + .8);
for (const [lx, lz, w, top] of TOWER.tiers) block(TOWER, lx, lz, w, w, top, { climb: true });
export const ARM = { x: TOWER.x - .5, z: TOWER.z - 1.2, y: TOWER.y + TOWER.tiers[1][3] }; cyl('liftarm', ARM, .5, ARM.y - .5, ARM.y + 2);
cyl('emberwell', EMBERS, EMBERS.r, EMBERS.y - 1, EMBERS.y + .75);
for (const id in VALLEYS) { const v = VALLEYS[id]; cyl('hearth', v, .95, v.y - .8, v.y + 1.1, { valley: id }); cyl('chillstack', v.stack, 1.5, v.stack.y - 1, v.stack.y + 6); }
// The engine is a hall with thick walls and one opening, closed by ice until every hearth burns
const hall = (lx, lz, w, d, o) => solids.push({ type: 'box', kind: 'engine', x: ENGINE.x + lx, z: ENGINE.z + lz, yaw: 0, hx: w / 2, hz: d / 2, y0: ENGINE.y - 1, y1: ENGINE.y + 5.2, ...o });
hall(-2.6, 0, 1.8, 6); hall(2.6, 0, 1.8, 6); hall(0, -2.2, 3.6, 1.8); export const seal = { type: 'box', kind: 'seal', x: ENGINE.x, z: ENGINE.z + 2.5, yaw: 0, hx: 1.7, hz: .4, y0: ENGINE.y - 1, y1: ENGINE.y + 4 }; solids.push(seal);
export const CAGE = { x: ENGINE.x, z: ENGINE.z - .9, y: ENGINE.y + 1.25 }; cyl('cage', CAGE, .55, ENGINE.y - 1, ENGINE.y + 1);      // where the last sun hangs
cyl('tablet', SLATE, .45, 3, 5.1); SLATE.y = heightAt(SLATE.x, SLATE.z); SLED.y = heightAt(SLED.x, SLED.z);
solids.push({ type: 'box', kind: 'sunsled', x: SLED.x, z: SLED.z, yaw: SLED.yaw, hx: 1, hz: 2.1, y0: SLED.y - 1, y1: SLED.y + 1.1 });
export const walls = lee.map(q => { const y = q.x > 10 ? -.6 : heightAt(q.x, q.z), s = { type: 'box', kind: 'lee', ...q, y0: y - .8, y1: y + q.tall }; solids.push(s); return s; });
solids.push(nicheSolid(CAVE));
// A ridge along the far side of the shelf. The stack is right behind it, and the air stays still all the way to the west.
export const ridge = { type: 'box', kind: 'ridge', x: GAP.x + 5, z: GAP.z - .6, yaw: 0, hx: .8, hz: 4.6, y0: GAP.y, y1: GAP.near + 7.5, shade: 28 }; solids.push(ridge); walls.push(ridge);
export const pile = { type: 'box', kind: 'snowpile', ...PILE, y0: -1, off: true }; PILE.y = heightAt(PILE.x, PILE.z); pile.y1 = PILE.y + PILE.tall; solids.push(pile); walls.push(pile);
export const frost = { type: 'box', kind: 'oldice', x: CAVE.x + Math.sin(CAVE.yaw) * .95, z: CAVE.z + Math.cos(CAVE.yaw) * .95, yaw: CAVE.yaw, hx: 1, hz: .4, y0: CAVE.y - .5, y1: CAVE.y + 2.6 }; solids.push(frost);
export const ice = { type: 'cyl', kind: 'ice', x: LAKE.x, z: LAKE.z, r: LAKE.r + 2, y0: -.3, y1: ICE }; solids.push(ice);
export const dome = { type: 'cyl', kind: 'dome', x: BASE.x + 4.9, z: BASE.z - 1.4, r: 2.45, y0: BASE.y - 1, y1: BASE.y + 2.6, off: true };
solids.push({ type: 'cyl', kind: 'pod', x: BASE.x, z: BASE.z, r: 1.25, y0: BASE.y - 1, y1: BASE.y + 2.5 }, dome, ...stationSolids(BASE));

// --- Wind. How much of a stack's wind gets to a spot, 0 to 1, whatever the stack is doing right now
export function windOf(id, x, z) {
  const { stack: s } = VALLEYS[id], dx = x - s.x, dz = z - s.z, u = dx * s.dir[0] + dz * s.dir[1], v = Math.abs(dx * s.dir[1] - dz * s.dir[0]); if (u < .5 || u > s.len || v > s.half) return 0;
  for (const q of walls) for (let k = .3; k < (q.shade || SHADE); k += .4) if (covers(q, x - s.dir[0] * k, z - s.dir[1] * k, .1)) return 0;
  return smooth(s.half, s.half - 1.5, v) * smooth(s.len, s.len - 3, u);
}

const gap = (p, x, z) => Math.hypot(x - p.x, z - p.z), film = (x, z) => z > BASE.z - 2 && Math.abs(x - BASE.x + 3) < 6;       // film: where the landing is filmed from
// Room for a plant: away from the base, the ruins, the machines and other round solids
export const open = (x, z, pad = .1) => gap(BASE, x, z) > 2.4 && gap(dome, x, z) > 2.9 && offStation(BASE, x, z) && gap(RUIN, x, z) > RUIN.r - .8 && gap(ENGINE, x, z) > ENGINE.r && gap(TOWER, x, z) > TOWER.r + .2 && gap(SLED, x, z) > 2.6 && gap(CAVE, x, z) > 2.6 && !inGap(x, z, .8) && gap(DRIFT, x, z) > DRIFT.r + .3 && !covers(pile, x, z, .5) && gap(LANDING, x, z) > 1.5 && walls.every(s => !covers(s, x, z, .3)) && solids.every(s => s.type === 'box' || s.kind === 'ice' || gap(s, x, z) > s.r + pad);
const rnd = random(83), clear = (x, z, pad) => gap(BASE, x, z) > 9 && !film(x, z) && gap(RUIN, x, z) > RUIN.r + 1.5 && gap(CAVE, x, z) > 5 && gap(EMBERS, x, z) > 5 && gap(LAKE, x, z) > LAKE.r + 1.6 && gap(SLATE, x, z) > 2.5 && !(Math.abs(x - ENGINE.x) < 4 && z < -26) && Object.values(VALLEYS).every(v => gap(v, x, z) > 4 && gap(v.stack, x, z) > 5) && walls.every(s => gap(s, x, z) > 5.5) && open(x, z, pad);
const level = (x, z) => Math.abs(heightAt(x + .8, z) - heightAt(x - .8, z)) + Math.abs(heightAt(x, z + .8) - heightAt(x, z - .8)) < 1.4;
function scatter(n, pad, ok, make) { let tries = 0; for (let got = 0; got < n && tries++ < n * 80;) { const a = rnd() * Math.PI * 2, r = 5 + 41 * Math.sqrt(rnd()), x = Math.cos(a) * r, z = Math.sin(a) * r; if (ok(x, z) && level(x, z) && clear(x, z, pad)) { solids.push(make(x, z, heightAt(x, z))); got++; } } }
const pine = (x, z, y) => { const size = .8 + rnd() * .6; return { type: 'cyl', kind: 'tree', crown: [1, 1, 4], x, z, r: .26 * size, y0: y - .5, y1: y + 5 * size, ground: y, size, turn: rnd() * 6.3 }; };
scatter(26, 3, (x, z) => x < -24, pine); scatter(16, 4, (x, z) => x > -12 && !(x > 4 && z < -9), pine);       // the shelf in the north-east stays bare
scatter(30, 2, () => true, (x, z, y) => { const size = .4 + rnd() ** 2 * 1.1; return { type: 'cyl', kind: 'rock', x, z, r: size * .86, y0: y - size, y1: y + size * .62, ground: y, size, turn: rnd() * 6.3 }; });
for (let i = solids.length; i--;) if ((solids[i].kind === 'tree' || solids[i].kind === 'rock') && !offLocks(solids[i].x, solids[i].z)) solids.splice(i, 1);
for (let i = solids.length; i--;) if (solids[i].kind === 'rock' && (inGap(solids[i].x, solids[i].z, 1.5) || gap(LANDING, solids[i].x, solids[i].z) < 3)) solids.splice(i, 1);
for (let i = solids.length; i--;) if (['tree', 'rock', 'kelp'].includes(solids[i].kind) && !offHazard('ice', solids[i].x, solids[i].z)) solids.splice(i, 1);       // see danger/hazards.js
solids.push(...lockSolids, mendSolid(MENDS.ice), ...hazardSolids('ice', heightAt));
export const drift = cyl('drift', DRIFT, DRIFT.r, DRIFT.y - .5, DRIFT.y + DRIFT.tall - .35);
export const risers = RISERS.map(p => cyl('riser', p, p.r, GAP.y - 2, p.low, { grab: true }));
export { solids };
// Ice is slippery: feet take longer to start and to stop on it
const slick = b => !ice.off && b.y < ICE + .1 && covers(ice, b.x, b.z) && heightAt(b.x, b.z) < ICE ? .25 : 1;
// Falling into the gap ends on the edge that ERIS came from. The stack's wind goes over the ridge, and folds the glider for as long as it blows: `gale` says how hard.
export const gale = { k: 1, hit: false };
const keep = (b, x0, z0) => {
  keepLocks(b); if (b.carry || holdUp(b, POOLS.ice, heightAt, () => ice.off)) return; if (b.gliding && gale.k > .1 && Math.hypot(b.x - GAP.x, b.z - GAP.z) < GAP.outer + 5) { b.gliding = false; gale.hit = true; }
  if (b.y > GAP.near - 2.2 || !inGap(b.x, b.z)) return; const s = b.safe.y != null && !inGap(b.safe.x, b.safe.z, .1) ? b.safe : LANDING; b.gliding = false; b.trap = null; b.carry = { from: [b.x, b.y, b.z], to: { x: s.x, y: s.y, z: s.z }, t: 0 };
};
export const ICE_LAND = { heightAt, solids, edge: EDGE, base: BASE, dome, slick, areas: [LOCKS], keep, sea: seaOf(POOLS.ice, () => ice.off), rise: riseLocks };
