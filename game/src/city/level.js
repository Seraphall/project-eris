// The flooded city: ground shape, streets, buildings and machines. Pure data, no rendering.
// Three streets run round the city like steps in a bowl, with a square at the bottom. ERIS lands on the highest one, in the south (+z). North of the
// square a long stair goes down into the drop, where the great well stands: a ring of wall that keeps the sea out, all the way to the bottom.
import { clamp, hash, lerp, makeGround, noise, random, smooth } from '../level.js';
import { rising } from '../gusts.js';
import { nicheSolid, offStation, stationSolids } from '../station/places.js';
import { LEVELS } from './tide.js';
import { MENDS, even, mendSolid } from '../mend/rules.js';
import { hazardSolids, offHazard } from '../danger/hazards.js';
import { DEEP, LINES as MORE, current, deepSolids, offDeep, shapeDeep } from '../areas/deep.js';

export const EDGE = 64, WADE = .98, FLOOR = -13;                        // how deep ERIS can wade, and how deep the drop is
export const STREETS = [-4, -2.3, -.5, 1.3];                             // the square, then each street further out
export const BASE = { x: 0, z: 39, y: 3.1 };
export const WELL = { x: 0, z: -46, y: FLOOR, r: 12.4, thick: 1.1, top: 5 };      // r: the inside of the wall
const at = (a, r, y) => ({ x: Math.sin(a) * r, z: Math.cos(a) * r, y });
// Where the sluices are: on the high street, on the middle street, and in the bell tower over the low street
export const TOWER = { ...at(-1.85, 14.4, STREETS[1]), w: 4.4, top: 2.75, yaw: -1.85 };
export const WHEELS = { market: { ...at(.98, 36.5, STREETS[3]), yaw: .98 + Math.PI }, foundry: { ...at(1.75, 24.5, STREETS[2]), yaw: 1.75 + Math.PI }, belfry: { x: TOWER.x, z: TOWER.z, y: TOWER.top, yaw: TOWER.yaw } };
export const MOUTH = { x: 0, z: 0, y: STREETS[0] };                      // where the water comes in
export const GAUGE = { ...at(.3, 33.4, STREETS[3]), yaw: .3 + Math.PI };
export const LINES = { ...at(-.62, 25.5, STREETS[2]), yaw: -.62 };              // a wall with a line for every year
export const GATE = { ...at(.62, 14.2, STREETS[1]), yaw: .62 + Math.PI };       // the arch with the marks of the other worlds
// The barge floats over the square, on a chain that is long enough for any tide. It is too far from the tower for a jump, and its long side points at it.
export const CHAIN = { ...at(-1.58, 16.6, STREETS[1]) }, BARGE = { x: -4.2, z: 3.5, y: STREETS[0], yaw: Math.atan2(-(3.5 - TOWER.z), -4.2 - TOWER.x), hx: 2.1, hz: 1.35, deck: .42 };
// A causeway from the high street to the tower, over the heads of the middle street
const along = r => at(-1.85, r, 0); export const BRIDGE = { yaw: -1.85 + Math.PI / 2, half: .95, top: 2.6, ramp: { ...along(31.1), hx: 2.1, low: 1.32 }, deck: { ...along(22.7), hx: 6.35 }, posts: [along(25.2), along(20.2)] };
// The foundry's wall. The weight that opens its gate hangs beside it, between the wall and the sluice, right under the top.
// Around the foundry's sluice: u metres along the street toward the wall, v metres outward
const out = { x: Math.sin(1.75), z: Math.cos(1.75) }, side = { x: -out.z, z: out.x }, W = WHEELS.foundry;
export const by = (u, v) => ({ x: W.x - side.x * u + out.x * v, z: W.z - side.z * u + out.z * v });
export const WALL = { ...by(5.3, 1.2), y: STREETS[2], yaw: 1.75, hx: 1.2, hz: 1.15, top: STREETS[2] + 6 }, WEIGHT = { ...by(3.3, 1.2), yaw: 1.75, half: .78, tall: 1, up: WALL.top - .1, down: STREETS[2] + 1.05 };
// Around the foot of the well
export const DOOR = { x: 0, z: WELL.z + WELL.r + WELL.thick / 2, y: FLOOR, w: 3, h: 3.6 };
export const STELE = { x: -9.5, z: -29.5, y: FLOOR, yaw: .5 }, EAR = { x: 10.2, z: -30, y: FLOOR, yaw: -.5 }, ICE = { x: 4.6, z: -29.2, y: FLOOR };
// Inside it: a notched wall up to a ledge, a pillar in the middle that nothing leads to, and the cradles along the wall
export const LEDGE = { x: -10.4, z: WELL.z, w: 2.9, d: 5, top: FLOOR + 8.6 }, PILLAR = { x: 0, z: WELL.z, r: 2.1, top: FLOOR + 6.2 };
export const CRADLES = [...Array(9)].map((_, i) => { const a = .8 + i * .42; return { x: WELL.x + Math.sin(a) * 11, z: WELL.z + Math.cos(a) * 11, a }; });
export const GUSTS = [{ x: -5.6, z: WELL.z, y: FLOOR, r: 1.7, up: 9.5 }, { x: 4.6, z: WELL.z + 2.5, y: FLOOR, r: 1.5, up: 9 }];

