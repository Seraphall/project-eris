import test from 'node:test';
import assert from 'node:assert/strict';
import { enter } from '../src/land.js';
import { covers, makeBody, stepBody } from '../src/physics.js';
import { BENCH, DOME, DOORS, FLOOR, HATCH, ROOMS, SHIP_LAND, SPOTS, START, TUNNEL, WALLS, domeAt, domeEdge, leanAt, roofAt, roomAt, seal, stuck } from '../src/ship/rooms.js';
import { RECORDS, found, recovered } from '../src/ship/records.js';
import { PLANETS, SHIP } from '../src/entries.js';
import { AUTO, makeSaves } from '../src/save.js';

const DT = 1 / 60, aboard = ({ x, z }) => { enter(SHIP_LAND); return makeBody(x, z); };
// Walks straight toward each point in turn. Returns how far from the last one it ends up.
function walk(b, points, jump) {
  let far = 9; for (const [x, z] of points) for (let t = 0; t < 8; t += DT) { const dx = x - b.x, dz = z - b.z; far = Math.hypot(dx, dz); if (far < .12) break; const v = Math.min(3, far * 6); stepBody(b, { x: dx / far * v, z: dz / far * v, jump: jump && b.grounded && Math.random() < .2, hold: true }, DT); }
  return far;
}
const HUB = [0, -23.2], ROUTES = { archive: [[-3, -23.2], [-4, -21.25], [-9.6, -21.25]], bay: [[3, -23.2], [4, -21.25], [9, -21.25]], dome: [[2, -22.8], [2, -19.6], [0, -18.4], [0, -10.4]], charge: [[0, -29], [0, -33], [1.75, -36.8]] };

