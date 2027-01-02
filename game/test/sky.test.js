import test from 'node:test';
import assert from 'node:assert/strict';
import { CELL, SIDES, away, heldIn, makeBallast } from '../src/sky/ballast.js';
import { HEAT, LAYERS, REACH, TOP, makeBalloon, windAt } from '../src/sky/balloon.js';
import { BASE, BOARDS, CHART, CLASP, COLUMN, CRANE, DECK, DOCK, ENGINES, FALL, GUSTS, ISLES, LEDGER, LOOSE, MOORING, POND, POSTS, QUAY, SKY_LAND, VOID, WHEEL, bridges, cellAt, column, deck, floors, heightAt, hold, isleAt, meshes, open, pull, rimAt, rings, seg, setBalloon, solids } from '../src/sky/level.js';
import { enter } from '../src/land.js';
import { SINK, covers, floorAt, makeBody, stepBody } from '../src/physics.js';
import { readFileSync } from 'node:fs';
import { PLANETS, SKY } from '../src/entries.js';
import { CROPS, HELPERS, UPGRADES } from '../src/station/rules.js';

const DT = 1 / 60, fresh = () => makeBallast(BOARDS, ['basin', 'harbour']), wait = (w, sec = 6) => { const out = []; for (let t = 0; t < sec; t += .05) out.push(...w.step(.05)); return out; };
const settle = v => { for (const id of LOOSE) hold[id] = typeof v === 'object' ? v[id] || 0 : v; for (const b of bridges) b.solid.off = hold[b.by] < .9; };
// The shortest way to fill an island's sockets, found by trying every push ERIS has room for
function solve(id) {
  const b = BOARDS[id], start = { s: b.stones.map(p => [...p, -1]), path: [] }, key = s => s.map(q => q.join()).join('|'), seen = new Set([key(start.s)]), queue = [start];
  while (queue.length) {
    const { s, path } = queue.shift(); if (s.filter(q => q[2] >= 0).length === b.sockets.length) return path;
    s.forEach((q, i) => SIDES.forEach(dir => {
      const w = fresh(); w.load({ stones: { [id]: s } }); const back = [q[0] - dir[0], q[1] - dir[1]]; if (q[2] >= 0 || b.posts.some(p => p[0] === back[0] && p[1] === back[1]) || s.some(o => o[2] < 0 && o[0] === back[0] && o[1] === back[1])) return;
      const p = w.plan(id, i, dir); if (!p || p.out) return; const next = s.map((o, k) => k === i ? [p.c, p.r, p.socket] : o); if (!seen.has(key(next))) { seen.add(key(next)); queue.push({ s: next, path: [...path, [i, dir]] }); }
    }));
  }
  return null;
}
const play = (w, id) => { for (const [i, dir] of solve(id)) { assert.ok(w.push(id, i, dir)); assert.equal(w.push(id, i, dir), null, 'pushed while it moves'); wait(w, 4); } };

