import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';

const every = globalThis.setInterval; globalThis.setInterval = (...a) => every(...a).unref();       // the sound's own clock would keep the test running
globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });        // asked for while the planets load
const { meadow } = await import('../src/meadow.js');
const { forest } = await import('../src/night/forest.js');
const { coast } = await import('../src/coast/coast.js');
const { sky } = await import('../src/sky/sky.js');
const { ice } = await import('../src/ice/ice.js');
const { city } = await import('../src/city/city.js');
const { enliven } = await import('../src/nature/nature.js');
const { extend } = await import('../src/areas/areas.js');
const { makeGarden } = await import('../src/dome.js');

// Whatever has been scanned is put in the dome while a planet loads, so one find that fails there would keep the whole planet from loading
for (const p of [meadow, forest, coast, sky, ice, city]) test(`everything found on ${p.id} can stand in the ecodome`, () => {
  const { dome, modelOf } = extend(enliven(p)), garden = makeGarden(new T.Group(), 3, { ...dome, modelOf });
  for (const id of Object.keys(dome.places)) { assert.doesNotThrow(() => garden.settle([id]), id); let n = 0; garden.items[id].g.traverse(o => { const { position, color, look } = o.geometry?.attributes || {}; if (!position) return; n++; if (color) assert.ok(color.count === position.count && look.count === position.count && look.array.some(v => v > 0), id); }); assert.ok(n > 0, id); }
});
