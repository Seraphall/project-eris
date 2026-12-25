import test from 'node:test';
import assert from 'node:assert/strict';
import { enter } from '../src/land.js';
import { covers, makeBody, stepBody, topAt } from '../src/physics.js';
import { inArea } from '../src/areas/area.js';
import { VALLEY } from '../src/level.js';
import * as G from '../src/areas/gorge.js';

const DT = 1 / 60;
const drop = (land, x, z, o = {}) => { enter(land); const b = makeBody(x, z); Object.assign(b, o); for (let i = 0; i < 30; i++) stepBody(b, { x: 0, z: 0 }, DT); return b; };
// Walks to each point in turn. Returns the body, wherever it ended.
function walk(b, points, { speed = 3, sec = 20, near = .5, jump } = {}) { for (const [x, z] of points) for (let t = 0; t < sec; t += DT) { const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz); if (d < near) break; stepBody(b, { x: dx / d * speed, z: dz / d * speed, jump: jump?.(b), hold: true }, DT); } return b; }
const hold = (b, wish, sec, until) => { for (let t = 0; t < sec; t += DT) { stepBody(b, { ...wish, hold: true }, DT); if (until?.(b)) return true; } return !until; };
const ALL = { climber: true, glider: true, diver: true }, rng = s => () => (s = s * 16807 % 2147483647) / 2147483647;
// Tries hard to get into an area whose way in is shut, with every upgrade that moves ERIS
function siege(land, A, from, n = 14) {
  const rnd = rng(5); for (let i = 0; i < n; i++) { const b = drop(land, from[0] + (rnd() - .5) * 4, from[1] + (rnd() - .5) * 4, ALL); let w = { x: 0, z: 0 }; for (let t = 0; t < 1500; t++) { if (t % 40 === 0) { const a = Math.atan2(A.x - b.x, A.z - b.z) + (rnd() - .5) * 2.4; w = { x: Math.sin(a) * 4.6, z: Math.cos(a) * 4.6 }; } stepBody(b, { ...w, jump: rnd() < .05, hold: rnd() < .8 }, DT); assert.ok(!inArea(A, b, -3), `got in at ${b.x.toFixed(1)}, ${b.y.toFixed(1)}, ${b.z.toFixed(1)}`); } }
}
// Runs about inside an area at random. ERIS must stay in it, and never end up inside something or under the ground.
function roam(land, A, solids, n = 12, start) {
  const rnd = rng(9); for (let i = 0; i < n; i++) { const b = drop(land, A.x + (rnd() - .5) * A.r, A.z + (rnd() - .5) * A.r, { ...ALL, diver: false, ...start }); if (solids.some(q => covers(q, b.x, b.z, .3))) continue; let w = { x: 0, z: 0 }; for (let t = 0; t < 1500; t++) { if (t % 45 === 0) { const a = rnd() * 6.283; w = { x: Math.sin(a) * 4.6, z: Math.cos(a) * 4.6 }; } stepBody(b, { ...w, jump: rnd() < .03, hold: true }, DT); assert.ok(Number.isFinite(b.x + b.y + b.z)); assert.ok(b.y >= land.heightAt(b.x, b.z) - .02, 'under the ground'); assert.ok(b.y < A.y + A.wall + 6, `out over the cliffs at ${b.x.toFixed(1)}, ${b.y.toFixed(1)}, ${b.z.toFixed(1)}`); if (!b.grip && !b.carry) for (const q of solids) if (covers(q, b.x, b.z, -.1)) assert.ok(b.y >= topAt(q, b.x, b.z) - .2 || b.y + 1.6 <= q.y0 + .2, `inside ${q.kind}`); } }
}

