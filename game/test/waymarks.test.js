import test from 'node:test';
import assert from 'node:assert/strict';
import { aside, spread } from '../src/compass.js';
import { ASKED, makeWaymarks } from '../src/waymarks.js';

const P = { east: { name: 'East pond', x: 40, z: 0 }, west: { name: 'West pond', x: -40, z: 0 } }, at = (x, z) => ({ x, z });
const make = (o = {}) => { const s = { base: at(0, 0), hurt: [] }, w = makeWaymarks({ places: P, base: () => s.base, hurt: () => s.hurt, ...o }); let t = 0; return { s, w, go: (body, meters = null, sec = 1) => { t += sec; return w.update(sec, t, body, meters); }, ask: f => w.ask(f, t) }; };
const ids = l => l.map(m => m.id);

test('a place shows once ERIS has been near it, and stays', () => {
  const { w, go } = make(); assert.deepEqual(ids(go(at(0, 10))), ['base']); assert.deepEqual(ids(go(at(30, 0))), ['east', 'base']); const l = go(at(0, 10)); assert.deepEqual(ids(l), ['east', 'base']); assert.ok(l[0].deg > 70 && l[0].deg < 80); assert.ok(!l[0].done);
  assert.deepEqual(ids(make({ saved: w.save() }).go(at(0, 10))), ['east', 'base']); assert.deepEqual(ids(make({ saved: { a: 1 } }).go(at(0, 10))), ['base']);
});
test('a place that is done counts as found, and fills in', () => { const l = make().go(at(0, 10), { east: 1, west: .4 }); assert.deepEqual(ids(l), ['east', 'base']); assert.ok(l[0].done); });
test('nothing is marked before there is a base, or right where ERIS stands', () => { const m = make(); assert.deepEqual(m.go(at(1, 1)), []); m.s.base = null; assert.deepEqual(m.go(at(0, 10)), []); });
test('a hurt animal shows from when it is found until it is helped', () => {
  const m = make(), a = { id: 'first-x', name: 'Hurt skitter', at: at(0, -30) }; m.s.hurt = [a]; assert.deepEqual(ids(m.go(at(0, 10))), ['base']); m.go(at(0, -25)); assert.deepEqual(ids(m.go(at(0, 10))), ['base', 'first-x']); assert.ok(m.w.save().includes('first-x')); m.s.hurt = []; assert.deepEqual(ids(m.go(at(0, 10))), ['base']); assert.ok(!m.w.save().includes('first-x'));
});
test('the goal is marked for a while after a tap, and moves on to what is left', () => {
  const m = make(); let left = [at(0, -20), at(0, -50)]; m.ask(() => left); let l = m.go(at(0, 10)); assert.equal(l.at(-1).id, 'goal'); assert.equal(l.at(-1).far, 30); left = [at(0, -50)]; assert.equal(m.go(at(0, 10)).at(-1).far, 60); left = undefined; assert.deepEqual(ids(m.go(at(0, 10))), ['base']);
  left = [at(0, -50)]; assert.deepEqual(ids(m.go(at(0, 10), null, ASKED)), ['base']);
});
test('a mark goes the shorter way round', () => { assert.equal(aside(10, 350), 20); assert.equal(aside(350, 10), -20); assert.equal(aside(90, 0), 90); assert.equal(Math.abs(aside(180, 0)), 180); });
test('marks that would cover each other move apart, and the others stay', () => {
  assert.deepEqual(spread([0, 40, -40], 12), [0, 40, -40]); assert.deepEqual(spread([2, 0], 12), [7, -5]); assert.deepEqual(spread([], 12), []);
  const l = spread([0, 1, 2, 90], 12).sort((a, b) => a - b); for (let i = 1; i < l.length; i++) assert.ok(l[i] - l[i - 1] > 10); assert.equal(l[3], 90);
});
