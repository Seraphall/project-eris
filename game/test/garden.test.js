import test from 'node:test';
import assert from 'node:assert/strict';
import { DIALS, FOUND, HYBRIDS, LIKES, RARES, hybridOf, rareOf, right, signs, thrives } from '../src/station/climate.js';
import { CROPS, ITEMS, LIFTED, cropsOf, grows, makeKit, makeStation } from '../src/station/rules.js';
import { BOUNCE, GIFTS, GROW, HIGH, SPOTS, SPOUT, makeSpots, podAt, solidsOf } from '../src/garden/spots.js';
import { CITY, COAST, FOREST, ICEWORLD, MEADOW, SKY } from '../src/entries.js';
import { VALLEY } from '../src/level.js';
import { FOREST_LAND } from '../src/night/level.js';
import { COAST_LAND } from '../src/coast/level.js';
import { ICE_LAND } from '../src/ice/level.js';
import { SKY_LAND } from '../src/sky/level.js';
import { CITY_LAND } from '../src/city/level.js';
import { CALM, LEVELS } from '../src/city/tide.js';
import { WORLDS } from '../src/nature/worlds.js';
import { rising } from '../src/gusts.js';
import { enter } from '../src/land.js';
import { covers, makeBody, stepBody } from '../src/physics.js';

const LOGS = { meadow: MEADOW, forest: FOREST, coast: COAST, ice: ICEWORLD, sky: SKY, city: CITY }, LANDS = { meadow: VALLEY, forest: FOREST_LAND, coast: COAST_LAND, ice: ICE_LAND, sky: SKY_LAND, city: CITY_LAND }, IDS = Object.keys(LOGS);
const clock = () => { const c = { t: 1000 }; c.now = () => c.t; return c; }, full = Object.fromEntries(Object.keys(ITEMS).map(k => [k, 50]));

