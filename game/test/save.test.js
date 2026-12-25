import test from 'node:test';
import assert from 'node:assert/strict';
import { AUTO, domeLog, health, landed, makeSaves } from '../src/save.js';

const disk = (o = {}) => ({ o, getItem: k => o[k] ?? null, setItem: (k, v) => { o[k] = String(v); }, removeItem: k => { delete o[k]; } });

test('progress from before slots moves into slot 1 with its colour', () => {
  const d = disk({ 'eris.meadow': JSON.stringify({ x: 3, z: 4, log: ['gate'], deployed: 1 }), 'eris.skin': 'ember' }), s = makeSaves(d);
  assert.deepEqual(s.read(1).meadow.log, ['gate']); assert.equal(s.read(1).skin, 'ember'); assert.equal(landed(s.read(1)), true);
  assert.equal(d.o['eris.meadow'], undefined); assert.equal(s.latest(), 1); assert.equal(s.empty(), 2);
  assert.deepEqual(makeSaves(d).all().map(o => !!o.save), [false, true, false, false]);
});
test('an erased old save does not use up a slot', () => { const s = makeSaves(disk({ 'eris.meadow': '{}' })); assert.equal(s.latest(), undefined); assert.equal(s.empty(), 1); });
test('slots are separate, and the latest one is the last written', () => {
  let t = 100; const s = makeSaves(disk(), () => t++); s.create(1); s.create(2); assert.equal(s.latest(), 2);
  s.write(1, { ...s.read(1), played: 9 }); assert.equal(s.latest(), 1); assert.equal(s.read(2).played, 0);
  s.remove(1); assert.equal(s.read(1), null); assert.equal(s.latest(), 2);
});
test('manual saves are copies, and continue picks the newest of all', () => {
  let t = 100; const s = makeSaves(disk(), () => t++), at = played => ({ made: 5, played, skin: 'ocean', meadow: { x: 1, z: 2 } });
  s.write(AUTO, at(10)); assert.equal(s.unsaved(), true); assert.equal(s.copy(AUTO, 2), true); assert.equal(s.unsaved(), false); assert.equal(s.latest(), 2);
  s.write(AUTO, at(500)); assert.equal(s.latest(), AUTO); assert.equal(s.unsaved(), true); assert.equal(s.read(2).played, 10);
  s.copy(2, AUTO); assert.equal(s.read(AUTO).played, 10); assert.equal(s.unsaved(), false); assert.equal(s.copy(3, AUTO), false); assert.equal(s.read(AUTO).played, 10);
});
test('a game that never landed is not worth keeping', () => { const s = makeSaves(disk()); assert.equal(s.unsaved(), false); s.create(AUTO); assert.equal(s.unsaved(), false); });
test('damaged saves and blocked storage do not break the game', () => {
  const s = makeSaves(disk({ 'eris.slot.1': '{oops', 'eris.slot.2': '[]', 'eris.slot.3': '{"meadow":7}' })); assert.equal(s.read(1), null); assert.equal(s.read(2), null); assert.equal(landed(s.read(3)), false);
  const no = () => { throw new Error('blocked'); }, b = makeSaves({ getItem: no, setItem: no, removeItem: no }); b.create(1); assert.equal(b.latest(), 1); assert.equal(health(b.read(1)), 0);
});
test('the next screen is only read once', () => { const s = makeSaves(disk()); s.next({ slot: 2, to: 'planets' }); assert.equal(s.next().slot, 2); assert.equal(s.next(), null); });
test('the planet turns green with the ponds', () => {
  assert.equal(health({ meadow: { water: { healed: true } } }), 1); const half = health({ meadow: { water: { ponds: { east: 1, west: 0, south: 0 } } } }); assert.ok(half > .1 && half < .5);
});
test('each planet keeps its own progress, and an old save still opens on the meadow', () => {
  const s = makeSaves(disk({ 'eris.slot.1': JSON.stringify({ made: 1, last: 2, played: 3, skin: 'silver', meadow: { x: 1, z: 2, log: ['gate'] } }) })), old = s.read(1);
  assert.equal(old.at, 'meadow'); assert.equal(landed(old, 'meadow'), true); assert.equal(landed(old, 'forest'), false); assert.deepEqual(old.forest, {});
  s.write(1, { ...old, at: 'forest', forest: { x: 5, z: 6, light: { lit: { near: 0, west: 1, east: 1 } } } }); s.copy(1, 2); const both = s.read(2);
  assert.equal(both.at, 'forest'); assert.deepEqual(both.meadow.log, ['gate']); assert.equal(landed(both, 'forest'), true); assert.ok(Math.abs(health(both, 'forest') - .25) < 1e-9); assert.equal(health(both), 0);
});

test('an ecodome starts with the base and holds what was scanned on that planet', () => {
  const save = { meadow: { x: 1, z: 2, deployed: 0, log: [] }, forest: { x: 1, z: 2, deployed: 1, log: ['lamp'] } };
  assert.equal(domeLog(save, 'meadow'), null); assert.deepEqual(domeLog(save, 'forest'), ['lamp']);
  assert.deepEqual(domeLog({ meadow: { deployed: 1, log: 'broken' } }, 'meadow'), []); assert.equal(domeLog(null, 'meadow'), null); assert.equal(domeLog(save, undefined), null);
});

test('a new game that never left orbit does not hide an older one', () => {
  let t = 100; const s = makeSaves(disk(), () => t++), down = { made: 1, played: 9, meadow: { x: 1, z: 2 } };
  s.write(1, down); s.create(AUTO); assert.equal(s.latest(), 1); s.write(AUTO, { ...down, made: 2 }); assert.equal(s.latest(), AUTO);
});
