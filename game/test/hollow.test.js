import test from 'node:test';
import assert from 'node:assert/strict';
import { VALLEY, heightAt } from '../src/level.js';
import { enter } from '../src/land.js';
import { covers, floorAt, makeBody, stepBody } from '../src/physics.js';
import { MEADOW } from '../src/entries.js';
import { MATERIALS, UPGRADES, makeKit } from '../src/station/rules.js';
import { ANSWER, GROW, HOLLOW, KEEPER, KEPT, STONES, SYMBOLS, TURNERS, door, inside, into, makeHollow, out, seedsLeft, sprung } from '../src/hollow/rules.js';

const DT = 1 / 60, PONDS = ['east', 'west', 'south'], spot = p => { enter(VALLEY); return makeBody(p.x, p.z); };
function walk(b, points, jump) { let far = 9; for (const p of points) for (let t = 0; t < 9; t += DT) { const dx = p.x - b.x, dz = p.z - b.z; far = Math.hypot(dx, dz); if (far < .15) break; const v = Math.min(4, far * 6); stepBody(b, { x: dx / far * v, z: dz / far * v, jump: jump && b.grounded, hold: true }, DT); } return far; }

test('the light scanner needs the lens from the tall tower', () => {
  const kit = makeKit({ bag: { powder: 4, gum: 2, iris: 1 } }); assert.ok(!kit.craft('light')); kit.gain('lens', 1); assert.ok(kit.craft('light')); assert.equal(kit.bag.lens, 0); assert.ok(UPGRADES.light.needs.lens);
});
test('each stone names a different place in the row, and the door opens only on the right symbols', () => {
  assert.deepEqual(STONES.map(s => s.n), [1, 2, 3]); assert.deepEqual(ANSWER.map(i => SYMBOLS[i]), STONES.map(s => s.symbol)); const h = makeHollow(null, PONDS); assert.ok(!h.open); let opened = 0;
  ANSWER.forEach((a, i) => { while (h.turns[i] !== a) opened += h.turn(i); }); assert.equal(opened, 1); assert.ok(h.open); const was = [...h.turns]; assert.ok(!h.turn(0)); assert.deepEqual(h.turns, was);
});
test('progress is saved, damaged saves start over, and sedge is planted once at each pond', () => {
  const h = makeHollow(null, PONDS); assert.ok(!h.sow('east'), 'no seeds yet'); h.seed = true; assert.ok(h.sow('east')); assert.ok(!h.sow('east')); assert.ok(!h.sow('sea')); h.turn(1);
  const again = makeHollow(JSON.parse(JSON.stringify(h.save())), PONDS); assert.deepEqual(again.save(), h.save()); const bad = makeHollow({ turns: ['x', -3, 99], sown: 'east', open: 0 }, PONDS); assert.ok(bad.turns.every(t => t >= 0 && t < 4)); assert.equal(bad.sown.size, 0);
});
test('the satchel holds a sedge seed for each pond that is still without', () => {
  assert.equal(seedsLeft(undefined, PONDS), 0); assert.equal(seedsLeft({ sown: ['east'] }, PONDS), 0, 'none gathered'); const h = makeHollow({ seed: true }, PONDS);
  for (const [i, p] of PONDS.entries()) { assert.equal(seedsLeft(h.save(), PONDS), 3 - i); h.sow(p); } assert.equal(seedsLeft(h.save(), PONDS), 0); assert.ok(!MATERIALS.includes('sedge'), 'no use at the workbench');
});
test('planted sedge grows slowly around the pond, and carries on after loading', () => {
  const h = makeHollow({ seed: true }, PONDS); h.sow('east', 1); assert.equal(h.grown.east, 0); h.grow(GROW / 2); const again = makeHollow(JSON.parse(JSON.stringify(h.save())), PONDS); assert.ok(Math.abs(again.grown.east - .5) < 1e-9); assert.equal(again.way.east, 1);
  assert.ok(sprung(.5, 1, 1) === 1 && sprung(.5, 1, 1 + Math.PI) === 0, 'from where ERIS stood'); again.grow(GROW); assert.equal(again.grown.east, 1); for (const a of [0, 2, 4, 6]) assert.equal(sprung(1, 1, a), 1);
  for (let k = 0, was = 0; k <= 1; k += .01) { const now = sprung(k, 0, 2); assert.ok(now >= was && now - was < .1, `jumps at ${k}`); was = now; }
  assert.equal(makeHollow({ seed: true, sown: ['west'] }, PONDS).grown.west, 1, 'planted before it took its time'); assert.equal(makeHollow({ seed: true, sown: ['west'], grown: { west: 'x' }, way: 3 }, PONDS).way.west, 0);
});
test('every stone can be walked up to, on open ground', () => {
  for (const s of STONES) { const p = { x: s.x + Math.sin(s.face) * 1.4, z: s.z + Math.cos(s.face) * 1.4 }; for (const q of VALLEY.solids) if (q.kind !== 'stele') assert.ok(!covers(q, p.x, p.z, .3) && !covers(q, s.x, s.z, .4), `${s.id} in ${q.kind}`); const b = spot({ x: s.x + Math.sin(s.face) * 5, z: s.z + Math.cos(s.face) * 5 }); assert.ok(walk(b, [p]) < .2, s.id); }
  for (const t of TURNERS) { const { lx, lz } = into(t.x, t.z), b = spot(out(lx, lz + 5)); assert.ok(walk(b, [out(lx, lz + 1.2)]) < .2); }
});
test('the hollow is closed until the door opens, also from the hills behind it', () => {
  door.off = false; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; const goals = [KEEPER, out(3, 0), out(-3, -2), out(0, 6)];
  for (let i = 0; i < 48; i++) for (const r of [13, 18]) { const a = i / 48 * 2 * Math.PI, p = { x: HOLLOW.x + Math.cos(a) * r, z: HOLLOW.z + Math.sin(a) * r }; if (Math.hypot(p.x, p.z) > 59.5) continue; const b = spot(p); b.climber = true; const g = goals[i % 4]; for (let t = 0; t < 12; t += DT) { const w = Math.atan2(g.x - b.x, g.z - b.z) + (rnd() - .5) * 2; stepBody(b, { x: Math.sin(w) * 4.6, z: Math.cos(w) * 4.6, jump: rnd() < .06, hold: true }, DT); assert.ok(!inside(b.x, b.z), `got in from ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`); } }
});
test('with the door open ERIS walks in, around the pool and out again', () => {
  door.off = true; const b = spot(out(1.2, 14)), way = [out(1.2, 10), out(0, 9.5), out(0, 5), out(3.4, 0), out(1.6, -3.4)]; assert.ok(walk(b, way) < .2, JSON.stringify(into(b.x, b.z))); assert.ok(Math.hypot(b.x - KEPT.x, b.z - KEPT.z) < 4.5); assert.ok(Math.abs(b.y - HOLLOW.y) < .15); assert.ok(walk(b, [...way].reverse()) < .2); door.off = false;
  for (const [x, z] of [[0, 9], [0, 7], [0, 4]]) { const p = out(x, z); assert.ok(Math.abs(heightAt(p.x, p.z) - HOLLOW.y) < .1); assert.ok(floorAt(p.x, p.z, 3) < 3); }
});
test('the writing never says who is reading it', () => {
  const list = MEADOW.filter(e => e.kind === 'Ancient writing' || e.id === 'keeper' || e.id === 'sedge'); assert.equal(list.length, 8); assert.doesNotMatch(list.flatMap(e => [e.name, e.where, e.text]).join(' '), /\b(operators?|pilots?|crew|captain|human|you|your|remote|controls?|alone)\b/i);
});
