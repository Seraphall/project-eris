import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { byId } from '../src/entries.js';
import { BEAT, CALL, DOORS, LISTEN, SILENT, START, calls, doorKey, gainOf, makeAnswer, postTune, ringing, sing, tuneOf } from '../src/hearing.js';
import { HERDS } from '../src/herds.js';
import { makeKit } from '../src/station/rules.js';
import { POSTS } from '../src/areas/rings.js';

test('every animal that can be befriended has a call, and the silent ones exist', () => {
  for (const id of Object.values(HERDS).flatMap(Object.keys)) assert.ok(calls(byId[id]), id);
  for (const id of SILENT) assert.equal(byId[id]?.kind, 'Animal', id);
  assert.ok(!calls(byId.threadgrass)); assert.ok(LISTEN < CALL); for (const e of Object.values(byId).filter(calls)) assert.ok(gainOf(e.id) > 0);
});
test('every door that listens has a tune of its own, that uses all three rings', () => {
  const src = new URL('../src/', import.meta.url), used = readdirSync(src, { recursive: true }).filter(f => f.endsWith('.js')).flatMap(f => [...readFileSync(new URL(f, src), 'utf8').matchAll(/\.\.\.listen\('([\w-]+)'/g)].map(m => m[1]));
  assert.deepEqual(used.sort(), Object.keys(DOORS).sort());
  for (const { rings, order } of Object.values(DOORS)) { assert.deepEqual(order.slice(0, START).sort(), [0, 1, 2]); assert.ok(order.length > START); order.forEach((r, i) => assert.ok([0, 1, 2].includes(r) && r !== order[i - 1])); assert.ok(rings[0] < rings[1] && rings[1] < rings[2]); }
  const tunes = [...Object.keys(DOORS).map(tuneOf), ...POSTS.map(p => postTune(p.turns))].map(String); assert.equal(new Set(tunes).size, tunes.length); assert.equal(new Set(Object.values(DOORS).map(d => String(d.order.slice(0, START)))).size, 4);
});
test('the rings of a door light up in the order of its notes, and then stop', () => {
  const at = {}, seen = []; assert.equal(ringing(at, .1), null); sing(at, [2, 0, 1], .2); assert.equal(ringing(at, .1), -1);
  for (let i = 0; i < 200; i++) { const r = ringing(at, BEAT / 40); if (r !== null && r >= 0 && r !== seen.at(-1)) seen.push(r); } assert.deepEqual(seen, [2, 0, 1]); assert.equal(ringing(at, .1), null);
});
const until = (c, what) => { const seen = []; for (let k = 0; k < 2000 && !seen.includes(what); k++) { c.update(1 / 60); seen.push(...c.take()); } assert.ok(seen.includes(what), what); return seen; };
test('every door opens once its tune is played back, the start first and then all of it', () => {
  for (const [id, { order }] of Object.entries(DOORS)) {
    const c = makeAnswer(id); assert.equal(c.play(order[0]), false, 'the door goes first');
    until(c, 'turn'); assert.deepEqual(c.notes, order.slice(0, START)); for (const i of c.notes) assert.ok(c.play(i)); assert.ok(!c.done && !c.mine);
    until(c, 'turn'); assert.deepEqual(c.notes, order); for (const i of order) assert.ok(c.play(i)); assert.ok(c.done); assert.equal(c.play(0), false); until(c, 'open');
  }
});
test('a wrong note only makes the door hum that part again, and it can be asked to', () => {
  for (const id of Object.keys(DOORS)) {
    const { order } = DOORS[id], c = makeAnswer(id); until(c, 'turn'); order.slice(0, START).forEach(c.play); until(c, 'turn');
    for (let k = 0; k < 6; k++) { c.play(order[0]); c.play((order[1] + 1) % 3); assert.ok(c.wrong && !c.mine); assert.ok(c.take().includes('wrong')); assert.ok(until(c, 'turn').includes('hum')); assert.equal(c.part, 1); assert.equal(c.got, 0); assert.ok(!c.wrong && c.beat < 1); }
    c.play(order[0]); assert.ok(c.again()); assert.ok(!c.again()); until(c, 'turn'); assert.equal(c.got, 0); order.forEach(c.play); assert.ok(c.done);
  }
});
test('what ERIS has heard is kept, and an older save has heard nothing yet', () => {
  const kit = makeKit({ upgrades: ['emitter'] }); assert.ok(!kit.knows('dewback')); assert.ok(kit.learn('dewback')); assert.ok(!kit.learn('dewback')); kit.learn(doorKey('ear'));
  const again = makeKit(JSON.parse(JSON.stringify(kit.save()))); assert.ok(again.knows('dewback') && again.knows('door:ear') && again.has('emitter')); assert.deepEqual(makeKit({ heard: [3, null, 'hopper'] }).save().heard, ['hopper']); assert.equal(makeKit({ heard: 'x' }).heard.size, 0);
});
