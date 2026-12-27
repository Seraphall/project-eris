import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE, CHANNELS, CLIFF, HILL, PIPE, PONDS, VALLEY, TURBINE, VALVES, barYaw, heightAt } from '../src/level.js';
import { FOUND, RIGHT, makeWater } from '../src/water.js';
import { enter } from '../src/land.js';
import { makeBody, stepBody } from '../src/physics.js';

const fresh = () => { const w = makeWater(CHANNELS, { length: PIPE.length, stops: VALVES.map(v => v.at) }); w.load(null); return w; };
const wait = (w, sec) => { const out = []; for (let t = 0; t < sec; t += 1 / 60) out.push(...w.step(1 / 60)); return out; };

test('at the start the turbine runs and every pond is dry', () => { const w = fresh(); wait(w, 60); assert.equal(w.power, 1); assert.deepEqual(w.ponds, { east: 0, west: 0, south: 0 }); });
test('water cannot reach the ponds while it feeds the turbine', () => { const w = fresh(); w.turn('b'); w.spring = true; w.valves = [...RIGHT]; wait(w, 60); assert.deepEqual(w.ponds, { east: 0, west: 0, south: 0 }); });
test('turning the first gate stops the pumps', () => { const w = fresh(); w.turn('a'); wait(w, 20); assert.equal(w.power, 0); });
test('only one setting of the valves brings water to the south pond', () => {
  assert.equal(FOUND.length, VALVES.length); assert.notDeepEqual(FOUND, RIGHT); VALVES.forEach((v, i) => assert.equal(RIGHT[i], v.end ? 0 : 1, 'side pipes lead away'));
  for (let k = 0; k < 16; k++) { const w = fresh(), set = VALVES.map((_, i) => k >> i & 1); w.turn('a'); w.turn('b'); set.forEach((v, i) => { if (v !== w.valves[i]) w.valve(i); }); wait(w, 60); const good = set.join() === RIGHT.join(); assert.equal(w.ponds.south, good ? 1 : 0, set.join()); assert.equal(w.leak, good || !set[0] ? -1 : set[1] ? 1 : set[2] ? 2 : -1); }
});
test('the bar on a valve lies along its own pipe when open, and across it when shut', () => {
  for (const v of VALVES) for (const open of [0, 1]) {
    const yaw = barYaw(v) + open * Math.PI / 2, [px, pz] = v.side ? [v.end.x - v.x, v.end.z - v.z] : [v.from.dx, v.from.dz], along = Math.abs(Math.cos(yaw) * px - Math.sin(yaw) * pz) / Math.hypot(px, pz);
    assert.ok(Math.abs(along - open) < .001, `${v.at}: ${along}`);
  }
});
test('the turbine stands clear of the hills', () => {
  for (let x = -3; x <= 3; x += .25) for (let z = -2.5; z <= 2.5; z += .25) assert.ok(Math.abs(heightAt(TURBINE.x + x, TURBINE.z + z) - TURBINE.y) < .3, `${x}, ${z}`);
});
test('the west pond only fills from its own spring', () => { const w = fresh(); w.turn('a'); w.turn('b'); w.valves = [...RIGHT]; wait(w, 90); assert.equal(w.ponds.west, 0); w.spring = true; wait(w, 30); assert.equal(w.ponds.west, 1); });
test('only the glider gets ERIS to the spring, from the hill across the water', () => {
  enter(VALLEY); const DT = 1 / 60, on = b => b.y > CLIFF.y - .1 && Math.abs(b.x - CLIFF.x) < CLIFF.hx + .3 && Math.abs(b.z - CLIFF.z) < CLIFF.hz + .3;
  const go = (b, to, sec, jump, stop = () => false) => { for (let t = 0; t < sec && !stop(b); t += DT) { const dx = to.x - b.x, dz = to.z - b.z, d = Math.hypot(dx, dz) || 1; stepBody(b, { x: dx / d * Math.min(4.6, d * 8), z: dz / d * Math.min(4.6, d * 8), jump: jump(b), hold: true }, DT); } return b; };
  // Walking up the hill from the side of the pond
  const w = go(makeBody(-31, 6.5), HILL, 12, () => false); assert.ok(w.y > HILL.y - .3, `only got ${w.y} up the hill`);
  const land = { x: CLIFF.x + 1.4, z: CLIFF.z + 1 }, fly = glider => { const b = makeBody(HILL.x - .6, HILL.z - 1.4); b.glider = glider; let n = 0; return go(b, land, 14, q => q.grounded && !n++ || !q.grounded && !q.gliding && q.vy < 1 && q.coyote <= 0, q => on(q) && q.grounded); }; assert.ok(on(fly(true)), 'the glide falls short'); assert.ok(!on(fly(false)));
  for (let i = 0; i < 40; i++) for (const climber of [false, true]) { const a = i / 40 * 6.283, b = makeBody(CLIFF.x + Math.cos(a) * 11, CLIFF.z + Math.sin(a) * 13); if (b.y > 4) continue; b.climber = climber; go(b, CLIFF, 9, q => q.grounded); assert.ok(!on(b), `got up from ${b.x}, ${b.z}`); }
  // A miss ends in the pond or on its bank, and ERIS walks back out
  const p = PONDS[1], b = go(makeBody(p.x, p.z), { x: -31, z: 9 }, 14, () => false); assert.ok(Math.hypot(b.x - p.x, b.z - p.z) > p.r); assert.ok(heightAt(BASE.x, BASE.z) > 0);
});
test('a save from before the spring and the valves keeps its full ponds', () => {
  const w = fresh(); w.load({ gates: { a: 1, b: 1, c: 1 }, ponds: { east: 1, west: 1, south: .3 }, cleared: 1 }); assert.ok(w.spring && w.full.west); assert.deepEqual(w.valves, FOUND); w.load({ gates: { a: 1 }, ponds: { south: 1 } }); assert.deepEqual(w.valves, RIGHT); assert.ok(!w.spring);
  w.load({ gates: { a: 1 }, ponds: { east: 1, west: 1, south: 1 }, healed: true }); wait(w, 60); assert.ok(w.healed && w.spring && Object.values(w.full).every(Boolean));
});
test('ponds keep their water, and filling all three heals the meadow once', () => {
  const w = fresh(); w.turn('a'); wait(w, 40); assert.ok(w.full.east); w.turn('b'); w.spring = true; wait(w, 40); assert.ok(w.full.east && w.full.west); assert.ok(!w.healed);
  w.valves = [...RIGHT]; const e = wait(w, 60); assert.ok(w.healed); assert.equal(e.filter(x => x.healed).length, 1);
});
test('restarting the turbine empties the ponds again', () => { const w = fresh(); w.turn('a'); wait(w, 40); w.turn('a'); wait(w, 30); assert.equal(w.ponds.east, 0); assert.ok(!w.full.east); });
test('a saved game comes back as it was', () => { const w = fresh(); w.turn('a'); wait(w, 40); const v = fresh(); v.load(JSON.parse(JSON.stringify(w.save()))); assert.deepEqual(v.save(), w.save()); assert.equal(v.power, 0); assert.ok(v.arrives('toEast')); });
test('a full pond that has lost a little is still full after loading', () => {
  const gates = { a: 1, b: 1 }, w = fresh(); w.load({ gates, ponds: { east: .9, south: .5 } }); assert.ok(w.full.east, 'an older save'); assert.ok(!w.full.south); const v = fresh(); v.load(JSON.parse(JSON.stringify(w.save()))); assert.deepEqual(v.full, w.full);
  v.load({ gates, ponds: { east: .9 }, full: { east: false } }); assert.ok(!v.full.east, 'was still filling');
});
test('a broken save starts fresh', () => { const w = fresh(); w.load({ gates: 'x', ponds: { east: 'no' } }); assert.equal(w.ponds.east, 0); });
