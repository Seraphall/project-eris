// The six broken machines, and the parts that mend them. Also the snow that ERIS melts on Hoarfell.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MENDS, PLANET_IDS, isMended, offMend, owed } from '../src/mend/rules.js';
import { MACHINES, WORDS } from '../src/mend/entries.js';
import { ITEMS, UPGRADES, makeKit } from '../src/station/rules.js';
import { PLANETS } from '../src/entries.js';
import { HERDS } from '../src/herds.js';
import { SPOTS, podAt } from '../src/garden/spots.js';
import { WORLDS } from '../src/nature/worlds.js';
import { enter } from '../src/land.js';
import { covers, makeBody, stepBody } from '../src/physics.js';
import { VALLEY } from '../src/level.js';
import { FOREST_LAND } from '../src/night/level.js';
import { COAST_LAND } from '../src/coast/level.js';
import { ICE_LAND } from '../src/ice/level.js';
import { SKY_LAND } from '../src/sky/level.js';
import { CITY_LAND, seaAt } from '../src/city/level.js';
import { FILL, MAP, makeTrail } from '../src/ice/trail.js';

const LANDS = { meadow: VALLEY, forest: FOREST_LAND, coast: COAST_LAND, ice: ICE_LAND, sky: SKY_LAND, city: CITY_LAND }, far = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
const FROM = { gasket: 'city', coil: 'ice', tongue: 'coast', lodestone: 'sky', spring: 'meadow', iris: 'forest' };       // the world each part comes from

test('every machine stands on level ground, dry, with nothing in it and nothing crowding it', () => {
  for (const id of PLANET_IDS) {
    const m = MENDS[id], land = LANDS[id], h = land.heightAt; for (let a = 0; a < 6.3; a += .3) for (const r of [0, .5, 1]) assert.ok(Math.abs(h(m.x + Math.sin(a) * m.r * r, m.z + Math.cos(a) * m.r * r) - m.y) < .1, `${id} at ${a}: ${h(m.x + Math.sin(a) * m.r * r, m.z + Math.cos(a) * m.r * r)}`);
    assert.equal(land.solids.filter(s => s.kind === 'mend').length, 1); for (const s of land.solids) if (s.kind !== 'mend') assert.ok(far(s, m) > m.wide + (s.r ?? Math.hypot(s.hx, s.hz)) + .2, `${id}: ${s.kind}`);
    assert.ok(far(land.dome, m) > m.wide + land.dome.r + 1); for (const [x, z] of WORLDS[id].plots) assert.ok(Math.hypot(x - m.x, z - m.z) > m.wide + WORLDS[id].wide + .5, `${id} on cut ground`);
    for (const s of SPOTS[id]) for (const p of [{ x: s[0], z: s[1] }, podAt(id, s)]) assert.ok(far(p, m) > m.wide + 1.5, `${id} by a ring`); assert.ok(!offMend(id, m.x, m.z) && offMend(id, m.x + m.wide + .1, m.z));
  }
  assert.ok(MENDS.city.y > seaAt(MENDS.city.x, MENDS.city.z) + .5, 'the basin of boats stays above the highest sea');
});
test('ERIS can walk around every machine, and not through it', () => {
  for (const id of PLANET_IDS) {
    const m = MENDS[id], land = enter(LANDS[id]), R = m.r + .75, b = makeBody(m.x, m.z + R), left = new Set([...Array(12).keys()]);
    for (let f = 0; f < 60 * 40 && left.size; f++) { const a = Math.atan2(b.x - m.x, b.z - m.z), to = a + .5, dx = m.x + Math.sin(to) * R - b.x, dz = m.z + Math.cos(to) * R - b.z, d = Math.hypot(dx, dz) || 1; stepBody(b, { x: dx / d * 2.5, z: dz / d * 2.5 }, 1 / 60); left.delete(Math.floor((a + Math.PI) / (Math.PI * 2) * 12) % 12); assert.ok(!covers(land.solids.find(s => s.kind === 'mend'), b.x, b.z, 0), id); }
    assert.equal(left.size, 0, `${id}: ${[...left]}`);
  }
});
test('each part comes from another world, and every machine has its words and its place in the log', () => {
  for (const id of PLANET_IDS) {
    const m = MENDS[id], [e] = MACHINES[id], w = WORDS[m.id]; assert.equal(e.id, m.id); assert.ok(PLANETS.find(p => p.id === id).entries.includes(e)); assert.notEqual(FROM[m.part], id); assert.ok(ITEMS[m.part].where);
    for (const t of [e.name, e.where, e.text, ...Object.values(w)]) { assert.ok(t && !/[—–]/.test(t)); assert.ok(!/\b(you|your|we|our|someone|somebody|nobody|no one|alone|operator)\b/i.test(t), t); }
  }
});
test('a part that a tool still needs can not go into a machine', () => {
  const kit = makeKit({ bag: { gasket: 1, spring: 2 } }); assert.equal(kit.spare('gasket'), 0); assert.equal(kit.spare('spring'), 0); kit.gain('gasket', 1); assert.equal(kit.spare('gasket'), 1); kit.gain('spring', 1); assert.equal(kit.spare('spring'), 1);
  const made = makeKit({ upgrades: ['dive', 'grips'], bag: { gasket: 1, spring: 2 } }); assert.equal(made.spare('gasket'), 1); assert.equal(made.spare('spring'), 2, 'only the grips take any');
});
test('three of each part are enough for the tool and the machine, with one left over', () => {
  for (const id of PLANET_IDS) { const { part } = MENDS[id]; if (part === 'spring') continue; const tool = Object.values(UPGRADES).reduce((n, u) => n + (u.needs[part] || 0), 0), used = PLANET_IDS.filter(p => MENDS[p].part === part).length; assert.equal(3 - tool - used, 1, part); }
});
test('a tool made when it still took two parts gives one back, once', () => {
  const save = { kit: { upgrades: ['dive', 'heat'], bag: { gasket: 1, coil: 2 } }, city: { gaskets: ['market', 'foundry', 'belfry'] }, ice: { coils: ['west', 'east', 'north'] } }; assert.deepEqual(owed(save), { gasket: 1 });
  assert.deepEqual(owed({ ...save, kit: makeKit(save.kit).save() }), {}, 'not a second time'); assert.deepEqual(owed({ kit: { upgrades: ['dive'] }, city: { gaskets: ['market'] } }), {}); for (const s of [null, {}, { kit: {} }, { kit: { upgrades: 'x' }, city: 3 }]) assert.deepEqual(owed(s), {});
});
test('only a finished repair counts', () => { assert.ok(isMended({ meadow: { mend: { done: true } } }, 'meadow')); for (const s of [null, {}, { meadow: { mend: 1 } }, { meadow: { mend: { done: 'yes' } } }]) assert.ok(!isMended(s, 'meadow')); assert.equal(HERDS.city.sillmarten, 3); });

