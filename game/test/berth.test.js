// The whole animal stays out of trees and rocks, not only its middle.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { facing, fits, giveWay, roomOf } from '../src/berth.js';
import { modelOf } from '../src/life.js';

const flat = () => 0, tree = { type: 'cyl', kind: 'tree', x: 0, z: 0, r: .3, y0: -1, y1: 5 }, wall = { type: 'box', kind: 'block', x: 0, z: 0, yaw: .4, hx: 2, hz: .3, y0: -1, y1: 3 };
const animal = (id, o) => { const { g, pose } = modelOf(id), root = new T.Group(); root.add(g); return { id, g, pose, x: 0, y: 0, z: 0, yaw: 0, v: 0, size: 1, seed: .2, walked: 0, on: true, tx: 0, tz: 0, ...o }; };
const run = (a, sec, solids, each) => { for (let t = 0; t < sec; t += 1 / 30) { each?.(t); giveWay(a, 1 / 30, solids, flat); } a.g.removeFromParent(); return a; };
const clear = (a, solids) => fits(a, a.x, a.z, a.yaw, solids, 0);

test('a dewback takes room from its tail to its nose, also with its head down', () => {
  const room = roomOf(animal('dewback')), front = Math.max(...room.map(c => c.z + c.r)), back = Math.min(...room.map(c => c.z - c.r)); assert.ok(front > 1.1 && front < 2, `${front}`); assert.ok(back < -.8 && back > -1.6, `${back}`); assert.ok(room.every(c => c.lo <= c.hi && c.r > 0));
});
test('a head or a tail in a tree or a wall comes out again, whichever way the animal stands', () => {
  for (const s of [tree, wall]) for (let yaw = 0; yaw < 6.2; yaw += .7) { const a = animal('dewback', { yaw, x: -Math.sin(yaw) * .9, z: -Math.cos(yaw) * .9 }); assert.ok(!clear(a, [s])); run(a, 3, [s]); assert.ok(clear(a, [s]), `${s.kind} ${yaw}`); assert.ok(Math.hypot(a.x, a.z) < 3.5); }
});
test('one that walks at a tree goes round it, and never through', () => {
  const a = animal('dewback', { z: -4, v: .75 }); let left = 0;
  run(a, 14, [tree], () => { const d = Math.atan2(-a.x, 6 - a.z) - a.yaw; a.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * .08; a.x += Math.sin(a.yaw) * a.v / 30; a.z += Math.cos(a.yaw) * a.v / 30; if (!clear(a, [tree])) left++; });
  assert.ok(a.z > 1.5, `got to ${a.z}`); assert.ok(left < 12, `${left} frames inside`);
});
test('nothing moves an animal that is with ERIS, asleep, or on a path of its own', () => {
  for (const o of [{ near: true }, { treat: 'pet' }, { sleep: 1 }, { led: true }, { hurt: true }]) { const a = run(animal('dewback', { z: -.9, ...o }), 1, [tree]); assert.deepEqual([a.x, a.z], [0, -.9], JSON.stringify(o)); }
});
test('one that ERIS calls squeezes past in the end, and one that is put somewhere else is not thrown further', () => {
  const a = animal('dewback', { z: -.9, call: {} }); run(a, 2, [tree], () => { a.x = 0; a.z = -.9; }); assert.deepEqual([a.x, a.z], [0, -.9]);
  const b = animal('petalwing', { x: 30 }); run(b, .5, [tree], t => { if (t < .1) b.x += .05; else if (t < .14) { b.x = .1; b.z = 0; } }); assert.ok(Math.hypot(b.x, b.z) < 2, `${b.x} ${b.z}`);
});
test('ERIS turns to where the animal has room, and not at all when it has', () => {
  const a = animal('dewback'), put = w => ({ x: Math.sin(w) * 1.7, z: Math.cos(w) * 1.7 }), behind = { ...tree, z: 2.4 }; assert.equal(facing(a, 0, put, [], flat), 0);
  const w = facing(a, 0, put, [behind], flat), p = put(w); assert.notEqual(w, 0); assert.ok(fits(a, p.x, p.z, w + Math.PI, [behind], 0));
});