const WAY = 1;                                                          // where the slope in front of the base comes down
const near = (p, x, z) => Math.hypot(x - p.x, z - p.z);
export const inWell = (x, z) => near(WELL, x, z) < WELL.r + WELL.thick * .5;
// 0 in the city, 1 where the ground has dropped away
export const drop = (x, z) => smooth(-11, -28, z + Math.max(0, Math.abs(x) - 26) * .12);
function shape(x, z) {
  const d = Math.hypot(x, z), rough = (noise(x * .3 + 11, z * .3 + 4) - .5) * .16;
  let h = STREETS[0] + 1.7 * smooth(7.6, 10.6, d) + 1.8 * smooth(18, 21, d) + 1.8 * smooth(28.6, 31.6, d) + rough * smooth(6, 9, d);
  h += 1.8 * smooth(35, 40, z) * smooth(22, 14, Math.abs(x)); const flat = (p, r, soft) => { h = lerp(h, p.y, smooth(r + soft, r, near(p, x, z))); };
  for (const id in WHEELS) if (id !== 'belfry') flat(WHEELS[id], 2, 1.5); flat(TOWER, 3.4, 1.4); flat(GAUGE, 1.2, 1.2); flat(LINES, 2, 1.5); flat(GATE, 2, 1.5); flat(BASE, 7.7, 2.6);
  h = lerp(h, lerp(STREETS[2], BASE.y, clamp((z - 21.6) / 9.8)), smooth(3.6, 2.2, Math.abs(x - WAY)) * smooth(20.6, 21.8, z) * smooth(33, 31.6, z));       // the way down from the base to the middle street
  h += smooth(46, 57, d) * (9 + 9 * noise(x * .07 + 13, z * .07 + 6)) * (1 - drop(x, z)) + smooth(64, 110, d) * 22 * noise(x * .05 + 1, z * .05) * (1 - drop(x, z));
  const deep = FLOOR + rough * 2.4 * smooth(WELL.r + 2.6, WELL.r + 6, near(WELL, x, z)) * smooth(2.5, 5, Math.min(near(STELE, x, z), near(EAR, x, z), near(ICE, x, z))) + smooth(54, 74, d) * 4 * noise(x * .1, z * .1);
  h = even(h, x, z, MENDS.city); return shapeDeep(lerp(h, deep, drop(x, z)), x, z);
}
export const { terrain, heightAt } = makeGround(shape, MORE);
export const streetAt = (x, z) => { const d = Math.hypot(x, z); return drop(x, z) > .04 ? -1 : d < 9 ? 0 : d < 19.5 ? 1 : d < 30 ? 2 : 3; };

