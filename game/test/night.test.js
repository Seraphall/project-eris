import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE, BEHIND, COURT, EDGE, EYES, FOREST_LAND, GROVES, HIGH, HOLE, LAMPS, MIRRORS, STEPS, STONES, TOP, WELL, heightAt, open, place, solids } from '../src/night/level.js';
import { makeLight } from '../src/night/light.js';
import { enter } from '../src/land.js';
import { covers, makeBody, stepBody } from '../src/physics.js';

enter(FOREST_LAND);
const DT = 1 / 60, fresh = () => makeLight({ mirrors: MIRRORS, eyes: EYES, behind: BEHIND, well: WELL }), wait = (l, sec = 12) => { const out = []; for (let t = 0; t < sec; t += .05) out.push(...l.step(.05)); return out; };
const point = (l, m, stop) => { for (let i = 0; i < 4 && l.turn[m] !== stop; i++) l.click(m); assert.equal(l.turn[m], stop, `${m} would not turn to ${stop}`); };
function run(b, to, speed, sec, jump = () => false) {
  for (let t = 0; t < sec; t += DT) { const dx = to[0] - b.x, dz = to[1] - b.z, d = Math.hypot(dx, dz) || 1e-6, v = Math.min(speed, d * 8); if (d < .1 && b.grounded) break; stepBody(b, { x: dx / d * v, z: dz / d * v, jump: jump(b), hold: true }, DT); }
  return b;
}
const drop = (x, z) => { const b = makeBody(x, z); for (let i = 0; i < 60; i++) stepBody(b, { x: 0, z: 0 }, DT); return b; };

