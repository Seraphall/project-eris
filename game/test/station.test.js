import test from 'node:test';
import assert from 'node:assert/strict';
import { BEDS, CROPS, HELPERS, ITEMS, UPGRADES, cropsOf, makeKit, makeStation } from '../src/station/rules.js';
import { CITY, COAST, FOREST, ICEWORLD, MEADOW, SKY } from '../src/entries.js';
import { WORLDS } from '../src/nature/worlds.js';
import { PLACES, stationSolids } from '../src/station/places.js';
import { AUTO, makeSaves } from '../src/save.js';
import { FOREST_LAND, ROUND, ROUTE, SLIDERS, TOWER, setSlider, slideAt } from '../src/night/level.js';
import { VALLEY } from '../src/level.js';
import { COAST_LAND } from '../src/coast/level.js';
import { ICE_LAND } from '../src/ice/level.js';
import { SKY_LAND } from '../src/sky/level.js';
import { GRAVITY, JUMP, covers } from '../src/physics.js';

const clock = () => { const c = { t: 100 }; c.now = () => c.t; return c; };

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

// --- The jumps up the tall tower in Gloamwold. Sizes only: how far a running jump goes, against how far apart the ledges are
const AIR = h => (JUMP + Math.sqrt(JUMP * JUMP - 2 * GRAVITY * h)) / GRAVITY, LEAP = JUMP * JUMP / 2 / GRAVITY, GRAB = LEAP + 1.32, [[, , LOW, TERRACE], [, UPZ, HIGH, ROOF]] = TOWER.tiers;
const TERRACE_AT = { x: 0, z: 0, hx: LOW / 2, hz: LOW / 2, top: TERRACE }, ROOF_AT = { x: 0, z: UPZ, hx: HIGH / 2, hz: HIGH / 2, top: ROOF };
const apart = (p, q) => Math.hypot(Math.max(0, Math.abs(p.x - q.x) - p.hx - q.hx), Math.max(0, Math.abs(p.z - q.z) - p.hz - q.hz));
test('every jump up the tower is within reach of a running jump, with room to spare', () => {
  const half = ROUTE.findIndex(r => r.top > TERRACE), way = [...ROUTE.slice(0, half), TERRACE_AT, ...ROUTE.slice(half), ROOF_AT]; assert.ok(way[0].top < LEAP);
  for (let i = 1; i < way.length; i++) { const p = way[i - 1], q = way[i], up = q.top - p.top; if (p === TERRACE_AT) { assert.ok(up < GRAB - .4, 'the first column can be held from the terrace'); continue; } assert.ok(up < LEAP - .1, `${i} is ${up} up`); assert.ok(apart(p, q) < 4.6 * AIR(up) - .7, `${i} is ${apart(p, q)} away`); }
});
test('no jump leads past the way around, and the tower itself cannot be held', () => {
  const half = ROUTE.findIndex(r => r.top > TERRACE); for (const r of ROUTE.slice(0, half - 1)) assert.ok(TERRACE - r.top > LEAP + .12); for (const r of ROUTE.slice(half, -1)) assert.ok(ROOF - r.top > LEAP + .12);
  assert.ok(ROUTE[2].top > GRAB, 'the third from the ground'); assert.ok(ROUTE[half + 1].top - TERRACE > GRAB, 'the sliding ledge from the terrace'); const own = FOREST_LAND.solids.filter(s => s.sheer); assert.equal(own.length, 2); assert.ok(own.every(s => !s.grab && !s.climb));
});
test('a sliding ledge stays out long enough to land on and leave, and is gone from the wall in between', () => {
  for (const s of SLIDERS) { setSlider(s, 0); assert.ok(s.solid.off); setSlider(s, 1); assert.ok(!s.solid.off); assert.ok(covers(s.solid, s.solid.x, s.solid.z)); } let out = 0, off = 0; for (let t = 0; t < ROUND; t += .01) { const { k } = slideAt(t); assert.ok(k >= 0 && k <= 1); if (k === 1) out += .01; if (k === 0) off += .01; } assert.ok(out > 3 && off > 1 && off < 2, `${out}, ${off}`);
});