// --- Solids, in the same form as on the other planets
const solids = [], solid = o => { solids.push(o); return o; }, cyl = (kind, p, r, y0, y1, o) => solid({ type: 'cyl', kind, x: p.x, z: p.z, r, y0, y1, ...o }), box = (kind, p, yaw, hx, hz, y0, y1, o) => solid({ type: 'box', kind, x: p.x, z: p.z, yaw, hx, hz, y0, y1, ...o });
export const dome = { type: 'cyl', kind: 'dome', x: BASE.x + 4.9, z: BASE.z - 1.4, r: 2.45, y0: BASE.y - 1, y1: BASE.y + 2.6, off: true };
solids.push({ type: 'cyl', kind: 'pod', x: BASE.x, z: BASE.z, r: 1.25, y0: BASE.y - 1, y1: BASE.y + 2.5 }, dome, ...stationSolids(BASE));
box('tower', TOWER, TOWER.yaw, TOWER.w / 2, TOWER.w / 2, TOWER.y - 1, TOWER.top, { grab: true });
// A sloped part goes up toward its +x, which for the causeway is the side of the tower
box('bridge', BRIDGE.ramp, BRIDGE.yaw, BRIDGE.ramp.hx, BRIDGE.half, 0, BRIDGE.top, { low: BRIDGE.ramp.low }); box('bridge', BRIDGE.deck, BRIDGE.yaw, BRIDGE.deck.hx, BRIDGE.half, BRIDGE.top - .35, BRIDGE.top); for (const p of BRIDGE.posts) cyl('bridgepost', p, .42, heightAt(p.x, p.z) - 1, BRIDGE.top - .3);
box('foundrywall', WALL, WALL.yaw, WALL.hx, WALL.hz, WALL.y - 1, WALL.top, { grab: true, climb: true });
export const weight = box('weight', WEIGHT, WEIGHT.yaw, WEIGHT.half, WEIGHT.half, WEIGHT.up - WEIGHT.tall, WEIGHT.up);
// k: how far down it is, 0 to 1
export const setWeight = k => { weight.y1 = lerp(WEIGHT.up, WEIGHT.down, smooth(0, 1, k)); weight.y0 = weight.y1 - WEIGHT.tall; return weight.y1; };
export const onWeight = b => b.grounded && !b.grip && covers(b, WEIGHT.half + .1) && Math.abs(b.y - weight.y1) < .3;
const covers = (b, half) => { const dx = b.x - WEIGHT.x, dz = b.z - WEIGHT.z, c = Math.cos(WEIGHT.yaw), s = Math.sin(WEIGHT.yaw); return Math.abs(dx * c - dz * s) < half && Math.abs(dx * s + dz * c) < half; };
export const onTower = b => near(TOWER, b.x, b.z) < 3.3 && b.y > TOWER.top - .15, onBarge = b => near(BARGE, b.x, b.z) < 2.7 && b.grounded && Math.abs(b.y - barge.y1) < .3;
for (const id in WHEELS) cyl('sluice', WHEELS[id], .62, WHEELS[id].y - .5, WHEELS[id].y + 1.7);
cyl('gauge', GAUGE, .42, GAUGE.y - 1, GAUGE.y + 3.4); box('lines', LINES, LINES.yaw, 1.7, .4, LINES.y - 1, LINES.y + 3.2); cyl('mouth', MOUTH, 2, MOUTH.y - 1, MOUTH.y + 1.15);
for (const s of [-1, 1]) box('gatepost', { x: GATE.x + Math.cos(GATE.yaw) * s * 1.9, z: GATE.z - Math.sin(GATE.yaw) * s * 1.9 }, GATE.yaw, .5, .6, GATE.y - 1, GATE.y + 5);
export const barge = box('barge', BARGE, BARGE.yaw, BARGE.hx, BARGE.hz, 0, 0);
export const setBarge = sea => { barge.y1 = Math.max(heightAt(BARGE.x, BARGE.z) + .75, sea + BARGE.deck); barge.y0 = barge.y1 - .8; };
setBarge(LEVELS[3]);
// The well's wall is a ring of flat pieces with one gap for the door
const N = 28, STEP = Math.PI * 2 / N; export const RING = [];
for (let i = 0; i < N; i++) { const a = i * STEP, r = WELL.r + WELL.thick / 2; if (i === 0) continue; const p = { x: WELL.x + Math.sin(a) * r, z: WELL.z + Math.cos(a) * r }; RING.push(box('ring', p, a, r * Math.tan(STEP / 2) + .06, WELL.thick / 2, FLOOR - 2, WELL.top)); }
export const door = box('welldoor', DOOR, 0, 1.75, .3, FLOOR - 1, FLOOR + DOOR.h + .2); export const lintel = box('ring', DOOR, 0, 1.75, WELL.thick / 2, FLOOR + DOOR.h, WELL.top);
box('block', LEDGE, 0, LEDGE.w / 2, LEDGE.d / 2, FLOOR - 1, LEDGE.top, { grab: true, climb: true }); cyl('pillar', PILLAR, PILLAR.r, FLOOR - 1, PILLAR.top); cyl('asker', { x: 0, z: WELL.z - 1.15 }, .55, PILLAR.top - .5, PILLAR.top + 2.4);
CRADLES.forEach(c => cyl('cradle', c, .5, FLOOR - 1, FLOOR + 2));
box('stele', STELE, STELE.yaw, .6, .3, FLOOR - 1, FLOOR + 1.8); solids.push(nicheSolid(EAR)); export const lump = cyl('oldice', ICE, 1.25, FLOOR - 1, FLOOR + 2.7);

