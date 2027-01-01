// What stands in front of something keeps it from being targeted, and a thing never hides itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { VALLEY } from '../src/level.js';
import { FOREST_LAND } from '../src/night/level.js';
import { COAST_LAND } from '../src/coast/level.js';
import { ICE_LAND } from '../src/ice/level.js';
import { CITY_LAND } from '../src/city/level.js';
import { SKY_LAND } from '../src/sky/level.js';
import { enter } from '../src/land.js';
import { buried, clearTo, covered, inRange, through, tooDeep } from '../src/sight.js';
import { covers, topAt } from '../src/physics.js';

const flat = (...solids) => enter({ heightAt: () => 0, solids }), eye = { x: 0, y: 2, z: 5 }, plant = { id: 'plant', x: 0, y: .4, z: -3 };
const rock = { type: 'cyl', kind: 'rock', x: 0, z: 0, r: .8, y0: -1, y1: 1.6 }, wall = { type: 'box', kind: 'block', x: 0, z: 0, yaw: .5, hx: 1.5, hz: .3, y0: -1, y1: 3 };

test('a rock or a wall in between hides what is behind it', () => { for (const s of [rock, wall]) { flat(s); assert.ok(covered(eye, plant, plant), s.kind); } });
test('nothing in between, or something beside, below or behind it, hides nothing', () => {
  flat(); assert.ok(!covered(eye, plant, plant));
  for (const s of [{ ...rock, x: 3 }, { ...rock, y1: .3 }, { ...rock, z: -5 }, { ...rock, off: true }, { ...wall, shell: true }]) { flat(s); assert.ok(!covered(eye, plant, plant)); }
});
test('a part that sticks out past the rock can still be tapped', () => { flat(rock); const p = { x: 1.6, y: .4, z: -3 }, wide = { ...plant, id: 'wide' }; assert.ok(covered(eye, plant, wide, .5)); assert.ok(!covered(eye, p, wide, .5)); });
test('what has turned see-through can be looked through', () => { flat(rock); assert.ok(!covered(eye, plant, plant, .45, new Map([[rock, 1]]))); assert.ok(covered(eye, plant, plant, .45, new Map([[rock, .2]]))); });
test('a machine is not hidden by its own body or its own pieces', () => {
  const m = { id: 'pump', x: 0, y: 1, z: 0 }; flat({ ...rock, kind: 'pump', r: 1, y1: 3 }); assert.ok(!covered(eye, m, m, .9));
  const bay = { id: 'bay', x: 0, y: 1, z: 0 }; flat({ ...wall, id: 'bay', z: 2 }); assert.ok(!covered(eye, bay, bay, 1.5)); flat({ ...wall, z: 3 }); assert.ok(covered(eye, bay, bay, 1.5));
});
test('the leaves of a tree hide things too, not only its trunk', () => {
  const tree = { type: 'cyl', kind: 'tree', crown: [1.5, 3, 5], x: 1, z: 0, r: .2, y0: 0, y1: 5, ground: 0, size: 1, turn: 0 }, high = { id: 'moth', x: 0, y: 4, z: -5 }; flat(tree);
  assert.ok(covered({ x: 0, y: 4, z: 5 }, high, high)); assert.ok(!covered({ x: 0, y: 1, z: 5 }, { ...high, y: 1 }, { ...high, y: 1 }));
});
test('a hill hides what is behind it', () => { enter({ heightAt: (x, z) => Math.abs(z) < 1 ? 4 : 0, solids: [] }); assert.ok(buried(eye, plant)); enter({ heightAt: () => 0, solids: [] }); assert.ok(!buried(eye, plant)); });

