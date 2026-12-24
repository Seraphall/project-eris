import test from 'node:test';
import assert from 'node:assert/strict';
import { CHANNELS, COURT, EDGE, PONDS, along, heightAt, solids, terrain } from '../src/level.js';
import { covers, makeBody, stepBody, topAt } from '../src/physics.js';

const DT = 1 / 60;
const court = (lx, lz) => { const c = Math.cos(COURT.yaw), s = Math.sin(COURT.yaw); return [COURT.x + lx * c + lz * s, COURT.z - lx * s + lz * c]; };
function run(b, to, speed, sec, jump = () => false) {
  for (let t = 0; t < sec; t += DT) {
    const dx = to[0] - b.x, dz = to[1] - b.z, d = Math.hypot(dx, dz) || 1e-6, v = Math.min(speed, d * 8); if (d < .1 && b.grounded) break;
    stepBody(b, { x: dx / d * v, z: dz / d * v, jump: jump(b), hold: true }, DT);
  }
  return b;
}
const drop = (x, z) => { const b = makeBody(x, z); for (let i = 0; i < 60; i++) stepBody(b, { x: 0, z: 0 }, DT); return b; };

test('height lookup matches the drawn grid', () => {
  for (const [i, j] of [[10, 20], [64, 64], [90, 41]]) assert.ok(Math.abs(heightAt(terrain.lines[i], terrain.lines[j]) - terrain.grid[i][j]) < 1e-9);
});
test('stands still on flat ground', () => { const b = drop(5, 8); assert.ok(b.grounded); assert.ok(Math.hypot(b.x - 5, b.z - 8) < .05); });
test('jump clears about a metre and lands again', () => {
  const b = drop(5, 8), y = b.y; let top = 0;
  for (let i = 0; i < 90; i++) { stepBody(b, { x: 0, z: 0, jump: i === 0, hold: true }, DT); top = Math.max(top, b.y - y); }
  assert.ok(top > 1 && top < 1.3, `jumped ${top}`); assert.ok(b.grounded);
});
test('a tap jumps lower than a hold', () => {
  const peak = hold => { const b = drop(5, 8), y = b.y; let top = 0; for (let i = 0; i < 90; i++) { stepBody(b, { x: 0, z: 0, jump: i === 0, hold }, DT); top = Math.max(top, b.y - y); } return top; };
  assert.ok(peak(false) < peak(true) * .7);
});
test('the ramp leads up to the terrace', () => { const b = drop(...court(-8.5, 0)); run(b, court(0, 0), 2.6, 8); assert.ok(b.y > COURT.y + 2.3, `reached ${b.y}`); });
test('stairs can be walked up without jumping', () => { const b = drop(...court(-1.4, -5.5)); run(b, court(-1.4, -2.5), 2, 4); assert.ok(b.y > COURT.y + 1, `reached ${b.y}`); });
test('a wall stops ERIS', () => { const b = drop(...court(-1.8, 3.6)); run(b, court(-1.8, 0), 4.6, 3); assert.ok(b.y < COURT.y + .5); });
test('the gap can be cleared with a running jump', () => {
  const b = drop(...court(-2, 0)); assert.ok(b.y > 2.5);
  run(b, court(5.9, 0), 4.6, 4, q => q.grounded && Math.hypot(q.x - court(2.2, 0)[0], q.z - court(2.2, 0)[1]) < .25);
  assert.ok(b.y > COURT.y + 2.3, `ended at ${b.y}`);
});
test('the route to the lookout can be jumped', () => {
  const b = drop(...court(5.9, 0));
  for (const [x, z, h] of [[5.9, 4.1, 3.2], [2.6, 5.4, 3.9], [-1.2, 5.6, 4.6]]) {
    const from = [b.x, b.z], to = court(x, z), stand = solids.find(s => s.kind === 'block' && covers(s, ...from));
    run(b, to, 3.6, 4, q => { const d = Math.hypot(to[0] - q.x, to[1] - q.z), ux = (to[0] - q.x) / d, uz = (to[1] - q.z) / d; return q.grounded && !covers(stand, q.x + ux * .15, q.z + uz * .15); });
    assert.ok(Math.abs(b.y - COURT.y - h) < .05, `wanted ${h}, got ${b.y - COURT.y}`);
  }
});
test('the hills keep ERIS in, from every direction, even while jumping', () => {
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * 6.283, b = drop(Math.cos(a) * 36, Math.sin(a) * 36); run(b, [Math.cos(a) * 90, Math.sin(a) * 90], 4.6, 20, () => true);
    assert.ok(Math.hypot(b.x, b.z) < EDGE - 3, `escaped to ${Math.hypot(b.x, b.z)} heading ${a}`);
  }
});
test('ERIS can walk across every channel without jumping', () => {
  for (const c of CHANNELS) for (const k of [.3, .75]) {
    const p = along(c, k), side = d => [p.x + p.dz * d, p.z - p.dx * d], b = drop(...side(2.4)); run(b, side(-2.4), 1.5, 6);
    assert.ok(Math.hypot(b.x - side(-2.4)[0], b.z - side(-2.4)[1]) < .3, `stuck crossing ${c.id} at ${k}`);
  }
});
test('ERIS can walk out of every pond', () => {
  for (const p of PONDS) for (let i = 0; i < 8; i++) { const a = i * .785 + .2, b = drop(p.x, p.z); run(b, [p.x + Math.cos(a) * (p.r + 2), p.z + Math.sin(a) * (p.r + 2)], 1.5, 12, q => Math.hypot(q.vx, q.vz) < .2); assert.ok(b.y > p.y - .5, `${p.id} ${i} ${b.y}`); }
});
test('random play never ends inside a solid or under the ground', () => {
  let s = 1; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let n = 0; n < 20; n++) {
    const b = drop(COURT.x + (rnd() - .5) * 16, COURT.z + (rnd() - .5) * 16); let w = { x: 0, z: 0 };
    for (let i = 0; i < 1200; i++) {
      if (i % 40 === 0) { const a = rnd() * 6.3; w = { x: Math.cos(a) * 4.6, z: Math.sin(a) * 4.6 }; }
      stepBody(b, { ...w, jump: rnd() < .03, hold: true }, DT);
      assert.ok(b.y >= heightAt(b.x, b.z) - 1e-6);
      for (const q of solids) if (covers(q, b.x, b.z, -.02)) assert.ok(b.y >= topAt(q, b.x, b.z) - .13, `inside ${q.kind}`);
    }
  }
});
