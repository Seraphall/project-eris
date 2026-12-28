import test from 'node:test';
import assert from 'node:assert/strict';
import { enter, land } from '../src/land.js';
import { covers, makeBody, stepBody, topAt } from '../src/physics.js';
import { inArea, joinRise } from '../src/areas/area.js';
import { VALLEY } from '../src/level.js';
import { FOREST_LAND } from '../src/night/level.js';
import * as G from '../src/areas/gorge.js';
import * as C from '../src/areas/crown.js';
import { COAST_LAND } from '../src/coast/level.js';
import * as S from '../src/areas/cove.js';
import { ICE_LAND } from '../src/ice/level.js';
import * as L from '../src/areas/locks.js';
import * as K from '../src/sky/level.js';
import * as R from '../src/areas/rings.js';
import { POOLS } from '../src/finds.js';
import * as CITY from '../src/city/level.js';
import * as D from '../src/areas/deep.js';
const { CITY_LAND } = CITY;

const DT = 1 / 60;
const BELLS5 = Array(5).fill(0);
const drop = (land, x, z, o = {}) => { enter(land); const b = makeBody(x, z); Object.assign(b, o); for (let i = 0; i < 30; i++) stepBody(b, { x: 0, z: 0 }, DT); return b; };
// Walks to each point in turn. Returns the body, wherever it ended.
function walk(b, points, { speed = 3, sec = 20, near = .5, jump } = {}) { for (const [x, z] of points) for (let t = 0; t < sec; t += DT) { const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz); if (d < near) break; stepBody(b, { x: dx / d * speed, z: dz / d * speed, jump: jump?.(b), hold: true }, DT); } return b; }
const hold = (b, wish, sec, until) => { for (let t = 0; t < sec; t += DT) { stepBody(b, { ...wish, hold: true }, DT); if (until?.(b)) return true; } return !until; };
const ALL = { climber: true, glider: true, diver: true }, rng = s => () => (s = s * 16807 % 2147483647) / 2147483647;
// Tries hard to get into an area whose way in is shut, with every upgrade that moves ERIS
function siege(land, A, from, can = ALL, n = 14) {
  const rnd = rng(5); for (let i = 0; i < n; i++) { const b = drop(land, from[0] + (rnd() - .5) * 4, from[1] + (rnd() - .5) * 4, can); let w = { x: 0, z: 0 }; for (let t = 0; t < 1500; t++) { if (t % 40 === 0) { const a = Math.atan2(A.x - b.x, A.z - b.z) + (rnd() - .5) * 2.4; w = { x: Math.sin(a) * 4.6, z: Math.cos(a) * 4.6 }; } stepBody(b, { ...w, jump: rnd() < .05, hold: rnd() < .8 }, DT); assert.ok(!inArea(A, b, -3), `got in at ${b.x.toFixed(1)}, ${b.y.toFixed(1)}, ${b.z.toFixed(1)}`); } }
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
test('ERIS can get back out of the lake behind the dam from anywhere in it, with jumps alone', () => {
  const { DAM, LAKE } = G, HOLE = POOLS.meadow; for (let x = -11; x <= 11; x += 2) for (let z = DAM.z - 12; z <= DAM.z - 3; z += 1.5) {
    const b = drop(VALLEY, x, z), deep = Math.hypot(x - HOLE.x, z - HOLE.z) < HOLE.r; assert.ok(deep || b.y > LAKE.y - .6, `a hole at ${x}, ${z}: ${b.y}`); let n = 0; const out = hold(b, { get x() { return Math.abs(b.x) < HOLE.r + .6 && b.z < HOLE.z + HOLE.r ? (b.x < 0 ? -3 : 3) : b.x > 10 ? -1 : b.x < -10 ? 1 : 0; }, z: 3, get jump() { return n++ % 50 === 0; } }, 14, q => q.grounded && q.y > DAM.y + DAM.top - .1 && q.z > DAM.z - 2.7); assert.ok(out, `stuck from ${x}, ${z} at ${b.z}`);
  }
});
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
  f.turn(2); at(b, 7, 2); hold(b, { x: 0, z: 3 }, 1); assert.ok(b.grip?.wall, 'swings down onto b'); hold(b, { x: 0, z: 3 }, 5); assert.ok(b.y < DAM.y + 1, 'down again'); f.turn(0); at(b, 7, 5); assert.ok(hold(b, N, 8, q => q.grounded && q.y > DAM.y + 6), 'up b to Q'); f.turn(2);
  at(b, 5, 1.6); hold(b, N, 1.2); assert.ok(b.grip?.wall); hold(b, { x: -3, z: 0 }, 12, q => q.x < -5); hold(b, { x: 0, z: 3 }, 3, q => q.grounded); assert.ok(b.grounded && Math.abs(b.y - DAM.y - SILLS.P.top) < .1); at(b, -7.6, 1.8); assert.ok(hold(b, N, 9, q => q.grounded && q.y > DAM.y + DAM.top - .1), `up d to ${b.y - DAM.y}`);
});
test('saves of the dam keep what was done, and damaged ones start over', () => { const f = G.makeFalls({}); f.turn(1); f.door = true; assert.deepEqual(G.makeFalls(JSON.parse(JSON.stringify(f.save()))).save(), f.save()); for (const bad of [null, 5, 'x', [], { wheels: 'no' }, { wheels: [7, null] }]) assert.deepEqual(G.makeFalls(bad).wheels, [0, 0, 0]); });