// The same solids stop ERIS, so both have to agree about where they are, ramps and turned walls included
for (const [name, land] of Object.entries({ VALLEY, FOREST_LAND, COAST_LAND, ICE_LAND, CITY_LAND, SKY_LAND })) test(`${name}: lines of sight meet solids where ERIS would`, () => {
  enter(land); let seed = 7, met = 0; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, inside = (s, x, y, z) => covers(s, x, z) && y > s.y0 && y < topAt(s, x, z);
  for (const s of land.solids) if (!s.off) for (let k = 0; k < 6; k++) {
    const a = rnd() * 6.283, from = { x: s.x + Math.sin(a) * 9, y: s.y1 + rnd() * 4, z: s.z + Math.cos(a) * 9 }, to = { x: s.x + rnd() - .5, y: (s.y0 + s.y1) / 2, z: s.z + rnd() - .5 }, d = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z), way = { x: (to.x - from.x) / d, y: (to.y - from.y) / d, z: (to.z - from.z) / d }, hit = through(s, from, way), at = t => [from.x + way.x * t, from.y + way.y * t, from.z + way.z * t];
    if (!hit) { for (let t = 0; t < 20; t += .1) assert.ok(!inside(s, ...at(t)), `${s.kind} was missed`); continue; }
    met++; if (hit[1] - hit[0] < .02) continue; assert.ok(inside(s, ...at((hit[0] + hit[1]) / 2)), `${s.kind} is not there`); if (hit[0] > .02) assert.ok(!inside(s, ...at(hit[0] - .01)), `${s.kind} starts sooner`); assert.ok(!inside(s, ...at(hit[1] + .01)), `${s.kind} ends later`);
  }
  assert.ok(met > 50);
});

test('what the camera itself is in covers nothing', () => {
  const tree = { type: 'cyl', kind: 'pine', x: 0, z: 0, r: .1, y0: 0, y1: 1, ground: 0, size: 1, turn: 0, crown: [2, .5, 4] }; enter({ heightAt: () => 0, solids: [tree], edge: 50 }); const t = { x: 6, y: 1.2, z: 1, id: 'x' };
  assert.equal(covered({ x: 1, y: 1.36, z: 1 }, t, t), false); assert.equal(covered({ x: -5, y: 1.36, z: 1 }, t, t), true);
});

// The scanner looks from ERIS, not from the camera
const eris = { x: 0, y: 1.36, z: 3 }, find = { id: 'find', x: 0, y: .5, z: -1.5 };
test('a rock between ERIS and a find stops the scanner, and stepping aside helps', () => { flat(rock); assert.ok(!clearTo(eris, find)); assert.ok(clearTo({ ...eris, x: 4, z: 0 }, find)); flat(); assert.ok(clearTo(eris, find)); });
test('one part of a find in sight is enough', () => { flat({ ...rock, r: .5 }); assert.ok(!clearTo(eris, find)); assert.ok(clearTo(eris, find, [1.8, .3])); assert.ok(clearTo(eris, find, [.45, 3])); });
test('a scan does not go through a hill', () => { enter({ heightAt: (x, z) => Math.abs(z) < .6 ? 3 : 0, solids: [] }); assert.ok(!clearTo(eris, find)); });
test('only what lies whole in deep water is out of reach for a scanner without the dive seal', () => {
  assert.ok(tooDeep({ y: -2 }, 0)); assert.ok(!tooDeep({ y: -.7 }, 0), 'water ERIS can stand in'); assert.ok(!tooDeep({ y: -2 }, 0, [1, 2.4, 1]), 'it sticks out'); assert.ok(!tooDeep({ y: 0 }, -99), 'no water');
});
test('a platform blocks the beam to what stands on it, until ERIS is up there too', () => {
  const ledge = { type: 'box', kind: 'block', grab: true, x: 0, z: 0, yaw: 0, hx: 1.2, hz: 1.2, y0: -1, y1: 3 }, top = { id: 'top', x: 0, y: 3.6, z: 0 }; flat(ledge);
  assert.ok(!clearTo({ x: 0, y: .95, z: 3 }, top)); assert.ok(clearTo({ x: 0, y: 3.95, z: 1 }, top));
});
test('the scanner reaches a metre and a half, and that much further straight up', () => {
  const lens = { x: 0, y: 1, z: 0 }, big = [2, 1, 1]; assert.ok(inRange(lens, { x: 3.4, y: 1, z: 0 }, big, 16)); assert.ok(!inRange(lens, { x: 3.6, y: 1, z: 0 }, big, 16));
  assert.ok(inRange(lens, { x: 1.9, y: 1, z: 0 })); assert.ok(!inRange(lens, { x: 2, y: 1, z: 0 }));
  assert.ok(inRange(lens, { x: 0, y: 4.2, z: 0 })); assert.ok(!inRange(lens, { x: 0, y: 4.5, z: 0 })); assert.ok(!inRange(lens, { x: 1.9, y: 3.3, z: 0 }));
});
