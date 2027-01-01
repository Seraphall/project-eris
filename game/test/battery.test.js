// The battery: what takes from it, what fills it up, and how cold and hot work on Hoarfell.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BITES, CELL, CELLS, FIRST, HARD, addCell, canAdd, fallHarm, makeBattery, makeSoak, makeTemper, soak } from '../src/battery.js';
import { ITEMS, HELPERS, UPGRADES, makeKit } from '../src/station/rules.js';
import { COAST_LAND, SEA } from '../src/coast/level.js';
import { enter } from '../src/land.js';
import { SKY_LAND, pull } from '../src/sky/level.js';
import { JUMP, makeBody, stepBody } from '../src/physics.js';

test('it starts full, never goes below empty or over full, and remembers', () => {
  const b = makeBattery(); assert.equal(b.left, FIRST * CELL); assert.ok(b.full); b.drain(-5); assert.ok(b.full); b.drain(30); assert.equal(b.stage, 1);
  const again = makeBattery(JSON.parse(JSON.stringify(b.save()))); assert.equal(again.left, 70); again.drain(999); assert.equal(again.left, 0); assert.ok(again.empty); again.fill(); assert.ok(again.full); again.fill(50); assert.equal(again.left, again.most);
  for (const bad of [null, {}, { cells: 99, left: 1e9 }, { cells: -1, left: NaN }, { cells: 'x', left: 'y' }]) { const q = makeBattery(bad); assert.ok(q.left > 0 && q.left <= q.most && q.cells <= CELLS.length); }
});
// Drops a body onto flat ground and returns how fast it lands
const land = (drop, o = {}, each) => { enter({ heightAt: () => 0, solids: [], edge: 60, ...o }); const b = Object.assign(makeBody(0, 0), { y: drop, grounded: false }); for (let i = 0; i < 3000 && !b.grounded; i++) { each?.(b); stepBody(b, { x: 0, z: 0 }, 1 / 60); } assert.ok(b.grounded); return b.landed; };
test('only a hard landing hurts, a faster one more, and no single fall takes a full battery', () => {
  assert.equal(fallHarm(HARD), 0); assert.ok(fallHarm(HARD + .1) >= 10); assert.equal(fallHarm(JUMP), 0);
  assert.equal(fallHarm(land(2.6)), 0); assert.ok(fallHarm(land(3)) >= 10); assert.ok(fallHarm(land(8)) > fallHarm(land(4)) * 2); assert.ok(fallHarm(land(200)) < FIRST * CELL);
});
test('low gravity and an open glider make for soft landings from the same height', () => {
  assert.ok(fallHarm(land(6)) > 20); assert.equal(fallHarm(land(6, { pull: () => .4 })), 0); assert.ok(land(9, { pull: () => .4 }) > land(6, { pull: () => .4 })); assert.equal(fallHarm(land(20, {}, b => { b.glider = b.gliding = true; })), 0);
  // The highest jump in the lightest place on Driftholm
  let at = null; for (let x = -60; x <= 60; x++) for (let z = -60; z <= 60; z++) if (SKY_LAND.heightAt(x, z) > -5 && (!at || pull(x, z) < pull(at.x, at.z))) at = { x, z }; enter({ heightAt: () => 0, solids: [], edge: 90, pull });
  const b = makeBody(at.x, at.z); let top = 0, hit = 0; stepBody(b, { x: 0, z: 0, jump: true, hold: true }, 1 / 60); for (let i = 0; i < 900 && !b.grounded; i++) { stepBody(b, { x: 0, z: 0, hold: true }, 1 / 60); top = Math.max(top, b.y); hit = Math.max(hit, b.landed); } assert.ok(top > 2.8, `${top} m`); assert.ok(b.grounded && !fallHarm(hit));
});
test('water costs nothing up to the knees, more with every joint, and most once ERIS is all the way under', () => {
  assert.equal(soak(-9), 0); assert.equal(soak(.3), 0); const steps = [.4, .65, .78, .9, 1, 1.1, 1.7].map(soak); assert.ok(steps[0] > 0); for (let i = 1; i < steps.length; i++) assert.ok(steps[i] > steps[i - 1]); assert.ok(steps.at(-1) > steps.at(-2) * 2); assert.equal(soak(1.7), soak(20));
  assert.ok(FIRST * CELL / soak(.9) > 45, 'the streets of Fathomstead can be waded'); assert.ok(FIRST * CELL / soak(2) < 5);
});
test('jumping in the water costs as much as standing in it, and dry ground ends it', () => {
  enter({ heightAt: () => 0, solids: [], edge: 60, sea: () => .9 }); const b = Object.assign(makeBody(0, 0), { dares: true }), s = makeSoak(); let cost = 0, out = 0; s.step(.9, false);
  for (let i = 0; i < 600; i++) { stepBody(b, { x: 0, z: 0, jump: b.grounded, hold: true }, 1 / 60); if (b.y > .9) out++; cost += s.step(.9 - b.y, !b.grounded && !b.swimming) / 60; } assert.ok(out > 60, 'it does leave the water'); assert.ok(Math.abs(cost - soak(.9) * 10) < .1, `${cost}`);
  assert.equal(s.step(-1, false), 0); assert.equal(s.step(-1, true), 0); s.step(4, false); assert.ok(s.step(1.1, false) < soak(4), 'coming up from a dive counts at once');
});
test('a draft freezes ERIS, a carried ember holds that off, and too long with one is too hot', () => {
  const run = (sec, o, w = makeTemper()) => { let n = 0; for (let t = 0; t < sec; t += 1 / 60) n += w.step(1 / 60, o); return [n, w]; };
  assert.equal(run(2, { wind: 1 })[0], 0); assert.ok(run(6, { wind: 1 })[0] > BITES * 2);
  const [, warm] = run(7, { ember: 1 }); assert.ok(warm.at > .7 && !warm.hot); assert.equal(run(4, { wind: 1 }, warm)[0], 0, 'built-up heat lasts in a draft');
  assert.ok(run(12, { ember: 1 })[0] > BITES * 2); const [, cools] = run(9, { ember: 1 }); run(8, {}, cools); assert.equal(cools.at, 0);
  assert.equal(run(60, { wind: 1, core: true })[0], 0); assert.equal(run(60, { ember: 1, fire: true, core: true })[0], 0);
});
test('more bars take only what no tool still needs, and nothing that runs out but the last dawn iris', () => {
  const endless = new Set(Object.values(HELPERS).map(h => h.gives)); for (const c of CELLS) for (const k in c) assert.ok(ITEMS[k] && (endless.has(k) || !['tongue', 'coil', 'gasket', 'lens'].includes(k)), k);
  const kit = makeKit(); kit.gain('spring', 3); kit.gain('resin', 4); kit.gain('fibre', 6); assert.ok(!canAdd(kit)); assert.ok(!addCell(kit)); assert.equal(kit.bag.spring, 3);
  const done = makeKit({ upgrades: Object.keys(UPGRADES) }); for (const k in ITEMS) done.gain(k, 9); while (canAdd(done)) assert.ok(addCell(done)); assert.equal(done.battery.cells, CELLS.length); assert.equal(done.battery.bars, FIRST + CELLS.length); assert.equal(makeKit(done.save()).battery.cells, CELLS.length);
});
test('without the dive seal ERIS can go under and come back up, but not for long', () => {
  enter(COAST_LAND); let from = null; for (let a = 0; a < 6.28 && !from; a += .05) for (let r = 20; r < 60 && !from; r++) { const x = Math.cos(a) * r, z = Math.sin(a) * r; if (COAST_LAND.heightAt(x, z) < SEA - 3) from = { x, z }; }
  const b = makeBody(from.x, from.z), battery = makeBattery(); Object.assign(b, { dares: true, y: SEA, grounded: false }); let t = 0; for (; !battery.empty && t < 60; t += 1 / 60) { stepBody(b, { x: 0, z: 0 }, 1 / 60); battery.drain(soak(SEA - b.y) / 60); }
  assert.ok(b.y < SEA - 2, 'it sinks'); assert.ok(t > 3 && t < 8, `${t} seconds`);
  for (let i = 0; i < 400; i++) stepBody(b, { x: 0, z: 0, hold: true }, 1 / 60); assert.ok(b.y > SEA - 1.3, 'and comes up');
});
