import test from 'node:test';
import assert from 'node:assert/strict';
import { notes, stir } from '../src/lively.js';

const animal = o => ({ x: 0, y: 0, z: 0, yaw: 0, v: 0, size: 1, seed: 1, ...o }), far = { x: 50, z: 50 };
const run = (a, sec, { body = far, ground = () => 0, dt = 1 / 30, each } = {}) => { const q = notes(a); for (let t = 0; t < sec; t += dt) { a.y = a.high ?? ground(a.x, a.z); stir(a, q, dt, t, body, ground); each?.(q, t); } return q; };

test('an animal stands along the slope, whichever way it faces', () => {
  const hill = (x, z) => z * .3;
  assert.ok(run(animal(), 2, { ground: hill }).pitch < -.15, 'nose up when it faces uphill');
  assert.ok(run(animal({ yaw: Math.PI }), 2, { ground: hill }).pitch > .15, 'nose down when it faces downhill');
  const q = run(animal({ yaw: Math.PI / 2 }), 2, { ground: hill }); assert.ok(Math.abs(q.pitch) < .02 && q.roll < -.15, 'leans when it stands across it');
});
test('a flying animal ignores the ground, and a ledge does not tip one over', () => {
  assert.ok(Math.abs(run(animal({ high: 4 }), 2, { ground: (x, z) => z * .3 }).pitch) < .02);
  assert.ok(Math.abs(run(animal(), 2, { ground: (x, z) => z > .2 ? 3 : 0 }).pitch) < .02);
});
test('it watches ERIS when near, but not when asleep, eating or called', () => {
  const body = { x: 3, z: 3 }; const q = run(animal(), 2, { body }); assert.ok(q.see > .9 && Math.abs(q.look - Math.PI / 4) < .05);
  for (const o of [{ sleep: 1 }, { down: true }, { call: {} }, { treat: 'eat' }]) assert.ok(run(animal(o), 2, { body }).see < .05, JSON.stringify(o));
  assert.ok(run(animal(), 2, { body: { x: 0, z: -3 } }).see < .05, 'not when ERIS is behind it');
});
test('a fright makes it jump once, and it settles again', () => {
  const a = animal(); let top = 0, jumps = 0, was = 0; const q = notes(a);
  for (let i = 0; i < 90; i++) { a.scare = i > 10 ? 1 : 0; stir(a, q, 1 / 30, i / 30, far, () => 0); top = Math.max(top, q.hop); if (q.hop && !was) jumps++; was = q.hop; }
  assert.ok(top > .05 && top < .2); assert.equal(jumps, 1); assert.ok(q.hop === 0 && Math.abs(q.squash) < .02);
});
test('nothing runs away with slow or uneven frames', () => {
  const a = animal({ v: 2 }); run(a, 40, { dt: .05, body: { x: 2, z: 2 }, each: (q, t) => { a.yaw = Math.sin(t) * 9; a.v = t % 3; a.scare = t % 4 < 1 ? 1 : 0; for (const k of ['pitch', 'roll', 'squash', 'look', 'wag']) assert.ok(Math.abs(q[k]) < 1.2, k + ' ' + q[k]); } });
});
