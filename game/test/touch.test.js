// Hands and animals have to meet: the places come from each animal's own model, so this goes through all of them.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { PATIENTS, TROUBLES } from '../src/bay/hurts.js';
import { tableYaw } from '../src/bay/lying.js';
import { FOOD, MEET, PERCH, carrying, tending } from '../src/moves.js';
import { BEASTS, beastOf } from '../src/nature/beasts.js';
import { cradle, feel, places } from '../src/touch.js';

globalThis.matchMedia ??= () => ({ matches: false });       // asked for as soon as these files load
const every = globalThis.setInterval; globalThis.setInterval = (...a) => every(...a).unref();       // the sound's timer would keep the test from ending
const [meadow, forest, coast, sky, ice, city] = (await Promise.all(['meadow', 'night/forest', 'coast/coast', 'sky/sky', 'ice/ice', 'city/city'].map(f => import(`../src/${f}.js`)))).map((m, i) => m[['meadow', 'forest', 'coast', 'sky', 'ice', 'city'][i]]), GROUND = { meadow, forest, coast, sky, ice, city };
const planet = {}; for (const [p, list] of Object.entries(TROUBLES)) for (const t of [...list, { animal: PATIENTS[p].id }]) planet[t.animal] = p;
const modelOf = id => BEASTS[id] ? beastOf(id) : GROUND[planet[id]].modelOf(id), near = (a, b, far, what) => assert.ok(Math.hypot(...a.map((v, i) => v - b[i])) < far, `${what}: ${a} and ${b}`);

test('every animal ERIS carries lies on both hands', () => {
  for (const id of new Set([...Object.values(TROUBLES).flat().filter(t => t.bay).map(t => t.animal), ...Object.values(PATIENTS).map(p => p.id)])) {
    const { g } = modelOf(id); g.rotation.y = tableYaw(id, modelOf) - Math.PI; const space = new T.Object3D(), c = cradle(g), pose = carrying(c); space.updateMatrixWorld(true);
    c.up.forEach((up, i) => { const x = -c.at[0] + (i ? c.wide : -c.wide), hit = feel(g, space, [x, -5, -c.at[2]], [0, 1, 0]); if (c.wide > .06) assert.ok(hit && Math.abs(hit.at.y + c.at[1] - up) < .02, `${id} has nothing over hand ${i}`); });
    assert.ok(pose.hand.flat().every(Number.isFinite), id); assert.ok(pose.hand[0][0] < 0 && pose.hand[1][0] > 0, id);
  }
});

test('every animal has a place to be petted and one to eat with, on its own surface', () => {
  for (const id of new Set([...Object.values(TROUBLES).flat().map(t => t.animal), ...Object.values(PATIENTS).map(p => p.id), ...Object.keys(BEASTS)])) {
    const made = modelOf(id), p = places(made), box = new T.Box3().setFromObject(made.g).expandByScalar(.25);
    for (const k of ['eat', 'pet']) { const { ahead, aside, high, up } = p[k]; assert.ok([ahead, aside, high].every(Number.isFinite), id); assert.ok(box.containsPoint(new T.Vector3(aside, high, ahead)), `${id} ${k}: ${[aside, high, ahead]}`); assert.ok(Math.abs(up.length() - 1) < .01, id); assert.ok(high < 1.6, `${id} ${k} is out of reach`); }
    assert.ok(p.eat.ahead >= p.pet.ahead - .2, `${id} is petted behind its nose`); assert.ok(Number.isFinite(p.sole), id);
  }
});

test('the hand goes where the animal is', () => {
  for (const h of [.2, .5, .9, 1.15]) {
    const at = [-.15, h, .4], pet = MEET.pet(1, { at, up: [0, 1, 0] }), offer = MEET.offer(1, { at }); near(pet.hand[0], at, .1, 'petting'); assert.ok(pet.hand[0][1] > h, 'from above');
    near(offer.hand[0], at, .1, 'feeding'); assert.ok(offer.hand[0][1] < h - FOOD / 2 || h < .15, 'from below');
    const spots = [[-.13, h, .38], [.13, h, .38]].map(at => ({ at, up: [0, 1, 0] })), both = tending(1, { h, spots, gaps: [0, 0], holds: false }); both.hand.forEach((p, i) => near(p, spots[i].at, .1, 'treating'));
  }
  assert.ok(MEET.pet(1, { at: [-.15, .2, .4], up: [0, 1, 0] }).hip[1] < MEET.pet(1, { at: [-.15, 1, .4], up: [0, 1, 0] }).hip[1] - .2, 'ERIS bends down to a small one'); assert.equal(PERCH.length, 3);
});
