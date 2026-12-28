import test from 'node:test';
import assert from 'node:assert/strict';
import { leap } from '../src/coast/leap.js';
import { readFileSync } from 'node:fs';
import { BASE, BARGE, BEACON, BLOWHOLES, COAST_LAND, COVES, EAR, EDGE, MIRROR, RUIN, SEA, SKERRY, SLAB, SLATE, STACK, STEPS, STONES, TALLY, WADE, heightAt, open, solids } from '../src/coast/level.js';
import { BAND, BURST, COOL, DEEP, NOTES, makeCalls } from '../src/coast/calls.js';
import { FOREST_LAND, NICHE } from '../src/night/level.js';
import { COAST, FOREST, PLANETS } from '../src/entries.js';
import { enter } from '../src/land.js';
import { covers, makeBody, stepBody } from '../src/physics.js';
import * as T from 'three';
import { buildLife } from '../src/coast/life.js';

const DT = 1 / 60, IDS = Object.keys(COVES), fresh = () => makeCalls(COVES), wait = (w, sec = 24, hold = true) => { const out = []; for (let t = 0; t < sec; t += .05) { if (hold && w.heat.flats < BAND[0] + .1) w.warm('flats'); out.push(...w.step(.05)); } return out; };       // hold: keep the cold stone in its band
const solve = (w, id) => COVES[id].stones.forEach((_, i) => { for (let n = 0; n < NOTES && w.notes[id][i] !== COVES[id].code[i]; n++) w.tune(id, i); });

test('a horn plays its own notes, then every stone answers, closest first', () => {
  for (const id of IDS) {
    const { code, horn, stones } = COVES[id], w = fresh(), all = wait(w, w.round(id) * 2, false), from = all.findIndex(e => e.call === id && e.i === 0), mine = all.slice(from).filter(e => e.call === id || e.answer === id).slice(0, code.length * 2);
    assert.deepEqual(mine.map(e => e.note), [...code, ...COVES[id].start, ...Array(code.length - stones.length).fill(null)]); const far = stones.map(([x, z]) => Math.hypot(x - horn.x, z - horn.z)); assert.deepEqual(far, [...far].sort((a, b) => a - b), `${id}: stones out of order`);
  }
});
test('a horn only stops for its own notes', () => {
  for (const id of ['dunes', 'flats']) { const n = COVES[id].code.length; for (let k = 0; k < NOTES ** n; k++) { const w = fresh(), all = COVES[id].code.map((_, i) => Math.floor(k / NOTES ** i) % NOTES); if (id === 'flats' && all[COVES.flats.cold] !== 1) continue; w.notes[id] = all; wait(w); assert.equal(w.quiet[id], w.notes[id].join() === COVES[id].code.join(), w.notes[id].join()); } }
});
test('the cliffs need the lullseal on its rock as well', () => {
  const w = fresh(); solve(w, 'cliffs'); wait(w); assert.ok(!w.quiet.cliffs); w.singer = 'a'; wait(w); assert.ok(!w.quiet.cliffs); w.here = true; wait(w); assert.ok(w.quiet.cliffs); assert.equal(COVES.cliffs.code.at(-1), DEEP);
});
test('without warmth the flats never get their answer, and too much of it is wrong as well', () => {
  const w = fresh(), { cold, code } = COVES.flats; solve(w, 'flats'); assert.equal(w.tune('flats', cold), null, 'pushing does nothing'); wait(w, 60, false); assert.ok(!w.quiet.flats); assert.equal(w.notes.flats[cold], 0); assert.equal(code[cold], 1);
  let n = 0; while (w.notes.flats[cold] < 2) { w.warm('flats'); assert.ok(++n < 9); } for (let t = 0; t < 40; t += .05) { while (w.heat.flats < BAND[1] + .02) w.warm('flats'); w.step(.05); } assert.ok(!w.quiet.flats, 'too hot');
  assert.ok((BAND[1] - BAND[0]) / BURST >= 2, 'one burst never jumps over the band'); assert.ok((BAND[1] - BAND[0]) / COOL < w.round('flats') * 1.1, 'a stone that is left alone does not stay right for long');
  const cooled = wait(w, 40, false).filter(e => e.cooled); assert.deepEqual(cooled.map(e => e.note).slice(0, 1), [1]);
});
test('the last stone of the cliffs stands where only a diver can reach it', () => {
  const s = STONES.find(q => q.sunk); assert.ok(s && s.cove === 'cliffs'); assert.ok(s.y < SEA - 3); enter(COAST_LAND);
  for (const [x, z] of [[22, -20], [30, -22], [34, -19], [20, -30], [10, -28], [40, -14]]) for (const jump of [false, true]) { const b = makeBody(x, z); b.glider = true; for (let t = 0; t < 25; t += DT) { const dx = s.x - b.x, dz = s.z - b.z, d = Math.hypot(dx, dz) || 1; stepBody(b, { x: dx / d * 4.6, z: dz / d * 4.6, jump: jump && Math.floor(t * 6) !== Math.floor((t - DT) * 6), hold: true }, DT); assert.ok(Math.hypot(b.x - s.x, b.z - s.z) > 2.6 || Math.abs(b.y - s.y) > 1.5, `got to it from ${x}, ${z}`); } }
  const b = makeBody(30, -21); b.diver = true; for (let t = 0; t < 30 && !(Math.hypot(b.x - s.x, b.z - s.z) < 2 && Math.abs(b.y - s.y) < 1.4); t += DT) { const dx = s.x - b.x, dz = s.z - b.z, d = Math.hypot(dx, dz) || 1; stepBody(b, { x: dx / d * 3, z: dz / d * 3 }, DT); } assert.ok(Math.hypot(b.x - s.x, b.z - s.z) < 2.6 && Math.abs(b.y - s.y) < 1.5, 'a diver gets there');
});
test('a save from before the cold stone keeps a quiet cove quiet', () => {
  const w = fresh(); w.load({ notes: { flats: [2, 0, 1, 0], cliffs: [1, 2, 0] }, quiet: { flats: true, cliffs: true }, singer: 'a' }); wait(w, 60, false); assert.ok(w.quiet.flats && w.quiet.cliffs); assert.equal(w.notes.flats[COVES.flats.cold], 1); w.load({ healed: true }); assert.ok(IDS.every(id => w.quiet[id]));
});
test('the whole puzzle can be solved from a new game, and the beacon waits for the last voice', () => {
  const w = fresh(), seen = []; w.singer = 'a'; w.here = true; assert.ok(!w.answer()); for (const id of IDS) { assert.ok(!w.ready); solve(w, id); seen.push(...wait(w)); } assert.deepEqual(seen.filter(e => e.quiet).map(e => e.quiet), IDS); assert.equal(seen.filter(e => e.ready).length, 1);
  assert.ok(!w.healed); assert.ok(w.ready); assert.ok(w.answer()); assert.ok(w.healed); assert.ok(!w.answer()); assert.equal(w.tune('dunes', 0), null, 'quiet stones stay as they are'); assert.ok(IDS.every(id => w.loud[id] === 0));
});
test('a save keeps the puzzle where it was', () => {
  const w = fresh(); solve(w, 'flats'); wait(w); w.tune('dunes', 1); w.singer = 'b'; const k = fresh(); k.load(JSON.parse(JSON.stringify(w.save()))); assert.deepEqual(k.save(), w.save()); assert.equal(k.loud.flats, 0);
  const d = fresh(); d.load({ notes: { dunes: [9, 'x', -1] }, singer: 4 }); assert.deepEqual(d.notes.dunes, COVES.dunes.start); assert.equal(d.singer, '');
});

