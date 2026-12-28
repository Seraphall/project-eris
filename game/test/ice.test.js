import test from 'node:test';
import assert from 'node:assert/strict';
import { ARM, BASE, BOWL, CAGE, CAVE, DRIFT, EDGE, EMBERS, ENGINE, GAP, ICE_LAND, LAKE, LANDING, PILE, RISERS, RUIN, SLATE, SLED, STEPS, TOWER, VALLEYS, drift, gale, heightAt, ice, inGap, onShelf, open, pile, risers, seal, solids, walls, windOf } from '../src/ice/level.js';
import { GUST, LIFE, ROUND, gust, makeHeat } from '../src/ice/heat.js';
import { makeRisers } from '../src/ice/gap.js';
import { readFileSync } from 'node:fs';
import { FOREST, ICEWORLD, PLANETS } from '../src/entries.js';
import { health } from '../src/save.js';
import { SEEDS, heightAt as forestAt, solids as trees } from '../src/night/level.js';
import { enter } from '../src/land.js';
import { FLY, SINK, STEEP, covers, makeBody, stepBody } from '../src/physics.js';

const DT = 1 / 60, IDS = Object.keys(VALLEYS), RUN = 4.6, fresh = () => makeHeat(IDS, ['east']);
// Carries an ember along a line of points at a run. at: when in the gusts it sets off. lee: walking behind a mufflox. wait(point, w): stand still there?
function carry(id, path, { lee = false, start = 0, wait } = {}) {
  const w = fresh(); w.time = start; w.take(); let [x, z] = path[0];
  for (const [tx, tz] of path.slice(1)) for (let d; (d = Math.hypot(tx - x, tz - z)) > .05;) { const go = Math.min(d, RUN * DT); x += (tx - x) / d * go; z += (tz - z) / d * go; if (w.step(DT, { wind: lee ? 0 : windOf(id, x, z) * w.wind(id) })[0]?.cold) return 0; if (d - go <= .05 && wait) for (let t = 0; t < ROUND * 2 && wait([tx, tz], w); t += DT) if (w.step(DT, { wind: windOf(id, x, z) * w.wind(id) })[0]?.cold) return 0; }
  return w.ember;
}
const W = [EMBERS.x, EMBERS.z], to = id => [VALLEYS[id].x, VALLEYS[id].z];