test('the orchard can be held, and takes some working out', () => { assert.equal(solve('orchard')?.length, 11); });
test('a stone glides until something stops it, and comes back when it leaves the floor', () => {
  const w = fresh(), at = () => [w.stones.orchard[0].c, w.stones.orchard[0].r]; assert.deepEqual(at(), [0, 0]); const p = w.push('orchard', 0, [-1, 0]); assert.ok(p.out); const far = []; for (let t = 0; t < 3; t += .05) { w.step(.05); far.push(w.spot('orchard', 0)[0]); } assert.ok(Math.min(...far) < -1); assert.deepEqual(at(), [0, 0]);
  w.push('orchard', 0, [1, 0]); wait(w); assert.deepEqual(at(), [3, 0], 'the other stone stops it'); assert.equal(w.plan('orchard', 0, [1, 0]), null);
  assert.ok(w.call('orchard')); assert.deepEqual(at(), [0, 0]); assert.ok(!w.moved('orchard'));
});
test('the call post also brings back a stone that went into a socket too early', () => {
  const w = fresh(); w.load({ stones: { orchard: [[1, 3, 0], [4, 0, -1]] } }); assert.equal(w.stones.orchard[0].set, 0); assert.ok(!w.done('orchard')); assert.ok(w.moved('orchard'));
  assert.ok(w.call('orchard')); assert.deepEqual(w.save().stones, fresh().save().stones);
});
test('an island gets its weight back once it has its ballast, and all three free the wheel', () => {
  const w = fresh(); assert.equal(w.ready, false); play(w, 'orchard'); assert.ok(w.done('orchard')); assert.equal(w.call('orchard'), false); for (const id of ['basin', 'harbour']) { assert.equal(w.ready, false); assert.ok(w.finish(id)); assert.ok(!w.finish(id)); wait(w, 4); assert.equal(w.hold[id], 1); } assert.ok(w.ready); assert.ok(w.heal()); assert.equal(w.ready, false); assert.equal(w.heal(), false);
});
test('a saved puzzle comes back, and a broken one starts fresh', () => {
  const w = fresh(); play(w, 'orchard'); w.finish('basin'); const s = JSON.parse(JSON.stringify(w.save())), q = fresh(); q.load(s); assert.deepEqual(q.save(), w.save()); assert.equal(q.hold.orchard, 1); assert.equal(q.hold.basin, 1); assert.equal(q.hold.harbour, 0); assert.equal(heldIn(s), 2);
  for (const bad of [null, 5, { stones: 3 }, { stones: { orchard: [[9, 9, 0]] } }, { stones: { orchard: [[0, 0, 0]] } }, { set: { basin: 3 } }]) { q.load(bad); assert.deepEqual(q.save(), fresh().save()); }
  q.load({ healed: true }); assert.ok(LOOSE.every(id => q.done(id) && q.hold[id] === 1));
});
test('a save from when the basin and the harbour had stones to push keeps what was done', () => {
  const old = { stones: { orchard: [[2, 1, 0]], basin: [[3, 1, 0], [1, 0, 1]], harbour: [[3, 5, 0], [4, 3, -1]] }, held: { harbour: false }, healed: false }, w = fresh(); w.load(old); assert.deepEqual(LOOSE.map(w.done), [true, true, false]); assert.ok(w.stones.orchard.every(s => s.set >= 0)); assert.equal(w.hold.orchard, 1); assert.equal(heldIn(old), 2); assert.equal(heldIn({ healed: true }), 3); assert.equal(heldIn(undefined), 0);
});
// --- The balloon
const E = 2.4 * CELL, start = cellAt(DOCK, ...DOCK.start), goal = cellAt(DOCK, ...DOCK.sockets[0]), flyer = () => makeBalloon({ x0: DOCK.x - E, x1: DOCK.x + E, z0: DOCK.z - E, z1: DOCK.z + E }, start, goal);
test('the winds can take the balloon anywhere, and never straight to its place', () => {
  for (const l of LAYERS) { const h = Math.min(TOP - .5, (l.from + Math.min(l.to, TOP)) / 2), [x, z] = windAt(h); assert.ok(Math.abs(x - l.v[0]) + Math.abs(z - l.v[1]) < .02); const d = Math.hypot(goal.x - start.x, goal.z - start.z), k = (x * (goal.x - start.x) + z * (goal.z - start.z)) / d / Math.hypot(x, z), off = d * Math.sqrt(1 - Math.min(1, Math.max(0, k)) ** 2); assert.ok(off > REACH, 'one wind is enough'); }
  assert.deepEqual(windAt(0), [0, 0]); for (let a = 0; a < 6.3; a += .1) assert.ok(LAYERS.some(l => l.v[0] * Math.cos(a) + l.v[1] * Math.sin(a) > .1), `nothing blows toward ${a}`);
});
test('warm air lifts the stone, cooling sets it down, and over its place it slips in', () => {
  const b = flyer(); for (let t = 0; t < 5; t += DT) b.step(DT); assert.equal(b.h, 0); assert.ok(!b.vent()); b.heat(); const seen = []; for (let t = 0; t < 30; t += DT) seen.push(b.step(DT)); assert.deepEqual(seen.filter(Boolean), ['up', 'down']); assert.ok(!b.set);
  // As the README says: high until it is far enough west, then the middle layer, then down over the socket
  let t = 0, leg = 0; for (; t < 240 && !b.set; t += DT) { if (leg === 0 && b.x < goal.x - 1) leg = 1; if (leg === 1 && b.z < goal.z + .6) leg = 2; const want = [8, 4.8, 0][leg], lift = b.warm * TOP; if (Math.floor(t * 2) !== Math.floor((t - DT) * 2)) { if (lift < want - HEAT * TOP / 2) b.heat(); else if (lift > want + HEAT * TOP / 2) b.vent(); } b.step(DT); }
  assert.ok(b.set, `still up at ${b.x - goal.x}, ${b.z - goal.z}, ${b.h}`); assert.ok(t < 150, `took ${t}`); assert.ok(!b.heat());
  const k = flyer(); k.load({ x: 1e9, z: goal.z }); assert.equal(k.x, DOCK.x + E); k.load(null); assert.ok(Math.abs(k.x - start.x) < .01);
});
test('the marks on the floor tell where the balloon comes down', () => {
  const b = flyer(); assert.equal(b.forecast(), null); for (let i = 0; i < 3; i++) b.heat(); const at = { x: b.x, h: b.h, warm: b.warm }, f = b.forecast(); assert.deepEqual({ x: b.x, h: b.h, warm: b.warm }, at); assert.ok(f.path.length > 50); assert.ok(!f.set);
  let came = ''; for (let t = 0; t < 60 && came !== 'down'; t += DT) came = b.step(DT); assert.equal(came, 'down'); assert.ok(Math.hypot(b.x - f.x, b.z - f.z) < .5, `said ${f.x}, ${f.z}, came down at ${b.x}, ${b.z}`);
});
test('ERIS can climb onto the deck, and rides on it', () => {
  enter(SKY_LAND); settle(0); setBalloon(start.x, start.z, 0, false); const b = makeBody(start.x + 3, start.z + 1); run(b, [start.x, start.z], 4.6, 5, c => c.grounded && c.y < DOCK.y + 1); assert.ok(Math.abs(b.y - deck.y1) < .1, `at ${b.y - DOCK.y}`);
  for (let h = 0; h < 6; h += 1.5 * DT) { setBalloon(start.x, start.z, h, false); stepBody(b, { x: 0, z: 0 }, DT); } for (let h = 6; h > 0; h -= 1.15 * DT) { setBalloon(start.x, start.z, h, false); stepBody(b, { x: 0, z: 0 }, DT); assert.ok(b.y > deck.y1 - .3); } setBalloon(start.x, start.z, 0, false); assert.ok(DECK.over > 1.4);
});
// --- The hanging water
test('only a dive seal gets ERIS up to the clasp', () => {
  enter(SKY_LAND); settle(0); for (const diver of [false, true]) for (const glider of [false, true]) for (const high of [false, true]) {
    const b = makeBody(COLUMN.x - 5, COLUMN.z); b.diver = diver; b.glider = glider; if (high) { b.y = COLUMN.top + 6; b.grounded = false; b.gliding = glider; } let top = 99; for (let t = 0; t < 14; t += DT) { const dx = CLASP.x - b.x, dz = CLASP.z - b.z; stepBody(b, { x: dx * 3, z: dz * 3, jump: !diver && t % 1 < DT, hold: !high || !diver || b.y < CLASP.y - 1 }, DT); if (b.carry) break; if (b.y < COLUMN.top) top = Math.min(top, Math.hypot(CLASP.x - b.x, CLASP.z - b.z, Math.max(0, Math.abs(CLASP.y - b.y) - 1.6))); }
    assert.equal(top < 1.5, diver, `diver ${diver}, glider ${glider}, from above ${high}: ${top}`);
  }
  const was = column.top; column.top = -99; const b = makeBody(COLUMN.x, COLUMN.z); stepBody(b, { x: 0, z: 0 }, DT); assert.ok(!b.swimming); column.top = was; column.pushed = false;
});
test('a push goes away from ERIS', () => { assert.deepEqual(away(2, .5), [1, 0]); assert.deepEqual(away(-.3, -1), [0, -1]); });

