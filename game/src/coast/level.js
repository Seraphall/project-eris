// The silent coast: ground shape, everything solid, and where the horns and stones stand. Pure data, no rendering.
// The sea is in the north (-z) at height 0. A spit of rock runs out to the beacon, cliffs close off the east, and tidal flats lie in the west.
import { clamp, hash, lerp, makeGround, noise, random, smooth } from '../level.js';
import { nicheSolid, offStation, stationSolids } from '../station/places.js';
import { rising } from '../gusts.js';
import { DEEP } from './calls.js';
import { MENDS, even, mendSolid } from '../mend/rules.js';
import { hazardSolids, offHazard } from '../danger/hazards.js';
import { COVE, LINES, coveSolids, offCove, shapeCove } from '../areas/cove.js';

export const EDGE = 60, SEA = 0, WADE = .95;                            // how deep ERIS can wade before the current turns it back
export const BASE = { x: 0, z: 17, y: 1.5 };
const horn = (x, z, y) => ({ x, z, y });
// Stones are listed in the order the call reaches them, closest to the horn first.
export const COVES = {
  dunes: { x: -3, z: -8, r: 13, horn: horn(-3, -13, .55), stones: [[-5.6, -9.2], [-1.4, -6.8], [-5, -3.4]], code: [0, 2, 1], start: [0, 0, 0] },
  flats: { x: -31, z: -11, r: 13, horn: horn(-32, -17, -.12), stones: [[-28.4, -15.8], [-36.2, -11.8], [-26.6, -9.6], [-32.6, -5.4]], code: [2, 0, 1, 0], start: [0, 1, 0, 2], cold: 2 },
  cliffs: { x: 29.5, z: -7, r: 13, horn: horn(29.5, -13, .5), stones: [[26, -11.2], [32.4, -8], [30, -32]], code: [1, 2, 1, DEEP], start: [2, 0, 0] },
};
export const SLAB = { x: 36.2, z: -20.6, y: .28, r: 1.5 };                // a flat rock at the water's edge, where the deep note belongs
export const STONES = Object.entries(COVES).flatMap(([cove, c]) => c.stones.map(([x, z], i) => ({ cove, i, x, z, sunk: z < -25 })));      // sunk: on the sea floor, for a dive seal
const DRY = STONES.filter(s => !s.sunk), DROWNED = STONES.find(s => s.sunk), GONE = { x: 26.6, z: -5.2 };       // GONE: the drowned stone once stood here, and the trees still keep clear of it
export const BEACON = { x: 9, z: -40, y: 2.2, r: 5.5 };
export const SPIT = [[8, -13, .8], [10.5, -22, 1.2], [8.5, -31, 1.6], [BEACON.x, BEACON.z, BEACON.y]];
export const RUIN = { x: -17.5, z: 1.5, y: 1.1, r: 5.6, yaw: .55, top: 2.7 };      // steps up to the sand mirror
export const SLATE = { x: BEACON.x + 3.9, z: BEACON.z + 2.2 };          // the third star tablet, beside the beacon
export const BARGE = { x: 19.5, z: -17.6, yaw: .5 };
export const TALLY = { x: 17.5, z: 6.5, y: 1.7, yaw: -1.03 };              // a stone niche behind a sound-locked door
export const STACK = { x: 40, z: -8, y: .7, r: 4.4, yaw: .35, tiers: [[0, 0, 6, 5.4], [.2, -1, 3.6, 9.8]] };       // notched, so it takes grips. The listening ear is on top.
export const SKERRY = { x: -17, z: -44, y: 1.4, r: 3.4 }, RING = { x: SKERRY.x - .9, z: SKERRY.z + .4, y: SKERRY.y };       // a rock out at sea. Only a glider gets there
export const BLOWHOLES = [{ x: 6.1, z: -34.5, r: 1.2, up: 10 }, { x: SKERRY.x + 2, z: SKERRY.z - .9, r: 1.1, up: 10 }];       // air that the swell pushes up through the rock
export const SUNK = { x: -6, z: -37, yaw: .9 };                         // on the sea floor, too deep to wade to