test('straight to the west the wind puts an ember out, and behind the old wall it does not', () => {
  assert.equal(carry('west', [W, to('west')]), 0); assert.ok(carry('west', [W, [-11, -9.5], [-26.5, -9.5], to('west')]) > .2);
});
test('across the lake there is time to run from stone to stone between gusts', () => {
  const stops = walls.filter(q => q.x > 10 && q.kind === 'lee').map(q => [q.x, q.z - 1.4]), hold = (p, w) => p[0] < 42 && p[0] > 15 && w.time % ROUND > GUST.calm - 1.9;       // sets off only while the pause is long enough to reach the next stone
  for (let s = 0; s < ROUND; s += .25) assert.ok(carry('east', [W, [15.8, 5], ...stops, to('east')], { start: s, wait: hold }) > .05, `went out from ${s}`);
  let lucky = 0; for (let s = 0; s < ROUND; s += .25) lucky += carry('east', [W, [LAKE.x, 3], to('east')], { start: s }) > 0; assert.ok(lucky < ROUND * 4 * .5, `${lucky} straight runs made it`);
});
test('the wind takes an ember on the way to the northern shelf, except in the shadow of the ridge or behind a mufflox', () => {
  const edge = [LANDING.x, LANDING.z]; assert.equal(carry('north', [to('east'), to('north')]), 0); assert.equal(carry('north', [W, [24, -12], to('north')]), 0);
  assert.ok(carry('north', [W, [-6, -22], [-1, -31.5], edge]) > .4); assert.ok(carry('north', [edge, ...RISERS.map(p => [p.x, p.z]), to('north')], {}) > .8); assert.ok(carry('north', [W, [4, -14], to('north')], { lee: true }) > .3);
});
test('the wind finishes an ember in under a second and a half', () => { const w = fresh(); w.take(); let sec = 0; while (!w.step(DT, { wind: 1 }).length) sec += DT; assert.ok(sec > .9 && sec < 1.5, `${sec}`); });
test('embers go cold, warm up again at a fire, and never cool with a heat core', () => {
  const w = fresh(); assert.ok(w.take()); assert.ok(!w.take()); let sec = 0; while (!w.step(.1).length) sec += .1; assert.ok(Math.abs(sec - LIFE) < .3); assert.equal(w.ember, 0); assert.ok(!w.light('west'));
  w.take(); w.step(10); const half = w.ember; w.step(.2, { fire: true }); assert.ok(w.ember > half); for (let i = 0; i < 99; i++) w.step(1, { wind: 1, keep: true }); assert.equal(w.ember, 1);
  assert.equal(gust(0), 0); assert.equal(gust(GUST.calm + GUST.rise + 1), 1);
});
test('the whole puzzle can be solved from a new game, and only in order', () => {
  const w = fresh(); assert.ok(!w.lift()); assert.ok(!w.place()); for (const id of IDS) { assert.ok(!w.open); w.take(); assert.ok(w.light(id)); assert.equal(w.ember, 0); for (let i = 0; i < 40; i++) w.step(.1); assert.equal(w.wind(id), 0); }
  assert.ok(w.open); assert.ok(!w.healed); assert.ok(w.lift()); assert.ok(!w.take(), 'hands are full'); assert.ok(!w.lift()); assert.ok(w.place()); assert.ok(w.healed);
});
test('a save keeps the fires burning', () => {
  const w = fresh(); w.take(); w.light('east'); w.take(); const k = fresh(); k.load(JSON.parse(JSON.stringify(w.save()))); assert.deepEqual(k.save(), w.save()); assert.deepEqual([k.warm.east, k.warm.west, k.ember], [1, 0, 0]);
  k.load({ lit: 7, sun: 'moon' }); assert.equal(k.count, 0); k.load({ sun: 'held' }); assert.ok(k.open && !k.healed); k.load(null); assert.equal(k.sun, 'in');
});

const S = .5, key = (i, j) => `${i},${j}`;
function reach({ x, z }) {       // everywhere ERIS can walk from a point: a flood fill on a half-metre grid
  const top = (px, pz) => !ice.off && covers(ice, px, pz) ? Math.max(0, heightAt(px, pz)) : heightAt(px, pz), free = (px, pz) => Math.hypot(px, pz) < EDGE && !solids.some(s => covers(s, px, pz, .3) && s.y1 > top(px, pz) + .4), seen = new Set(), q = [[Math.round(x / S), Math.round(z / S)]];
  while (q.length) { const [i, j] = q.pop(); if (seen.has(key(i, j))) continue; seen.add(key(i, j)); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (free((i + a) * S, (j + b) * S) && Math.abs(top((i + a) * S, (j + b) * S) - top(i * S, j * S)) < S * .95) q.push([i + a, j + b]); }
  return (p, far = 1.8) => { for (let a = 0; a < 6.3; a += .2) if (seen.has(key(Math.round((p.x + Math.cos(a) * far) / S), Math.round((p.z + Math.sin(a) * far) / S)))) return true; return false; };
}
test('ERIS can walk from the base to everything that needs no upgrade, frozen or thawed', () => {
  for (const thawed of [false, true]) { ice.off = thawed; const near = reach({ x: BASE.x - 3, z: BASE.z + 4 }); for (const [name, p, far] of [['ember well', EMBERS, 1.8], ['hearth west', VALLEYS.west, 1.8], ['drift', DRIFT, 2.8], ['edge of the gap', LANDING, .3], ...IDS.flatMap(id => [[`stack ${id}`, VALLEYS[id].stack, 2.4]]), ['ruin', RUIN, 6], ['tower', TOWER, 4.6], ['tablet', SLATE, 1.4], ['sled', SLED, 3], ['engine', { x: ENGINE.x, z: ENGINE.z + 4 }, .4], ['cave', { x: CAVE.x + Math.sin(CAVE.yaw) * 2.2, z: CAVE.z + Math.cos(CAVE.yaw) * 2.2 }, .3]]) assert.ok(near(p, far), `cannot reach ${name}`); } ice.off = false;
});
test('nobody walks round the back of a stack', () => {       // from the stack to the hills there is no way through
  for (const [id, a, b] of [['west', [-19.1, -36.9], [-20, -45]], ['east', [29.4, 24], [32, 40]], ['north', [40.3, -28.1], [44, -29.5]]]) for (let k = 0; k <= 1; k += .1) { const x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k; assert.ok(heightAt(x, z) - VALLEYS[id].stack.y > 1.2, `${id}: gap at ${x}, ${z}: ${heightAt(x, z)}`); }
});

