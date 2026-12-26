// Every log entry gets a small model in an ecodome, which joins its pieces. A model that cannot be joined stops the ship and the base from loading.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { bake } from '../src/living.js';

globalThis.matchMedia ??= () => ({ matches: false });       // asked for as soon as these files load
const every = globalThis.setInterval; globalThis.setInterval = (...a) => every(...a).unref();       // the sound's timer would keep the test from ending
const [{ PLANETS }, { meadow }, { forest }, { coast }, { sky }, { city }, { ice }, { enliven }, { extend }, { makeGarden }] = await Promise.all(['entries', 'meadow', 'night/forest', 'coast/coast', 'sky/sky', 'city/city', 'ice/ice', 'nature/nature', 'areas/areas', 'dome'].map(f => import(`../src/${f}.js`)));
const GROUND = Object.fromEntries(Object.entries({ meadow, forest, coast, sky, ice, city }).map(([id, p]) => [id, extend(enliven(p))]));
for (const p of PLANETS.filter(p => p.open)) test(`${p.name}'s ecodome opens with everything scanned`, () => {
  const { dome, modelOf } = GROUND[p.id], garden = makeGarden(new T.Group(), 5, { ...dome, modelOf });
  for (const { id } of p.entries) assert.doesNotThrow(() => garden.settle([id]), id); assert.equal(garden.here.length, p.entries.length);
});
test('joining twice keeps the colours', () => {
  const { g } = GROUND.meadow.modelOf('turbine'); bake(g); const colours = () => { const all = new Set(); g.traverse(o => { const c = o.geometry?.attributes.color; if (c) for (let i = 0; i < c.count; i++) all.add([c.getX(i), c.getY(i), c.getZ(i)].map(v => v.toFixed(3)).join()); }); return [...all].sort(); };
  const before = colours(); assert.ok(before.length > 1); bake(g); for (const c of before) assert.ok(colours().includes(c), c);
});
