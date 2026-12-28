import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { byId } from '../src/entries.js';
import { BEAT, CALL, DOORS, LISTEN, SILENT, calls, doorKey, gainOf, postTune, ringing, sing, tuneOf } from '../src/hearing.js';
import { HERDS } from '../src/herds.js';
import { makeKit } from '../src/station/rules.js';
import { POSTS } from '../src/areas/rings.js';

test('every animal that can be befriended has a call, and the silent ones exist', () => {
  for (const id of Object.values(HERDS).flatMap(Object.keys)) assert.ok(calls(byId[id]), id);
  for (const id of SILENT) assert.equal(byId[id]?.kind, 'Animal', id);
  assert.ok(!calls(byId.threadgrass)); assert.ok(LISTEN < CALL); for (const e of Object.values(byId).filter(calls)) assert.ok(gainOf(e.id) > 0);
});
test('every door that listens has a tune of its own, with one note for each ring', () => {
  const src = new URL('../src/', import.meta.url), used = readdirSync(src, { recursive: true }).filter(f => f.endsWith('.js')).flatMap(f => [...readFileSync(new URL(f, src), 'utf8').matchAll(/\.\.\.listen\('([\w-]+)'/g)].map(m => m[1]));
  assert.deepEqual(used.sort(), Object.keys(DOORS).sort());
  for (const { rings, order } of Object.values(DOORS)) { assert.deepEqual([...order].sort(), [0, 1, 2]); assert.ok(rings[0] < rings[1] && rings[1] < rings[2]); }
  const tunes = [...Object.keys(DOORS).map(tuneOf), ...POSTS.map(p => postTune(p.turns))].map(String); assert.equal(new Set(tunes).size, tunes.length); assert.equal(new Set(Object.values(DOORS).map(d => String(d.order))).size, 4);
});
test('the rings of a door light up in the order of its notes, and then stop', () => {
  const at = {}, seen = []; assert.equal(ringing(at, .1), null); sing(at, [2, 0, 1], .2); assert.equal(ringing(at, .1), -1);
  for (let i = 0; i < 200; i++) { const r = ringing(at, BEAT / 40); if (r !== null && r >= 0 && r !== seen.at(-1)) seen.push(r); } assert.deepEqual(seen, [2, 0, 1]); assert.equal(ringing(at, .1), null);
});
test('what ERIS has heard is kept, and an older save has heard nothing yet', () => {
  const kit = makeKit({ upgrades: ['emitter'] }); assert.ok(!kit.knows('dewback')); assert.ok(kit.learn('dewback')); assert.ok(!kit.learn('dewback')); kit.learn(doorKey('ear'));
  const again = makeKit(JSON.parse(JSON.stringify(kit.save()))); assert.ok(again.knows('dewback') && again.knows('door:ear') && again.has('emitter')); assert.deepEqual(makeKit({ heard: [3, null, 'hopper'] }).save().heard, ['hopper']); assert.equal(makeKit({ heard: 'x' }).heard.size, 0);
});
