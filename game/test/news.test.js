import test from 'node:test';
import assert from 'node:assert/strict';
import { makeNews } from '../src/news.js';
import { AUTO, makeSaves } from '../src/save.js';

const disk = (o = {}) => ({ getItem: k => o[k] ?? null, setItem: (k, v) => { o[k] = String(v); }, removeItem: k => { delete o[k]; } }), ids = a => a.map(r => r.id);
const down = { made: 1, last: 2, played: 3, ship: { log: ['cradle'], read: 1 }, meadow: { x: 1, z: 2, deployed: 1, log: ['gate', 'tablet'] } };

test('an older save has nothing new, and what comes after is new', () => {
  const old = makeSaves(disk({ 'eris.slot.1': JSON.stringify(down) })).read(1), n = makeNews(old); assert.deepEqual(n.records(old), []); assert.equal(n.has('meadow', 'gate'), false);
  const later = { ...old, meadow: { ...old.meadow, water: { healed: true } } }; assert.deepEqual(ids(n.records(later)), ['water']);
  assert.deepEqual(ids(makeNews({ ...later, news: n.save() }).records(later)), ['water'], 'the new record was forgotten between planet and ship');
});
test('a tag stays until its entry is opened, through saving, copying and loading', () => {
  const s = makeSaves(disk()); s.create(AUTO); const a = s.read(AUTO), n = makeNews(a); assert.deepEqual(ids(n.records(a)), ['orbit']);
  n.add('meadow', 'gate'); n.add('meadow', 'pump'); n.add('ship', 'cradle'); assert.equal(n.open('meadow', 'pump'), true); assert.equal(n.open('meadow', 'pump'), false); assert.equal(n.read('orbit'), true); assert.equal(n.read('orbit'), false);
  s.write(AUTO, { ...a, news: n.save() }); s.copy(AUTO, 1); const b = s.read(1), m = makeNews(b); assert.equal(m.has('meadow', 'gate'), true); assert.equal(m.has('meadow', 'pump'), false); assert.equal(m.has('ship', 'cradle'), true); assert.deepEqual(m.records(b), []);
  m.forget('meadow'); assert.equal(m.has('meadow', 'gate'), false); assert.deepEqual(m.save().entries, { ship: ['cradle'] });
});
test('clearing reads everything there is, and nothing that comes later', () => {
  const s = makeSaves(disk()); s.create(AUTO); const a = { ...s.read(AUTO), ...down }, n = makeNews({ ...a, news: { entries: {}, read: [] } }); n.add('meadow', 'gate'); n.add('ship', 'cradle'); assert.ok(n.records(a).length);
  n.clear(a); assert.deepEqual(n.records(a), []); assert.deepEqual(n.save().entries, {}); n.add('meadow', 'pump'); assert.equal(n.has('meadow', 'pump'), true);
  assert.deepEqual(ids(n.records({ ...a, meadow: { ...a.meadow, water: { healed: true } } })), ['water']);
});
test('damaged news does not break the game', () => { for (const news of [7, [], { entries: 4, read: {} }, { entries: { meadow: 'x' }, read: [1, null] }]) { const n = makeNews({ ...down, news }); n.add('meadow', 'gate'); assert.equal(n.has('meadow', 'gate'), true); n.records(down); n.save(); } });
