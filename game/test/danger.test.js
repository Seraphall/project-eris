import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS, REST, makeRage } from '../src/danger/temper.js';
import { BACK, BULBS, DEPTH, HOLDS, LAKE, PANS, PILLARS, SHELF, WEAK, into, makeThin, offThin, plates, spot } from '../src/danger/thin.js';
import { FILLS, RIM, WALL, atDoor, below, door, makeCistern } from '../src/danger/cistern.js';
import { fallHarm } from '../src/battery.js';
import { VALLEY, heightAt, solids } from '../src/level.js';
import { floorAt, makeBody, stepBody } from '../src/physics.js';
import { WORLDS } from '../src/nature/worlds.js';
import { BELLS, BEDS, BOLT, BREAKERS, CABLES, HAZARDS, STING, STORMS, VENT, VENTS, WAVE, lee, offHazard, reefLine, warmAt } from '../src/danger/hazards.js';
import { CITY_LAND } from '../src/city/level.js';
import { COAST_LAND } from '../src/coast/level.js';
import { ICE_LAND } from '../src/ice/level.js';
import { FOREST_LAND } from '../src/night/level.js';
import { SKY_LAND } from '../src/sky/level.js';

const kind = KINDS.ridgeclaw, dt = 1 / 30, until = (r, now, what, max = 20) => { for (let t = 0; t < max; t += dt) if (r.step(dt, now) === what) return t; return -1; };

test('it leaves ERIS alone from a distance, and warns before it strikes', () => {
  const r = makeRage(kind); assert.equal(until(r, { d: kind.loud + 1, noise: 6 }, 'warn'), -1); assert.equal(until(r, { d: kind.near + .5, noise: 1.5 }, 'warn'), -1, 'walking by');
  assert.ok(until(r, { d: kind.near - .5, noise: 1 }, 'warn') >= 0); const t = until(r, { d: kind.near - .5, noise: 1 }, 'strike'); assert.ok(t > 1.4, `only ${t} s of warning`); assert.ok(until(r, { d: 1 }, 'land') > 0); assert.ok(until(r, { d: 1 }, 'strike') > REST);
});
test('running makes it angry from further away, but it never strikes further than it reaches', () => {
  const r = makeRage(kind); assert.ok(until(r, { d: kind.loud - 1, noise: 6 }, 'warn') >= 0); assert.equal(until(r, { d: kind.loud - 1, noise: 6 }, 'strike'), -1); assert.ok(until(r, { d: kind.loud, noise: 0 }, 'calm') > 0, 'and it calms down');
});
test('a calming partner gives more room and more time, and a treat stops it', () => {
  const calm = makeRage(kind); assert.equal(until(calm, { d: kind.near - .5, noise: 6, hush: true }, 'warn'), -1); const a = until(calm, { d: 1, hush: true }, 'strike'), b = until(makeRage(kind), { d: 1 }, 'strike'); assert.ok(a > b * 1.7);
  for (const now of [{ d: 1, fed: true }, { d: 1, can: false }]) { const r = makeRage(kind); until(r, { d: 1 }, 'warn'); assert.equal(r.step(dt, now), 'calm'); assert.equal(until(r, now, 'strike'), -1); }
});
const LANDS = { meadow: { heightAt, solids, base: VALLEY.base }, forest: FOREST_LAND, coast: COAST_LAND, ice: ICE_LAND, sky: SKY_LAND, city: CITY_LAND };
test('hostile animals live on open ground, away from the base, each other and what else hurts', () => {
  for (const id in WORLDS) for (const [k, b] of Object.entries(WORLDS[id].beasts)) if (b.way === 'fierce') {
    assert.ok(KINDS[k]); assert.equal(b.homes.length, b.n);
    const { solids, base } = LANDS[id]; for (const [i, [x, z]] of b.homes.entries()) { assert.ok(Math.hypot(x - base.x, z - base.z) > 13, `${k} by the base`); assert.ok(id === 'meadow' ? offThin(x, z) : offHazard(id, x, z)); assert.ok(solids.every(s => s.off || s.type !== 'cyl' || Math.hypot(x - s.x, z - s.z) > s.r + .5), `${k} ${x}, ${z}`); assert.ok(b.homes.every(([X, Z], j) => i === j || Math.hypot(X - x, Z - z) > 15)); }
  }
});