test('the lamps stay on until an eye sees the beam, and come back when it is turned away', () => {
  const l = fresh(); wait(l); assert.equal(l.lit.near, 1); assert.equal(l.beams.length, 0);
  l.open = true; wait(l); assert.equal(l.lit.near, 1); assert.equal(l.beams.length, 2);
  point(l, 'm1', 1); wait(l); assert.ok(l.dark('near')); assert.ok(l.reached.m2);
  point(l, 'm1', 0); wait(l); assert.equal(l.lit.near, 1); assert.ok(!l.reached.m2);
});
test('the middle mirror is held while its grove is lit', () => { const l = fresh(); l.click('m2'); assert.equal(l.turn.m2, 0); });
test('one beam cannot darken both far groves, whatever way the mirrors face', () => {
  for (let i = 0; i < 81; i++) { const l = fresh(); Object.assign(l, { open: true, raised: true }); Object.assign(l.turn, { m1: i % 3, m2: Math.floor(i / 3) % 3, m3: Math.floor(i / 9) % 3, m4: Math.floor(i / 27) }); wait(l); assert.ok(!l.healed); }
});
test('the whole puzzle can be solved from a new game', () => {
  const l = fresh(), seen = []; l.open = true; point(l, 'm1', 1); seen.push(...wait(l)); point(l, 'm2', 1); wait(l); point(l, 'm3', 1); seen.push(...wait(l)); assert.ok(l.dark('west') && !l.dark('east'));
  l.prism = true; l.raised = true; wait(l); point(l, 'm4', 2); seen.push(...wait(l)); assert.ok(l.healed); assert.deepEqual(seen.filter(e => e.grove).map(e => e.grove), ['near', 'west', 'east']); assert.equal(seen.filter(e => e.healed).length, 1);
  point(l, 'm1', 0); wait(l); assert.ok(GROVES.every(g => l.dark(g.id)), 'healed groves stay dark');
});
test('a save keeps the puzzle where it was', () => {
  const l = fresh(); l.open = true; point(l, 'm1', 1); wait(l); point(l, 'm2', 1); wait(l); l.have = true;
  const k = fresh(); k.load(JSON.parse(JSON.stringify(l.save()))); assert.deepEqual(k.save(), l.save()); assert.ok(k.reached.m3);
  const d = fresh(); d.load({ turn: { m1: 9, m2: 'x' }, open: 1 }); assert.deepEqual(d.turn, { m1: 0, m2: 0, m3: 0, m4: 0 }); d.load(undefined); assert.equal(d.open, false);
});
test('beams stay clear of the ground, trees and lamps', () => {
  const lines = [[{ ...WELL, h: .78 }, MIRRORS.m1], ...Object.values(MIRRORS).flatMap(m => m.stops.map(s => [m, s])), ...Object.keys(EYES).map(k => [EYES[k], BEHIND[k]])];
  for (const [a, b] of lines) { const d = Math.hypot(b.x - a.x, b.z - a.z); for (let i = 0; i <= 20; i++) { const k = i / 20, x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k, y = a.y + (a.h || HIGH) + (b.y + HIGH - a.y - (a.h || HIGH)) * k; assert.ok(y > heightAt(x, z) + .9, `buried at ${x},${z}`); if (k * d > 1.5 && (1 - k) * d > 1.5) for (const s of solids) if (['tree', 'lamp', 'stone', 'rock', 'mirror', 'eye'].includes(s.kind)) assert.ok(s.y1 < y - .1 || Math.hypot(x - s.x, z - s.z) > s.r, `${s.kind} in the way at ${x},${z}`); } }
});
test('ERIS can walk from the base to every machine and the burrow', () => {
  // flood fill on a half-metre grid, moving only where the slope can be walked and nothing solid stands
  const S = .5, key = (i, j) => `${i},${j}`, free = (x, z) => Math.hypot(x, z) < EDGE && !solids.some(s => covers(s, x, z, .3)), seen = new Set(), q = [[Math.round((BASE.x - 3) / S), Math.round((BASE.z + 4) / S)]];
  while (q.length) { const [i, j] = q.pop(); if (seen.has(key(i, j))) continue; seen.add(key(i, j)); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = (i + a) * S, z = (j + b) * S; if (free(x, z) && Math.abs(heightAt(x, z) - heightAt(i * S, j * S)) < S * .95) q.push([i + a, j + b]); } }
  for (const [name, p] of [...Object.entries(MIRRORS), ...Object.entries(EYES), ['burrow', HOLE], ...LAMPS.map(l => ['lamp', l]), ...STONES.map(s => ['stone', s])]) { let ok = false; for (let a = 0; a < 6.3; a += .3) if (seen.has(key(Math.round((p.x + Math.cos(a) * 1.8) / S), Math.round((p.z + Math.sin(a) * 1.8) / S)))) ok = true; assert.ok(ok, `cannot reach ${name}`); }
});
test('the ruins can be climbed to the moonwell and the tablet', () => {
  const start = place(-1.2, 7.4), b = drop(...start); const ways = STEPS.map(([x, z, h], i) => [i === 4 ? [1.8, .3] : i === 5 ? [-4, .3] : [x, z], h]);
  ways.forEach(([p, h], i) => {
    if (i === 5) run(b, place(-1.9, 1.6), 1.5, 5, () => false);
    const to = place(...p); run(b, to, 3.4, 4, q => { const d = Math.hypot(to[0] - q.x, to[1] - q.z), ux = (to[0] - q.x) / d, uz = (to[1] - q.z) / d, stand = solids.find(s => s.kind === 'block' && covers(s, q.x, q.z)); return q.grounded && (stand ? !covers(stand, q.x + ux * .2, q.z + uz * .2) : d < 2.2); });
    assert.ok(Math.abs(b.y - COURT.y - h) < .05, `step ${i} wanted ${h}, got ${b.y - COURT.y}`);
  });
  assert.equal(STEPS[4][2], TOP);
});
test('the hills keep ERIS in the forest', () => {
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, b = drop(Math.cos(a) * 38, Math.sin(a) * 38); run(b, [Math.cos(a) * 90, Math.sin(a) * 90], 4.6, 20, () => true); assert.ok(Math.hypot(b.x, b.z) < EDGE - 3, `escaped to ${Math.hypot(b.x, b.z)} heading ${a}`); }
});
test('nothing grows on the base', () => { assert.ok(!open(BASE.x, BASE.z)); });
