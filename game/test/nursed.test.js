// Hurt animals that are well again are friends like any other: they say so, come when ERIS holds out a hand, and are met the usual way.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { PATIENTS, TROUBLES } from '../src/bay/hurts.js';
import { makeNursed } from '../src/bay/nursed.js';
import { makeBay } from '../src/bay/rules.js';
import { enter } from '../src/land.js';
import { modelOf as own } from '../src/life.js';
import { BEASTS, beastOf } from '../src/nature/beasts.js';
import { VALLEY } from '../src/level.js';
import { kindOf } from '../src/pals.js';

const modelOf = id => BEASTS[id] ? beastOf(id) : own(id);
const place = { x: 0, y: VALLEY.heightAt(0, 0), z: 0 }, body = { x: 1.5, y: place.y, z: 0, vx: 0, vz: 0 };
const game = { ui: { tell() {}, telling: false }, feel() {}, store() {}, me: {} };
function world(saved, id) {
  enter(VALLEY); const root = new T.Group(), chest = new T.Group(); chest.name = 'chest'; root.add(chest); for (const [name, x] of [['hand', -.1], ['hand_scanner', .1]]) { const h = new T.Group(); h.name = name; h.position.set(x, .84, .2); root.add(h); }
  const bay = makeBay({ here: 'meadow', kit: { bag: {}, has: () => false }, now: () => 0, helpers: [], saved, places: () => [place], healed: () => false, living: () => true }); bay.places = { first: place, patient: place };
  const targets = [], nursed = makeNursed(new T.Group(), { bay, modelOf, targets, body, eris: { root }, shows: () => true, wet: () => -99, shut: () => false, places: () => [place] });
  return { bay, nursed, targets, run(sec) { for (let t = 0; t < sec; t += 1 / 30) nursed.update(1 / 30, t, game, false, null); } };
}

test('a rescued animal is a friend at once, also one of those that keep turning up', () => {
  for (const key of ['first', 'turn']) {
    const w = world(key === 'turn' ? { stage: 'free', spot: 'free', turns: { case: { trouble: 'resin', stage: 'wild', at: 0, place }, left: 0 } } : {}); w.run(1);
    const a = w.nursed.about().find(a => a.key === key); assert.equal(a.id, 'petalwing'); assert.ok(a.hurt); assert.ok(!a.friend); assert.equal(kindOf(a), null, 'a hurt one is looked after, not offered a hand');
    assert.ok(w.nursed.nurse(a)); w.run(2); assert.ok(a.friend); assert.ok(!a.hurt); assert.ok(kindOf(a).fly); assert.ok(a.size < 1.2, 'as big as the others'); assert.ok(a.on);
  }
});

test('a rescued animal comes to ERIS when it is called, and flies onto the hand', () => {
  const w = world({ stage: 'free', spot: 'free' }); w.run(1);
  for (const a of w.nursed.actors) {
    a.call = { x: 1.1, y: place.y + 1.2, z: .3, yaw: 1 }; w.run(12); assert.ok(a.near, a.id); assert.ok(Math.hypot(a.x - 1.1, a.z - .3) < .45, a.id); if (a.fly) assert.ok(Math.abs(a.y - place.y - 1.2) < .13);
    a.call = null; w.run(1); assert.ok(!a.near);
  }
});

test('there is a way to meet every animal that can be nursed', () => {
  for (const { animal } of [...Object.values(TROUBLES).flat(), ...Object.values(PATIENTS)]) { const c = kindOf({ id: animal, nursed: true, hurt: false }); assert.ok(c?.again && c.far && c.hold && c.gap !== undefined, animal); }
  assert.equal(kindOf({ id: 'hopper' }), undefined, 'the wild ones of a rare kind stay wild');
});

test('a treated animal gets up a little at a time, and what was stuck to it goes', () => {
  const w = world({}); w.run(1); const a = w.nursed.about().find(q => q.key === 'first'), prop = a.prop, stuck = () => { let n = 0; a.g.traverse(o => { if (o.name === 'trouble') n++; }); return n; }; assert.ok(prop); assert.equal(stuck(), 1);
  w.nursed.nurse(a); w.run(.1); assert.equal(stuck(), 1, 'not gone from one frame to the next'); w.run(1); assert.equal(stuck(), 0); assert.equal(a.prop, null);
});