// Where the land ends. Negative is out at sea.
export const shore = (x, z) => z + 17 + 3.4 * Math.sin(x * .085 + .4) - 5.5 * Math.exp(-(((x - 36) / 9) ** 2)) + (noise(x * .16 + 3, 7) - .5) * 3;
export function nearSpit(x, z) {
  let best = 99, y = 0; for (let i = 1; i < SPIT.length; i++) { const p = SPIT[i - 1], q = SPIT[i], dx = q[0] - p[0], dz = q[1] - p[1], t = clamp(((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz)), d = Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t); if (d < best) { best = d; y = lerp(p[2], q[2], t); } } return [best, y];
}
function shape(x, z) {
  const d = shore(x, z), r = Math.hypot(x, z), rough = (noise(x * .31 + 5, z * .31 + 2) - .5) * .3;
  let h = d < 0 ? Math.max(-5, d * .11 + Math.min(0, d + 9) * .12) + rough * .5 : d * .1 * smooth(16, 0, d) + 1.7 * smooth(2, 18, d) + (noise(x * .1 + 31, z * .1 + 8) - .42) * 2.2 * smooth(5, 18, d) + rough;
  h += 5.2 * smooth(3.5, 7.5, x - 21 - (noise(z * .12, 4) - .5) * 5) * smooth(-1.5, 2.5, z + 1) * smooth(48, 40, r);       // the cliff behind the eastern cove
  const flat = (p, q, soft, y = p.y) => { h = lerp(h, y, smooth(q + soft, q, Math.hypot(x - p.x, z - p.z))); };
  flat({ x: -31, z: -12 }, 9.5, 7, -.1 + (noise(x * .28, z * .28) - .5) * .42);       // tidal flats, half of them under a hand of water
  flat(COVES.dunes.horn, 3, 5); flat(COVES.cliffs.horn, 6.5, 5, .5); for (const s of [...DRY, { ...GONE, cove: 'cliffs' }]) flat(s, .9, 2, s.cove === 'flats' ? -.05 : s.cove === 'cliffs' ? .55 : .75);
  const [far, y] = nearSpit(x, z); const spit = y + rough - .66 * Math.max(0, far - 2.4), foot = BEACON.y - .66 * Math.max(0, Math.hypot(x - BEACON.x, z - BEACON.z) - BEACON.r); h = Math.max(h, spit, foot);       // sides gentle enough to wade back up
  flat(SLAB, 1.4, 2.4, -.28); flat(RUIN, RUIN.r, 4); flat(TALLY, 3.2, 3); flat(STACK, STACK.r, 3.5); flat(BASE, 7.6, 5); flat(BARGE, 2, 3, .1); flat(SUNK, 3.2, 3, -3.45); flat(DROWNED, 1.8, 4, -3.7); h = even(h, x, z, MENDS.coast);
  const land = smooth(-3.5, 1, d); const out = SKERRY.y + rough * .4 - 1.15 * Math.max(0, Math.hypot(x - SKERRY.x, z - SKERRY.z) - SKERRY.r); return shapeCove(Math.max(out < -4 ? -99 : out, h - smooth(42, 52, r) * 3 * (1 - land) + (smooth(46, 56, r) * (8.5 + 9 * noise(x * .07 + 27, z * .07 + 4)) + smooth(66, 110, r) * 24 * noise(x * .05 + 9, z * .05)) * land), x, z);
}
export const { terrain, heightAt } = makeGround(shape, LINES);

