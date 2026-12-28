import test from 'node:test';
import assert from 'node:assert/strict';
import { DOMES } from '../src/domes.js';
import { LIKES } from '../src/station/climate.js';
import { readFileSync } from 'node:fs';
import { CITY, COAST, FOREST, ICEWORLD, MEADOW, SKY } from '../src/entries.js';
import { NEW } from '../src/nature/entries.js';
import { GROW, NEED, makePlots, seedling } from '../src/nature/plots.js';
import { CLEAR, FADE, SPELL, makeWeather } from '../src/nature/weather.js';
import { WORLDS, uncut } from '../src/nature/worlds.js';
import { CROPS, HELPERS, ITEMS, LIFTED, MATERIALS, cleanBag, makeKit, makeStation } from '../src/station/rules.js';
import { covers } from '../src/physics.js';
import { VALLEY } from '../src/level.js';
import { FOREST_LAND } from '../src/night/level.js';
import { COAST_LAND, SEA } from '../src/coast/level.js';
import { ICE_LAND } from '../src/ice/level.js';
import { SKY_LAND } from '../src/sky/level.js';
import { CITY_LAND } from '../src/city/level.js';
import { CALM, LEVELS } from '../src/city/tide.js';

const LANDS = { meadow: VALLEY, forest: FOREST_LAND, coast: COAST_LAND, ice: ICE_LAND, sky: SKY_LAND, city: CITY_LAND }, LOGS = { meadow: MEADOW, forest: FOREST, coast: COAST, ice: ICEWORLD, sky: SKY, city: CITY };
const rnd = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647, SICK = { health: 0, night: 0, gold: 0 }, WELL = { health: 1, night: 0, gold: .2 };