// --- Gloamwold: the last crown
const crownWalk = b => walk(b, [...C.CROWN.pass.slice(1)], { speed: 3, sec: 12 });
test('the wall of roots stops everyone without grips, and lets everyone with them through, both ways', () => {
  siege(FOREST_LAND, C.CROWN, [4.6, 46], { glider: true, diver: true }); const b = crownWalk(drop(FOREST_LAND, 5.4, 43, { climber: true })); assert.ok(inArea(C.CROWN, b, -3), `stuck at ${b.x}, ${b.z}`); walk(b, [...C.CROWN.pass].reverse()); assert.ok(b.z < 42, `and back to ${b.z}`);
});
test('nobody climbs out of the crown or into a tree', () => roam(FOREST_LAND, C.CROWN, C.crownSolids));
test('the tall crowntree can be climbed around its sap', () => {
  const { TREE, SAP } = C, a0 = SAP[0].at + 1.2, b = drop(FOREST_LAND, TREE.x + Math.sin(a0) * 4, TREE.z + Math.cos(a0) * 4, { climber: true }), a = () => Math.atan2(b.x - TREE.x, b.z - TREE.z), push = (up, side) => { const q = a(); return { x: -Math.sin(q) * up + Math.cos(q) * side, z: -Math.cos(q) * up - Math.sin(q) * side }; };
  const go = (up, side, sec, until) => { for (let t = 0; t < sec; t += DT) { stepBody(b, { ...push(up, side), hold: true }, DT); if (until()) return true; } return false; };
  assert.ok(!go(3, 0, 6, () => b.y > TREE.y + 5), 'sap gives no hold'); assert.ok(b.grip, 'and nobody falls off for touching it');
  for (const s of SAP) { const off = () => Math.atan2(Math.sin(s.at - a()), Math.cos(s.at - a())); go(3, 0, 6, () => b.y > TREE.y + s.y - 1.25); assert.ok(go(0, Math.sign(off()) * 2, 14, () => Math.abs(off()) < .12), `round to the gap at ${s.y}, ${off().toFixed(2)} away, y ${(b.y - TREE.y).toFixed(1)}`); assert.ok(go(3, 0, 6, () => b.y > TREE.y + s.y + s.tall - .6), `through the gap at ${s.y}`); }
  assert.ok(go(3, 0, 6, () => b.grounded && b.y > TREE.y + TREE.top - .1), 'on top');
});
test('a glide goes from each crowntree to the next lower one, and the highest needs the glider', () => {
  const T = [{ ...C.TREE }, ...C.STUMPS], fly = (i, j, o) => { const p = T[i], q = T[j], d = Math.hypot(q.x - p.x, q.z - p.z), ux = (q.x - p.x) / d, uz = (q.z - p.z) / d, b = drop(FOREST_LAND, p.x + ux * (p.r - .5), p.z + uz * (p.r - .5), o); b.y = p.y + p.top; b.grounded = true; stepBody(b, { x: ux * 4.6, z: uz * 4.6, jump: true, hold: true }, DT); for (let t = 0; t < 8 && !b.grounded; t += DT) { const left = Math.hypot(q.x - b.x, q.z - b.z), over = left < q.r - .4; stepBody(b, { x: over ? 0 : ux * 4.6, z: over ? 0 : uz * 4.6, hold: true, jump: o.glider && (over ? b.gliding : !b.gliding && b.vy < 0 && left > q.r) }, DT); } return b.y > q.y + q.top - .1 && Math.hypot(b.x - q.x, b.z - q.z) < q.r + .3; };       // the lantern's own roof counts
  for (const [i, j] of [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [2, 3], [3, 4]]) assert.ok(fly(i, j, { glider: true }), `${i} to ${j}`); assert.ok(!fly(0, 1, { climber: true }), 'a jump alone falls short');
});
test('every way the lanterns can be left has a way to dark, and one glide around is enough', () => {
  const lit = s => s.lit.map(Number).join(''), seen = new Map(); for (let n = 0; n < 32; n++) { const s = C.makeLanterns({}); for (let i = 0; i < 5; i++) if (n >> i & 1) s.touch(i); seen.set(lit(s), n); } assert.equal(seen.size, 31, 'touches undo each other, and only the state past the dark one is out of reach, because dark is the end');
  const s = C.makeLanterns({}); assert.ok(!s.touch(0) && !s.touch(1) && s.touch(3) && s.done); s.touch(2); assert.ok(!s.lit.some(Boolean), 'dark for good');
});
test('saves of the lanterns keep what was done, and damaged ones start over', () => { const s = C.makeLanterns({}); s.touch(2); assert.deepEqual(C.makeLanterns(JSON.parse(JSON.stringify(s.save()))).save(), s.save()); for (const bad of [null, 5, 'x', [], { lit: 'no' }]) assert.deepEqual(C.makeLanterns(bad).lit, Array(5).fill(true)); });