// --- Solids, in the same form as on the other planets
const solids = [];
const from = (p, lx, lz) => { const c = Math.cos(p.yaw), s = Math.sin(p.yaw); return [p.x + lx * c + lz * s, p.z - lx * s + lz * c]; };
const cyl = (kind, p, r, y0, y1, o) => { const s = { type: 'cyl', kind, x: p.x, z: p.z, r, y0, y1, ...o }; solids.push(s); return s; };
function block(p, lx, lz, w, d, top, o) { const [x, z] = from(p, lx, lz); solids.push({ type: 'box', kind: 'block', grab: true, x, z, yaw: p.yaw, hx: w / 2, hz: d / 2, y0: p.y - .8, y1: p.y + top, ...o }); }
export const STEPS = [[2.6, 3, .9], [3.4, .6, 1.8], [0, 0, RUIN.top]];      // the way up to the sand mirror
STEPS.forEach(([x, z, h], i) => block(RUIN, x, z, i === 2 ? 4.4 : 2.2, i === 2 ? 4.4 : 2.2, h));
const [MX, MZ] = from(RUIN, -.7, -.6); export const MIRROR = { x: MX, z: MZ, y: RUIN.y + RUIN.top }; cyl('sand', MIRROR, .95, MIRROR.y - .5, MIRROR.y + .62);
for (const [lx, lz, w, top] of STACK.tiers) block(STACK, lx, lz, w, w, top, { climb: true });
const [EX, EZ] = from(STACK, .2, -1.6); export const EAR = { x: EX, z: EZ, y: STACK.y + STACK.tiers[1][3] }; cyl('ear', EAR, .6, EAR.y - .5, EAR.y + 2.2);
for (const id in COVES) { const { horn: h } = COVES[id]; cyl('horn', h, .85, h.y - .6, h.y + 4.6); }
for (const s of STONES) { s.y = heightAt(s.x, s.z); cyl('stone', s, .42, s.y - .6, s.y + 2.2); }
cyl('slab', SLAB, SLAB.r, SLAB.y - 1, SLAB.y);
cyl('beacon', BEACON, 2, BEACON.y - 1, BEACON.y + 16); cyl('tablet', SLATE, .45, BEACON.y - .5, BEACON.y + 1.4); SLATE.y = BEACON.y;
{ const [x, z] = from(BARGE, -.25, 0), at = { type: 'box', yaw: BARGE.yaw, y0: -1 }; solids.push({ ...at, kind: 'barge', x, z, hx: 3.95, hz: 1.35, y1: 2.2 }, { ...at, kind: 'floats', x: BARGE.x, z: BARGE.z, hx: 2.4, hz: 1.95, y1: .8 }); } BARGE.y = heightAt(BARGE.x, BARGE.z);
SUNK.y = heightAt(SUNK.x, SUNK.z); { const [x, z] = from(SUNK, -.3, 0); solids.push({ type: 'box', kind: 'sunk', x, z, yaw: SUNK.yaw, hx: 3.2, hz: 1.35, y0: SUNK.y - 1, y1: SUNK.y + 2 }); }
solids.push(nicheSolid(TALLY)); for (const b of BLOWHOLES) b.y = heightAt(b.x, b.z); cyl('catchring', RING, .95, RING.y - .5, RING.y + 2.6);
export const dome = { type: 'cyl', kind: 'dome', x: BASE.x + 4.9, z: BASE.z - 1.4, r: 2.45, y0: BASE.y - 1, y1: BASE.y + 2.6, off: true };
solids.push({ type: 'cyl', kind: 'pod', x: BASE.x, z: BASE.z, r: 1.25, y0: BASE.y - 1, y1: BASE.y + 2.5 }, dome, ...stationSolids(BASE));