test('weather comes and goes, and never twice the same in a row while there is a choice', () => {
  for (const id in WORLDS) {
    const w = makeWeather(WORLDS[id].weather, null, rnd(7)), seen = []; let sky = 0, longest = 0, spell = 0;
    for (let t = 0; t < 4 * 3600; t += .5) { const e = w.step(.5, WELL); if (e?.start) { seen.push(e.start); spell = 0; } if (w.kind) longest = Math.max(longest, spell += .5); else sky += .5; assert.ok(w.k >= 0 && w.k <= 1); }
    const can = Object.keys(WORLDS[id].weather).filter(k => WORLDS[id].weather[k].when(WELL) > 0); assert.deepEqual([...new Set(seen)].sort(), can.sort(), id); if (can.length > 1) for (let i = 1; i < seen.length; i++) assert.notEqual(seen[i], seen[i - 1]);
    assert.ok(longest <= SPELL[1] + FADE); assert.ok(sky > 4 * 3600 * .3, `${id} is hardly ever clear`);
  }
});
test('it starts clear, fades in and out, and stops when the planet has changed', () => {
  const w = makeWeather(WORLDS.meadow.weather, null, rnd(3)); for (let t = 0; t < CLEAR[0] - 1; t++) assert.equal(w.step(1, SICK), null); assert.equal(w.kind, ''); w.start('dust'); let last = 0; for (let i = 0; i < 200; i++) { w.step(.1, SICK); assert.ok(Math.abs(w.k - last) < .03); last = w.k; } assert.equal(w.k, 1);
  for (let t = 0; t <= FADE + .2; t += .1) w.step(.1, WELL); assert.equal(w.kind, '');       // no dust once the meadow is green
});
test('weather is saved, and damaged saves start clear', () => {
  const w = makeWeather(WORLDS.coast.weather, null, rnd(5)); w.start('squall', 60); assert.equal(makeWeather(WORLDS.coast.weather, JSON.parse(JSON.stringify(w.save()))).kind, 'squall');
  for (const bad of [undefined, null, 5, 'x', [], { kind: 'constructor', left: 'soon' }, { kind: 'rain', left: -9 }, { left: 1e12 }]) { const v = makeWeather(WORLDS.coast.weather, bad); assert.equal(v.kind, ''); assert.ok(v.left >= 0 && v.left <= CLEAR[1]); v.step(.1, WELL); }
});
test('every animal that needs a kind of weather can be met on a planet that is well', () => {
  for (const id in WORLDS) for (const b of Object.values(WORLDS[id].beasts)) { if (b.kind) assert.ok(WORLDS[id].weather[b.kind].when(WELL) > 0); if (b.from) assert.ok(b.from < 1); }
});
test('all the animals have a log entry, a place in the ecodome and a reach', () => {
  for (const id in WORLDS) { const w = WORLDS[id], ids = Object.keys(w.beasts).sort(); assert.deepEqual(NEW[id].map(e => e.id).sort(), ids); for (const k of ids) assert.ok(DOMES[id][k], k); for (const k of ids) assert.equal(LOGS[id].filter(e => e.id === k).length, 1); }
  const all = Object.values(LOGS).flat().map(e => e.id), once = new Set(all); for (const id in NEW) for (const e of NEW[id]) assert.equal(all.filter(x => x === e.id).length, 1, e.id); assert.ok(once.size > 90);
});
test('the patches lie on open, fairly level ground, away from the base and everything solid', () => {
  for (const id in WORLDS) {
    const { plots, wide } = WORLDS[id], land = LANDS[id]; assert.equal(plots.length, 4);
    for (const [x, z, crop] of plots) {
      assert.ok(CROPS[crop] && ITEMS[seedling(crop)]); assert.ok(!uncut(id, x, z)); assert.ok(uncut(id, x + wide + 1, z)); assert.ok(Math.hypot(x - land.base.x, z - land.base.z) > wide + 2.5, `${id} ${x}`); assert.ok(Math.hypot(x - land.dome.x, z - land.dome.z) > wide + land.dome.r, `${id} ${x}`);
      const ys = []; for (let a = 0; a < 6.28; a += .5) for (const r of [0, wide / 2, wide]) { const X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; ys.push(land.heightAt(X, Z)); assert.ok(!land.solids.some(s => s.kind !== 'channel' && covers(s, X, Z, .1)), `${id} ${x}, ${z}: something stands on it`); if (id === 'coast') assert.ok(land.heightAt(X, Z) > SEA); }
      assert.ok(Math.max(...ys) - Math.min(...ys) < 1.6, `${id} ${x}, ${z} is too steep`);
    }
  }
});
test('a patch takes three seedlings, grows over by itself, and faster in the rain', () => {
  const kit = makeKit(), list = WORLDS.meadow.plots, item = seedling(list[0][2]); let t = 0; const p = makePlots(list, () => t); assert.equal(p.plant(0, kit), false); kit.gain(item, NEED - 1); assert.equal(p.plant(0, kit), false); kit.gain(item, 2); assert.equal(p.plant(0, kit), true); assert.equal(kit.bag[item], 1); assert.equal(p.plant(0, kit), false);
  let sec = 0; while (!p.step(1).length) sec++; assert.ok(Math.abs(sec - GROW) < 3); assert.equal(p.grown, 1); assert.deepEqual(p.step(1), []);
  kit.gain(item, 5); assert.ok(p.plant(2, kit)); sec = 0; while (!p.step(1, 1).length) sec++; assert.ok(Math.abs(sec - GROW / 2) < 3); assert.equal(p.whole, false);
  const later = makePlots(list, () => 500, { k: [-1, .2, 1, 0], t: 500 - GROW / 2 }); assert.deepEqual(later.k, [-1, .7, 1, .5]);       // it grew while ERIS was away
  for (const bad of [null, 7, {}, { k: 'x' }, { k: [NaN, 'a', null, 9], t: 'x' }]) { const q = makePlots(list, () => 10, bad); assert.equal(q.k.length, 4); assert.ok(q.k.every(k => k === -1 || k >= 0 && k <= 1)); }
});
test('a grown bed can be lifted as seedlings instead, and gives enough for one patch', () => {
  assert.ok(LIFTED >= NEED); let t = 0; const kit = makeKit(), s = makeStation(kit, () => t); for (const w of Object.values(WORLDS)) for (const [, , crop] of w.plots) { const c = CROPS[crop]; kit.gain(c.uses, c.n); assert.ok(s.plant(0, crop)); assert.equal(s.lift(0), null); for (const d in LIKES[crop]) s.set(0, d, LIKES[crop][d]); t += c.sec; assert.equal(s.lift(0), crop); assert.equal(s.lift(0), null); assert.ok(kit.bag[seedling(crop)] >= NEED); }
  assert.ok(MATERIALS.every(k => !k.startsWith('start_'))); assert.equal(cleanBag({ seeds: 3 }).start_threadgrass, 0);       // a satchel from an older save
});
test('new friends bring seedlings for a patch on their own planet', () => { for (const id in WORLDS) { const nest = Object.keys(WORLDS[id].beasts).find(k => WORLDS[id].beasts[k].way === 'nest'); assert.ok(WORLDS[id].plots.some(p => seedling(p[2]) === HELPERS[nest].gives), nest); } });
test('no new text says who runs ERIS, or whether anyone does', () => {
  const words = [...Object.values(NEW).flat().flatMap(e => [e.name, e.where, e.text]), ...Object.values(WORLDS).flatMap(w => [w.cut, w.sick, ...Object.values(w.weather).flatMap(k => [k.name, k.text])]), ...readFileSync(new URL('../src/nature/nature.js', import.meta.url), 'utf8').match(/'(?:[^'\\\n]|\\.)*'|`[^`\n]*`/g).filter(s => / /.test(s))].join(' ');
  assert.doesNotMatch(words, /\b(operators?|pilots?|crew|captain|humans?|you|your|we|I|nobody|no one|someone|alone)\b/);
});
test('in the city, sillblooms go above the sea it keeps and lantern kelp in water ERIS can wade through', () => {
  for (const [x, z, crop] of WORLDS.city.plots) for (let a = 0; a < 6.28; a += .5) { const deep = LEVELS[CALM] - CITY_LAND.heightAt(x + Math.cos(a) * WORLDS.city.wide, z + Math.sin(a) * WORLDS.city.wide); if (crop === 'lanternkelp') assert.ok(deep > .5 && deep < 1.02, `${deep}`); else assert.ok(deep < -.3, `${deep}`); }
});
