// What 100% asks for on a planet, and on all six
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { allComplete, complete, percent, progressOf, shipOf } from '../src/complete.js';
import { FIXTURES } from '../src/ship/fixtures.js';
import { PLANETS, SHIP, byId } from '../src/entries.js';
import { HERDS } from '../src/herds.js';
import { SKILL } from '../src/bay/rules.js';

const HEALED = { meadow: { water: { healed: true } }, forest: { light: { healed: true } }, coast: { calls: { healed: true } }, ice: { heat: { sun: 'set' } }, sky: { ballast: { healed: true } }, city: { tide: { healed: true } } };
const keys = id => Object.entries(HERDS[id]).flatMap(([k, n]) => Array.from({ length: n }, (_, i) => k + i));
const full = () => ({ ...Object.fromEntries(PLANETS.map(p => [p.id, { ...HEALED[p.id], log: p.entries.map(e => e.id), friends: keys(p.id), mend: { done: true }, bay: { spot: 'free', stage: 'free' } }])), ship: { log: SHIP.map(e => e.id), fixed: Object.keys(FIXTURES) } });

test('a planet is complete when it is healed, scanned, mended and befriended', () => {
  for (const { id } of PLANETS) {
    assert.ok(complete(full(), id), id); assert.equal(progressOf(full(), id).share, 1);
    for (const part of ['log', 'friends']) { const s = full(); s[id][part].pop(); assert.ok(!complete(s, id), `${id} without one of its ${part}`); assert.ok(progressOf(s, id).share < 1); }
    const s = full(); s[id] = { log: s[id].log, friends: s[id].friends, mend: s[id].mend, bay: s[id].bay }; assert.ok(!complete(s, id), `${id} not healed`); for (const k of ['spot', 'stage']) { const h = full(); h[id].bay[k] = 'healing'; assert.ok(!complete(h, id), `${id} with one of the first two still hurt`); } const m = full(); delete m[id].mend; assert.ok(!complete(m, id), `${id} with its machine still broken`); assert.ok(progressOf(m, id).healed && progressOf(m, id).share < 1);
  }
});
test('the ship is complete when everything aboard is scanned and every fixture is mended', () => {
  assert.ok(shipOf(full()).done); assert.equal(percent(shipOf(full()).share), '100%');
  for (const part of ['log', 'fixed']) for (let i = full().ship[part].length; i--;) { const s = full(); s.ship[part].splice(i, 1); assert.ok(!shipOf(s).done); assert.ok(shipOf(s).share < 1); assert.ok(!allComplete(s)); for (const { id } of PLANETS) assert.ok(complete(s, id), 'the ship changes nothing on a planet'); }
  for (const f of Object.values(FIXTURES)) assert.ok(SHIP.some(e => e.id === f.entry && e.name === f.name), f.name); assert.ok(SHIP.some(e => e.id === 'planter'));
  for (const s of [null, {}, { ship: { log: 'x', fixed: 4 } }, { ship: { log: ['gate'], fixed: ['toString', 5] } }]) assert.equal(shipOf(s).share, 0); assert.deepEqual(shipOf({ ship: { log: ['cradle', 'cradle'], fixed: ['horn', 'horn'] } }).scanned, [1, SHIP.length]); assert.equal(shipOf({ ship: { fixed: ['horn', 'horn'] } }).mended[0], 1);
});
test('everything is complete only when all six worlds and the ship are', () => {
  assert.ok(allComplete(full())); for (const { id } of PLANETS) { const s = full(); s[id].friends.pop(); assert.ok(!allComplete(s), id); }
  assert.ok(!allComplete({})); assert.ok(!allComplete(null));
});
test('an empty, old or odd save counts as nothing', () => {
  for (const s of [null, {}, { meadow: {} }, { meadow: { log: 'x', friends: 5 } }]) assert.deepEqual(progressOf(s, 'meadow').friends, [0, 29]);
  assert.deepEqual(progressOf({ meadow: { friends: ['dewback0', 'dewback0', 'dewback9', 'heron0'] } }, 'meadow').friends, [1, 29]);
});
test('99 percent is never rounded up', () => { const s = full(); s.meadow.friends.pop(); assert.equal(percent(progressOf(s, 'meadow').share), '98%'); assert.equal(percent(.999), '99%'); assert.equal(percent(1), '100%'); });
test('the herds are exactly the animals that can be befriended, and all of them are in the log', () => {
  const pals = readFileSync(new URL('../src/pals.js', import.meta.url), 'utf8').split('const PET = {')[1].split('\n};')[0], pets = [...pals.matchAll(/^ {2}(\w+): \{/gm)].map(m => m[1]), herds = Object.values(HERDS).flatMap(Object.keys);
  assert.deepEqual([...herds].sort(), pets.sort()); for (const id in SKILL) assert.ok(herds.includes(id), id); for (const id of herds) assert.equal(byId[id].kind, 'Animal');
});
