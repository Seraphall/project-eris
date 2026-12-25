// Folding and unfolding the base, and what the loading screen says about a planet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { domeSize, partSize, unfold } from '../src/pack.js';
import { brief } from '../src/brief.js';
import { PLANETS } from '../src/entries.js';

test('the base is folded at the start and stands at the end', () => {
  assert.deepEqual(unfold(0), { pod: 0, station: 0 }); assert.deepEqual(unfold(1), { pod: 1, station: 1 });
  assert.deepEqual(domeSize(0), { wide: 0, tall: 0 }); assert.deepEqual(domeSize(1), { wide: 1, tall: 1 }); for (let i = 0; i < 3; i++) { assert.equal(partSize(i, 0), 0); assert.equal(partSize(i, 1), 1); }
});
test('nothing shrinks while the base unfolds, so nothing grows while it packs up', () => {
  const sizes = p => { const k = unfold(p), d = domeSize(k.pod); return [k.pod, k.station, d.wide, d.tall, ...[0, 1, 2].map(i => partSize(i, k.station))]; };
  let last = sizes(0); for (let p = .01; p <= 1; p += .01) { const now = sizes(p); now.forEach((v, i) => assert.ok(v >= last[i], `part ${i} shrinks at ${p}`)); last = now; }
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