const OLD = at(-1.85, 19.55, 0);                                       // a clear spot on the low street beside the tower
const film = (x, z) => z > BASE.z - 2 && Math.abs(x - BASE.x + 3) < 6, MARKS = [...Object.values(WHEELS), GAUGE, LINES, GATE, MOUTH, STELE, EAR, ICE];
export const open = (x, z, pad = .1) => near(BASE, x, z) > 2.4 && near(dome, x, z) > 2.9 && offStation(BASE, x, z) && near(WELL, x, z) > WELL.r + 2 && MARKS.every(p => near(p, x, z) > 1.9) && near(TOWER, x, z) > 4 && near(OLD, x, z) > 3
  && solids.every(s => s.type === 'box' ? s.kind !== 'house' || near(s, x, z) > Math.hypot(s.hx, s.hz) + pad : near(s, x, z) > s.r + pad);
// Clear of the sloped foot of the causeway? It comes down to the street there, and a plant under it would stick out through the stone.
export const offRamp = (x, z, pad = .6) => { const r = BRIDGE.ramp, dx = x - r.x, dz = z - r.z, c = Math.cos(BRIDGE.yaw), s = Math.sin(BRIDGE.yaw); return Math.abs(dx * c - dz * s) > r.hx + pad || Math.abs(dx * s + dz * c) > BRIDGE.half + pad; };
// Houses along the streets. None of their roofs can be reached, and none stands close to the tower or in front of the base.
const rnd = random(97);
export const HOUSES = [];
for (const [r, n, off] of [[14.6, 15, .2], [25, 24, .1], [36.8, 31, .06]]) for (let i = 0; i < n; i++) {
  const a = (i + off * 3) / n * Math.PI * 2 + (rnd() - .5) * .1, p = at(a, r + (rnd() - .5) * 1.4, 0), hx = 1.1 + rnd() * .9, hz = 1.1 + rnd() * .7, tall = 3.6 + rnd() * rnd() * 7, whole = rnd();
  if (near(BASE, p.x, p.z) > 15 && drop(p.x, p.z) < .02 && Math.abs(p.x) > 4.2 && MARKS.every(m => near(m, p.x, p.z) > 4.6) && near(TOWER, p.x, p.z) > 8.2 && HOUSES.every(q => near(q, p.x, p.z) > Math.hypot(q.hx, q.hz) + Math.hypot(hx, hz) - .3) && near(OLD, p.x, p.z) > 6.2 && near(CHAIN, p.x, p.z) > 5) { const y = heightAt(p.x, p.z), top = Math.max(y + tall, 4.6); HOUSES.push(box('house', p, a, hx, hz, y - 1, top, { ground: y, whole })); }
}
for (const [x, z, h] of [[-5.4, -14, 5], [5.4, -14, 6.5], [-5.4, -20, 4], [5.4, -20, 5.5], [-5.4, -26, 6]]) cyl('column', { x, z }, .5, heightAt(x, z) - 1, heightAt(x, z) + h);       // along the long stair
function scatter(n, pad, make, ok) { let tries = 0; for (let got = 0; got < n && tries++ < n * 60;) { const a = rnd() * Math.PI * 2, r = 6 + 48 * Math.sqrt(rnd()), x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.hypot(x, z) < 56 && near(BASE, x, z) > 9 && !film(x, z) && ok(x, z) && open(x, z, pad) && MARKS.every(p => near(p, x, z) > 3) && !(Math.abs(x) < 3.4 && z < -6 && z > -36)) { solids.push(make(x, z, heightAt(x, z))); got++; } } }
scatter(38, 1.6, (x, z, y) => { const size = .8 + rnd() * .5; return { type: 'cyl', kind: 'kelp', clear: true, x, z, r: .16 * size, y0: y - .5, y1: y + 1.2, ground: y, size, turn: rnd() * 6.3 }; }, (x, z) => { const y = heightAt(x, z); return y < -1.9; });
scatter(30, 1.4, (x, z, y) => { const size = .4 + rnd() ** 2 * 1; return { type: 'cyl', kind: 'rock', x, z, r: size * .86, y0: y - size, y1: y + size * .62, ground: y, size, turn: rnd() * 6.3 }; }, () => true);
// Nothing loose lies where the causeway, the foundry's wall and the barge are
const built = s => near(BARGE, s.x, s.z) < 3.4 || near(WALL, s.x, s.z) < 3 || near(WEIGHT, s.x, s.z) < 2.6 || [18, 20, 22, 24, 26, 28, 30, 32, 34].some(r => near(along(r), s.x, s.z) < 2);
for (let i = solids.length; i--;) if ((solids[i].kind === 'kelp' || solids[i].kind === 'rock') && (!offDeep(solids[i].x, solids[i].z) || built(solids[i]))) solids.splice(i, 1);
for (let i = solids.length; i--;) if (['tree', 'rock', 'kelp'].includes(solids[i].kind) && !offHazard('city', solids[i].x, solids[i].z)) solids.splice(i, 1);       // see danger/hazards.js
solids.push(...deepSolids, mendSolid(MENDS.city), ...hazardSolids('city', heightAt));
export { solids };

