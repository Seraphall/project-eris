import test from 'node:test';
import assert from 'node:assert/strict';
import { enter } from '../src/land.js';
import { TALL, covers, makeBody, stepBody, topAt } from '../src/physics.js';
import { LEVELS, SLUICES, makeTide, makeWell } from '../src/city/tide.js';
import { BARGE, BASE, CHAIN, CITY_LAND, CRADLES, DOOR, EAR, GATE, GAUGE, HOUSES, ICE, LEDGE, LINES, MOUTH, PILLAR, STELE, TOWER, WADE, WELL, WHEELS, barge, door, heightAt, inWell, lump, sea, setBarge, solids } from '../src/city/level.js';

const DT = 1 / 60, still = { x: 0, z: 0 };
const setSea = (step, afloat = false) => { enter(CITY_LAND); sea.y = LEVELS[step]; setBarge(sea.y, afloat); };
const steer = (b, x, z, v = 4.6) => { const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz) || 1, s = Math.min(v, d * 4 + .3); return { x: dx / d * s, z: dz / d * s, d }; };
// Everywhere ERIS can walk from a spot, on a grid. Water that is too deep and walls are in the way; the barge and the tower are left to the tests below.
function walkable(from) {
  const S = .5, key = (i, k) => i * 1000 + k, seen = new Set(), todo = [[Math.round(from.x / S), Math.round(from.z / S)]];
  const ok = (x, z) => Math.hypot(x, z) < 60 && !inWell(x, z) && heightAt(x, z) > sea.y - WADE && !solids.some(s => !s.off && s.kind !== 'gust' && topAt(s, x, z) > heightAt(x, z) + .34 && covers(s, x, z, .24));
  while (todo.length) { const [i, k] = todo.pop(), n = key(i, k); if (seen.has(n)) continue; seen.add(n); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = (i + a) * S, z = (k + b) * S; if (!seen.has(key(i + a, k + b)) && ok(x, z) && Math.abs(heightAt(x, z) - heightAt(i * S, k * S)) < .6) todo.push([i + a, k + b]); } }
  return (p, r) => { for (const n of seen) { const i = Math.round(n / 1000), k = n - i * 1000; if (Math.hypot(i * S - p.x, k * S - p.z) < r) return true; } return false; };
}
test('each open sluice uncovers the next street, and only that', () => {
  const start = { x: BASE.x - 2.6, z: BASE.z + 4.6 }, can = {}; for (const step of [3, 2, 1, 0]) { setSea(step); can[step] = walkable(start); }
  assert.ok(can[3](WHEELS.market, 1.5) && can[3](GAUGE, 1.5), 'the first sluice can be reached at once'); assert.ok(!can[3](WHEELS.foundry, 3), 'the second is under water');
  assert.ok(can[2](WHEELS.foundry, 1.5) && can[2](LINES, 1.7)); assert.ok(!can[2](CHAIN, 2.6), 'the chain is under water'); assert.ok(can[2](BARGE, 4), 'the barge is close to the middle street');
  assert.ok(can[1](CHAIN, 1.5) && can[1](GATE, 1.5)); assert.ok(!can[1](MOUTH, 3.2), 'the mouth is under water'); assert.ok(can[0](MOUTH, 2.8));
  for (const step of [3, 2, 1, 0]) assert.ok(!can[step](DOOR, 8), 'the drop is always too deep');
});
test('the barge is the only way up the tower, and only at the right height', () => {
  const board = step => {
    setSea(step, true); const out = { x: Math.sin(-1.85), z: Math.cos(-1.85) }, b = makeBody(out.x * 22.4, out.z * 22.4); b.grounded = true; b.y = heightAt(b.x, b.z);
    for (let t = 0; t < 14; t += DT) { const up = b.y > barge.y1 - .1 && !b.grip, w = steer(b, TOWER.x, TOWER.z), edge = Math.hypot(b.x, b.z) < (up ? 18.9 : 22.1); stepBody(b, { ...w, jump: b.grounded && edge, hold: true }, DT); if (b.grounded && b.y > TOWER.top - .05) return true; if (b.carry) return false; } return false;
  };
  assert.ok(board(2), 'two steps up it reaches the roof'); assert.ok(!board(1)); assert.ok(!board(3));
  for (const step of [0, 1, 2]) { setSea(step, false); for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, x = TOWER.x + Math.sin(a) * 3.6, z = TOWER.z + Math.cos(a) * 3.6; if (heightAt(x, z) < sea.y - WADE) continue; const b = makeBody(x, z); b.y = heightAt(x, z); for (let t = 0; t < 4; t += DT) { stepBody(b, { ...steer(b, TOWER.x, TOWER.z), jump: b.grounded, hold: true }, DT); assert.ok(b.y < TOWER.top - .3, `up the wall at step ${step}`); } } }
  for (const h of HOUSES) assert.ok(Math.hypot(h.x - TOWER.x, h.z - TOWER.z) > 8);
});
test('the city can be healed from any state, and not without the barge', () => {
  const start = () => makeTide(), seen = new Set(), won = new Set(), next = new Map(), id = t => JSON.stringify(t.save()), load = s => { const t = start(); t.load(JSON.parse(s)); return t; };
  const moves = t => { const s = t.step, out = []; if (t.healed) return out; out.push(q => q.turn('market')); if (s <= 2) out.push(q => q.turn('foundry')); if (s === 2 && t.afloat) out.push(q => q.turn('belfry')); if (s <= 1) out.push(q => { q.moved = true; q.free(); }); out.push(q => q.heal()); return out; };
  const todo = [id(start())]; while (todo.length) { const s = todo.pop(); if (seen.has(s)) continue; seen.add(s); for (const m of moves(load(s))) { const q = load(s); m(q); q.sea = q.want; const n = id(q); (next.get(n) || next.set(n, new Set()).get(n)).add(s); todo.push(n); } }
  const back = [...seen].filter(s => JSON.parse(s).healed); assert.ok(back.length); while (back.length) { const s = back.pop(); if (won.has(s)) continue; won.add(s); for (const p of next.get(s) || []) back.push(p); } assert.equal(won.size, seen.size, 'no dead ends');
  assert.ok([...seen].filter(s => JSON.parse(s).healed).every(s => JSON.parse(s).afloat));
});
test('the sea moves slowly, and the mouth waits for it', () => {
  const t = makeTide(); assert.equal(t.sea, LEVELS[3]); for (const s of SLUICES) t.turn(s); t.update(1); assert.ok(!t.heal(), 'not while the water is still going down'); for (let i = 0; i < 2000; i++) t.update(DT); assert.ok(t.ready && t.heal()); for (let i = 0; i < 2000; i++) t.update(DT); assert.ok(Math.abs(t.sea - LEVELS[1]) < .03); assert.ok(!t.turn('market'));
  const q = makeTide(); q.load(JSON.parse(JSON.stringify(t.save()))); assert.equal(q.sea, LEVELS[1]); for (const bad of [null, 4, { open: 3 }, { open: { market: 'x' }, healed: 1 }]) { const w = makeTide(); w.load(bad); assert.deepEqual(w.save(), makeTide().save()); }
});
test('water that rises over ERIS sets it down somewhere dry', () => {
  for (const [p, step] of [[GATE, 2], [WHEELS.foundry, 3], [CHAIN, 3], [{ x: 3, z: 3 }, 1], [{ x: 0, z: -24 }, 3]]) { setSea(step); const b = makeBody(p.x + 1.4, p.z + 1.4); b.y = heightAt(b.x, b.z); let carried = false; for (let t = 0; t < 5; t += DT) { stepBody(b, still, DT); carried ||= !!b.carry; } assert.ok(b.grounded && !b.carry && carried); assert.ok(b.y > sea.y - WADE, 'on dry ground'); }
  setSea(3); const b = makeBody(WHEELS.market.x, WHEELS.market.z + 3); for (let t = 0; t < 8; t += DT) { stepBody(b, steer(b, 0, 0), DT); assert.ok(!b.carry && b.y > sea.y - WADE - .1, 'walking stops at the edge of deep water'); }
});

