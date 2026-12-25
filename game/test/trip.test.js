// Packing the base into the pod, and what the loading screen says about a planet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { stow, stowDome, TOP } from '../src/pack.js';
import { brief } from '../src/brief.js';
import { PLANETS } from '../src/entries.js';

const FROM = { x: 6, y: 1, z: -3 }, POD = { x: 0, y: 2, z: 0 }, near = (a, b, what) => assert.ok(Math.abs(a - b) < 1e-9, `${what}: ${a} is not ${b}`);

test('a part of the base starts where it stands and ends in the pod', () => {
  const a = stow(0, FROM, POD), b = stow(1, FROM, POD);
  assert.equal(a.open, 1); assert.equal(a.crate, 0); assert.deepEqual([a.x, a.y, a.z], [6, 1, -3]);
  assert.equal(b.open, 0); assert.equal(b.crate, 0); near(b.x, 0, 'x'); near(b.y, 2 + TOP, 'y'); near(b.z, 0, 'z');
});
test('a building is folded before its crate leaves the ground', () => {
  for (let p = 0; p <= 1; p += .01) { const s = stow(p, FROM, POD); if (s.x !== FROM.x) assert.equal(s.open, 0, `still open at ${p}`); }
});
test('the ecodome is full size when it stands and gone once it is stowed', () => {
  assert.equal(stowDome(0, FROM, POD).s, 1); assert.equal(stowDome(1, FROM, POD).s, 0);
  let last = 1; for (let p = 0; p <= 1; p += .01) { const { s } = stowDome(p, FROM, POD); assert.ok(s <= last + 1e-9, `grows at ${p}`); last = s; }
});
test('every planet has a briefing, with or without a save', () => {
  for (const p of PLANETS) for (const way of ['down', 'up']) for (const save of [null, {}, { [p.id]: { deployed: 1, log: [p.entries[0].id, 'nothing'] } }]) {
    const b = brief(save, p.id, way); assert.equal(b.title, p.name); assert.equal(b.facts.length, 3); for (const [a, v] of b.facts) { assert.ok(a && v); assert.doesNotMatch(v, /undefined|NaN/); }
  }
});
test('the briefing counts only real entries and knows a first landing', () => {
  const p = PLANETS[0], known = brief({ [p.id]: { x: 1, z: 2, log: [p.entries[0].id, 'nothing'] } }, p.id, 'down');
  assert.equal(known.over, 'Landing on'); assert.equal(known.facts[1][1], `1 of ${p.entries.length}`);
  const fresh = brief({}, p.id, 'down'); assert.equal(fresh.over, 'First landing on'); assert.equal(fresh.facts[2][1], 'Unknown'); assert.equal(brief({}, p.id, 'up').over, 'Leaving');
});