const run = (thin, body, wish, sec, each) => { const seen = []; for (let t = 0; t < sec; t += dt) { stepBody(body, wish, dt); each?.(body); seen.push(...thin.step(dt, body)); } return seen; };
test('thin ground carries ERIS at a run, and breaks under it when it stands still', () => {
  for (const p of PANS.filter(p => !p.lake)) {
    const thin = makeThin(), b = makeBody(p.x - p.dz * 6.5, p.z + p.dx * 6.5); const seen = run(thin, b, { x: p.dz * 5, z: -p.dx * 5 }, 2.6); assert.ok(!seen.some(e => e.fall), 'it held'); assert.ok(b.y > p.y - 1.5);
    thin.reset(); assert.ok(HOLDS < .8); const c = makeBody(p.x, p.z); assert.ok(Math.abs(c.y - p.y) < .1); let speed = 0; const fell = run(thin, c, { x: 0, z: 0 }, HOLDS + 2, q => { speed = Math.max(speed, q.landed); }); assert.ok(fell.some(e => e.crack !== undefined) && fell.some(e => e.fall)); assert.ok(c.grounded && Math.abs(c.y - (p.y - DEPTH)) < .3, `at ${c.y - p.y}`); const harm = fallHarm(speed); assert.ok(harm > 10 && harm < 30);
    // and there is a way out
    run(thin, c, { x: p.dx * 3, z: p.dz * 3 }, 6); assert.ok(c.y > heightAt(c.x, c.z) - .1); assert.ok(Math.hypot(c.x - p.x, c.z - p.z) > p.r + 6, 'walked up the slope');
    assert.ok(thin.step(dt, { x: p.x + BACK + 1, y: 0, z: p.z, grounded: true }).some(e => 'back' in e)); assert.ok(plates.every(q => !q.off)); makeThin();
  }
});
test('the plates close the whole hollow, and nothing else stands on them', () => {
  makeThin(); for (const p of PANS.filter(p => !p.lake)) for (let a = 0; a < 6.28; a += .05) for (let r = 0; r < p.r; r += .15) { const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; assert.ok(floorAt(x, z, p.y + .1) > p.y - .35, `${x}, ${z}`); }
  for (const s of solids) if (s.kind === 'tree' || s.kind === 'rock') assert.ok(offThin(s.x, s.z)); for (const [x, z] of BULBS) assert.ok(PANS.some(p => Math.abs(heightAt(x, z) - p.y + DEPTH) < .3));
  for (const [x, z] of WORLDS.meadow.plots) assert.ok(offThin(x, z, 4));
});