// --- Water. sea.y is set by the planet. Inside the well there is none.
export const sea = { y: LEVELS[3] };
export const seaAt = (x, z) => inWell(x, z) ? -99 : sea.y;
// Deep water stops anyone without a dive seal. Whoever ends up in it anyway is lifted out, and set down on dry ground.
export function keep(b, x0, z0) {
  if (b.diver || b.dares || b.carry) return; const top = seaAt(b.x, b.z);
  const was = heightAt(x0, z0), now = heightAt(b.x, b.z);
  // At the edge of the deep, ERIS slides along it and can always step back up. A bank too steep to climb gives no footing, so there it slips in and is lifted out.
  if (b.grounded && now < top - WADE && now < was && b.y < was + .3 && top - was <= WADE + .02) {
    const e = .3, gx = heightAt(x0 + e, z0) - heightAt(x0 - e, z0), gz = heightAt(x0, z0 + e) - heightAt(x0, z0 - e), g = Math.hypot(gx, gz) || 1, ux = gx / g, uz = gz / g;
    if (g < 2 * e * .95) { const back = Math.min(0, (b.x - x0) * ux + (b.z - z0) * uz) - .002, slow = Math.min(0, b.vx * ux + b.vz * uz); b.x -= ux * back; b.z -= uz * back; b.vx -= ux * slow; b.vz -= uz * slow; if (heightAt(b.x, b.z) < top - WADE - .02) { b.x = x0; b.z = z0; } return; }
  }
  if (b.y < top - WADE - .12) wash(b);
}
export function wash(b) {
  let to = b.dry && dry(b.dry.x, b.dry.z) ? b.dry : null; for (let r = 1; !to && r < 60; r += 1) for (let i = 0; i < 24 && !to; i++) { const x = b.x + Math.cos(i * .2618) * r, z = b.z + Math.sin(i * .2618) * r; if (dry(x, z)) to = { x, z }; } to ||= { x: BASE.x - 2.6, z: BASE.z + 4.6 };
  b.gliding = false; b.grip = null; b.carry = { from: [b.x, b.y, b.z], to: { ...to, y: to.y ?? heightAt(to.x, to.z) }, t: 0 };
}
const dry = (x, z) => Math.hypot(x, z) < EDGE - 10 && heightAt(x, z) > seaAt(x, z) - WADE + .3 && drop(x, z) < .3 && solids.every(s => s.off || s.kind === 'barge' || (s.type === 'cyl' ? near(s, x, z) > s.r + .4 : near(s, x, z) > Math.hypot(s.hx, s.hz) + .3));
// The air in the well only rises once the vents have been opened from the ledge
export const vents = { on: false }; const air = rising(GUSTS);
export const CITY_LAND = { heightAt, solids, edge: EDGE, base: BASE, dome, areas: [DEEP], keep: (b, x0, z0) => { keep(b, x0, z0); current(b); }, sea: seaAt, rise: b => vents.on ? air(b) : 0 };
export { clamp, hash };
