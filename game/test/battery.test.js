// The battery: what takes from it, what fills it up, and how cold and hot work on Hoarfell.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BITES, CELL, CELLS, FIRST, HARD, addCell, canAdd, fallHarm, makeBattery, makeTemper, soak } from '../src/battery.js';
import { ITEMS, HELPERS, UPGRADES, makeKit } from '../src/station/rules.js';
import { COAST_LAND, SEA } from '../src/coast/level.js';
import { enter } from '../src/land.js';
import { makeBody, stepBody } from '../src/physics.js';

test('it starts full, never goes below empty or over full, and remembers', () => {
  const b = makeBattery(); assert.equal(b.left, FIRST * CELL); assert.ok(b.full); b.drain(-5); assert.ok(b.full); b.drain(30); assert.equal(b.stage, 1);
  const again = makeBattery(JSON.parse(JSON.stringify(b.save()))); assert.equal(again.left, 70); again.drain(999); assert.equal(again.left, 0); assert.ok(again.empty); again.fill(); assert.ok(again.full); again.fill(50); assert.equal(again.left, again.most);
  for (const bad of [null, {}, { cells: 99, left: 1e9 }, { cells: -1, left: NaN }, { cells: 'x', left: 'y' }]) { const q = makeBattery(bad); assert.ok(q.left > 0 && q.left <= q.most && q.cells <= CELLS.length); }
});
test('only a hard landing hurts, a higher one more, and no single fall takes a full battery', () => {
  assert.equal(fallHarm(HARD), 0); assert.ok(fallHarm(3) >= 10); assert.ok(fallHarm(8) > fallHarm(4) * 2); assert.ok(fallHarm(200) < FIRST * CELL); assert.ok(soak(5) > soak(0));
});
test('a draft freezes ERIS, a carried ember holds that off, and too long with one is too hot', () => {
  const run = (sec, o, w = makeTemper()) => { let n = 0; for (let t = 0; t < sec; t += 1 / 60) n += w.step(1 / 60, o); return [n, w]; };
  assert.equal(run(2, { wind: 1 })[0], 0); assert.ok(run(6, { wind: 1 })[0] > BITES * 2);
  const [, warm] = run(7, { ember: 1 }); assert.ok(warm.at > .7 && !warm.hot); assert.equal(run(4, { wind: 1 }, warm)[0], 0, 'built-up heat lasts in a draft');
  assert.ok(run(12, { ember: 1 })[0] > BITES * 2); const [, cools] = run(9, { ember: 1 }); run(8, {}, cools); assert.equal(cools.at, 0);
  assert.equal(run(60, { wind: 1, core: true })[0], 0); assert.equal(run(60, { ember: 1, fire: true, core: true })[0], 0);
});
test('more bars take only what no tool still needs, from things that never run out', () => {
  const endless = new Set(Object.values(HELPERS).map(h => h.gives)); for (const c of CELLS) for (const k in c) assert.ok(ITEMS[k] && (endless.has(k) || !['tongue', 'coil', 'gasket', 'lens'].includes(k)), k);
  const kit = makeKit(); kit.gain('spring', 3); kit.gain('resin', 4); kit.gain('fibre', 6); assert.ok(!canAdd(kit)); assert.ok(!addCell(kit)); assert.equal(kit.bag.spring, 3);
  const done = makeKit({ upgrades: Object.keys(UPGRADES) }); for (const k in ITEMS) done.gain(k, 9); while (canAdd(done)) assert.ok(addCell(done)); assert.equal(done.battery.cells, CELLS.length); assert.equal(done.battery.bars, FIRST + CELLS.length); assert.equal(makeKit(done.save()).battery.cells, CELLS.length);
});
test('without the dive seal ERIS can go under and come back up, but not for long', () => {
  enter(COAST_LAND); let from = null; for (let a = 0; a < 6.28 && !from; a += .05) for (let r = 20; r < 60 && !from; r++) { const x = Math.cos(a) * r, z = Math.sin(a) * r; if (COAST_LAND.heightAt(x, z) < SEA - 3) from = { x, z }; }
  const b = makeBody(from.x, from.z), battery = makeBattery(); Object.assign(b, { dares: true, y: SEA, grounded: false }); let t = 0; for (; !battery.empty && t < 60; t += 1 / 60) { stepBody(b, { x: 0, z: 0 }, 1 / 60); if (b.swimming) battery.drain(soak(SEA - b.y - 1.02) / 60); }
  assert.ok(b.y < SEA - 2, 'it sinks'); assert.ok(t > 4 && t < 12, `${t} seconds`);
  for (let i = 0; i < 400; i++) stepBody(b, { x: 0, z: 0, hold: true }, 1 / 60); assert.ok(b.y > SEA - 1.3, 'and comes up');
});