const gap = (p, x, z) => Math.hypot(x - p.x, z - p.z), film = (x, z) => z > BASE.z - 2 && Math.abs(x - BASE.x + 3) < 6;       // film: where the landing is filmed from
// Room for a plant: away from the base, the ruins, the machines and other round solids
export const open = (x, z, pad = .1) => gap(BASE, x, z) > 2.4 && gap(dome, x, z) > 2.9 && offStation(BASE, x, z) && gap(RUIN, x, z) > RUIN.r - .8 && gap(STACK, x, z) > STACK.r + .2 && gap(BARGE, x, z) > 3.6 && gap(SUNK, x, z) > 3.4 && gap(TALLY, x, z) > 2.6 && solids.every(s => s.type === 'box' || gap(s, x, z) > s.r + pad);
const rnd = random(61), clear = (x, z, pad) => gap(BASE, x, z) > 9 && !film(x, z) && gap(RUIN, x, z) > RUIN.r + 1.5 && gap(TALLY, x, z) > 5 && Object.values(COVES).every(c => gap(c.horn, x, z) > 5) && [...STONES, GONE].every(s => gap(s, x, z) > 2.4) && gap(BEACON, x, z) > 6 && open(x, z, pad);
function scatter(n, pad, max, ok, make) { let tries = 0; for (let got = 0; got < n && tries++ < n * 60;) { const a = rnd() * Math.PI * 2, r = 5 + (max - 5) * Math.sqrt(rnd()), x = Math.cos(a) * r, z = Math.sin(a) * r; if (ok(x, z) && clear(x, z, pad)) { solids.push(make(x, z, heightAt(x, z))); got++; } } }
const level = (x, z) => Math.abs(heightAt(x + .8, z) - heightAt(x - .8, z)) + Math.abs(heightAt(x, z + .8) - heightAt(x, z - .8)) < 1.3;
scatter(30, 4, 46, (x, z) => shore(x, z) > 9 && level(x, z), (x, z, y) => { const size = .85 + rnd() * .55; return { type: 'cyl', kind: 'tree', crown: [1.4, 2.1, 3.7, 1.2], x, z, r: .22 * size, y0: y - .5, y1: y + 3.6 * size, ground: y, size, turn: (hash(x, z) - .5) * .5 }; });       // they all lean the same way
scatter(34, 1.8, 47, (x, z) => shore(x, z) > -6 && nearSpit(x, z)[0] > 2.4, (x, z, y) => { const size = .4 + rnd() ** 2 * 1.2; return { type: 'cyl', kind: 'rock', x, z, r: size * .86, y0: y - size, y1: y + size * .62, ground: y, size, turn: rnd() * 6.3 }; });
for (let i = solids.length; i--;) if ((solids[i].kind === 'tree' || solids[i].kind === 'rock') && !offCove(solids[i].x, solids[i].z)) solids.splice(i, 1);
for (let i = solids.length; i--;) if (['tree', 'rock', 'kelp'].includes(solids[i].kind) && !offHazard('coast', solids[i].x, solids[i].z)) solids.splice(i, 1);       // see danger/hazards.js
solids.push(...coveSolids, mendSolid(MENDS.coast), ...hazardSolids('coast', heightAt));
export { solids };
// The sea holds ERIS back once it is too deep to stand in: the current pushes toward shallower water
export function keep(b) {
  if (b.diver || b.dares || heightAt(b.x, b.z) > SEA - WADE || b.y > SEA && (b.grounded || b.y > SEA + .4)) return; const e = 1.5, r = Math.hypot(b.x, b.z), home = smooth(38, 48, r) * 2;       // home: far out, back toward the middle of the map
  let nx = heightAt(b.x + e, b.z) - heightAt(b.x - e, b.z), nz = heightAt(b.x, b.z + e) - heightAt(b.x, b.z - e); const g = Math.hypot(nx, nz) || 1; nx = nx / g - b.x / r * home; nz = nz / g - b.z / r * home; if (Math.hypot(b.x - SKERRY.x, b.z - SKERRY.z) < SKERRY.r + 5) { nx = 0; nz = 1; }       // the skerry is too steep to wade up to, so the current leads past it, south to the beach
  const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
  const afloat = b.y < SEA - 1.05, least = afloat ? 2 : .6, out = b.vx * nx + b.vz * nz; if (out < least) { b.vx += nx * (least - out); b.vz += nz * (least - out); }
  if (afloat) { b.y = SEA - 1.05; b.vy = Math.max(0, b.vy); }       // it floats, once it is in over its ears
}
export const COAST_LAND = { heightAt, solids, edge: EDGE, base: BASE, dome, keep, sea: () => SEA, rise: rising(BLOWHOLES), areas: [COVE] };