test('snow that ERIS has melted stays melted until it snows', () => {
  const t = makeTrail(); assert.ok(t.empty); for (let x = 0; x < 10; x += .2) t.melt(x, 5, 1.7); assert.ok(t.at(0, 5) > .95 && t.at(5, 5) > .95); assert.ok(t.at(5, 9) === 0); t.snow(600, 0); assert.ok(t.at(5, 5) > .95, 'no snow, no change');
  for (let s = 0; s < FILL / 2; s += .1) t.snow(.1, 1); assert.ok(Math.abs(t.at(5, 5) - .5) < .06); for (let s = 0; s < FILL * .6; s += .1) t.snow(.1, 1); assert.equal(t.at(5, 5), 0); assert.ok(t.empty); t.melt(9.8, 5, 1.7); assert.ok(t.at(9.8, 5) > .95, 'the same spot melts again');
});
test('the trail survives saving, in a few letters', () => {
  const t = makeTrail(), u = makeTrail(); for (let a = 0; a < 40; a += .05) t.melt(Math.sin(a) * a, Math.cos(a) * a, 1.7); const text = t.save(); u.load(text); assert.equal(u.save(), text); assert.ok(text.length < 9000, `${text.length}`);
  let off = 0, n = 0; for (let x = -40; x < 40; x += 1.3) for (let z = -40; z < 40; z += 1.3) { n++; if (Math.abs(t.at(x, z) - u.at(x, z)) > .6) off++; } assert.ok(off / n < .03, `${off} of ${n}`); assert.equal(makeTrail().save(), '');
  for (const bad of [null, 5, '', '!!', 'A', '____________', {}]) { u.load(bad); u.at(0, 0); } u.load(''); assert.ok(u.empty); t.melt(MAP.x, MAP.z, 2); t.melt(1e4, 0, 2); assert.equal(t.at(1e4, 0), 0);
});