const from = (p, lx, lz) => { const c = Math.cos(p.yaw), s = Math.sin(p.yaw); return [p.x + lx * c + lz * s, p.z - lx * s + lz * c]; }, still = b => { for (let i = 0; i < 40; i++) stepBody(b, { x: 0, z: 0 }, DT); return b; };
function run(b, at, speed, sec, jump = () => false) { for (let t = 0; t < sec; t += DT) { const dx = at[0] - b.x, dz = at[1] - b.z, d = Math.hypot(dx, dz) || 1e-6, v = Math.min(speed, d * 8); if (d < .1 && b.grounded) break; stepBody(b, { x: dx / d * v, z: dz / d * v, jump: jump(b), hold: true }, DT); } return b; }
test('the steps lead up to the sun bowl, also with the sun in both hands', () => {
  enter(ICE_LAND); for (const laden of [false, true]) { const b = still(makeBody(...from(RUIN, 3.2, 5.4))); b.laden = laden; STEPS.forEach(([x, z, h], i) => {
    const at = from(RUIN, ...(i === 2 ? [1.2, .6] : [x, z])); run(b, at, 3.4, 4, q => { const d = Math.hypot(at[0] - q.x, at[1] - q.z), stand = solids.find(s => s.kind === 'block' && covers(s, q.x, q.z)); return q.grounded && (stand ? !covers(stand, q.x + (at[0] - q.x) / d * .2, q.z + (at[1] - q.z) / d * .2) : d < 2.2); });
    assert.ok(Math.abs(b.y - RUIN.y - h) < .05, `step ${i} wanted ${h}, got ${b.y - RUIN.y}`);
  }); assert.ok(Math.hypot(b.x - BOWL.x, b.z - BOWL.z) < 3); }
});
test('the notched tower takes grips, and with them ERIS can reach the lifting arm', () => {
  enter(ICE_LAND); for (const climber of [false, true]) {
    const b = still(makeBody(TOWER.x, TOWER.z + 4.4)); b.climber = climber; run(b, [TOWER.x, TOWER.z + 2.2], 2, 9); run(b, [TOWER.x - .3, TOWER.z + .1], 2, 9); if (climber) assert.ok(b.y > ARM.y - .1 && Math.hypot(b.x - ARM.x, b.z - ARM.z) < 3, `got to ${b.y}`); else assert.ok(b.y < TOWER.y + 1);
  }
});
test('the ice carries ERIS, is slippery, and lets it wade once it is gone', () => {
  enter(ICE_LAND); const at = [LAKE.x, LAKE.z - 6], slide = () => { const b = still(makeBody(...at)); for (let i = 0; i < 90; i++) stepBody(b, { x: 3, z: 0 }, DT); const x = b.x; for (let i = 0; i < 90; i++) stepBody(b, { x: 0, z: 0 }, DT); return [b, b.x - x]; };
  const [b, far] = slide(); assert.ok(Math.abs(b.y) < .01); ice.off = true; const [c, short] = slide(); ice.off = false; assert.ok(c.y < -.3 && c.y > -.95, `lake bed at ${c.y}`); assert.ok(far > short * 2);
});
test('the engine stays shut until its ice is gone', () => {
  enter(ICE_LAND); const inside = () => { const b = still(makeBody(ENGINE.x, ENGINE.z + 5)); run(b, [CAGE.x, CAGE.z], 3, 4); return Math.hypot(b.x - CAGE.x, b.z - CAGE.z) < 1.4; }; assert.ok(!inside()); seal.off = true; assert.ok(inside()); seal.off = false;
});
test('nothing grows in the base, the ruins or the machines', () => { for (const p of [BASE, RUIN, EMBERS, ENGINE, TOWER, SLED, CAVE, ...IDS.map(id => VALLEYS[id])]) assert.ok(!open(p.x, p.z)); });