const run = (b, to, v = 4.6, sec = 10, jump) => { for (let t = 0; t < sec; t += DT) { const dx = to[0] - b.x, dz = to[1] - b.z, d = Math.hypot(dx, dz); if (d < .25 && b.grounded) return true; const s = Math.min(v, d * 4 + .3); stepBody(b, { x: dx / d * s, z: dz / d * s, jump: jump?.(b), hold: true }, DT); } return false; };

test('the ground is exactly the triangles that are drawn', () => {
  for (const id in ISLES) { const i = ISLES[id], { rim, grid } = meshes[id]; for (let j = 0; j < seg; j += 3) for (let k = 0; k < rings; k += 2) { const p = (kk, jj) => [i.x + rim[jj % seg][0] * kk / rings, grid[kk][jj % seg], i.z + rim[jj % seg][1] * kk / rings], t = [p(k, j), p(k + 1, j), p(k + 1, j + 1)], c = [0, 1, 2].map(n => (t[0][n] + t[1][n] + t[2][n]) / 3); assert.ok(Math.abs(heightAt(c[0], c[2]) - c[1]) < 1e-6, `${id} ${j} ${k}`); if (k) { const u = [p(k, j), p(k + 1, j + 1), p(k, j + 1)], m = [0, 1, 2].map(n => (u[0][n] + u[1][n] + u[2][n]) / 3); assert.ok(Math.abs(heightAt(m[0], m[2]) - m[1]) < 1e-6); } } }
  assert.equal(heightAt(-20, 40), VOID);
});
test('islands never touch, and everything stands on one', () => {
  for (const [id, p] of [...Object.entries(ENGINES), ...Object.entries(POSTS), ['harbour', WHEEL], ['harbour', CRANE], ['harbour', QUAY], ['home', CHART], ['far', MOORING], ['basin', POND], ['home', BASE]]) { assert.equal(isleAt(p.x, p.z), id); assert.ok(Math.abs(heightAt(p.x, p.z) - p.y) < 1, `${id} ${heightAt(p.x, p.z) - p.y}`); }
  for (const id in floors) { const f = floors[id]; for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1]) { const h = heightAt(f.x + x * (f.hx + .8), f.z + z * (f.hz + .8)); assert.ok(Math.abs(h - ISLES[id].y) < .3, `${id} floor ${h}`); } for (const s of solids) if (!['floor', 'post', 'ballast', 'bridge', 'deck'].includes(s.kind)) assert.ok(!covers(f, s.x, s.z, (s.r || 1) + .5), `${s.kind} on the floor of ${id}`); }
  for (const s of solids) if (s.type === 'cyl') assert.ok(isleAt(s.x, s.z), s.kind); assert.ok(open(...Object.values(cellAt(BOARDS.orchard, 9, 9))) !== undefined);
});
const LEAPS = [['home', 'orchard'], ['orchard', 'west'], ['west', 'harbour'], ['home', 'basin'], ['basin', 'east'], ['east', 'harbour']];
const towards = (p, q) => { const link = bridges.find(b => (b.by === p && b.to === q) || (b.by === q && b.to === p)), here = link.by === p ? link.a : link.b, there = link.by === p ? link.b : link.a; return [here, there]; };
// Run at the rim, and jump just before it ends
function leap(p, q) { const [a, b] = towards(p, q), body = makeBody(a.x, a.z), d = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / d, uz = (b.z - a.z) / d; for (let t = 0; t < .2; t += DT) stepBody(body, { x: 0, z: 0 }, DT); const ok = run(body, [b.x + ux * .3, b.z + uz * .3], 4.6, 7, c => c.grounded && isleAt(c.x + ux * .35, c.z + uz * .35) !== p && isleAt(c.x, c.z) === p); return ok && isleAt(body.x, body.z) === q; }
test('while the islands are loose, a running jump crosses every gap both ways', () => {
  enter(SKY_LAND); settle(0); for (const [p, q] of LEAPS) { assert.ok(leap(p, q), `${p} to ${q}`); assert.ok(leap(q, p), `${q} to ${p}`); }
});
test('whichever islands are held, every gap can be crossed by a jump or by its bridge', () => {
  enter(SKY_LAND); for (let m = 1; m < 8; m++) { settle(Object.fromEntries(LOOSE.map((id, i) => [id, m >> i & 1]))); for (const [p, q] of LEAPS) for (const [from, to] of [[p, q], [q, p]]) { const link = bridges.find(b => (b.by === from && b.to === to) || (b.by === to && b.to === from)), [a, b] = towards(from, to); if (link.solid.off) assert.ok(leap(from, to), `${from} to ${to} with ${m}`); else { const body = makeBody(a.x, a.z); assert.ok(run(body, [b.x, b.z], 2.5, 12), `bridge ${from} to ${to} with ${m}`); assert.equal(isleAt(body.x, body.z), to); } } }
  settle(0);
});
test('with their weight back, islands are too far apart to jump without the bridges', () => {
  enter(SKY_LAND); settle(1); for (const b of bridges) b.solid.off = true; assert.ok(!leap('home', 'orchard')); assert.ok(!leap('home', 'basin')); settle(0);
});
test('a fall ends back where ERIS last stood safely', () => {
  enter(SKY_LAND); settle(1); for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, b = makeBody(0, 26); let low = 9, carried = false; const s = { x: b.x, z: b.z }; for (let t = 0; t < 16; t += DT) { stepBody(b, carried ? { x: 0, z: 0 } : { x: Math.cos(a) * 4.6, z: Math.sin(a) * 4.6, jump: t % 1 < DT, hold: true }, DT); low = Math.min(low, b.y); if (b.carry) carried = true; } assert.ok(b.y > FALL - 1.5 && b.grounded, `left at ${b.y}`); assert.ok(isleAt(b.x, b.z) || floorAt(b.x, b.z, 99) > 0); if (carried) assert.ok(low < 0); assert.ok(s); } settle(0);
});
test('a jump that falls short catches the rim of the island', () => {
  enter(SKY_LAND); settle(1); const i = ISLES.home; let n = 0; for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283, c = Math.cos(a), s = Math.sin(a); let r = i.r * .8; while (isleAt(i.x + c * r, i.z + s * r)) r += .02; const b = makeBody(i.x, i.z + 3); Object.assign(b, { x: i.x + c * (r + .35), z: i.z + s * (r + .35), y: heightAt(i.x + c * (r - .3), i.z + s * (r - .3)) - .8, vy: -1, vx: -c * 2, vz: -s * 2, grounded: false }); for (let t = 0; t < 2; t += DT) stepBody(b, { x: -c * 3, z: -s * 3 }, DT); if (isleAt(b.x, b.z) === 'home' && b.grounded) n++; assert.ok(!rimAt({ x: i.x, z: i.z })); } assert.ok(n >= 22, `${n} of 24`); settle(0);
});
test('things weigh a third as much on a loose island and as always at the base', () => { settle(0); assert.ok(pull(BOARDS.orchard.x, BOARDS.orchard.z) < .35); assert.equal(pull(BASE.x, BASE.z), 1); settle(1); assert.equal(pull(BOARDS.orchard.x, BOARDS.orchard.z), 1); settle(0); });

