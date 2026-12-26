import test from 'node:test';
import assert from 'node:assert/strict';
import { BEDS, CROPS, HELPERS, ITEMS, UPGRADES, cropsOf, makeKit, makeStation } from '../src/station/rules.js';
import { CITY, COAST, FOREST, ICEWORLD, MEADOW, SKY } from '../src/entries.js';
import { WORLDS } from '../src/nature/worlds.js';
import { PLACES, stationSolids } from '../src/station/places.js';
import { AUTO, makeSaves } from '../src/save.js';
import { FOREST_LAND, SKYGLASS, TOWER, heightAt } from '../src/night/level.js';
import { VALLEY } from '../src/level.js';
import { COAST_LAND } from '../src/coast/level.js';
import { ICE_LAND } from '../src/ice/level.js';
import { SKY_LAND } from '../src/sky/level.js';
import { enter } from '../src/land.js';
import { covers, makeBody, stepBody } from '../src/physics.js';

const DT = 1 / 60, clock = () => { const c = { t: 100 }; c.now = () => c.t; return c; };

test('every recipe, crop and helper uses things that exist, and every material can be found', () => {
  for (const r of [...Object.values(CROPS), ...Object.values(HELPERS)]) { assert.ok(ITEMS[r.gives]); assert.ok(!r.uses || ITEMS[r.uses]); }
  for (const u of Object.values(UPGRADES)) for (const k in u.needs) assert.ok(ITEMS[k].where, `${k} has no hint`);
});
test('a crop takes its seeds, grows with time and is harvested once', () => {
  const c = clock(), kit = makeKit({ bag: { seeds: 3 } }), s = makeStation(kit, c.now); s.set(0, 'warmth', 1); assert.ok(s.plant(0, 'threadgrass')); assert.equal(kit.bag.seeds, 1); assert.ok(!s.plant(1, 'threadgrass')); assert.ok(!s.plant(0, 'threadgrass'));
  c.t += 30; assert.equal(s.pick(0), null); assert.ok(!s.waiting('greenhouse')); c.t += 31; assert.ok(s.waiting('greenhouse')); assert.ok(s.pick(0)); assert.equal(kit.bag.fibre, 2); assert.equal(s.pick(0), null);
});
test('every crop grows in the greenhouse of exactly one planet, and that is where its patches and hints are', () => {
  const logs = { meadow: MEADOW, forest: FOREST, coast: COAST, ice: ICEWORLD, sky: SKY, city: CITY }, names = { meadow: 'Sedgemere', forest: 'Gloamwold', coast: 'Stillsound', ice: 'Hoarfell', sky: 'Driftholm', city: 'Fathomstead' };
  assert.deepEqual(Object.values(logs).flatMap(cropsOf).sort(), Object.keys(CROPS).sort());
  for (const id in logs) { const own = cropsOf(logs[id]); assert.ok(own.length, id); for (const [, , crop] of WORLDS[id].plots) assert.ok(own.includes(crop), `${crop} on ${id}`); for (const k of own) assert.ok(!ITEMS[CROPS[k].gives].where || ITEMS[CROPS[k].gives].where.includes(names[id]), k); }
});
test('a crop from another planet cannot be planted, but one from an older save still grows and is harvested', () => {
  const c = clock(), kit = makeKit({ bag: { seeds: 4, syrup: 4 } }), s = makeStation(kit, c.now, { beds: [{ crop: 'threadgrass', at: 90 }] }, cropsOf(COAST), 'coast'); s.set(0, 'light', 2); assert.ok(!s.canPlant('threadgrass')); assert.ok(!s.plant(1, 'threadgrass')); assert.equal(kit.bag.seeds, 4); assert.ok(s.plant(1, 'whisperreed'));
  c.t += 60; assert.ok(s.pick(0)); assert.equal(kit.bag.fibre, 2); assert.ok(!s.plant(0, 'threadgrass'));
});
test('a helper is away for a while and hands its find over once', () => {
  const c = clock(), kit = makeKit({ bag: { juice: 1 } }), s = makeStation(kit, c.now); assert.ok(s.send('skitter')); assert.ok(!s.send('skitter')); assert.equal(kit.bag.juice, 0); assert.equal(s.welcome('skitter'), null);
  c.t += 46; assert.ok(s.waiting('bay')); assert.ok(s.welcome('skitter')); assert.equal(kit.bag.claw, 1); assert.equal(s.away('skitter'), null); assert.ok(s.send('petalwing'), 'some need no treat');
});
test('the grips need every material, are made once, and use the materials up', () => {
  const kit = makeKit({ bag: { fibre: 4, resin: 2, spring: 2, claw: 1 } }); assert.ok(!kit.craft('grips')); kit.gain('claw', 1); assert.ok(kit.craft('grips')); assert.ok(kit.has('grips')); assert.deepEqual([kit.bag.fibre, kit.bag.claw], [0, 0]); assert.ok(!kit.craft('grips'));
});
test('the kit knows which upgrades can be made, and leaves out the ones that are fitted', () => {
  const kit = makeKit({ bag: { fibre: 8, resin: 4, spring: 4, claw: 4 } }); assert.deepEqual(kit.able(), ['grips']); kit.craft('grips'); assert.deepEqual(kit.able(), []);
});
test('a saved station carries on, and a damaged one starts empty', () => {
  const c = clock(), kit = makeKit({ bag: { seeds: 2, juice: 2 } }), s = makeStation(kit, c.now); s.set(1, 'warmth', 1); s.plant(1, 'threadgrass'); s.send('skitter'); c.t += 60; const copy = JSON.parse(JSON.stringify({ s: s.save(), k: kit.save() })), again = makeStation(makeKit(copy.k), c.now, copy.s); assert.equal(again.grown(1), 1); assert.equal(again.away('skitter'), 1);
  const bad = makeStation(makeKit({ bag: { seeds: -4, fibre: 'x', junk: 3 }, upgrades: ['wings', 7] }), c.now, { beds: [{ crop: 'constructor' }, 5], out: { toString: 1, skitter: 1e9 } }); assert.deepEqual(bad.beds, Array(BEDS).fill(null)); assert.deepEqual(Object.keys(bad.out), ['skitter']); assert.equal(bad.away('skitter'), 0);
});
test('bags from older saves are added up into one satchel', () => {
  const s = makeSaves({ o: {}, getItem(k) { return this.o[k] ?? null; }, setItem(k, v) { this.o[k] = v; }, removeItem(k) { delete this.o[k]; } });
  s.write(AUTO, { made: 1, meadow: { x: 1, z: 1, bag: { seeds: 4, juice: 1 } }, forest: { x: 1, z: 1, bag: { spores: 2, seeds: 1 } } }); assert.deepEqual([makeKit(s.read(AUTO).kit).bag.seeds, makeKit(s.read(AUTO).kit).bag.spores], [5, 2]);
  s.write(AUTO, { ...s.read(AUTO), kit: { bag: { seeds: 1 }, upgrades: ['grips'] } }); assert.equal(makeKit(s.read(AUTO).kit).bag.seeds, 1); assert.ok(makeKit(s.read(AUTO).kit).has('grips'));
});
test('the buildings stand clear of the pod, the dome and each other, with flat ground under them', () => {
  for (const land of [VALLEY, FOREST_LAND, COAST_LAND, ICE_LAND, SKY_LAND]) {
    const all = stationSolids(land.base), { base } = land;
    for (const s of all) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 1]]) {
      const c = Math.cos(s.yaw), n = Math.sin(s.yaw), hx = s.hx ?? s.r * .71, hz = s.hz ?? s.r * .71, x = s.x + a * hx * c + b * hz * n, z = s.z - a * hx * n + b * hz * c; assert.ok(Math.abs(land.heightAt(x, z) - base.y) < .3, `${s.id} on a slope: ${land.heightAt(x, z) - base.y}`);
      assert.ok(Math.hypot(x - base.x, z - base.z) > 2.2); assert.ok(Math.hypot(x - land.dome.x, z - land.dome.z) > land.dome.r + .3, `${s.id} in the dome`); for (const q of all) if (q.id !== s.id) assert.ok(!covers({ ...q, off: false }, x, z, .5), `${s.id} in ${q.id}`);
      for (const q of land.solids) if (q.kind !== 'station') assert.ok(!covers(q, x, z, .2), `${s.id} in ${q.kind}`);
    }
  }
  assert.equal(Object.keys(PLACES).length, 2);
});