const S = .5, key = (i, j) => `${i},${j}`;
// Everywhere ERIS can walk or wade from a point: a flood fill on a half-metre grid
function reach({ x, z }, height, solid, deep = -99) {
  const free = (px, pz) => Math.hypot(px, pz) < EDGE && height(px, pz) > deep && !solid.some(s => covers(s, px, pz, .3) && s.y1 > height(px, pz) + .4), seen = new Set(), q = [[Math.round(x / S), Math.round(z / S)]];
  while (q.length) { const [i, j] = q.pop(); if (seen.has(key(i, j))) continue; seen.add(key(i, j)); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (free((i + a) * S, (j + b) * S) && Math.abs(height((i + a) * S, (j + b) * S) - height(i * S, j * S)) < S * .95) q.push([i + a, j + b]); }
  return (p, far = 1.8) => { for (let a = 0; a < 6.3; a += .2) if (seen.has(key(Math.round((p.x + Math.cos(a) * far) / S), Math.round((p.z + Math.sin(a) * far) / S)))) return true; return false; };
}
test('ERIS can walk from the base to everything on the coast without upgrades', () => {
  const near = reach({ x: BASE.x - 3, z: BASE.z + 4 }, heightAt, solids, SEA - WADE);
  for (const [name, p, far] of [...STONES.filter(s => !s.sunk).map(s => [`stone ${s.cove} ${s.i}`, s, 1.2]), ...IDS.map(id => [`horn ${id}`, COVES[id].horn, 2]), ['beacon', BEACON, 3], ['slate', SLATE, 1.4], ['barge', BARGE, 4], ['slab', SLAB, 2.4], ['ruin', RUIN, 6], ['stack', STACK, 5], ['door', { x: TALLY.x + Math.sin(TALLY.yaw) * 2, z: TALLY.z + Math.cos(TALLY.yaw) * 2 }, .3]]) assert.ok(near(p, far), `cannot reach ${name}`);
});
test('the door in Gloamwold stands where ERIS can get to it', () => { const near = reach({ x: FOREST_LAND.base.x - 3, z: FOREST_LAND.base.z + 4 }, FOREST_LAND.heightAt, FOREST_LAND.solids); assert.ok(near({ x: NICHE.x + Math.sin(NICHE.yaw) * 2, z: NICHE.z + Math.cos(NICHE.yaw) * 2 }, .3)); });