test('a save shows how far Hoarfell has come, from orbit and on the star map', () => {
  const heat = fresh(), planet = PLANETS.find(p => p.id === 'ice'), seen = () => { const save = { ice: { heat: JSON.parse(JSON.stringify(heat.save())) } }; return [health(save, 'ice'), planet.healed(save.ice), planet.repaired(save.ice)[1]]; };
  assert.deepEqual(seen(), [0, false, 0]); for (const id of IDS) { heat.take(); heat.light(id); } assert.deepEqual(seen(), [.75, false, 3]); heat.lift(); heat.place(); assert.deepEqual(seen(), [1, true, 3]); assert.equal(planet.healed(undefined), false);
});
test('the sleeping seeds in Gloamwold lie in a clearing', () => { assert.ok(trees.every(s => Math.hypot(s.x - SEEDS.x, s.z - SEEDS.z) > SEEDS.r + 1)); assert.ok(Math.abs(forestAt(SEEDS.x + 2, SEEDS.z) - forestAt(SEEDS.x - 2, SEEDS.z)) < .8); });
test('no text on Hoarfell says who runs ERIS, or whether anyone does', () => {
  const code = ['../src/ice/ice.js', '../src/sleepers.js'].map(f => readFileSync(new URL(f, import.meta.url), 'utf8').match(/'(?:[^'\\\n]|\\.)*'|`[^`\n]*`/g).filter(s => / /.test(s)).join(' ')).join(' ');
  const words = [...ICEWORLD.filter(e => e.id !== 'thawed'), ...FOREST.filter(e => e.id === 'firstlight')].flatMap(e => [e.name, e.where, e.text.replace(/^"[^"]*"/, '')]).join(' ') + PLANETS.filter(p => p.id === 'ice').map(p => ` ${p.text} ${p.done} `).join('') + code; assert.doesNotMatch(words, /\b(operators?|pilots?|crew|captain|humans?|you|your|we|I|nobody|no one|someone|alone)\b/);
});

test('the eastern hearth cannot be lit until its snow is gone, and a save remembers that', () => {
  const deep = () => makeHeat(IDS, ['east'], ['east']), w = deep(); w.take(); assert.ok(!w.light('east')); assert.ok(w.ember); assert.ok(w.sweep('east')); assert.ok(!w.sweep('east')); const k = deep(); k.load(JSON.parse(JSON.stringify(w.save()))); assert.ok(!k.buried.east); assert.ok(w.light('east'));
  k.load({ lit: { east: true }, sun: 'in' }); assert.ok(!k.buried.east, 'an old save with the fire burning'); k.load({ lit: { west: true }, sun: 'in' }); assert.ok(k.buried.east); k.load({ sun: 'set' }); assert.ok(k.healed && !k.buried.east);
});
test('the fallen snow is a wall against the wind, and leaves the way to the hearth open', () => {
  const at = [PILE.x, PILE.z - 2]; assert.ok(windOf('east', PILE.x - 1.5, at[1]) > .3); pile.off = false; drift.off = true; assert.equal(windOf('east', PILE.x - 1.5, at[1]), 0); const near = reach({ x: BASE.x - 3, z: BASE.z + 4 }); assert.ok(near(VALLEYS.east, 1.8)); pile.off = true; drift.off = false;
});
const hop = (b, light, lift, tx, tz, sec) => { for (let t = 0; t < sec; t += DT) { const dx = tx - b.x, dz = tz - b.z, d = Math.hypot(dx, dz) || 1e-6, v = Math.min(4.6, d * 6); lift.step(DT, b, light); if (d < .15 && b.grounded) break; const on = risers.find(s => covers(s, b.x, b.z)); stepBody(b, { x: dx / d * v, z: dz / d * v, jump: b.grounded && d > 1 && (on ? !covers(on, b.x + dx / d * .25, b.z + dz / d * .25) : inGap(b.x + dx / d * .7, b.z + dz / d * .7)), hold: true }, DT); } };
test('the stepping stones carry ERIS to the high shelf in the light of the scanner, and the fall without it ends on the edge', () => {
  enter(ICE_LAND); for (const light of [true, false]) {
    const b = still(makeBody(LANDING.x, LANDING.z)), lift = makeRisers(); b.safe = { x: b.x, y: b.y, z: b.z }; for (let t = 0; t < 2; t += DT) lift.step(DT, b, light);
    for (const p of [...RISERS, { x: GAP.x - 5, z: GAP.z }]) { hop(b, light, lift, p.x, p.z, 3); for (let t = 0; t < 1.6; t += DT) { lift.step(DT, b, light); stepBody(b, { x: 0, z: 0 }, DT); } }
    if (light) assert.ok(onShelf(b.x, b.z) && b.y > GAP.y + 8, `got to ${b.x}, ${b.y}, ${b.z}`); else { for (let t = 0; t < 4; t += DT) stepBody(b, { x: 0, z: 0 }, DT); assert.ok(!inGap(b.x, b.z) && !onShelf(b.x, b.z) && b.y > 2.5); }
  }
});
test('no jump, hill or glide gets ERIS over the gap', () => {
  const e = .3, steep = (x, z) => Math.hypot(heightAt(x + e, z) - heightAt(x - e, z), heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e) > STEEP, seen = new Set(), q = [[Math.round((BASE.x - 3) / S), Math.round((BASE.z + 4) / S)]];
  while (q.length) { const [i, j] = q.pop(); if (seen.has(key(i, j))) continue; seen.add(key(i, j)); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = (i + a) * S, z = (j + b) * S; if (Math.hypot(x, z) < EDGE && !steep(x, z) && !inGap(x, z)) q.push([i + a, j + b]); } }
  for (const k of seen) { const [x, z] = k.split(',').map(v => v * S), d = Math.hypot(x - GAP.x, z - GAP.z) - GAP.inner; assert.ok(d > 0, `walked onto the shelf at ${x},${z}`); if (d > 12) continue; const up = Math.max(0, heightAt(x, z) + 1.16 - (VALLEYS.north.y - 1.4)), sec = .4 + Math.sqrt(2 * up / 15); assert.ok(sec * 4.7 < d - .3, `a jump from ${x},${z} gets across`); }
  enter(ICE_LAND); gale.k = 1; const b = makeBody(LANDING.x, LANDING.z); Object.assign(b, { y: 14, grounded: false, glider: true, gliding: true, vx: FLY, coyote: 0 }); for (let t = 0; t < 6 && !b.grounded; t += DT) stepBody(b, { x: 4.6, z: 0, jump: false, hold: true }, DT); assert.ok(!onShelf(b.x, b.z), 'glided across');
});
test('nothing of what still stands high on Hoarfell can be used to fall onto the shelf', () => { for (const s of solids) if (s.grab && !risers.includes(s) && Math.hypot(s.x - GAP.x, s.z - GAP.z) < GAP.outer + 6) assert.fail(`${s.kind} at ${s.x},${s.z}`); assert.ok(SINK < 2); });

test('ERIS can walk up to every stack and reach the cold coil from where it stands', () => {
  enter(ICE_LAND); const source = readFileSync(new URL('../src/ice/ice.js', import.meta.url), 'utf8').match(/Take a cold coil'.*?r: ([\d.]+), tall: ([\d.]+)/), [r, tall] = source.slice(1).map(Number);
  for (const [id, x, z] of [['west', -19, -28], ['east', 29, 14], ['north', 37, -18]]) { const s = VALLEYS[id].stack, b = still(makeBody(x, z)); let ok = 0; for (let t = 0; t < 6; t += DT) { const d = Math.hypot(s.x - b.x, s.z - b.z); stepBody(b, { x: (s.x - b.x) / d * 3, z: (s.z - b.z) / d * 3 }, DT); } for (let i = 0; i < 10; i++) { stepBody(b, { x: 0, z: 0 }, DT); if (b.grounded && Math.hypot(s.x - b.x, s.z - b.z) < r - .4 && Math.abs(s.y + 2.6 - b.y) < tall) ok++; } assert.equal(ok, 10, `${id}: ERIS stands at ${b.x.toFixed(1)}, ${b.y.toFixed(1)}, ${b.z.toFixed(1)}`); if (id === 'north') assert.ok(b.y > s.y - .5, 'at the foot of it'); }
});
