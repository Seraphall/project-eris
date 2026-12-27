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
    const { bay, kit, time } = start(here), { plant } = PATIENTS[here]; assert.ok(!bay.tend()); assert.ok(bay.lay()); assert.ok(!bay.lay()); assert.ok(bay.aboard); assert.ok(!bay.give()); assert.ok(bay.tend()); assert.ok(!bay.tend());
    const other = cropsOf(WORLDS[here]).find(c => c !== plant); kit.bag[`remedy_${other}`] = 1; assert.ok(!bay.give(), 'only its own plant helps'); assert.equal(bay.remedy, `remedy_${plant}`); kit.bag[bay.remedy] = 1; assert.ok(bay.give()); assert.equal(kit.bag[bay.remedy], 0);
    assert.ok(!bay.release()); time.t += HEAL; assert.ok(bay.well()); assert.equal(bay.release().key, 'patient'); assert.equal(bay.stage, 'free'); assert.ok(!bay.aboard); assert.equal(bay.nursed, 1);
  }
});
test('mounds fill up again, and a save carries on, also a damaged one', () => {
  const a = start(); a.bay.empty('mound1'); assert.ok(!a.bay.full('mound1')); a.time.t = AGAIN; assert.ok(a.bay.full('mound1')); a.bay.take('skitter'); a.bay.study('heron', 2); a.bay.lay();
  const b = start('meadow', JSON.parse(JSON.stringify(a.bay.save()))).bay; assert.equal(b.partner, 'skitter'); assert.ok(b.seen('heron', 2)); assert.equal(b.stage, 'table');
  for (const bad of [null, 7, 'x', [], { partner: 'pipfox', studies: 4, used: [], stage: 'gone', at: 'x' }, { studies: { heron: 1 }, used: { mound0: null } }]) { const c = start('meadow', bad).bay; assert.equal(c.partner, ''); assert.equal(c.stage, 'wild'); assert.ok(!c.studied('heron')); }
});
test('on every planet ERIS can walk from the base to the first two hurt animals, and there are mounds', async () => {
  const { layOut, makeSpots } = await import('../src/bay/layout.js');
  for (const [here, path, name] of [['meadow', 'level.js', 'VALLEY'], ['forest', 'night/level.js', 'FOREST_LAND'], ['coast', 'coast/level.js', 'COAST_LAND'], ['ice', 'ice/level.js', 'ICE_LAND'], ['sky', 'sky/level.js', 'SKY_LAND'], ['city', 'city/level.js', 'CITY_LAND']]) {
    const land = (await import(`../src/${path}`))[name], { enter } = await import('../src/land.js'), { makeBody, stepBody } = await import('../src/physics.js'); enter(land); const { uncut } = await import('../src/nature/worlds.js'), out = layOut(land, () => -99, (x, z) => uncut(here, x, z)); assert.ok(out.patient && out.first, here); const more = makeSpots(land, () => -99, [out.patient, out.first, ...out.mounds], (x, z) => uncut(here, x, z)); let list = []; for (let i = 0; i < 126; i++) list = more(); assert.ok(list.length >= 5, `${here}: places for the ones that keep turning up`); assert.ok(uncut(here, out.first.x, out.first.z), here); assert.ok(out.mounds.length >= 5, here);
    for (const q of [out.patient, out.first]) { const b = makeBody(land.base.x, land.base.z + 3.4); for (let t = 0; t < 14; t += 1 / 60) { const dx = q.x - b.x, dz = q.z - b.z, d = Math.hypot(dx, dz) || 1; stepBody(b, d < .5 ? { x: 0, z: 0 } : { x: dx / d * 3, z: dz / d * 3 }, 1 / 60); } assert.ok(Math.hypot(b.x - q.x, b.z - q.z) < 1, `${here}: stopped short`); }
  }
});
test('no jump or climb from the ground gets ERIS to a bundle', async () => {
  const { BUNDLES } = await import('../src/bay/bundles.js'), { enter } = await import('../src/land.js'), { covers, makeBody, stepBody } = await import('../src/physics.js');
  for (const [here, path, name] of [['meadow', 'level.js', 'VALLEY'], ['forest', 'night/level.js', 'FOREST_LAND'], ['coast', 'coast/level.js', 'COAST_LAND'], ['ice', 'ice/level.js', 'ICE_LAND'], ['sky', 'sky/level.js', 'SKY_LAND'], ['city', 'city/level.js', 'CITY_LAND']]) {
    const land = (await import(`../src/${path}`))[name]; enter(land); const list = BUNDLES[here]; assert.ok(list.length >= 4, here);
    for (const p of list) {
      for (const q of list) assert.ok(q === p || Math.hypot(p.x - q.x, p.z - q.z) > 8, `${here}: two bundles close together`);
      const solids = land.solids.filter(s => covers({ ...s, off: false }, p.x, p.z, 9)), seen = new Set(), todo = [], where = `${here} ${p.x}, ${p.z}`, add = b => { const k = [b.x / .9, b.z / .9, b.y / .7].map(Math.round).join(); if (!seen.has(k) && Math.hypot(b.x - p.x, b.z - p.z) < 6) { seen.add(k); todo.push({ x: b.x, y: b.y, z: b.z }); } };
      for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) { const X = p.x + x, Z = p.z + z, y = land.heightAt(X, Z); if (y > -40 && !solids.some(s => covers(s, X, Z, .24))) add({ x: X, y, z: Z }); }
      assert.ok(todo.length > 20, where);
      while (todo.length) { const s = todo.pop(); for (let a = 0; a < 8; a++) for (const jump of [false, true]) {
        const b = Object.assign(makeBody(s.x, s.z), { y: s.y, climber: true, solids }), go = { x: Math.sin(a * Math.PI / 4) * 4.5, z: Math.cos(a * Math.PI / 4) * 4.5 };
        for (let t = 0; t < (b.grip ? 260 : jump ? 45 : 8); t++) { stepBody(b, { ...go, jump: jump && !t, hold: jump }, 1 / 30); if (b.carry || jump && t > 3 && b.grounded) break; assert.ok(Math.hypot(b.x - p.x, b.z - p.z) >= 1.8 || Math.abs(p.y + .3 - b.y) >= 1.8, `${where}: ERIS gets there from ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`); }
        if (b.grounded && !b.carry) add(b);
      } }
    }
  }
});
test('a save from before the bundles moved keeps its mounds and its patient', () => {
  const p = { x: 1, y: 2, z: 3 }, { bay } = start('meadow', { places: { patient: p, mounds: [p], bundles: [p] } }); assert.deepEqual(bay.places, { patient: p, mounds: [p] }); assert.deepEqual(bay.save().places, { patient: p, mounds: [p] });
});