// Runs from place to place on the lake, given as [along, across]
const cross = (thin, b, way, speed = 4.4) => { const seen = []; for (const [u, v] of way) { const g = spot(LAKE, u, v); for (let i = 0; i < 400 && Math.hypot(g.x - b.x, g.z - b.z) > .35; i++) { const d = Math.hypot(g.x - b.x, g.z - b.z); stepBody(b, { x: (g.x - b.x) / d * speed, z: (g.z - b.z) / d * speed }, dt); seen.push(...thin.step(dt, b)); } } return seen; };
const ROUTE = [[7.5, 4.8], [4, 4.8], [1.4, 2.2], [-.8, 2], [-4.4, 1.4], [-6.5, .6], [-9.5, 0]], from = (u, v) => { const g = spot(LAKE, u, v); return makeBody(g.x, g.z); };
test('ERIS can run across the dry lake to the shelf, and there is no way around it', () => {
  const thin = makeThin(), b = from(9.5, 5); cross(thin, b, ROUTE); assert.ok(Math.hypot(b.x - SHELF.x, b.z - SHELF.z) < SHELF.r + .5 && Math.abs(b.y - LAKE.y) < .2, `at ${b.x}, ${b.y}, ${b.z}`);
  // Walking around the shore from either side ends at the hills
  for (const side of [-1, 1]) { thin.reset(); const w = from(8.6, side * 6); for (let a = .6; a < 3; a += .12) cross(thin, w, [[Math.cos(a) * (LAKE.r + 1.6), side * Math.sin(a) * (LAKE.r + 1.6)]].map(p => p), 3); assert.ok(Math.hypot(w.x - SHELF.x, w.z - SHELF.z) > SHELF.r + .5, `walked around to ${w.x}, ${w.z}`); }
  makeThin();
});
test('ERIS can still get up on the shelf when all the mud along it has gone', () => {
  for (const p of plates) if (p.pan === 0) p.off = true;
  for (const d of [6.8, 7.4, 8, 8.4]) for (let a = Math.PI - .5; a < Math.PI + .51; a += .1) {
    const q = spot(LAKE, Math.cos(a) * d, Math.sin(a) * d), b = makeBody(q.x, q.z); b.y = RIM; for (let t = 0; t < 4 && Math.hypot(b.x - SHELF.x, b.z - SHELF.z) > 1; t += dt) { const x = SHELF.x - b.x, z = SHELF.z - b.z, l = Math.hypot(x, z); stepBody(b, { x: x / l * 3.4, z: z / l * 3.4 }, dt); }
    assert.ok(b.y > LAKE.y - .2 && Math.hypot(b.x - SHELF.x, b.z - SHELF.z) < 1.1, `stuck at ${into(LAKE, b.x, b.z).u.toFixed(1)}, ${into(LAKE, b.x, b.z).v.toFixed(1)}, from ${d}, ${a.toFixed(1)}`);
  } makeThin();
});
test('the heads of the pillars hold, and the pale plates hold less long than the others', () => {
  const thin = makeThin(); for (const p of PILLARS) { const b = makeBody(p.x, p.z); assert.ok(Math.abs(b.y - LAKE.y - .06) < .1); assert.equal(run(thin, b, { x: 0, z: 0 }, 5).length, 0); }
  const timed = holds => { thin.reset(); const q = plates.find(p => p.holds === holds && p.pan === 0 && Math.hypot(p.x - LAKE.x, p.z - LAKE.z) < 6), b = makeBody(q.x, q.z); for (let t = 0; t < 3; t += dt) { stepBody(b, { x: 0, z: 0 }, dt); if (thin.step(dt, b).some(e => e.fall)) return t; } return 9; }; assert.ok(timed(WEAK) < timed(HOLDS) - .3); makeThin();
});
test('falling through the lake lands in the cistern, and its door lets ERIS out, but not in', () => {
  const thin = makeThin(), b = from(1, -2.6); let speed = 0; run(thin, b, { x: 0, z: 0 }, 3, q => { speed = Math.max(speed, q.landed); }); assert.ok(below(b)); const harm = fallHarm(speed); assert.ok(harm > 10 && harm < 25);
  door.off = false; cross(thin, b, [[3, .4], [7.5, 0], [12, 0]], 3); assert.ok(below(b) && atDoor(b), 'the door is shut'); const o = from(13, 0); cross(thin, o, [[8, 0]], 3); assert.ok(!below(o) && atDoor(o), 'from outside too');
  door.off = true; cross(thin, b, [[12, 0], [18, 0]], 3); assert.ok(!below(b) && Math.abs(b.y - heightAt(b.x, b.z)) < .1); assert.ok(Math.hypot(b.x - LAKE.x, b.z - LAKE.z) > LAKE.r + 8, 'walked up the slope'); door.off = false; makeThin();
  assert.deepEqual(makeCistern({ open: true, met: 'x' }).save(), { open: true, met: false, level: 0 }); assert.deepEqual(makeCistern(null).save(), { open: false, met: false, level: 0 });
});
test('wherever the lake breaks, ERIS lands on the floor or on top of the wall, never behind it, and can get out', () => {
  const thin = makeThin(); door.off = true; for (const q of plates.filter(p => p.pan === 0)) {
    thin.reset(); const b = makeBody(q.x, q.z); run(thin, b, { x: 0, z: 0 }, 3); const d = Math.hypot(b.x - LAKE.x, b.z - LAKE.z), where = `${q.x.toFixed(1)}, ${q.z.toFixed(1)} to ${b.x.toFixed(1)}, ${b.y.toFixed(1)}, ${b.z.toFixed(1)}`; if (b.y > RIM - .1) continue;
    assert.ok(d < WALL - .2 || atDoor(b), `fell in behind the wall: ${where}`); assert.ok(b.grounded, where);
    // Around the pillars and out through the door
    const u = (b.x - LAKE.x) * LAKE.dx + (b.z - LAKE.z) * LAKE.dz, v = (b.x - LAKE.x) * LAKE.dz - (b.z - LAKE.z) * LAKE.dx; let best = 0; for (const mid of [[0, 0], [2.6, 0], [u, 0], [0, v]]) { const w = { ...b, solids: b.solids }; cross(thin, w, [mid, [3, .4], [7, 0], [12, 0], [18, 0]], 3); if (!below(w) && w.y > 0) { best = 1; break; } } assert.ok(best, `no way out from ${where}`);
  } door.off = false; makeThin();
});
test('the rain gauge fills when it rains, and sinks back slowly', () => {
  const s = makeCistern(null); for (let t = 0; t < FILLS / 2; t += dt) s.rain(1, dt); assert.ok(Math.abs(s.level - .5) < .03); for (let t = 0; t < 60; t += dt) s.rain(1, dt); assert.equal(s.level, 1); for (let t = 0; t < 60; t += dt) s.rain(0, dt); assert.ok(s.level > .8 && s.level < .9); assert.equal(makeCistern(s.save()).level, s.save().level); assert.equal(makeCistern({ level: 'x' }).level, 0);
});