test('every planet has one hybrid of its own two crops and one rare plant, in its log, with every item they need', () => {
  for (const id of IDS) {
    const h = hybridOf(id), r = rareOf(id), own = cropsOf(LOGS[id]); assert.deepEqual([...HYBRIDS[h].from].sort(), own.sort()); assert.ok(own.includes(RARES[r].of));
    for (const k of [h, r]) assert.ok(LOGS[id].some(e => e.id === k && e.kind === 'Plant' && e.name === (HYBRIDS[k] || RARES[k]).name), k); for (const k of [`start_${h}`, `rare_${id}`, `remedy_${id}`]) assert.ok(ITEMS[k], k); assert.equal(grows(r).gives, `remedy_${id}`);
  }
});
test('every crop likes a climate that the planet did not start with in at least one planet, and signs say what is wrong', () => {
  for (const k in CROPS) assert.deepEqual(Object.keys(LIKES[k]), Object.keys(DIALS)); for (const h of Object.values(HYBRIDS)) assert.ok(h.from.some(k => !thrives(k, FOUND[h.planet])), h.planet);
  assert.deepEqual(signs('threadgrass', LIKES.threadgrass), []); assert.equal(signs('threadgrass', { light: 0, water: 2, warmth: 1 }).length, 2); assert.equal(right('springbulb', { light: 0, water: 0, warmth: 0 }).length, 3);
});
test('the right climate doubles the harvest and gives a remedy', () => {
  const c = clock(), kit = makeKit({ bag: { seeds: 4 } }), s = makeStation(kit, c.now, null, ['threadgrass', 'thirstbulb'], 'meadow'); s.set(0, 'warmth', 1); s.plant(0, 'threadgrass'); c.t += 61; assert.ok(!s.thriving(0)); assert.deepEqual(s.pick(0), { gives: 'fibre', yields: 2, remedy: '', home: 'meadow' }); assert.equal(kit.bag.fibre, 2);
  s.plant(0, 'threadgrass'); for (const d in DIALS) s.set(0, d, LIKES.threadgrass[d]); assert.ok(!s.thriving(0), 'not before it is grown'); c.t += 61; assert.ok(s.thriving(0)); s.pick(0); assert.equal(kit.bag.fibre, 6); assert.equal(kit.bag.remedy_threadgrass, 1);
  s.set(0, 'light', 7); s.set(0, 'smell', 1); assert.deepEqual(s.dials[0], LIKES.threadgrass);
});
test('a plant grows fast, average, slow or not at all, by how many dials are right', () => {
  const c = clock(), s = makeStation(makeKit({ bag: full }), c.now, null, ['threadgrass', 'thirstbulb'], 'meadow'); s.plant(0, 'threadgrass'); const like = LIKES.threadgrass, off = { light: 0, water: 0, warmth: 0 };
  for (const [n, name, share] of [[0, 'Won\'t grow', 0], [1, 'Slow growth', .125], [2, 'Average growth', .25], [3, 'Fast growth', .5]]) { Object.keys(DIALS).forEach((d, i) => s.set(0, d, i < n ? like[d] : off[d])); assert.equal(s.growth(0).name, name); const was = s.grown(0); c.t += 15; assert.ok(Math.abs(s.grown(0) - was - share) < 1e-9 || s.grown(0) === 1, name); }
});
test('changing the climate keeps what has grown, also when saved, and a grown plant stays grown', () => {
  const c = clock(), kit = makeKit({ bag: full }), s = makeStation(kit, c.now, null, ['threadgrass', 'thirstbulb'], 'meadow'); s.plant(0, 'thirstbulb'); c.t += 15; s.set(0, 'light', 0); s.set(0, 'water', 2); s.set(0, 'warmth', 0); assert.equal(s.grown(0), .5); c.t += 500; assert.equal(s.grown(0), .5);
  const t = makeStation(kit, c.now, JSON.parse(JSON.stringify(s.save())), ['thirstbulb'], 'meadow'); assert.equal(t.grown(0), .5); for (const d in DIALS) t.set(0, d, LIKES.thirstbulb[d]); c.t += 16; assert.equal(t.grown(0), 1); t.set(0, 'light', 0); t.set(0, 'water', 2); t.set(0, 'warmth', 0); assert.equal(t.grown(0), 1); assert.ok(t.pick(0));
  const old = makeStation(kit, c.now, { beds: [{ crop: 'skyplum', at: c.t - 30 }, { crop: 'skyplum', at: 0 }] }, ['skyplum'], 'sky'); assert.equal(old.grown(0), .5); assert.equal(old.grown(1), 1);
});
test('two thriving neighbours cross into the empty third bed, on every planet', () => {
  for (const id of IDS) for (const [a, b, room] of [[0, 1, 2], [1, 2, 0]]) {
    const c = clock(), kit = makeKit({ bag: full }), s = makeStation(kit, c.now, null, cropsOf(LOGS[id]), id), [p, q] = HYBRIDS[hybridOf(id)].from; s.plant(a, p); s.plant(b, q); for (const [i, k] of [[a, p], [b, q]]) for (const d in DIALS) s.set(i, d, LIKES[k][d]);
    assert.equal(s.cross(), null); c.t += 61; assert.equal(s.cross()?.room, room); assert.equal(s.beds[room].crop, hybridOf(id)); assert.equal(s.cross(), null, 'nothing left to cross'); assert.ok(!s.beds[a] && !s.beds[b], 'both parents are used up'); assert.equal(s.lift(room), null); c.t += 61; assert.equal(s.pick(room), null); assert.equal(s.lift(room), hybridOf(id)); assert.equal(kit.bag[`start_${hybridOf(id)}`], 50 + LIFTED);
  }
});
test('beds at either end, and two of the same crop, do not cross', () => {
  const c = clock(), s = makeStation(makeKit({ bag: full }), c.now, null, ['threadgrass', 'thirstbulb'], 'meadow'), put = (i, k) => { s.plant(i, k); for (const d in DIALS) s.set(i, d, LIKES[k][d]); }; put(0, 'threadgrass'); put(2, 'thirstbulb'); c.t += 61; assert.equal(s.pair, null); put(1, 'threadgrass'); c.t += 61; assert.equal(s.pair?.a, 1);
});
test('a rare seed grows only on its own planet, and is harvested for remedies', () => {
  const c = clock(), kit = makeKit({ bag: { rare_coast: 1, rare_meadow: 1 } }), s = makeStation(kit, c.now, null, cropsOf(COAST), 'coast'); assert.ok(!s.canPlant('sunbulb')); assert.ok(s.plant(0, 'pearlpillow')); assert.equal(kit.bag.rare_coast, 0); c.t += 91; assert.equal(s.lift(0), null); assert.ok(s.pick(0)); assert.ok(kit.bag.remedy_coast >= 2);
});
test('climates are saved, and a save from before them starts with the planet\'s own', () => {
  const c = clock(), kit = makeKit(), s = makeStation(kit, c.now, { beds: [{ crop: 'hushcap', at: 1 }], out: {} }, cropsOf(FOREST), 'forest'); assert.deepEqual(s.dials, [FOUND.forest, FOUND.forest, FOUND.forest]); s.set(1, 'water', 2);
  const t = makeStation(kit, c.now, JSON.parse(JSON.stringify(s.save())), cropsOf(FOREST), 'forest'); assert.equal(t.dials[1].water, 2); assert.deepEqual(makeStation(kit, c.now, { dials: [{ light: 9 }, 'x'] }, [], 'ice').dials[0], FOUND.ice);
});
test('a ring takes one seedling, carries on while ERIS is away, and its pod opens once', () => {
  const c = clock(), kit = makeKit({ bag: { start_springbulb: 1 } }), s = makeSpots('meadow', kit, c.now); assert.ok(s.plant(0)); assert.ok(!s.plant(1)); assert.equal(s.open(0), null); assert.deepEqual(s.step(GROW / 2), []);
  const saved = JSON.parse(JSON.stringify(s.save())); c.t += GROW; const t = makeSpots('meadow', kit, c.now, saved); assert.deepEqual(t.k, [1, -1, -1]); assert.equal(t.open(0).item, 'rare_meadow'); assert.equal(t.open(0), null); assert.ok(makeSpots('meadow', kit, c.now, t.save()).got[0]);
  assert.equal(t.open(1), null); assert.equal(t.open(1, true).item, 'remedy_meadow'); assert.equal(t.open(1, true), null);       // reached without the hybrid
  for (const id of IDS) { assert.equal(SPOTS[id].length, GIFTS.length); for (const g of GIFTS) assert.ok(ITEMS[`${g.item}_${id}`]); } assert.ok(makeSpots('sky', kit, c.now, { k: 'x', got: 3 }));
});
test('rings and pods stand on open, fairly flat ground, away from the base, solid things and cut ground', () => {
  for (const id of IDS) { const land = LANDS[id], h = land.heightAt; for (const s of SPOTS[id]) for (const p of [{ x: s[0], z: s[1] }, podAt(id, s)]) {
    if (id === 'sky' && p.x !== s[0]) continue; assert.ok(Math.abs(h(p.x, p.z) - h(s[0], s[1])) < .7, `${id} ${s}`); assert.ok(Math.hypot(p.x - land.base.x, p.z - land.base.z) > 7, `${id} ${s}`); assert.ok(Math.hypot(p.x - land.dome.x, p.z - land.dome.z) > land.dome.r + 2, `${id} ${s} dome`);
    for (const q of land.solids) assert.ok(!covers({ ...q, off: false }, p.x, p.z, 1), `${id} ${s} in ${q.kind}`); for (const q of WORLDS[id].plots) assert.ok(Math.hypot(q[0] - p.x, q[1] - p.z) > WORLDS[id].wide + 1, `${id} ${s} on cut ground`);
  } }
});
// Physics: ERIS goes for the pod, with or without the hybrid
const climb = (id, i, thrown, frames = 60 * 12) => {
  const land = enter(LANDS[id]); land.solids = [...land.solids, ...solidsOf(id, land.heightAt)]; const s = SPOTS[id][i], p = podAt(id, s), b = makeBody(s[0], s[1]), y = land.heightAt(p.x, p.z) + HIGH[id]; b.diver = b.climber = true;
  for (let f = 0; f < frames; f++) { if (thrown) thrown(b, s, land); const d = Math.hypot(p.x - b.x, p.z - b.z) || 1, go = thrown && b.y < y - 1.6 && !b.grip ? 0 : 3; stepBody(b, { x: (p.x - b.x) / d * go, z: (p.z - b.z) / d * go, jump: f % 50 === 5, hold: true }, 1 / 60); if (b.grounded && b.y > y - .1) return true; } return false;
};
test('a springbulb throws ERIS onto the pillars, and nothing else does', () => {
  for (let i = 0; i < 3; i++) { assert.ok(!climb('meadow', i), `pillar ${i} without it`); assert.ok(climb('meadow', i, (b, s, land) => { if (b.vy <= .5 && !b.grip && b.y < land.heightAt(s[0], s[1]) + .5 && Math.hypot(b.x - s[0], b.z - s[1]) < .6) { b.vy = BOUNCE; b.grounded = b.jumped = false; } }), `pillar ${i}`); }
});
test('the bubbles of a tidelamp throw ERIS onto the posts, and swimming does not', () => {
  const sea = LEVELS[CALM], was = LANDS.city.sea; LANDS.city.sea = () => sea;
  for (let i = 0; i < 3; i++) { assert.ok(!climb('city', i), `post ${i} without it`); let wait = 0; assert.ok(climb('city', i, (b, s) => { wait -= 1 / 60; if (!b.swimming || b.grip || Math.hypot(b.x - s[0], b.z - s[1]) > .85) return; if (sea - b.y > 1.35) { b.vy = Math.max(b.vy, 4.2); b.grounded = false; } else if (wait < 0) { b.vy = SPOUT; b.grounded = b.jumped = false; wait = .5; } }), `post ${i}`); } LANDS.city.sea = was;
});
test('the air over a liftbloom carries the glider up to the hanging stones, which have nothing in their way', () => {
  for (const s of SPOTS.sky) {
    const land = enter(SKY_LAND), p = podAt('sky', s), y = land.heightAt(s[0], s[1]), top = land.heightAt(p.x, p.z) + HIGH.sky, was = land.solids; assert.ok(Math.abs(land.heightAt(p.x, p.z) - y) < .7);
    for (const q of was) assert.ok(!covers({ ...q, off: false }, p.x, p.z, 2) || q.y1 < top - 2.4, `${q.kind} near ${s}`);
    const wind = rising([{ x: s[0], y, z: s[1], r: 1.3, up: HIGH.sky + 2.6 }]); land.solids = [...was, ...solidsOf('sky', land.heightAt)]; land.rise = wind; const b = makeBody(s[0], s[1]); b.glider = true; let up = false, there = false;
    for (let f = 0; f < 60 * 14 && !there; f++) { up ||= b.y > top + .8; const to = up ? p : { x: s[0], z: s[1] }, dx = to.x - b.x, dz = to.z - b.z, d = Math.hypot(dx, dz) || 1, v = Math.min(3, d * 2), over = up && d < .5; stepBody(b, { x: dx / d * v, z: dz / d * v, jump: !up && (f === 5 || f === 35 && !b.gliding) || over && b.gliding, hold: true }, 1 / 60); there = b.grounded && b.y > top - .1; }
    assert.ok(there, `stone at ${s}: ${b.y - y}`);
  }
});