const diver = (x, z, y) => { const b = makeBody(x, z); b.diver = true; b.y = y ?? heightAt(x, z); return b; };
test('with the dive seal ERIS walks on the bottom, rises, floats and climbs out', () => {
  setSea(1); const b = diver(6, -12); for (let t = 0; t < 8; t += DT) stepBody(b, steer(b, 0, -28, 2.5), DT); assert.ok(b.swimming && b.y < -11, `down in the drop: ${b.y}`);
  for (let t = 0; t < 8; t += DT) stepBody(b, { ...still, hold: true }, DT); assert.ok(Math.abs(sea.y - b.y - 1.06) < .12, `floats with its head out: ${sea.y - b.y}`);
  for (let t = 0; t < 22; t += DT) stepBody(b, { ...steer(b, 6, 12.5, 2.6), hold: b.z < 6 }, DT); assert.ok(b.y > sea.y - WADE - .1 && !b.swimming, 'walks out'); assert.ok(!b.carry);
});
test('the well stays dry and closed, and its door is the only way in', () => {
  door.off = false; for (const step of [1, 3]) for (let k = 0; k < 14; k++) { setSea(step); const a = k * Math.PI / 7, r = WELL.r + 3.4, b = diver(WELL.x + Math.sin(a) * r, WELL.z + Math.cos(a) * r); for (let t = 0; t < 14; t += DT) { stepBody(b, { ...steer(b, WELL.x, WELL.z, 3), jump: Math.round(t * 60) % 40 === 0, hold: t < 11 }, DT); assert.ok(!inWell(b.x, b.z), `over or through the wall at ${k}`); } }
  door.off = true; const b = diver(0, DOOR.z + 4); for (let t = 0; t < 6; t += DT) stepBody(b, steer(b, 0, WELL.z + 7, 2.6), DT); assert.ok(inWell(b.x, b.z) && !b.swimming); assert.ok(b.y < WELL.y + .3); door.off = false;
});
test('the last machine takes the grips and the glider', () => {
  setSea(1); const up = b => { for (let t = 0; t < 14 && b.y < LEDGE.top - .05; t += DT) stepBody(b, steer(b, LEDGE.x, LEDGE.z, 4), DT); return b.y > LEDGE.top - .05; };
  const no = diver(LEDGE.x + 2.6, LEDGE.z); assert.ok(!up(no)); const b = diver(LEDGE.x + 2.6, LEDGE.z); b.climber = true; assert.ok(up(b), 'up the notched wall');
  const cross = glider => { const q = diver(LEDGE.x - .6, LEDGE.z, LEDGE.top); q.glider = glider; let n = 0; for (let t = 0; t < 5; t += DT) { const edge = q.x > LEDGE.x + LEDGE.w / 2 - .25; const jump = q.grounded && edge && !n++ || !q.grounded && n === 1 && q.vy < .5 && q.y > LEDGE.top && !!++n; stepBody(q, { ...steer(q, PILLAR.x - .8, PILLAR.z), jump, hold: true }, DT); if (q.grounded && Math.abs(q.y - PILLAR.top) < .05) return true; if (q.grounded && q.y < LEDGE.top - 3) return false; } return false; };
  assert.ok(cross(true), 'a glide reaches the pillar'); assert.ok(!cross(false), 'a jump does not');
  for (const c of CRADLES) assert.ok(inWell(c.x, c.z));
});
test('the locks take one tool each, and the answer is kept as it was given', () => {
  const w = makeWell(); assert.ok(!w.open); for (const id of ['light', 'heat', 'sound']) { assert.ok(!w.open); w.unlock(id); } assert.ok(w.open); assert.equal(w.reply('maybe'), ''); assert.equal(w.reply('silent'), 'silent'); assert.equal(w.reply('spoke'), 'silent');
  const q = makeWell(); q.load(JSON.parse(JSON.stringify(w.save()))); assert.ok(q.open && q.answer === 'silent'); for (const bad of [null, 3, { locks: 5, answer: 7 }]) { const x = makeWell(); x.load(bad); assert.ok(!x.open && !x.answer); }
});
test('things stand on level ground, and none of them in each other', () => {
  for (const p of [WHEELS.market, WHEELS.foundry, GAUGE, LINES, GATE, STELE, EAR, ICE]) assert.ok(Math.abs(heightAt(p.x, p.z) - p.y) < .3, `${JSON.stringify(p)} ${heightAt(p.x, p.z)}`); for (let z = BASE.z + 1; z < BASE.z + 5; z += .5) for (const x of [-1, 0, 1]) assert.ok(Math.abs(heightAt(x, z) - BASE.y) < .12, 'room for the ramp');
  for (const h of HOUSES) for (const o of solids) if (o !== h && ['house', 'lines', 'gatepost', 'gauge', 'station'].includes(o.kind)) assert.ok(Math.hypot(h.x - o.x, h.z - o.z) > 2, `${o.kind}`); assert.ok(HOUSES.length > 20); assert.ok(lump && TALL);
});