// --- Climbing the notched tower in Gloamwold
const at = (lx, lz) => { const c = Math.cos(TOWER.yaw), s = Math.sin(TOWER.yaw); return [TOWER.x + lx * c + lz * s, TOWER.z - lx * s + lz * c]; }, into = k => ({ x: -Math.sin(TOWER.yaw) * k, z: -Math.cos(TOWER.yaw) * k }), across = k => ({ x: Math.cos(TOWER.yaw) * k, z: -Math.sin(TOWER.yaw) * k });
const wait = (b, wish, sec, each) => { for (let t = 0; t < sec; t += DT) { stepBody(b, { ...wish }, DT); each?.(b); } return b; };
const start = climber => { enter(FOREST_LAND); const b = makeBody(...at(0, 4.2)); b.climber = climber; return wait(b, { x: 0, z: 0 }, .5); };
test('without grips the tower cannot be climbed, from any side or by jumping', () => {
  for (let i = 0; i < 16; i++) { enter(FOREST_LAND); const a = i / 16 * 6.283, b = makeBody(TOWER.x + Math.cos(a) * 7, TOWER.z + Math.sin(a) * 7); for (let t = 0; t < 12; t += DT) { const dx = TOWER.x - b.x, dz = TOWER.z - b.z, d = Math.hypot(dx, dz); stepBody(b, { x: dx / d * 4.6, z: dz / d * 4.6, jump: Math.random() < .05, hold: true }, DT); } assert.ok(b.y < TOWER.y + 3, `reached ${b.y - TOWER.y}`); }
  const b = wait(start(false), into(3), 1); assert.ok(!b.grip); assert.ok(b.lean > .5);
});
test('with grips ERIS climbs both tiers to the sky glass by pushing on', () => {
  const b = start(true); let high = 0; wait(b, into(3), 6, q => { high = Math.max(high, q.y); if (q.grounded && q.y > TOWER.y + 5.5) q.done = true; }); assert.ok(b.done, `got to ${high - TOWER.y}`);
  wait(b, into(3), 6); assert.ok(Math.abs(b.y - TOWER.y - TOWER.tiers[1][3]) < .05, `ended at ${b.y - TOWER.y}`); assert.ok(b.grounded && Math.hypot(b.x - SKYGLASS.x, b.z - SKYGLASS.z) < 2.2);
});
test('on the wall ERIS holds still, moves sideways within the wall, climbs down and leaps off', () => {
  const b = wait(start(true), into(3), 2); assert.ok(b.grip?.wall); const y = b.y; wait(b, { x: 0, z: 0 }, 3); assert.ok(b.grip && Math.abs(b.y - y) < .01);
  const x = b.x, z = b.z; wait(b, across(3), 1); const moved = Math.hypot(b.x - x, b.z - z); assert.ok(moved > .8 && moved < 1.6, `moved ${moved}`); wait(b, across(-3), 1); assert.ok(b.grip); assert.ok(Math.hypot(b.x - TOWER.x, b.z - TOWER.z) < 5);
  wait(b, into(-3), 4); assert.ok(!b.grip && b.grounded && b.y < TOWER.y + .4);
  const c = wait(start(true), into(3), 2), from = [c.x, c.z]; stepBody(c, { x: 0, z: 0, jump: true, hold: true }, DT); wait(c, { x: 0, z: 0, hold: true }, 1.5); assert.ok(!c.grip && c.grounded && Math.hypot(c.x - from[0], c.z - from[1]) > .6);
});
test('from the edge, pulling back climbs down again', () => {
  const b = start(true); for (let i = 0; i < 600 && !(b.grip && !b.grip.wall); i++) stepBody(b, into(3), DT); assert.ok(b.grip && !b.grip.wall); wait(b, into(-3), .6); assert.ok(b.grip?.wall); wait(b, into(-3), 5); assert.ok(b.grounded && b.y < TOWER.y + .4);
});
