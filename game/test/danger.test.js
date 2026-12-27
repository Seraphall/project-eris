import test from 'node:test';
import assert from 'node:assert/strict';
import { KINDS, REST, makeRage } from '../src/danger/temper.js';
import { BACK, BULBS, DEPTH, HOLDS, PANS, makeThin, offThin, plates } from '../src/danger/thin.js';
import { fallHarm } from '../src/battery.js';
import { VALLEY, heightAt, solids } from '../src/level.js';
import { floorAt, makeBody, stepBody } from '../src/physics.js';
import { WORLDS } from '../src/nature/worlds.js';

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
test('hostile animals live on open ground, away from the base, each other and thin ground', () => {
  for (const id in WORLDS) for (const [k, b] of Object.entries(WORLDS[id].beasts)) if (b.way === 'fierce') {
    assert.ok(KINDS[k]); assert.equal(b.homes.length, b.n);
    if (id === 'meadow') for (const [x, z] of b.homes) { assert.ok(Math.hypot(x - VALLEY.base.x, z - VALLEY.base.z) > 18); assert.ok(offThin(x, z)); assert.ok(solids.every(s => s.type !== 'cyl' || Math.hypot(x - s.x, z - s.z) > s.r + 1.5), `${x}, ${z}`); }
  }
});

const run = (thin, body, wish, sec) => { const seen = []; for (let t = 0; t < sec; t += dt) { stepBody(body, wish, dt); seen.push(...thin.step(dt, body)); } return seen; };
test('thin ground carries ERIS at a run, and breaks under it when it stands still', () => {
  for (const p of PANS) {
    const thin = makeThin(), b = makeBody(p.x - p.dz * 6.5, p.z + p.dx * 6.5); const seen = run(thin, b, { x: p.dz * 5, z: -p.dx * 5 }, 2.6); assert.ok(!seen.some(e => e.fall), 'it held'); assert.ok(b.y > p.y - 1.5);
    thin.reset(); const c = makeBody(p.x, p.z); assert.ok(Math.abs(c.y - p.y) < .1); let high = c.y; const fell = run(thin, c, { x: 0, z: 0 }, HOLDS + 2); assert.ok(fell.some(e => e.crack !== undefined) && fell.some(e => e.fall)); assert.ok(c.grounded && Math.abs(c.y - (p.y - DEPTH)) < .3, `at ${c.y - p.y}`); const harm = fallHarm(high - c.y); assert.ok(harm > 10 && harm < 30);
    // and there is a way out
    run(thin, c, { x: p.dx * 3, z: p.dz * 3 }, 6); assert.ok(c.y > heightAt(c.x, c.z) - .1); assert.ok(Math.hypot(c.x - p.x, c.z - p.z) > p.r + 6, 'walked up the slope');
    assert.ok(thin.step(dt, { x: p.x + BACK + 1, y: 0, z: p.z, grounded: true }).some(e => 'back' in e)); assert.ok(plates.every(q => !q.off)); makeThin();
  }
});
test('the plates close the whole hollow, and nothing else stands on them', () => {
  makeThin(); for (const p of PANS) for (let a = 0; a < 6.28; a += .05) for (let r = 0; r < p.r; r += .15) { const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; assert.ok(floorAt(x, z, p.y + .1) > p.y - .35, `${x}, ${z}`); }
  for (const s of solids) if (s.kind === 'tree' || s.kind === 'rock') assert.ok(offThin(s.x, s.z)); for (const [x, z] of BULBS) assert.ok(PANS.some(p => Math.abs(heightAt(x, z) - p.y + DEPTH) < .3));
  for (const [x, z] of WORLDS.meadow.plots) assert.ok(offThin(x, z, 4));
});
