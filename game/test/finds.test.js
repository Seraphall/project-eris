import test from 'node:test';
import assert from 'node:assert/strict';
import { enter } from '../src/land.js';
import { TALL, covers, makeBody, stepBody } from '../src/physics.js';
import { POOLS, RING, inPool } from '../src/finds.js';
import { FOREST, ICEWORLD, MEADOW } from '../src/entries.js';
import { PONDS, VALLEY } from '../src/level.js';
import { LAKE } from '../src/areas/gorge.js';
import { FOREST_LAND } from '../src/night/level.js';
import { ICE_LAND, ice } from '../src/ice/level.js';

const DT = 1 / 60, LANDS = { meadow: VALLEY, forest: FOREST_LAND, ice: ICE_LAND }, LOGS = { meadow: MEADOW, forest: FOREST, ice: ICEWORLD };
const go = (b, x, z, sec, more = {}) => { let low = 99; for (let t = 0; t < sec; t += DT) { const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz) || 1, v = Math.min(3.5, d * 4); stepBody(b, { x: dx / d * v, z: dz / d * v, hold: !!more.hold, jump: !!more.jump && Math.round(t * 60) % 40 === 0 }, DT); low = Math.min(low, b.y); } return low; };
const rims = (p, land) => [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ x: p.x + Math.sin(i * Math.PI / 4) * (p.r + .9), z: p.z + Math.cos(i * Math.PI / 4) * (p.r + .9) })).filter(q => !land.solids.some(s => !s.off && s !== ice && covers(s, q.x, q.z, .3)));
for (const id in POOLS) test(`the deep hole on ${id} takes the dive seal, and ERIS always gets out again`, () => {
  const p = POOLS[id], land = LANDS[id]; enter(land); ice.off = true; assert.ok(LOGS[id].some(e => e.id === p.id)); assert.ok(land.heightAt(p.x, p.z) < p.top - p.deep + .4); const from = rims(p, land); assert.ok(from.length > 4);
  for (const s of land.solids) if (s !== ice && !s.off && s.y0 < p.top) assert.ok(!covers(s, p.x, p.z, p.r - .3), `${s.kind} stands in it`);
  for (const q of from) {
    assert.ok(land.heightAt(q.x, q.z) > p.top - .95, 'the rim can be stood on'); const no = makeBody(q.x, q.z); assert.ok(go(no, p.x, p.z, 5) > p.top - 1.35, 'floats without it'); go(no, q.x, q.z, 3, { jump: true }); assert.ok(!inPool(p, no.x, no.z), 'and can walk away');
    const b = makeBody(q.x, q.z); b.diver = true; go(b, p.x, p.z, 7); assert.ok(b.y < p.top - p.deep + .5 && b.swimming, `reaches the bottom: ${b.y}`); go(b, p.x, p.z, 4, { hold: true }); go(b, q.x, q.z, 5, { hold: true, jump: true }); assert.ok(!inPool(p, b.x, b.z) && !b.swimming && b.y > p.top - 1, `out again: ${b.x}, ${b.y}, ${b.z}`);
  }
  const fall = makeBody(p.x + .4, p.z); fall.y = p.top + 6; assert.ok(go(fall, p.x, p.z, 3) > p.top - 1.35, 'also when it drops in from above'); ice.off = false;
});
test('under ice the hole on Hoarfell is closed', () => { enter(ICE_LAND); ice.off = false; const p = POOLS.ice, b = makeBody(p.x + p.r + 1, p.z); b.diver = true; assert.ok(go(b, p.x, p.z, 5) > -.1); });
test('the lake behind the dam and the hole in it share a surface', () => { assert.ok(Math.abs(POOLS.meadow.top - LAKE.y) < .01); assert.ok(TALL); });
test('the ring of seeds in Sedgemere lies in the open, and ERIS can walk there', () => {
  const { heightAt, solids, base } = VALLEY; assert.ok(MEADOW.some(e => e.id === 'latebloom')); let lo = 99, hi = -99; for (let a = 0; a < 6.3; a += .3) { const y = heightAt(RING.x + Math.sin(a) * RING.r, RING.z + Math.cos(a) * RING.r); lo = Math.min(lo, y); hi = Math.max(hi, y); } assert.ok(hi - lo < .5);
  assert.ok(solids.every(s => Math.hypot(s.x - RING.x, s.z - RING.z) > RING.r + (s.r || Math.hypot(s.hx, s.hz)))); for (const p of PONDS) assert.ok(Math.hypot(p.x - RING.x, p.z - RING.z) > p.r + 3);
  const S = .5, seen = new Set(), todo = [[Math.round((base.x - 3) / S), Math.round((base.z + 6) / S)]]; let there = false; while (todo.length && !there) { const [i, k] = todo.pop(), n = `${i},${k}`, x = i * S, z = k * S; if (seen.has(n) || Math.hypot(x, z) > 50) continue; seen.add(n); there = Math.hypot(x - RING.x, z - RING.z) < 1.5; for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a * S, Z = z + c * S; if (Math.abs(heightAt(X, Z) - heightAt(x, z)) < S && !solids.some(s => !s.off && covers(s, X, Z, .24))) todo.push([i + a, k + c]); } } assert.ok(there);
});
