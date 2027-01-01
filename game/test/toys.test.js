// The three fixtures and the planter on the ship, and the partners' gear
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { FISH, FIXTURES, PANE, PLANTER, makeFixtures } from '../src/ship/fixtures.js';
import { GEAR, HOMES, PARTNERS, canMake, makeGear, met, needsOf, showGear, titleOf } from '../src/bay/gear.js';
import { SKILL } from '../src/bay/rules.js';
import { DRAWN, blank, fit, keepArt, poolOf, readArt, stepsOf } from '../src/ship/frost-art.js';
import { CROPS, HELPERS, ITEMS, UPGRADES, homeOf, makeKit, makeStation } from '../src/station/rules.js';
import { LIKES, RARES } from '../src/station/climate.js';
import { PLANETS } from '../src/entries.js';
import { CELLS } from '../src/battery.js';
import { MENDS } from '../src/mend/rules.js';
import { PONDS } from '../src/level.js';
import { COVES } from '../src/coast/level.js';
import { VALLEYS } from '../src/ice/level.js';
import { SLUICES } from '../src/city/tide.js';
import { LOOSE } from '../src/sky/level.js';
import { EYES } from '../src/night/level.js';

globalThis.matchMedia ??= () => ({ matches: false });
const every = globalThis.setInterval; globalThis.setInterval = (...a) => every(...a).unref();
const [{ meadow }, { forest }, { coast }, { sky }, { city }, { ice }, { enliven }, { extend }, { wear }] = await Promise.all(['meadow', 'night/forest', 'coast/coast', 'sky/sky', 'city/city', 'ice/ice', 'nature/nature', 'areas/areas', 'bay/wear'].map(f => import(`../src/${f}.js`)));
const GROUND = Object.fromEntries(Object.entries({ meadow, forest, coast, sky, ice, city }).map(([id, p]) => [id, extend(enliven(p))])), ALL = Object.keys(UPGRADES);

