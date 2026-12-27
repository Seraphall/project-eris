// The mended machines are added around a planet that already works. Everything it had before has to stay usable.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, Scene } from 'three';
import '../src/eris.js';
import { MENDS, PLANET_IDS } from '../src/mend/rules.js';
import { VALLEY } from '../src/level.js';
import { enter } from '../src/land.js';
import { makeKit } from '../src/station/rules.js';
// The sound code starts a timer when it loads, which would keep this test from ever ending
const every = globalThis.setInterval; globalThis.setInterval = (...a) => { const t = every(...a); t.unref(); return t; };
const { repair } = await import('../src/mend/view.js'); globalThis.setInterval = every;

for (const id of PLANET_IDS) test(`${id}: a broken machine takes nothing away from what ERIS can already use`, async () => {
  enter(VALLEY); const game = { me: { deployed: 1 }, kit: makeKit() }, own = { text: 'Turn the gate', at: { id: 'gate' }, r: 3, on: () => true, run() {} }; let asked = null;
  const planet = { id, dome: { places: {} }, modelOf: () => ({ g: new Group() }), build: async () => ({ targets: [], life: { all: [] }, uses(g) { asked = [this, g]; return [own]; }, save: () => ({ kept: true }), scenery() {} }) };
  const at = await repair(planet).build({ scene: new Scene(), saved: {}, breathe: async () => {} }), uses = at.uses(game);
  assert.ok(uses.includes(own), 'the planet\'s own machines are gone'); assert.ok(asked[0] === at && asked[1] === game);
  assert.ok(uses.some(u => u.at.id === MENDS[id].id)); assert.deepEqual(at.save(), { kept: true, mend: { done: false } });
});
