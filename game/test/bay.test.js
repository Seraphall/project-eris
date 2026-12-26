import test from 'node:test';
import assert from 'node:assert/strict';
import { CITY, COAST, FOREST, ICEWORLD, MEADOW, SKY } from '../src/entries.js';
import { AGAIN, HEAL, PATIENTS, SKILL, SKILLS, finds, makeBay } from '../src/bay/rules.js';
import { STUDIES } from '../src/bay/studies.js';
import { BIG, SEATS, SIZE, seat } from '../src/station/seats.js';
import { HELPERS, ITEMS, cropsOf, makeKit } from '../src/station/rules.js';

const WORLDS = { meadow: MEADOW, forest: FOREST, coast: COAST, ice: ICEWORLD, sky: SKY, city: CITY };
const start = (here = 'meadow', saved) => { const kit = makeKit(), time = { t: 0 }, bay = makeBay({ here, kit, now: () => time.t, helpers: WORLDS[here].map(e => e.id).filter(id => SKILL[id]), saved }); return { kit, time, bay }; };

test('every planet has one animal for each skill, a seat for all four, a patient and things to find', () => {
  for (const [here, entries] of Object.entries(WORLDS)) {
    const { bay } = start(here); assert.deepEqual(bay.helpers.map(k => SKILL[k]).sort(), Object.keys(SKILLS).sort(), here);
    for (const k of bay.helpers) assert.ok(HELPERS[k] && SIZE[k], k); const s = seat(bay.helpers); assert.equal(Object.keys(s).length, 4, here); assert.equal(new Set(Object.values(s)).size, 4); for (const k in s) assert.ok(SEATS[s[k]]);
    assert.ok(bay.helpers.filter(k => BIG.includes(k)).length < 2); assert.ok(entries.some(e => e.id === PATIENTS[here].id && e.kind === 'Animal')); const f = finds(cropsOf(entries), bay.helpers); assert.ok(f.length > 2, here); for (const k of f) assert.ok(ITEMS[k] && !k.startsWith('start_'));
  }
});
test('every animal can be studied, with three different lines', () => {
  for (const e of Object.values(WORLDS).flat()) if (e.kind === 'Animal') { assert.equal(STUDIES[e.id]?.length, 3, e.id); assert.equal(new Set(STUDIES[e.id]).size, 3, e.id); }
  const { bay } = start(); assert.equal(bay.study('heron', 1), 'line'); assert.equal(bay.study('heron', 1), ''); bay.study('heron', 0); assert.ok(!bay.studied('heron')); assert.equal(bay.study('heron', 2), 'page'); assert.ok(bay.studied('heron'));
});
test('a partner has to live on this planet', () => { const { bay } = start(); assert.ok(!bay.take('pipfox')); assert.equal(bay.partner, ''); assert.ok(bay.take('dewback')); assert.equal(bay.skill, 'track'); assert.ok(bay.take('')); assert.equal(bay.skill, ''); });
test('a patient goes from the table to a remedy, gets well and is let go', () => {
  for (const here in WORLDS) {
    const { bay, kit, time } = start(here); assert.ok(!bay.rest('water')); assert.ok(bay.lay()); assert.ok(!bay.lay()); const good = PATIENTS[here].rest;
    assert.ok(!bay.rest(['water', 'warm', 'dark', 'quiet'].find(k => k !== good))); assert.ok(bay.wrong); assert.ok(bay.rest(good)); assert.ok(!bay.wrong);
    assert.ok(!bay.give()); kit.bag[bay.remedy] = 1; assert.ok(bay.give()); assert.equal(kit.bag[bay.remedy], 0); assert.ok(!bay.release()); time.t += HEAL; assert.ok(bay.well()); assert.ok(bay.release()); assert.equal(bay.stage, 'free'); assert.ok(!bay.aboard);
  }
});
test('mounds fill up again, and a save carries on, also a damaged one', () => {
  const a = start(); a.bay.empty('mound1'); assert.ok(!a.bay.full('mound1')); a.time.t = AGAIN; assert.ok(a.bay.full('mound1')); a.bay.take('skitter'); a.bay.study('heron', 2); a.bay.lay();
  const b = start('meadow', JSON.parse(JSON.stringify(a.bay.save()))).bay; assert.equal(b.partner, 'skitter'); assert.ok(b.seen('heron', 2)); assert.equal(b.stage, 'table');
  for (const bad of [null, 7, 'x', [], { partner: 'pipfox', studies: 4, used: [], stage: 'gone', at: 'x' }, { studies: { heron: 1 }, used: { mound0: null } }]) { const c = start('meadow', bad).bay; assert.equal(c.partner, ''); assert.equal(c.stage, 'wild'); assert.ok(!c.studied('heron')); }
});
test('on every planet ERIS can walk from the base to the patient, and there are mounds and bundles', async () => {
  const { layOut } = await import('../src/bay/layout.js');
  for (const [here, path, name] of [['meadow', 'level.js', 'VALLEY'], ['forest', 'night/level.js', 'FOREST_LAND'], ['coast', 'coast/level.js', 'COAST_LAND'], ['ice', 'ice/level.js', 'ICE_LAND'], ['sky', 'sky/level.js', 'SKY_LAND'], ['city', 'city/level.js', 'CITY_LAND']]) {
    const land = (await import(`../src/${path}`))[name], { enter } = await import('../src/land.js'), { makeBody, stepBody } = await import('../src/physics.js'); enter(land); const out = layOut(land); assert.ok(out.patient, here); assert.ok(out.mounds.length >= 5, here); assert.ok(out.bundles.length >= 2, `${here} ${out.bundles.length}`);
    const b = makeBody(land.base.x, land.base.z + 3.4); for (let t = 0; t < 14; t += 1 / 60) { const dx = out.patient.x - b.x, dz = out.patient.z - b.z, d = Math.hypot(dx, dz) || 1; stepBody(b, d < .5 ? { x: 0, z: 0 } : { x: dx / d * 3, z: dz / d * 3 }, 1 / 60); } assert.ok(Math.hypot(b.x - out.patient.x, b.z - out.patient.z) < 1, `${here}: stopped short`);
  }
});