// --- Stillsound: the cove no horn can reach
test('the cove can only be reached under water, and swum into and out of', () => {
  siege(COAST_LAND, S.COVE, [62, -27], { climber: true, glider: true }); const swim = (b, pts) => { for (const [x, z, y] of pts) for (let t = 0; t < 25; t += DT) { const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz); if (d < 1) break; stepBody(b, { x: dx / d * 3, z: dz / d * 3, hold: b.y < y + .8 }, DT); } return b; }, path = [[62, -30, -3], ...S.COVE.pass, [84, -6, -2], [84, -2, 0]];
  const b = swim(drop(COAST_LAND, 52, -22, { diver: true }), path); assert.ok(inArea(S.COVE, b, -4), `stuck at ${b.x}, ${b.y}, ${b.z}`); swim(b, [...path].reverse()); assert.ok(b.x < 64, `and back to ${b.x}`);
});
test('nobody climbs out of the cove or into its rocks', () => roam(COAST_LAND, S.COVE, S.coveSolids));
test('the last bell can be reached with two jumps', () => { const [[x1, z1, , h1], [x2, z2, , h2]] = S.LEDGES, { x: cx, z: cz, y } = S.COVE, b = drop(COAST_LAND, cx + x1 - .6, cz + z1 - 3); let j = 0; const up = (x, z, h) => { for (let t = 0; t < 8 && !(b.grounded && b.y > y + h - .1); t += DT) { const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz) || 1; stepBody(b, { x: dx / d * 3, z: dz / d * 3, jump: b.grounded && ++j % 20 === 0, hold: true }, DT); } return b.y > y + h - .1; }; assert.ok(up(cx + x1, cz + z1, h1)); assert.ok(up(cx + x2, cz + z2, h2)); });
test('the bells balance in one way only, apart from left and right, and the state is always open to change until then', () => {
  let found = 0; for (let n = 0; n < 243; n++) { const at = BELLS5.map((_, i) => Math.floor(n / 3 ** i) % 3), s = S.makeBells({ at }); if (s.done) { found++; assert.equal(s.side(1), 9); } } assert.equal(found, 2);
  const s = S.makeBells({}); for (const [i, n] of [[0, 1], [1, 2], [2, 2], [3, 1], [4, 1]]) for (let k = 0; k < n; k++) s.move(i); assert.ok(s.done); s.move(0); assert.ok(s.done && !s.lean);
});
test('saves of the bells keep what was done, and damaged ones start over', () => { const s = S.makeBells({}); s.move(2); s.move(2); assert.deepEqual(S.makeBells(JSON.parse(JSON.stringify(s.save()))).save(), s.save()); for (const bad of [null, 5, 'x', [], { at: 'no' }, { at: [9, -1] }]) assert.deepEqual(S.makeBells(bad).at, [0, 0, 0, 0, 0]); });

