import test from 'node:test';
import assert from 'node:assert/strict';
import { enter } from '../src/land.js';
import { TALL, covers, makeBody, stepBody, topAt } from '../src/physics.js';
import { stuck } from '../src/guide.js';
import { FALL, LEVELS, SLUICES, makeTide, makeWell } from '../src/city/tide.js';
import { BARGE, BASE, BRIDGE, CHAIN, CITY_LAND, CRADLES, DOOR, EAR, GATE, GAUGE, HOUSES, ICE, LEDGE, LINES, MOUTH, PILLAR, STELE, TOWER, WADE, WALL, WEIGHT, WELL, WHEELS, barge, door, heightAt, inWell, lump, onBarge, onTower, onWeight, sea, setBarge, setWeight, solids, weight } from '../src/city/level.js';

const DT = 1 / 60, still = { x: 0, z: 0 };
const setSea = step => { enter(CITY_LAND); sea.y = LEVELS[step]; setBarge(sea.y); setWeight(0); };
const steer = (b, x, z, v = 4.6) => { const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz) || 1, s = Math.min(v, d * 4 + .3); return { x: dx / d * s, z: dz / d * s, d }; };
// Everywhere ERIS can walk from a spot, on a grid. Water that is too deep and walls are in the way, but not what is high enough to walk under. The barge and the tower are left to the tests below.
function walkable(from) {
  const S = .5, key = (i, k) => i * 1000 + k, seen = new Set(), todo = [[Math.round(from.x / S), Math.round(from.z / S)]];
  const ok = (x, z) => Math.hypot(x, z) < 60 && !inWell(x, z) && heightAt(x, z) > sea.y - WADE && !solids.some(s => !s.off && s.kind !== 'gust' && s.y0 < heightAt(x, z) + TALL && topAt(s, x, z) > heightAt(x, z) + .34 && covers(s, x, z, .24));
  while (todo.length) { const [i, k] = todo.pop(), n = key(i, k); if (seen.has(n)) continue; seen.add(n); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = (i + a) * S, z = (k + b) * S; if (!seen.has(key(i + a, k + b)) && ok(x, z) && Math.abs(heightAt(x, z) - heightAt(i * S, k * S)) < .6) todo.push([i + a, k + b]); } }
  return (p, r) => { for (const n of seen) { const i = Math.round(n / 1000), k = n - i * 1000; if (Math.hypot(i * S - p.x, k * S - p.z) < r) return true; } return false; };
}
test('each open sluice uncovers the next street, and only that', () => {
  const start = { x: BASE.x - 2.6, z: BASE.z + 4.6 }, can = {}; for (const step of [3, 2, 1, 0]) { setSea(step); can[step] = walkable(start); }
  assert.ok(can[3](WHEELS.market, 1.5) && can[3](GAUGE, 1.5), 'the first sluice can be reached at once'); assert.ok(!can[3](WHEELS.foundry, 3), 'the second is under water');
  assert.ok(can[2](WHEELS.foundry, 1.5) && can[2](LINES, 1.7)); assert.ok(!can[2](CHAIN, 2.6), 'the chain is under water'); assert.ok(can[2]({ x: WALL.x - 2, z: WALL.z }, 1.5), 'the foundry\'s wall stands on the middle street');
  assert.ok(can[1](CHAIN, 1.5) && can[1](GATE, 1.5)); assert.ok(!can[1](MOUTH, 3.2), 'the mouth is under water'); assert.ok(can[0](MOUTH, 2.8));
  for (const step of [3, 2, 1, 0]) assert.ok(!can[step](DOOR, 8), 'the drop is always too deep');
});
const dir = (from, to) => { const x = to.x - from.x, z = to.z - from.z, d = Math.hypot(x, z); return [x / d, z / d]; };
test('the causeway leads from the high street to the tower at any tide, and it can be walked under', () => {
  for (const step of [3, 2, 1, 0]) { setSea(step); const b = makeBody(Math.sin(-1.85) * 34, Math.cos(-1.85) * 34); b.y = heightAt(b.x, b.z); for (let t = 0; t < 9; t += DT) stepBody(b, steer(b, TOWER.x, TOWER.z, 4), DT); assert.ok(onTower(b) && !b.carry); }
  setSea(1); const { x, z } = BRIDGE.deck, c = Math.cos(1.85), n = Math.sin(1.85), b = makeBody(x + c * 3, z + n * 3); b.y = heightAt(b.x, b.z); for (let t = 0; t < 4; t += DT) stepBody(b, steer(b, x - c * 3, z - n * 3, 3), DT); assert.ok(Math.hypot(b.x - x + c * 3, b.z - z + n * 3) < .6 && b.y < 0, 'under it');
});
test('from the tower only a glider reaches the barge, at any tide', () => {
  const [ux, uz] = dir(TOWER, BARGE); let gap = 99; for (let i = 0; i < 40; i++) for (let k = 0; k < 40; k++) { const e = (n, w) => [[-1, 1][n & 1] * w, ((n >> 1) / 19 * 2 - 1) * w]; const [a, b2] = e(i, 2.2), [c, d] = e(k, 1), p = (o, x, z) => [o.x + x * Math.cos(o.yaw) + z * Math.sin(o.yaw), o.z - x * Math.sin(o.yaw) + z * Math.cos(o.yaw)], P = p(TOWER, a, b2), Q = p(BARGE, c * BARGE.hx, d * BARGE.hz); gap = Math.min(gap, Math.hypot(P[0] - Q[0], P[1] - Q[1])); } assert.ok(gap > 7, `gap ${gap}`);
  const cross = (step, side, lead, glider) => {
    setSea(step); const b = makeBody(TOWER.x + ux * 1.1 - uz * side, TOWER.z + uz * 1.1 + ux * side); b.y = TOWER.top; b.glider = glider; let n = 0;
    for (let t = 0; t < 7; t += DT) { const far = (b.x - TOWER.x) * ux + (b.z - TOWER.z) * uz, jump = b.grounded && !n && far > lead || !b.grounded && n === 1 && b.vy < .3; if (jump) n++; const w = steer(b, BARGE.x, BARGE.z); stepBody(b, { ...w, jump, hold: w.d > 1.2 }, DT); if (onBarge(b)) return true; if (b.carry) return false; } return false;
  };
  for (const step of [3, 2, 1, 0]) { let made = 0; for (const side of [-1.6, -1, 1, 1.6]) for (const lead of [1.8, 2.1, 2.4, 2.7]) { assert.ok(!cross(step, side, lead, false), `a jump at step ${step}`); if (cross(step, side, lead, true)) made++; } assert.ok(made > 3, `a glide at step ${step}: ${made}`); }
});
test('only grips lead up the foundry wall, and nothing stands near it to glide from', () => {
  const up = (climber, side, b) => { for (let t = 0; t < 16; t += DT) { const at = b.y > WALL.top - .1 ? WEIGHT : WALL; b.climber = climber; stepBody(b, { ...steer(b, at.x, at.z, 3), jump: !climber && b.grounded, hold: true }, DT); if (onWeight(b)) return true; } return false; };
  for (const step of [2, 1, 0]) for (let k = 0; k < 8; k++) { setSea(step); const a = k * Math.PI / 4 + .2, x = WALL.x + Math.sin(a) * 2.4, z = WALL.z + Math.cos(a) * 2.4; if (solids.some(s => s.y0 < 1 && covers(s, x, z, .3))) continue; const start = () => { const b = makeBody(x, z); b.y = heightAt(x, z); return b; }; assert.ok(!up(false, k, start()), `no grips at ${k}`); if (k % 2 && Math.hypot(x - WEIGHT.x, z - WEIGHT.z) > 1.9) assert.ok(up(true, k, start()), `grips at ${k}`); }
  // The highest spots ERIS can stand on without grips, and what a jump and a catch add to that. 5.4 metres a metre is how far a glide goes.
  const spots = [[TOWER, TOWER.top], [BRIDGE.deck, BRIDGE.top], [BARGE, LEVELS[3] + BARGE.deck], [BASE, BASE.y + 3.2]]; for (let a = 0; a < 6.3; a += .1) for (let r = 0; r < 60; r += 1.5) { const x = Math.sin(a) * r, z = Math.cos(a) * r, y = heightAt(x, z); if (y < 4.2) spots.push([{ x, z }, y]); }
  for (const [p, y] of spots) assert.ok(y + 1.2 + 1.32 - Math.max(0, Math.hypot(p.x - WEIGHT.x, p.z - WEIGHT.z) - 2.2) / 5.4 < WEIGHT.up, `glide from ${p.x.toFixed(1)}, ${p.z.toFixed(1)} at ${y.toFixed(1)}`);
});
test('the weight goes all the way down once ERIS stands on it, and the gate stays open', () => {
  setSea(2); const t = makeTide(); t.turn(); assert.ok(!t.weight && !t.open.foundry); assert.ok(t.jolt() && !t.jolt()); let came = ''; const b = makeBody(WEIGHT.x, WEIGHT.z); b.y = weight.y1; for (let s = 0; s < FALL + 1; s += DT) { stepBody(b, still, DT); const on = onWeight(b), y = weight.y1; assert.ok(on, 'stays on it'); came ||= t.update(DT); setWeight(t.weight); b.y += weight.y1 - y; }
  assert.equal(came, 'foundry'); assert.ok(weight.y1 < heightAt(b.x, b.z) + 1.3 && t.step === 1); const q = makeTide(); q.load(JSON.parse(JSON.stringify(t.save()))); assert.ok(q.open.foundry && q.weight === 1 && !q.jolt()); setWeight(0);
});
test('the cable opens the belfry only when the sea drops after it is tied', () => {
  const run = (t, s = 12) => { let came = ''; for (let i = 0; i < s / DT; i++) came ||= t.update(DT); return came; };
  let t = makeTide(); t.turn(); assert.equal(run(t), ''); assert.ok(!t.open.belfry); assert.ok(t.tie() && !t.tie()); assert.equal(run(t), '', 'not by itself'); t.turn(); assert.equal(run(t), ''); t.turn(); assert.equal(run(t), 'belfry', 'close the market, and open it again');
  t = makeTide(); t.tie(); assert.ok(t.jolt()); let came = []; for (let i = 0; i < 1200; i++) { const c = t.update(DT); if (c) came.push(c); } assert.deepEqual(came, ['foundry', 'belfry'], 'the foundry does it too');
  t = makeTide(); t.tie(); t.turn(); run(t, 1); const q = makeTide(); q.load(JSON.parse(JSON.stringify(t.save()))); assert.equal(run(q, 1), 'belfry', 'also when the game is left halfway');
});
test('with either tool alone one more sluice opens, with both the city heals from any state', () => {
  const NEEDS = { market: '', foundry: 'grips', belfry: 'glider' }, id = t => JSON.stringify(t.save()), load = s => { const t = makeTide(); t.load(JSON.parse(s)); return t; }, settle = t => { for (let i = 0; i < 400; i++) t.update(.05); };
  for (const kit of [[], ['grips'], ['glider'], ['grips', 'glider']]) {
    const seen = new Set(), next = new Map(), todo = [id(makeTide())], moves = [t => t.turn(), t => t.step <= 2 && kit.includes('grips') && t.jolt(), t => kit.includes('glider') && t.tie(), t => t.heal()];
    while (todo.length) { const s = todo.pop(); if (seen.has(s)) continue; seen.add(s); for (const m of moves) { const q = load(s); if (!m(q)) continue; settle(q); const n = id(q); (next.get(n) || next.set(n, new Set()).get(n)).add(s); todo.push(n); } }
    const states = [...seen].map(s => JSON.parse(s)), most = Math.max(...states.map(s => SLUICES.filter(i => s.open[i]).length)); assert.equal(most, 1 + kit.length); assert.equal(states.some(s => s.healed), kit.length === 2);
    const has = new Set(kit), full = states.find(s => SLUICES.filter(i => s.open[i]).length === most); assert.equal(stuck(NEEDS, full.open, has), kit.length < 2);
    if (kit.length === 2) { const won = new Set(), back = [...seen].filter(s => JSON.parse(s).healed); while (back.length) { const s = back.pop(); if (won.has(s)) continue; won.add(s); for (const p of next.get(s) || []) back.push(p); } assert.equal(won.size, seen.size, 'no dead ends'); }
  }
});
test('the sea moves slowly, the mouth waits for it, and older saves keep what was done', () => {
  const t = makeTide(); assert.equal(t.sea, LEVELS[3]); Object.assign(t.open, { market: true, foundry: true, belfry: true }); t.update(1); assert.ok(!t.heal(), 'not while the water is still going down'); for (let i = 0; i < 2000; i++) t.update(DT); assert.ok(t.ready && t.heal()); for (let i = 0; i < 2000; i++) t.update(DT); assert.ok(Math.abs(t.sea - LEVELS[1]) < .03); assert.ok(!t.turn() && !t.tie());
  const load = o => { const q = makeTide(); q.load(o); return q; }; assert.equal(load(JSON.parse(JSON.stringify(t.save()))).sea, LEVELS[1]); for (const bad of [null, 4, { open: 3 }, { open: { market: 'x' }, healed: 1, tied: 'x' }]) assert.deepEqual(load(bad).save(), makeTide().save());
  const old = load({ open: { market: true, foundry: false, belfry: true }, afloat: true, moved: true, healed: false }); assert.ok(old.open.belfry && old.tied && old.moved && !old.open.foundry && old.step === 1); assert.equal(load({ open: { market: true, foundry: true, belfry: true }, afloat: true, healed: true }).weight, 1);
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