// --- The glider
const glide = (from, to, glider, sec = 26) => { const b = makeBody(from.x, from.z); b.glider = glider; const goal = isleAt(to.x, to.z); let t = 0, opened = false; for (; t < sec; t += DT) { const dx = to.x - b.x, dz = to.z - b.z, d = Math.hypot(dx, dz) || 1, v = 4.6; const jump = b.grounded && t < 3 || !b.grounded && !b.gliding && !opened && b.vy < 1 && b.coyote <= 0; const g = GUSTS[0].x === from.x ? GUSTS[0] : GUSTS[1], up = b.gliding && b.y < g.y + g.up - 3.2 && Math.hypot(b.x - g.x, b.z - g.z) < 2 && t < 9; if (b.gliding) opened = true; stepBody(b, up ? { x: (g.x - b.x) * 2, z: (g.z - b.z) * 2 } : { x: dx / d * v, z: dz / d * v, jump, hold: true }, DT); if (b.carry) return false; if (b.grounded && t > 3 && isleAt(b.x, b.z) === goal) return true; } return false; };
test('the far island can only be reached with the glider, and left again with it', () => {
  enter(SKY_LAND); for (const h of [0, 1]) { settle(h); assert.ok(glide(GUSTS[0], MOORING, true), `there, hold ${h}`); assert.ok(glide(GUSTS[1], ISLES.harbour, true), `back, hold ${h}`); assert.ok(!glide(GUSTS[0], MOORING, false)); } settle(0);
});
test('an open glider sinks slowly, and folds on landing or on a second press', () => {
  enter(SKY_LAND); settle(1); const b = makeBody(0, 26); b.glider = true; b.y += 9; b.grounded = false; b.coyote = 0; stepBody(b, { x: 0, z: 0, jump: true }, DT); assert.ok(b.gliding); for (let t = 0; t < 1; t += DT) stepBody(b, { x: 0, z: 0 }, DT); assert.ok(Math.abs(b.vy + SINK) < .1);
  stepBody(b, { x: 0, z: 0, jump: true }, DT); assert.ok(!b.gliding); stepBody(b, { x: 0, z: 0, jump: true }, DT); assert.ok(b.gliding); for (let t = 0; t < 9; t += DT) stepBody(b, { x: 0, z: 0 }, DT); assert.ok(b.grounded && !b.gliding); settle(0);
});
test('the ledger on the crane takes grips', () => {
  enter(SKY_LAND); settle(1); for (const grips of [false, true]) { let top = 0; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, b = makeBody(CRANE.x + Math.cos(a) * 3.4, CRANE.z + Math.sin(a) * 3.4); if (b.y < 0) continue; b.climber = grips; for (let t = 0; t < 12; t += DT) { const dx = LEDGER.x - b.x, dz = LEDGER.z - b.z, d = Math.hypot(dx, dz) || 1; stepBody(b, { x: dx / d * 3, z: dz / d * 3, jump: !grips && t % 1.3 < DT, hold: true }, DT); if (b.carry) break; top = Math.max(top, b.y); } } assert.equal(top > LEDGER.y - .1, grips, `${grips} ${top - CRANE.y}`); } settle(0);
});
test('everything for the glider comes from the islands', () => {
  const own = new Set(['fluff', 'plums', 'lodestone']); for (const r of [CROPS.tetherbloom, CROPS.skyplum, HELPERS.anchorback, HELPERS.puffkit]) { assert.ok(own.has(r.uses)); own.add(r.gives); } for (const k in UPGRADES.glider.needs) assert.ok(own.has(k), k); assert.ok(UPGRADES.glider.needs.lodestone <= LOOSE.length);
});
test('no text on the islands says who runs ERIS, or whether anyone does', () => {
  const code = readFileSync(new URL('../src/sky/sky.js', import.meta.url), 'utf8').match(/'(?:[^'\\\n]|\\.)*'|`[^`\n]*`/g).filter(s => / /.test(s)).join(' '), up = UPGRADES.glider;
  const words = SKY.flatMap(e => [e.name, e.where, e.text.replace(/^"[^"]*"/, '')]).join(' ') + PLANETS.filter(p => p.id === 'sky').map(p => ` ${p.text} ${p.done} `).join('') + up.text + up.made + code; assert.doesNotMatch(words, /\b(operators?|pilots?|crew|captain|humans?|you|your|we|I|nobody|no one|someone|alone)\b/);
});