// --- Hoarfell: the spring that never froze
test('the chasm stops everyone without the glider, carries them back, and can be crossed both ways with it', () => {
  siege(ICE_LAND, L.LOCKS, [-54, .8], { climber: true, diver: true }); const b = drop(ICE_LAND, -57, .5, { climber: true }); hold(b, { x: -4.6, z: 0 }, 6, q => q.carry); assert.ok(b.carry, 'dropped'); hold(b, { x: 0, z: 0 }, 3); assert.ok(b.grounded && b.x > -60 && b.y > 3, `carried back to ${b.x}, ${b.y}`);
  const fly = (x0, x1) => { const b = drop(ICE_LAND, x0, .5, { glider: true }), s = Math.sign(x1 - x0); let t = 0, open = false; for (; t < 40 && (x1 - b.x) * s > 0; t += DT) { const over = Math.abs(b.x + 65.8) < 1.2 && b.gliding && b.y < 7.6, want = !b.grounded && !b.gliding && b.vy < 0 && !b.grip; stepBody(b, { x: over ? 0 : s * 4.6, z: (.5 - b.z) * 2, jump: b.grounded ? (b.x < -56 && b.x > -76) && Math.abs(b.x + 65.8) < 9 : want, hold: true }, DT); open ||= b.gliding; } return b; };
  let c = fly(-55, -77); assert.ok(inArea(L.LOCKS, c), `over to ${c.x}, ${c.y}`); c = fly(-77, -55); assert.ok(c.x > -56 && c.y > 3, `and back to ${c.x}, ${c.y}`);
});
test('nobody climbs out of the glacier or into its columns', () => roam(ICE_LAND, L.LOCKS, L.lockSolids));
const STANDS = (at, f) => { L.columns.forEach((c, i) => { c.y1 = L.LOCKS.y + L.stand(at[i]); }); try { return f(); } finally { L.columns.forEach((c, i) => { c.y1 = L.LOCKS.y + L.stand(L.START[i]); }); } };
test('the water can always be shared into a stair, and it takes some thinking from the start', () => {
  const far = at => { const seen = new Set([at.join()]), q = [[at, 0]]; while (q.length) { const [u, n] = q.shift(); if (L.makeStair({ at: u }).stair) return n; for (const t of L.TAPS) { const s = L.makeStair({ at: u }); s.pour(t.from, t.to); const k = s.at.join(); if (!seen.has(k)) { seen.add(k); q.push([s.at, n + 1]); } } } return null; };
  assert.equal(far(L.START), 5); for (let a = 0; a <= 6; a++) for (let b = 0; b <= 2; b++) { const at = [a, b, 6 - a - b]; if (at[2] < 0 || at[2] > 5) continue; const seen = new Set([L.START.join()]), q = [L.START]; let met = false; while (q.length && !met) { const u = q.shift(); if (u.join() === at.join()) met = true; for (const t of L.TAPS) { const s = L.makeStair({ at: u }); s.pour(t.from, t.to); if (!seen.has(s.at.join())) { seen.add(s.at.join()); q.push(s.at); } } } if (met) assert.ok(far(at) != null, `stuck at ${at}`); }
});
test('ERIS gets up the stair to the gallery, and not without it', () => {
  const hop = (b, x, z, y) => { let j = 0; for (let t = 0; t < 5 && !(b.grounded && b.y > y - .1); t += DT) { const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz) || 1, v = Math.min(4.6, d * 4); stepBody(b, { x: dx / d * v, z: dz / d * v, jump: b.grounded && ++j % 12 === 0, hold: true }, DT); } return b.grounded && b.y > y - .1; }, [A, B, C] = L.COLUMNS, F = L.LOCKS.y;
  STANDS([3, 2, 1], () => { const b = drop(ICE_LAND, -88.6, -4); assert.ok(hop(b, C.x, C.z, F + 1.6), 'C'); assert.ok(hop(b, B.x, B.z, F + 3.2), 'B'); assert.ok(hop(b, A.x, A.z, F + 4.8), 'A'); assert.ok(hop(b, -99, 0, F + 6.4), 'gallery'); });
  STANDS([4, 2, 0], () => { const b = drop(ICE_LAND, -88.6, 4, ALL); assert.ok(!hop(b, B.x, B.z, F + 3.2)); });
});
test('saves of the stair keep the water, and damaged ones start over', () => { const s = L.makeStair({}); s.pour(0, 2); assert.deepEqual(L.makeStair(JSON.parse(JSON.stringify(s.save()))).save(), s.save()); for (const bad of [null, 5, 'x', [], { at: 'no' }, { at: [9, 9, 9] }, { at: [1, 1, 1] }]) assert.deepEqual(L.makeStair(bad).at, L.START); });