test('the edge of deep water never holds ERIS', () => {
  for (const step of [3, 2]) { setSea(step); let n = 0; for (let k = 0; k < 24; k++) {
    const a = k / 24 * 6.283, b = makeBody(Math.sin(a) * 34, Math.cos(a) * 34); b.y = heightAt(b.x, b.z); if (b.y < sea.y - WADE + .02 || Math.abs(a - 3.14) < 1) continue; n++;
    for (let t = 0; t < 6; t += DT) stepBody(b, steer(b, 0, 0), DT); for (let t = 0; t < 2.5; t += DT) stepBody(b, still, DT);       // straight at the water, then stand there
    const from = { x: b.x, z: b.z }, was = JSON.stringify({ ...b, solids: 0 }); let far = 0; for (let d = 0; d < 8 && far < 2; d++) { const c = { ...JSON.parse(was), solids }, w = { x: Math.sin(d * .785) * 3, z: Math.cos(d * .785) * 3 }; for (let t = 0; t < 6; t += DT) { stepBody(c, w, DT); far = Math.max(far, Math.hypot(c.x - from.x, c.z - from.z)); } } assert.ok(far > 2, `held at ${from.x.toFixed(1)}, ${from.z.toFixed(1)} with the sea at ${sea.y}`);
  } assert.ok(n > 5); }
});