test('a fixture takes one spare part, once, and never one that a tool still needs', () => {
  for (const id in FIXTURES) {
    const { part } = FIXTURES[id], kit = makeKit({ bag: { [part]: 1 }, even: true }), f = makeFixtures(null, kit), tool = ALL.find(u => UPGRADES[u].needs[part]);
    assert.ok(tool, id); assert.ok(!f.can(id)); assert.ok(!f.mend(id)); assert.equal(kit.bag[part], 1); assert.match(f.look(id), new RegExp(UPGRADES[tool].name.toLowerCase()));
    const free = makeKit({ bag: { [part]: 1 }, upgrades: ALL, even: true }), g = makeFixtures(null, free); assert.ok(g.mend(id)); assert.equal(free.bag[part], 0); assert.ok(!g.mend(id)); assert.deepEqual(g.save(), [id]); assert.ok(makeFixtures(g.save(), free).done(id));
  }
  assert.deepEqual(makeFixtures(['horn', 'toString', 4], makeKit()).save(), ['horn']); assert.deepEqual(makeFixtures({}, makeKit()).save(), []);
});
// 100% must never become impossible: a part that can only be found a few times has to be enough for everything it goes into, whatever the player spends it on first
test('there are enough ancient parts for every tool, machine and fixture', () => {
  const found = { tongue: Object.keys(COVES).length, coil: Object.keys(VALLEYS).length, gasket: SLUICES.length, spring: PONDS.length, lodestone: LOOSE.length, iris: Object.keys(EYES).length }, more = new Set(Object.values(HELPERS).map(h => h.gives)), sum = (list, part) => list.reduce((n, needs) => n + (needs[part] || 0), 0);
  for (const part in found) {
    const once = sum(Object.values(UPGRADES).map(u => u.needs), part) + [...Object.values(MENDS), ...Object.values(FIXTURES)].filter(m => m.part === part).length, other = sum(PARTNERS.map(needsOf), part) + sum(CELLS, part);
    assert.ok(more.has(part) || once + other <= found[part], `${part}: ${once + other} needed, ${found[part]} to be found`);
  }
});
test('no words on the fixtures say who is on the ship, or whether anyone is', () => {
  const words = [...Object.values(FIXTURES).flatMap(f => [f.name, f.broken, f.fixed]), PLANTER.name].join(' '); assert.doesNotMatch(words, /\b(operators?|pilots?|crew|captain|human|you|your|we|I|nobody|no one|someone|alone|empty)\b/);
});
test('the fish in the tank are in a log and have a model, and the pane fits its window', () => {
  for (const [id, [planet]] of Object.entries(FISH)) { assert.ok(PLANETS.find(p => p.id === planet).entries.some(e => e.id === id), id); assert.ok(GROUND[planet].modelOf(id).g, id); }
  assert.ok(PANE.x - PANE.w / 2 > 8 && PANE.x + PANE.w / 2 < 10.4);
});
test('the planter grows every plant there is, each in the climate it likes at home', () => {
  let t = 0; const kit = makeKit({ even: true }), s = makeStation(kit, () => t, null, undefined, 'ship', 1), all = [...Object.keys(CROPS), ...Object.keys(RARES)]; assert.equal(s.beds.length, 1); for (const k in kit.bag) kit.bag[k] = 9;
  for (const id of all) {
    for (const d in LIKES[id] || LIKES[RARES[id].of]) s.set(0, d, (LIKES[id] || LIKES[RARES[id].of])[d]); assert.ok(s.plant(0, id), id); t += 9999; const home = homeOf(id), own = CROPS[id] ? `remedy_${id}` : `remedy_${home}`, was = kit.bag[own], w = s.worth(0); assert.ok(home, id); assert.equal(w.home, home); assert.ok(PLANETS.find(p => p.id === home).entries.some(e => e.id === id), `${id} is not from ${home}`);
    assert.ok(s.pick(0), id); assert.equal(kit.bag[own], was + (CROPS[id] ? 1 : w.yields)); assert.equal(w.remedy, CROPS[id] ? own : ''); assert.equal(s.beds[0], null);
  }
  assert.deepEqual(makeStation(kit, () => t, s.save(), undefined, 'ship', 1).save(), s.save());
  const base = makeStation(kit, () => t, null, ['threadgrass'], 'meadow'); assert.ok(!base.plant(0, 'nightbell'), 'a greenhouse still only grows what is at home there');
});
test('every partner has its own piece of gear, made of things that can be found', () => {
  assert.deepEqual([...PARTNERS].sort(), Object.keys(SKILL).sort()); assert.equal(new Set(PARTNERS.map(titleOf)).size, 24);
  for (const [planet, h] of Object.entries(HOMES)) for (const id of h.of) { assert.ok(PLANETS.find(p => p.id === planet).entries.some(e => e.id === id), id); assert.ok(HELPERS[id] && GEAR[SKILL[id]]); for (const k in needsOf(id)) assert.ok(ITEMS[k], k); }
  const kit = makeKit({ bag: { spring: 9, lodestone: 9, fibre: 9, powder: 9, cane: 9, wax: 9, silk: 9, rubber: 9 }, upgrades: ALL, even: true }); assert.ok(makeGear(kit, 'dewback')); assert.ok(!makeGear(kit, 'dewback')); assert.ok(!makeGear(kit, 'heron')); assert.equal(kit.bag.spring, 8); assert.equal(kit.bag.fibre, 7);
  assert.deepEqual(makeKit(kit.save()).save().gear, ['dewback']); assert.deepEqual(makeKit({ gear: ['nope', 'pipfox'] }).save().gear, ['pipfox']);
});
test('gear never uses up what a tool still needs, and shows only for animals befriended', () => {
  const u = ALL.find(u => UPGRADES[u].needs.spring), kit = makeKit({ bag: { spring: UPGRADES[u].needs.spring, fibre: 99 }, even: true }); assert.ok(!canMake(kit, 'dewback')); assert.ok(!makeGear(kit, 'dewback')); assert.ok(kit.ready(u) || kit.bag.spring === UPGRADES[u].needs.spring);
  assert.deepEqual(met({ meadow: { friends: ['dewback0', 'dewback3', 'heron1'] }, ice: { friends: ['pipfox2', 5] }, sky: { friends: 'rootpup0' } }), ['dewback', 'pipfox']); assert.deepEqual(met({}), []);
});
test('all gear sits on the animal: close to it, and not a second animal in size', () => {
  for (const [planet, h] of Object.entries(HOMES)) for (const id of h.of) {
    const made = GROUND[planet].modelOf(id), bare = new T.Box3().setFromObject(made.g), was = new Map(); made.g.traverse(o => o.isMesh && was.set(o, o.material)); wear(id, made); for (const [mesh, m] of was) assert.equal(mesh.material, m, `${id} lost its colours`);
    const gear = []; made.g.traverse(o => { if (o.name === 'gear') gear.push(o); }); assert.ok(gear.length, id); const size = bare.getSize(new T.Vector3()).length(), all = new T.Box3(); made.g.updateMatrixWorld(true);
    for (const q of gear) { const b = new T.Box3().setFromObject(q); assert.ok(Number.isFinite(b.min.x) && !b.isEmpty(), id); all.union(b); } assert.ok(all.getSize(new T.Vector3()).length() < size * 1.05, `${id}: too big`); assert.ok(bare.clone().expandByScalar(size * .12).containsBox(all), `${id}: too far off`);
  }
});
test('gear that is hidden is still there, and stays hidden in the save', () => {
  const kit = makeKit({ gear: ['dewback', 'pipfox'], plain: ['pipfox', 'mosshare', 3] }); assert.ok(kit.wears('dewback') && !kit.wears('pipfox') && !kit.wears('mosshare')); assert.deepEqual(kit.save().plain, ['pipfox']);
  showGear(kit, 'dewback', false); showGear(kit, 'mosshare', false); const again = makeKit(kit.save()); assert.ok(!again.wears('dewback')); assert.ok(again.gear.has('dewback')); assert.deepEqual([...again.plain].sort(), ['dewback', 'pipfox']); showGear(again, 'dewback', true); assert.ok(again.wears('dewback'));
});
test('the frost can grow every plant it says it can, in order and on the glass', () => {
  const all = poolOf(Object.keys(DRAWN)), plants = PLANETS.flatMap(p => p.entries).filter(e => e.kind === 'Plant').map(e => e.id); assert.equal(poolOf([]).length, 4); assert.ok(poolOf(['nope', 'toString']).length === 4); for (const id of Object.keys(DRAWN)) assert.ok(plants.includes(id), id); for (const id of plants) assert.ok(id === 'hushcap' || DRAWN[id], `${id} has no drawing`);
  for (const id of all) { const s = stepsOf(id); assert.ok(s.length > 60, id); assert.deepEqual(stepsOf(id), s); s.forEach((q, i) => { assert.ok(!i || q.t >= s[i - 1].t, id); assert.ok(q.t < 4 && q.b > 0 && q.p[0] > -.02 && q.p[0] < 1.02 && q.p[1] > -.02 && q.p[1] < 1.02, `${id} at ${q.p}`); }); } assert.deepEqual(stepsOf('toString'), []);
});
test('what is on the glass comes back from the save the same, and all of it fits a pane of any size', () => {
  const art = blank(364.4, 682, 'fern'); art.lines.push({ w: 18, t: 99, p: [10, 20, 300, 400] }, { w: 18, t: .5, p: [-40, 700] }); assert.deepEqual(readArt(JSON.parse(JSON.stringify(keepArt(art)))), art);
  for (const [w, h] of [[1024, 769], [600, 200], [300, 900]]) { const f = fit(art, w, h); for (const [x, y] of [[0, 0], [364, 682], [300, 400]]) { const X = x * f.k + f.x, Y = y * f.k + f.y; assert.ok(X > -.01 && X < w + .01 && Y > -.01 && Y < h + .01, `${w} x ${h}`); } }
  for (const bad of [null, 5, {}, { w: 0, h: 4 }, { w: 'a', h: 20 }]) assert.equal(readArt(bad), null); assert.deepEqual(readArt({ w: 100, h: 100, plant: 'x', lines: [{ w: 9, p: [1] }, 3, { w: 9, p: [1, 'b'] }] }), blank(100, 100));
  const long = blank(100, 100); for (let i = 0; i < 40; i++) long.lines.push({ w: 9, t: 99, p: Array(1000).fill(i) }); const kept = keepArt(long); assert.equal(kept.lines.length, 24); assert.equal(kept.lines.at(-1).p[0], 39); assert.equal(long.lines.length, 40);
});