// --- Driftholm: the wind rings
const glide = (b, x, z, { sec = 30, land = 3, lift } = {}) => { for (let t = 0; t < sec; t += DT) { const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz) || 1; if (b.grounded && d < land + 2 && t > 1) return true; const up = lift && b.y < lift.to && Math.hypot(lift.x - b.x, lift.z - b.z) < 12, tx = up ? lift.x - b.x : dx, tz = up ? lift.z - b.z : dz, e = Math.hypot(tx, tz) || 1, v = up && e < .5 || !up && d < 1 ? 0 : 4.6; stepBody(b, { x: tx / e * v, z: tz / e * v, jump: b.grounded ? !up || e < .8 : !b.grip && !b.carry && (!b.gliding && b.vy < 0 && !(d < land && !up) || b.gliding && !up && d < land * .5), hold: true }, DT); if (b.carry) return false; } return false; };
test('the wind carries a glider from the basin to the rings and back, and nobody gets there without one', () => {
  Object.assign(K.hold, { orchard: 1, basin: 1, harbour: 1 }); try {
    const [east, perch, west] = R.GUSTS, wing = { glider: true }, on = (g, y) => ({ x: g.x, z: g.z, to: y }); let b = drop(K.SKY_LAND, east.x - 2, east.z, wing); assert.ok(glide(b, R.PERCH.x, R.PERCH.z, { lift: on(east, 9) }), `perch: ${b.x}, ${b.y}, ${b.z}`); b = drop(K.SKY_LAND, R.PERCH.x, R.PERCH.z, wing); assert.ok(glide(b, R.DIAL.x - 6, R.DIAL.z + 5, { land: 6, lift: on(perch, 11) }), `dial: ${b.x}, ${b.y}, ${b.z}`); assert.ok(b.y > 5.8);
    b = drop(K.SKY_LAND, west.x + 1, west.z, wing); assert.ok(glide(b, R.PERCH.x, R.PERCH.z, { lift: on(west, 14) }), 'back to the perch'); b = drop(K.SKY_LAND, R.PERCH.x, R.PERCH.z, wing); assert.ok(glide(b, 40, -6, { land: 5, lift: on(perch, 11) }), 'back to the basin');
    for (const loose of [1, 0]) { K.hold.basin = loose; siege(K.SKY_LAND, R.RINGS, [44, -4], { climber: true, diver: true }); }
  } finally { Object.assign(K.hold, { orchard: 0, basin: 0, harbour: 0 }); }
});
test('the high rock is out of reach until the wind gets through, and close enough after that', () => {
  const land = { ...K.SKY_LAND, rise: b => K.SKY_LAND.rise(b) || R.riseLift(b) }, go = l => { const b = drop(l, R.DIAL.x + .3, R.DIAL.z, { glider: true }); return glide(b, R.NEST.x, R.NEST.z, { land: 4, lift: { x: R.LIFT.x, z: R.LIFT.z, to: 30 }, sec: 40 }) && b.y > R.NEST.y - .5; }; assert.ok(go(land)); assert.ok(!go(K.SKY_LAND)); assert.ok(Math.max(...R.GUSTS.map(g => g.y + g.up)) < R.NEST.y - 2);
});
test('nobody gets stuck among the sails, however the rings stand', () => { const rnd = rng(3); for (let n = 0; n < 5; n++) { R.HOOPS.forEach((_, i) => R.turnSails(i, Math.floor(rnd() * 8))); const b = drop(K.SKY_LAND, R.DIAL.x + .5, R.DIAL.z); const a = rnd() * 6.283; for (let t = 0; t < 25 && Math.hypot(b.x - R.DIAL.x, b.z - R.DIAL.z) < 12; t += DT) { const q = a + Math.sin(t * .9) * 1.4; stepBody(b, { x: Math.sin(q) * 3, z: Math.cos(q) * 3, hold: true }, DT); } assert.ok(Math.hypot(b.x - R.DIAL.x, b.z - R.DIAL.z) > 11.9, `still in at ${b.x}, ${b.z}`); } R.HOOPS.forEach((_, i) => R.turnSails(i, R.START[i])); });
test('the rings can be lined up from anywhere', () => { for (let n = 0; n < 512; n++) { const at = [n & 7, n >> 3 & 7, n >> 6 & 7], s = R.makeRings({ at }); for (let k = (8 - s.at[2]) % 8; k--;) s.turn(1); for (let k = (8 - s.at[1]) % 8; k--;) s.turn(0); for (let k = (8 - s.at[0]) % 8; k--;) s.turn(2); assert.ok(s.done, at.join()); } assert.ok(!R.makeRings({}).done); });
test('saves of the rings keep where they stand, and damaged ones start over', () => { const s = R.makeRings({}); s.turn(1); assert.deepEqual(R.makeRings(JSON.parse(JSON.stringify(s.save()))).save(), s.save()); for (const bad of [null, 5, 'x', [], { at: 'no' }, { at: [9, -1, .5] }]) assert.deepEqual(R.makeRings(bad).at, R.START); });