test('the stuck door holds ERIS until it jumps, and stays open afterwards', () => {
  stuck.off = false; const b = aboard(START.wake); assert.ok(walk(b, [[0, -30.9], [0, -28]]) > 1.5, 'walked through'); assert.equal(roomAt(b.x, b.z), 'charge');
  assert.ok(walk(b, [[0, -30.9], [0, -28]], true) < .2, 'could not jump it'); stuck.off = true; assert.ok(walk(aboard(START.wake), [[0, -30.9], [0, -28]]) < .2);
});
test('every open room can be walked to and back from the star map', () => {
  stuck.off = true; for (const id in ROUTES) { const b = aboard({ x: HUB[0], z: HUB[1] }); assert.ok(walk(b, ROUTES[id]) < .2, `${id}: stopped at ${b.x}, ${b.z}`); assert.equal(roomAt(b.x, b.z), id); assert.ok(walk(b, [...ROUTES[id].slice(0, -1).reverse(), HUB]) < .2, `${id}: no way back`); }
  assert.ok(walk(aboard(START.pod), [[8, -21.25], [4, -21.25]]) < .2);
});
test('ERIS can get close enough to use everything, and to every ecodome', () => {
  for (const [x, z] of [[-1.7, -35.2], [0, -22.7], [-9.9, -21.25], [9.6, -21.25], [.9, -28], [1.75, -37.1]]) { const b = aboard({ x, z }); stepBody(b, { x: 0, z: 0 }, DT); assert.ok(Math.hypot(b.x - x, b.z - z) < .05 && b.y - FLOOR < .2, `${x}, ${z}`); assert.ok(Object.values(SPOTS).some(s => Math.hypot(s.x - x, s.z - z) < 2.2)); }
  { stuck.off = true; const b = aboard({ x: 0, z: -31.2 }); walk(b, [[0, BENCH.z], [BENCH.x, BENCH.z]]); assert.ok(Math.hypot(b.x - BENCH.x, b.z - BENCH.z) < 1.5, 'the workshop'); assert.ok(b.y - FLOOR < .2); }
  for (let i = 0; i < PLANETS.length; i++) { const p = domeAt(i), b = aboard(DOME); walk(b, [[p.x, p.z]]); assert.ok(Math.hypot(b.x - p.x, b.z - p.z) < 1.6, `dome ${i}`); }
});
test('nobody gets into the cockpit, through the sealed door or out of the ship', () => {
  stuck.off = true; let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, inside = b => roomAt(b.x, b.z) || DOORS.some(d => Math.hypot(d.x - b.x, d.z - b.z) < 1.2) || Math.hypot(b.x - DOME.x, b.z - DOME.z) < DOME.r;
  for (const s of [...Object.values(ROOMS).map(r => ({ x: r.x0 + (r === ROOMS.archive ? 2.6 : 1.1), z: (r.z0 + r.z1) / 2 + .1 })), { x: 0, z: -10.4 }, { x: 1.75, z: -36.9 }, { x: .9, z: -28 }]) for (let k = 0; k < 24; k++) { const b = aboard(s), a = k / 24 * 6.283; for (let t = 0; t < 5; t += DT) { const w = a + (rnd() - .5) * .6; stepBody(b, { x: Math.sin(w) * 4.6, z: Math.cos(w) * 4.6, jump: rnd() < .06, hold: true }, DT); assert.ok(inside(b), `out at ${b.x.toFixed(2)}, ${b.z.toFixed(2)}`); } }
  const c = SHIP_LAND.solids.filter(s => covers(s, SPOTS.cockpit.x, SPOTS.cockpit.z - .2)); assert.equal(c.length, 1); assert.equal(c[0].kind, 'wall');
});
test('the sealed door is shut until it is opened, and there is a room behind it', () => {
  seal.off = false; const b = aboard({ x: .4, z: -28 }); assert.ok(walk(b, [[3.8, -28]], true) > 2, 'walked through the shut door'); assert.equal(roomAt(b.x, b.z), 'hall');
  seal.off = true; assert.ok(walk(b, [[3.8, -28]]) < .2, 'could not walk in'); assert.equal(roomAt(b.x, b.z), 'beyond'); assert.ok(walk(b, [[.4, -28]]) < .2, 'could not walk out'); seal.off = false;
});
test('rooms never overlap, and the tunnel ends exactly at the observatory glass', () => {
  const r = Object.entries(ROOMS).filter(([id]) => id !== 'neck').map(e => e[1]); for (const a of r) for (const b of r) if (a !== b) assert.ok(a.x1 + .5 <= b.x0 || b.x1 + .5 <= a.x0 || a.z1 + .5 <= b.z0 || b.z1 + .5 <= a.z0);
  for (const y of [0, 1, TUNNEL.y1, TUNNEL.y2]) { const z = domeEdge(.5, y), up = Math.max(0, y - .06) / .78; assert.ok(Math.abs(Math.hypot(.5, up, z - DOME.z) - 5.3) < 1e-6); assert.ok(z > ROOMS.neck.z0); }
  assert.ok(roofAt(0, -15) - FLOOR >= 3); assert.ok(WALLS.every(w => w.from < w.to));
});
test('no words aboard say who is on the ship, or whether anyone is', () => {
  const words = [...RECORDS.flatMap(r => [r.title, r.text]), ...SHIP.flatMap(e => [e.name, e.where, e.text])].join(' ');
  assert.doesNotMatch(words, /\b(operators?|pilots?|crew|captain|human|you|your|we|I|nobody|no one|someone|alone|empty)\b/); assert.doesNotMatch(SHIP.find(e => e.id === 'cockpit').text, /inside|behind/);
});
test('records turn up as the work goes on', () => {
  const s = makeSaves({ getItem: () => null, setItem() {}, removeItem() {} }); s.create(AUTO); const fresh = s.read(AUTO); assert.equal(fresh.aboard, true); assert.deepEqual(found(fresh).map(r => r.id), ['orbit']); assert.equal(recovered(fresh), 0);
  const down = { ...fresh, aboard: false, ship: { log: ['cradle'] }, meadow: { x: 1, z: 1, deployed: 1, log: ['tablet'], water: { healed: true } } }; assert.deepEqual(found(down).map(r => r.id), ['orbit', 'mark', 'dry', 'map', 'water']); assert.equal(recovered(down), 1);
  s.write(AUTO, down); s.copy(AUTO, 1); assert.deepEqual(s.read(1).ship, down.ship); assert.equal(s.read(1).aboard, false);
});
test('a save from before the ship opens where ERIS was left', () => {
  const o = { 'eris.slot.1': JSON.stringify({ made: 1, last: 2, played: 3, meadow: { x: 1, z: 2 } }) }, s = makeSaves({ getItem: k => o[k] ?? null, setItem() {}, removeItem() {} }).read(1); assert.equal(s.aboard, false); assert.deepEqual(s.ship, {});
});
test('leaning in puts ERIS and the camera where nothing is in the way', () => {
  for (let i = 0; i < PLANETS.length; i++) {
    const d = domeAt(i), s = leanAt(i), b = aboard(s); stepBody(b, { x: 0, z: 0 }, DT); assert.ok(Math.hypot(b.x - s.x, b.z - s.z) < .01, `dome ${i} pushes ERIS away`); assert.ok(Math.sin(s.yaw) * (d.x - s.x) + Math.cos(s.yaw) * (d.z - s.z) > 1.4, `ERIS looks away from dome ${i}`);
    for (let far = 1.6; far < 6.3; far += .1) { const x = d.x - Math.sin(s.aim) * far, z = d.z - Math.cos(s.aim) * far; assert.ok(Math.hypot(x - DOME.x, z - DOME.z) < DOME.r - .6, `dome ${i}: the camera is in the wall`); for (let k = 0; k < PLANETS.length; k++) if (k !== i) { const o = domeAt(k); assert.ok(Math.hypot(x - o.x, z - o.z) > 1.2, `dome ${k} is in front of dome ${i}`); } }
  }
});
test('the drop pod fits through the roof of its bay, and the way from the door to its ramp is clear', () => {
  const r = ROOMS.bay, h = HATCH.half, pod = SHIP_LAND.solids.find(s => s.kind === 'pod'); assert.ok(HATCH.x === pod.x && HATCH.z === pod.z); assert.ok(h > 1.36 + .32, 'the feet touch the edge');       // its feet stand 1.6 out, on the diagonals
  assert.ok(HATCH.x - h > r.x0 + .5 && HATCH.x + h < 13.36 && HATCH.z - 2 * h > r.z0 && HATCH.z + 2 * h < r.z1 + .25, 'the doors have no room to slide, or a fin is in the way');
  stuck.off = true; const b = aboard({ x: 4, z: HATCH.z }); assert.ok(walk(b, [[HATCH.x - 3, HATCH.z]]) < .2);
});