// --- Sedgemere: the old headwater
test('the gorge is shut until its door hears the note, and can be walked into after that', () => {
  G.door.off = false; siege(VALLEY, G.GORGE, [10.4, -45]); G.door.off = true;
  const b = walk(drop(VALLEY, 11.5, -42), [...G.GORGE.pass, [0, -74]]); assert.ok(inArea(G.GORGE, b, -4), `stuck at ${b.x}, ${b.z}`); walk(b, [...G.GORGE.pass].reverse()); assert.ok(b.z > -44, `and back to ${b.z}`);
});
test('nobody climbs out of the gorge, over the dam or into a wall', () => { for (const id in G.panels) G.panels[id].holds = undefined; roam(VALLEY, G.GORGE, G.gorgeSolids); });
test('the first dam can be climbed from every way its wheels can stand, and never without turning one twice', () => {
  const { WALLS, WHEELS, makeFalls } = G, id = 'GPQ';
  const solve = (from, wheels) => { const seen = new Set([from + wheels]), q = [[from, wheels, '']]; while (q.length) { const [at, w, how] = q.shift(); if (at === 'T') return how; const f = makeFalls({ wheels: w }), go = (to, next, step) => { if (!seen.has(to + next)) { seen.add(to + next); q.push([to, next, how + step]); } }; go(at, w.map((v, i) => i === id.indexOf(at) ? 1 - v : v), '*'); for (const k in WALLS) if (!f.wet(k) && WALLS[k].joins.includes(at)) go(WALLS[k].joins.replace(at, ''), w, k); if (at !== 'G') go('G', w, 'v'); } return null; };
  for (let n = 0; n < 8; n++) for (const at of id) assert.ok(solve(at, [n & 1, n >> 1 & 1, n >> 2 & 1]), `stuck at ${at} with ${n}`); assert.ok(solve('G', [0, 0, 0]).length >= 10); assert.equal(WHEELS.length, 3);
});
test('ERIS can climb the dam with the wheels as they have to stand, and slips where water runs', () => {
  const f = G.makeFalls({}); G.door.off = true; for (const id in G.panels) G.panels[id].holds = () => !f.wet(id); const { DAM, SILLS } = G, N = { x: 0, z: -3 }, at = (b, x, z) => walk(b, [[DAM.x + x, DAM.z + z]], { near: .15, speed: 2, sec: 6 });
  const b = drop(VALLEY, -7, DAM.z + 5, { climber: true }); hold(b, N, 3); assert.ok(!b.grip && b.y < DAM.y + .3, 'a is wet'); f.turn(0); assert.ok(hold(b, N, 6, q => q.grounded && q.y > DAM.y + 4.5), 'up a to P');
  at(b, -5, 1.6); hold(b, N, 1); assert.ok(!b.grip, 'c is wet'); f.turn(1);
  hold(b, N, 2.4); assert.ok(b.grip?.wall, 'on c'); assert.ok(b.y > DAM.y + SILLS.Q.top, `high enough: ${b.y - DAM.y}`); hold(b, { x: 3, z: 0 }, 12, q => q.x > 5); assert.ok(b.x > 5, `along c to ${b.x}`); hold(b, { x: 0, z: 3 }, 3, q => q.grounded); assert.ok(b.grounded && Math.abs(b.y - DAM.y - SILLS.Q.top) < .1, `on Q at ${b.y - DAM.y}`);
  f.turn(2); at(b, 7, 2); hold(b, { x: 0, z: 3 }, 2); assert.ok(b.y < DAM.y + 1, 'down again'); f.turn(0); at(b, 7, 5); assert.ok(hold(b, N, 8, q => q.grounded && q.y > DAM.y + 6), 'up b to Q'); f.turn(2);
  at(b, 5, 1.6); hold(b, N, 1.2); assert.ok(b.grip?.wall); hold(b, { x: -3, z: 0 }, 12, q => q.x < -5); hold(b, { x: 0, z: 3 }, 3, q => q.grounded); assert.ok(b.grounded && Math.abs(b.y - DAM.y - SILLS.P.top) < .1); at(b, -7.6, 1.8); assert.ok(hold(b, N, 9, q => q.grounded && q.y > DAM.y + DAM.top - .1), `up d to ${b.y - DAM.y}`);
});
test('saves of the dam keep what was done, and damaged ones start over', () => { const f = G.makeFalls({}); f.turn(1); f.door = true; assert.deepEqual(G.makeFalls(JSON.parse(JSON.stringify(f.save()))).save(), f.save()); for (const bad of [null, 5, 'x', [], { wheels: 'no' }, { wheels: [7, null] }]) assert.deepEqual(G.makeFalls(bad).wheels, [0, 0, 0]); });