// --- Fathomstead: the deep gardens
const swimTo = (b, x, z, sec = 14, y = D.DEEP.y + 1.2) => { for (let t = 0; t < sec; t += DT) { const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz) || 1; if (d < .8) return true; stepBody(b, { x: dx / d * 4.6, z: dz / d * 4.6, hold: b.y < y }, DT); } return false; }, DIVE = { diver: true }, room = b => D.roomAt(b.x, b.z);
const past = (k, r) => { const d = D.DOORS[k], a = Math.sin(d.yaw), c = Math.cos(d.yaw), s = [-1, 1].find(s => D.roomAt(d.x + a * s * 3, d.z + c * s * 3) === r); return [d.x + a * s * 3.6, d.z + c * s * 3.6]; };
test('old ice keeps everyone out of the deep gardens, and once it has melted ERIS can swim in and out', () => {
  D.flow.state = null; D.plug.off = false; siege(CITY_LAND, D.DEEP, [15, -57]); D.plug.off = true; const b = drop(CITY_LAND, 15, -57, DIVE); for (const [x, z] of [...D.DEEP.pass.slice(1), [2, -78]]) assert.ok(swimTo(b, x, z), `stuck at ${b.x}, ${b.z}`); assert.equal(room(b), 0); for (const [x, z] of [...D.DEEP.pass].reverse()) assert.ok(swimTo(b, x, z), `and back, ${b.x}, ${b.z}`);
});
test('a current lets ERIS through one way and never the other, in every gate', () => {
  D.plug.off = true; for (let k = 0; k < 6; k++) for (const back of [0, 1]) { const s = D.makeCurrents({}); s.back[k] = back; D.flow.state = s; const [from, to] = s.leads(k), A = past(k, from), B = past(k, to); let b = drop(CITY_LAND, ...A, DIVE); assert.equal(room(b), from); assert.ok(swimTo(b, ...B, 8), `gate ${k}, with the current`); assert.equal(room(b), to); for (const y of [-12.8, -11, -9]) { b = drop(CITY_LAND, ...B, DIVE); swimTo(b, ...A, 6, y); assert.equal(room(b), to, `gate ${k}, against the current at ${y}`); } } D.flow.state = null;
});
test('over the walls there is no way from one garden to the next, at any tide', () => { D.flow.state = D.makeCurrents({}); const was = CITY.sea.y; for (const y of [2.2, -3.2]) { CITY.sea.y = y; const rnd = rng(4); for (let i = 0; i < 6; i++) { const b = drop(CITY_LAND, ...past(0, 0), { ...ALL }); let a = 0; for (let t = 0; t < 1500; t++) { if (t % 50 === 0) a = rnd() * 6.283; stepBody(b, { x: Math.sin(a) * 4.6, z: Math.cos(a) * 4.6, hold: true, jump: rnd() < .05 }, DT); if (b.y > -8 && D.DEEP.z + 17 > b.z) assert.equal(room(b), 0, `over at ${b.x}, ${b.y}, ${b.z}`); } } } CITY.sea.y = was; D.flow.state = null; });
test('the middle can be reached from every way the currents can be left, and so can the way out', () => {
  const next = ([r, back]) => { const s = D.makeCurrents({ back }), o = D.DOORS.flatMap((_, k) => { const [from, to] = s.leads(k); return from === r ? [[to, back]] : []; }); D.WHEELS.forEach((w, i) => { if (w.room === r) { s.turn(i); o.push([r, [...s.back]]); } }); return o; }, key = s => s.flat().join(''), far = (from, goal) => { const seen = new Set([key(from)]), q = [[from, 0]]; while (q.length) { const [s, n] = q.shift(); if (s[0] === goal) return n; for (const t of next(s)) if (!seen.has(key(t))) { seen.add(key(t)); q.push([t, n + 1]); } } return null; };
  const seen = new Map([[key([0, D.START]), [0, D.START]]]), q = [[0, D.START]]; while (q.length) for (const t of next(q.shift())) if (!seen.has(key(t))) { seen.set(key(t), t); q.push(t); } assert.ok(seen.size > 15); for (const s of seen.values()) { assert.ok(far(s, 4) != null, `no way in from ${key(s)}`); if (s[0] !== 4) assert.ok(far(s, 0) != null, `no way out from ${key(s)}`); } assert.equal(far([0, D.START], 4), 11);
});
test('saves of the currents keep what was done, and damaged ones start over', () => { const s = D.makeCurrents({}); s.turn(0); s.open = true; assert.deepEqual(D.makeCurrents(JSON.parse(JSON.stringify(s.save()))).save(), s.save()); for (const bad of [null, 5, 'x', [], { back: 'no' }, { back: [2, 0, 0, 0, 0, 0] }]) assert.deepEqual(D.makeCurrents(bad).back, D.START); });