// ERIS on flat ground for `sec` seconds: everything the hazard did. at(t) is where it is and how fast it goes
const flat = { height: () => 0, sea: () => -9 }, live = (id, at, sec, o = {}) => { const h = HAZARDS[id](), seen = []; for (let t = 0; t < sec; t += dt) for (const e of h.step(dt, { y: 0, vx: 0, vz: 0, ...flat, ...o, ...at(t) })) seen.push({ ...e, t }); return seen; }, hits = seen => seen.filter(e => e.hit);
test('every danger gives a sign before it hurts, and a hit costs less than a bar', () => {
  const inside = { forest: { x: BELLS[0].x + .4, z: BELLS[0].z, vx: 5 }, coast: { x: 10, z: -28 }, ice: VENTS[1], sky: STORMS[0], city: { ...CABLES[0], x: CABLES[0].x + .3 } };
  for (const id in inside) { const p = { x: inside[id].x, z: inside[id].z, vx: inside[id].vx || 0 }, seen = live(id, () => p, 22), hit = hits(seen); assert.ok(hit.length, id); for (const h of hit) { assert.ok(h.hit.costs < 25); assert.ok(seen.some(e => e.sign !== undefined && e.t < h.t && h.t - e.t < 6), `${id} gave no sign`); } assert.ok(seen.find(e => e.sign !== undefined).t < hit[0].t - .3); assert.equal(hits(live(id, () => p, 22, { safe: true })).length, 0); }
});
test('walking past stingbells is safe', () => { const b = BEDS[0]; assert.equal(live('forest', t => ({ x: b.x, z: b.z - 5 + t * 1.8, vz: STING.run - .5 }), 6).length, 0); });
test('a rock breaks the wave for whoever stands behind it, and nowhere else', () => {
  for (const b of BREAKERS) { assert.ok(lee(b.x + 1.4, b.z)); assert.equal(hits(live('coast', () => ({ x: b.x + 1.4, z: b.z }), 25)).length, 0); assert.equal(hits(live('coast', () => ({ x: reefLine(b.z - 2), z: b.z - 2 }), 11)).length, 1); }
  // from one rock to the next there is time to walk between two waves
  for (let i = 1; i < BREAKERS.length; i++) assert.ok(Math.hypot(BREAKERS[i].x - BREAKERS[i - 1].x, BREAKERS[i].z - BREAKERS[i - 1].z) / 3 < WAVE.calm + WAVE.sign);
  assert.equal(hits(live('coast', () => ({ x: reefLine(-28), z: -28, y: WAVE.tall + .2 }), 25)).length, 0, 'or above it');
});
test('beside a steam vent it is warm and safe', () => { const v = VENTS[0], x = v.x + VENT.r + .4; assert.ok(warmAt(x, v.z)); assert.equal(hits(live('ice', () => ({ x, z: v.z }), 20)).length, 0); assert.ok(!warmAt(v.x + VENT.warm + .1, v.z)); });
test('lightning strikes where ERIS was, and an old rod takes it', () => {
  for (const s of STORMS) { const seen = live('sky', () => ({ x: s.rod.x + .9, z: s.rod.z }), 20); assert.equal(hits(seen).length, 0); assert.ok(seen.some(e => e.go >= 0)); }
  const s = STORMS[0]; assert.equal(hits(live('sky', t => ({ x: s.x + Math.sin(t * 1.2) * 3, z: s.z + 1.5 }), 20)).length, 0, 'moving on is enough'); assert.ok(BOLT.sign > 1);
});
test('a torn cable is safe while it is dark, and harmless a step away on dry stone', () => {
  const c = CABLES[0], wet = { sea: () => .8 }, seen = live('city', () => ({ x: c.x + 1.5, z: c.z }), 20, wet), on = seen.filter(e => e.go === 0); assert.ok(on.length > 2); for (const h of hits(seen)) assert.ok(on.some(e => h.t >= e.t && h.t < e.t + 1.6)); assert.ok(hits(seen).length); assert.equal(hits(live('city', () => ({ x: c.x + 1.5, z: c.z }), 20)).length, 0);
});
test('the dangers stand on clear ground, off the base, the plots and the way in', () => {
  const at = { forest: BEDS, coast: BREAKERS, ice: VENTS, sky: STORMS, city: CABLES }; for (const id in at) for (const p of at[id]) {
    const { base, solids, heightAt: h } = LANDS[id]; assert.ok(Math.hypot(p.x - base.x, p.z - base.z) > 12, `${id} ${p.x}, ${p.z}`); for (const [x, z] of WORLDS[id].plots) assert.ok(offHazard(id, x, z), `${id} plot ${x}, ${z}`); assert.ok(solids.every(s => s.off || !['tree', 'rock'].includes(s.kind) || offHazard(id, s.x, s.z))); assert.ok(Math.abs(h(p.x + .5, p.z) - h(p.x - .5, p.z)) < .7);
  }
});
