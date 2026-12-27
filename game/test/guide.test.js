import test from 'node:test';
import assert from 'node:assert/strict';
import { closest, learning, makeFold, nearest, place } from '../src/guide.js';

const ROOM = { x0: 34, x1: 359, y0: 120, y1: 600 }, at = (x, y, z) => place({ x, y, z }, 700, 393, 852, ROOM);
const inside = p => p.x >= ROOM.x0 && p.x <= ROOM.x1 && p.y >= ROOM.y0 && p.y <= ROOM.y1;

test('the marker floats over an objective in view', () => { const p = at(0, 0, -5); assert.equal(p.edge, false); assert.equal(p.x, 393 / 2); assert.equal(p.y, 852 / 2 - 62); });

test('the marker never leaves the free part of the screen', () => {
  for (let a = 0; a < 360; a += 7) for (const far of [.2, 2, 40]) for (const y of [-3, 0, 6]) { const p = at(Math.sin(a) * far, y, Math.cos(a) * far); assert.ok(inside(p), `${a} ${far} ${y}`); assert.ok(Number.isFinite(p.turn)); }
});

test('the marker points toward an objective out of view', () => {
  const left = at(-9, 0, -5), right = at(9, 0, -5), behind = at(0, 0, 5); assert.ok(left.edge && left.x === ROOM.x0 && left.turn > 0); assert.ok(right.edge && right.x === ROOM.x1 && right.turn < 0);
  assert.ok(behind.edge && behind.y === ROOM.y1 && Math.abs(behind.turn) < .01); assert.equal(at(4, 0, 5).x, ROOM.x1);
});

test('the marker keeps to one of several machines', () => {
  const a = { id: 'pump', x: 0, z: 0 }, b = { id: 'pump', x: 20, z: 0 }, all = [a, b, { id: 'gate', x: 9, z: 0 }];
  assert.equal(closest(all, 'pump', { x: 9, z: 0 }), a); assert.equal(closest(all, 'pump', { x: 11, z: 0 }, a), a); assert.equal(closest(all, 'pump', { x: 15, z: 0 }, a), b); assert.equal(closest(all, 'lamp', a), null);
});

test('the guide is for the first planet only', () => {
  const ids = ['meadow', 'forest']; assert.ok(learning({}, 'ship', ids)); assert.ok(learning({ meadow: { deployed: 1 } }, 'meadow', ids)); assert.ok(!learning({ meadow: { deployed: 1 } }, 'forest', ids)); assert.ok(!learning({ meadow: { deployed: 1 } }, 'ship', ids));
});

test('ERIS points at the closest of what is left', () => {
  const a = { x: 3, z: 0 }, b = { x: -9, z: 2 }, c = { x: 0, z: -4 }; assert.equal(nearest([b, c, a], { x: 0, z: 0 }), a); assert.equal(nearest([b, c], { x: 0, z: 0 }), c); assert.equal(nearest([], a), null);
});

test('the goal box folds once nothing in it changes, and opens again for news or a tap', () => {
  const f = makeFold(8); assert.equal(f.step('a', 0), false); assert.equal(f.step('a', 7.9), false); assert.equal(f.step('a', 8), true);
  assert.equal(f.step('b', 20), false); assert.equal(f.step('b', 28), true); assert.equal(f.step('b', 50, true), false); assert.equal(f.step('b', 57), false); assert.equal(f.step('b', 58), true);
});
test('the player can fold and unfold the goal box', () => {
  const f = makeFold(8); f.step('a', 0, false, 'g'); f.step('a', 9, false, 'g'); f.turn(); assert.equal(f.step('a', 10, false, 'g'), false); assert.equal(f.step('a', 99, false, 'g'), false, 'it stays open');
  f.turn(); assert.equal(f.step('a', 100, false, 'g'), true); assert.equal(f.step('b', 101, true, 'g'), true, 'a seed more does not open it'); assert.equal(f.step('b', 102, false, 'h'), false, 'a new goal does'); assert.equal(f.step('b', 120, false, 'h'), true);
});