// --- How an area joins its planet
test('air that an area lets rise lifts a glider, although physics reads a copy of the planet\'s land', () => {
  const of = { ...FOREST_LAND, rise: b => b.x > 5 ? 2 : 0 }; enter(of); joinRise(of, of.rise, b => b.x < -5 ? 3 : 0); assert.deepEqual([6, 0, -6].map(x => land.rise({ x })), [2, 0, 3]);
});

test('a barkling runs on the outside of the bark, and clear of sap and shelves', async () => {
  const T = await import('three'), { TRUNK, clean, runner } = await import('../src/areas/crown-view.js'), scene = new T.Scene(), v = new T.Vector3(), far = { x: 60, y: 3, z: 88 };
  for (const n of [1, 2]) { const r = runner(scene, TRUNK, n, clean), g = scene.children.at(-1), head = g.getObjectByName('head'); let went = 0, was = null; for (let t = 0; t < 60; t += 1 / 30) { r.update(1 / 30, t, far); if (Math.round(t * 30) % 15) continue; g.updateMatrixWorld(true); const { x, y, z } = r.target, u = Math.atan2(x - TRUNK.x, z - TRUNK.z);
    head.getWorldPosition(v); assert.ok(Math.hypot(v.x - TRUNK.x, v.z - TRUNK.z) > TRUNK.skin(Math.atan2(v.x - TRUNK.x, v.z - TRUNK.z), v.y) + .08, `head in the bark at ${t}`); head.parent.getWorldPosition(v); assert.ok(Math.hypot(v.x - TRUNK.x, v.z - TRUNK.z) > TRUNK.skin(u, y) + .1); assert.ok(clean(u, y)); if (was) went += Math.hypot(x - was[0], y - was[1], z - was[2]); was = [x, y, z]; } assert.ok(went > 5, `only ran ${went}`); }
});
