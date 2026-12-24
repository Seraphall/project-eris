import test from 'node:test';
import assert from 'node:assert/strict';
import { CHANNELS } from '../src/level.js';
import { makeWater } from '../src/water.js';

const fresh = () => { const w = makeWater(CHANNELS); w.load(null); return w; };
const wait = (w, sec) => { const out = []; for (let t = 0; t < sec; t += 1 / 60) out.push(...w.step(1 / 60)); return out; };

test('at the start the turbine runs and every pond is dry', () => { const w = fresh(); wait(w, 60); assert.equal(w.power, 1); assert.deepEqual(w.ponds, { east: 0, west: 0, south: 0 }); });
test('water cannot reach the ponds while it feeds the turbine', () => { const w = fresh(); w.turn('b'); w.turn('c'); w.cleared = true; wait(w, 60); assert.deepEqual(w.ponds, { east: 0, west: 0, south: 0 }); });
test('turning the first gate stops the pumps', () => { const w = fresh(); w.turn('a'); wait(w, 20); assert.equal(w.power, 0); });
test('the slab holds the water back until it is moved', () => {
  const w = fresh(); w.turn('a'); w.turn('b'); w.turn('c'); wait(w, 60); assert.equal(w.ponds.south, 0); assert.ok(w.run.toSouth.head > .5 && w.run.toSouth.head < 1);
  w.cleared = true; wait(w, 30); assert.equal(w.ponds.south, 1);
});
test('ponds keep their water, and filling all three heals the meadow once', () => {
  const w = fresh(); w.cleared = true; w.turn('a'); wait(w, 40); assert.ok(w.full.east); w.turn('b'); wait(w, 40); assert.ok(w.full.east && w.full.west); assert.ok(!w.healed);
  w.turn('c'); const e = wait(w, 60); assert.ok(w.healed); assert.equal(e.filter(x => x.healed).length, 1);
});
test('restarting the turbine empties the ponds again', () => { const w = fresh(); w.turn('a'); wait(w, 40); w.turn('a'); wait(w, 30); assert.equal(w.ponds.east, 0); assert.ok(!w.full.east); });
test('a saved game comes back as it was', () => { const w = fresh(); w.turn('a'); wait(w, 40); const v = fresh(); v.load(JSON.parse(JSON.stringify(w.save()))); assert.deepEqual(v.save(), w.save()); assert.equal(v.power, 0); assert.ok(v.arrives('toEast')); });
test('a broken save starts fresh', () => { const w = fresh(); w.load({ gates: 'x', ponds: { east: 'no' } }); assert.equal(w.ponds.east, 0); });