const from = (p, lx, lz) => { const c = Math.cos(p.yaw), s = Math.sin(p.yaw); return [p.x + lx * c + lz * s, p.z - lx * s + lz * c]; }, still = b => { for (let i = 0; i < 40; i++) stepBody(b, { x: 0, z: 0 }, DT); return b; };
function run(b, to, speed, sec, jump = () => false) { for (let t = 0; t < sec; t += DT) { const dx = to[0] - b.x, dz = to[1] - b.z, d = Math.hypot(dx, dz) || 1e-6, v = Math.min(speed, d * 8); if (d < .1 && b.grounded) break; stepBody(b, { x: dx / d * v, z: dz / d * v, jump: jump(b), hold: true }, DT); } return b; }
test('the steps lead up to the sand mirror', () => {
  enter(COAST_LAND); const b = still(makeBody(...from(RUIN, 2.6, 5.4))); STEPS.forEach(([x, z, h], i) => {
    const to = from(RUIN, ...(i === 2 ? [1.2, .6] : [x, z])); run(b, to, 3.4, 4, q => { const d = Math.hypot(to[0] - q.x, to[1] - q.z), stand = solids.find(s => s.kind === 'block' && covers(s, q.x, q.z)); return q.grounded && (stand ? !covers(stand, q.x + (to[0] - q.x) / d * .2, q.z + (to[1] - q.z) / d * .2) : d < 2.2); });
    assert.ok(Math.abs(b.y - RUIN.y - h) < .05, `step ${i} wanted ${h}, got ${b.y - RUIN.y}`);
  }); assert.ok(Math.hypot(b.x - MIRROR.x, b.z - MIRROR.z) < 3);
});
test('the notched stack takes grips, and with them ERIS can reach the ear', () => {
  enter(COAST_LAND); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, b = makeBody(STACK.x + Math.cos(a) * 6.5, STACK.z + Math.sin(a) * 6.5); if (b.y > STACK.y + 4) continue; for (let t = 0; t < 10; t += DT) { const dx = STACK.x - b.x, dz = STACK.z - b.z, d = Math.hypot(dx, dz) || 1; stepBody(b, { x: dx / d * 4.6, z: dz / d * 4.6, jump: i % 2 && b.grounded, hold: true }, DT); } assert.ok(b.y < STACK.y + 5, `got up ${b.y - STACK.y} without grips`); }
  const b = still(makeBody(...from(STACK, 0, 4))); b.climber = true; const f = { x: -Math.sin(STACK.yaw) * 3, z: -Math.cos(STACK.yaw) * 3 }; for (let t = 0; t < 40 && b.y < EAR.y - .05; t += DT) stepBody(b, { ...f }, DT); still(b); assert.ok(Math.abs(b.y - EAR.y) < .1, `stopped at ${b.y - STACK.y}`);
});
test('the hills and the sea keep ERIS on the coast', () => {
  enter(COAST_LAND); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, b = makeBody(Math.cos(a) * 14, Math.sin(a) * 14 + 4); run(b, [Math.cos(a) * 95, Math.sin(a) * 95], 4.6, 28, q => q.grounded); assert.ok(Math.hypot(b.x, b.z) < EDGE - 1, `escaped to ${b.x}, ${b.z}`); assert.ok(heightAt(b.x, b.z) > SEA - 2.2, `out at sea at ${b.x}, ${b.z}`); }
});
test('nothing grows on the base, and machines stand clear of the trees', () => { assert.ok(!open(BASE.x, BASE.z)); for (const s of solids) if (s.kind === 'tree') for (const q of STONES) assert.ok(Math.hypot(s.x - q.x, s.z - q.z) > 2); });
test('no text on the coast says who runs ERIS, or whether anyone does', () => {
  const code = ['../src/coast/coast.js', '../src/listening.js'].map(f => readFileSync(new URL(f, import.meta.url), 'utf8').match(/'(?:[^'\\\n]|\\.)*'|`[^`\n]*`/g).filter(s => / /.test(s)).join(' ')).join(' ');
  const words = [...COAST, ...FOREST.filter(e => e.id === 'cradled')].flatMap(e => [e.name, e.where, e.text.replace(/^"[^"]*"/, '')]).join(' ') + PLANETS.filter(p => p.id === 'coast').map(p => ` ${p.text} ${p.done} `).join('') + code; assert.doesNotMatch(words, /\b(operators?|pilots?|crew|captain|humans?|you|your|we|I|nobody|no one|someone|alone)\b/);
});

test('only the glider gets ERIS to the rock out at sea, and back again', () => {
  enter(COAST_LAND); const near = p => Math.hypot(p.x - SKERRY.x, p.z - SKERRY.z) < SKERRY.r + .5, [shore, rock] = BLOWHOLES;
  const fly = (hole, to, glider) => { const b = makeBody(hole.x, hole.z); b.glider = glider; for (let t = 0; t < 26; t += DT) { const up = b.gliding && t < 7 && b.y < hole.y + hole.up - 3.2, p = up ? hole : to, dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz) || 1, v = up ? Math.min(2, d * 2) : t < 1.2 && glider ? 0 : 4.6; stepBody(b, { x: dx / d * v, z: dz / d * v, hold: true, jump: t < .05 || !b.grounded && !b.gliding && b.vy < 1 && b.coyote <= 0 && t < 2 }, DT); if (t > 8 && b.grounded && b.y > SEA) return b; } return b; };
  assert.ok(near(fly(shore, SKERRY, true))); assert.ok(!near(fly(shore, SKERRY, false))); const back = fly(rock, BEACON, true); assert.ok(!near(back) && back.y > SEA, `ended at ${back.x}, ${back.y}, ${back.z}`);
  for (const [x, z] of [[-17, -14], [-4, -18], [7, -30], [4, -40]]) { const b = makeBody(x, z); for (let t = 0; t < 25; t += DT) { const dx = SKERRY.x - b.x, dz = SKERRY.z - b.z, d = Math.hypot(dx, dz); stepBody(b, { x: dx / d * 4.6, z: dz / d * 4.6, jump: b.grounded, hold: true }, DT); assert.ok(!near(b), 'waded or jumped there'); } }
});
test('a silverskip leaves the water, comes back to it and is gone until its next leap', () => {
  let was = null, leaps = 0, under = 0, high = -1; for (let t = 0; t < 12; t += 1 / 60) { const l = leap(t, .3); if (!l) under++; else { high = Math.max(high, l.y); if (!was && t) { leaps++; assert.ok(l.y < -.15 && l.tilt < -.8, 'comes up nose first, from under water'); } } if (was && !l) assert.ok(was.y < -.15 && was.tilt > .8, 'goes in nose first'); was = l; }
  assert.ok(leaps >= 4); assert.ok(under > 300); assert.ok(high > .6 && high < .8);
});

test('the stone on the sea floor has to be tuned, also in a save from when it started on the right note', () => {
  const i = STONES.find(s => s.sunk).i, { code, start } = COVES.cliffs; assert.notEqual(start[i], code[i]);
  for (const old of [null, { notes: { cliffs: [1, 2, 0] } }]) { const w = fresh(); w.load(old); COVES.cliffs.stones.forEach((_, k) => { while (k !== i && w.notes.cliffs[k] !== code[k]) w.tune('cliffs', k); }); w.singer = 'a'; w.here = true; wait(w); assert.ok(!w.quiet.cliffs); while (w.notes.cliffs[i] !== code[i]) w.tune('cliffs', i); wait(w); assert.ok(w.quiet.cliffs); }
});
test('a befriended lullseal gets up on its rock from wherever ERIS met it, and stays there', () => {
  enter(COAST_LAND); const body = { x: 30, y: 2, z: 0, vx: 0, vz: 0 };
  for (const n of [0, 1, 2]) for (const from of [null, [24, -16], [29.5, -10], [36, -15], [33, -4], [40, -19]]) {
    const calls = fresh(), life = buildLife(new T.Scene(), calls, []), key = 'lullseal' + n, a = life.all.find(q => q.key === key); life.all.splice(0, 99, ...life.all.filter(q => q.id === 'lullseal')); let t = 0; const go = sec => { let there = 0; for (const end = t + sec; t < end; t += 1 / 30) { life.update(1 / 30, t, body, 0); if (life.singing()) there += 1 / 30; } return there; };
    go(1); if (from) [a.x, a.z] = from; calls.singer = key; go(30); assert.ok(go(4) > 3.9, `${key} from ${from} is at ${a.x.toFixed(1)}, ${a.z.toFixed(1)}`); assert.ok(Math.abs(a.y - SLAB.y) < .05, `lies at ${a.y}`);
  }
});
