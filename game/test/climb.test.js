import test from 'node:test';
import assert from 'node:assert/strict';
import { enter } from '../src/land.js';
import { footing, makeLimbs } from '../src/limbs.js';
import { HANG, makeBody, stepBody } from '../src/physics.js';

// A flat field with things to climb. The camera looks north (-z), so pushing on is { z: -3 }.
const DT = 1 / 60, IN = { x: 0, z: -3 }, OUT = { x: 0, z: 3 }, RIGHT = { x: 3, z: 0 }, LEFT = { x: -3, z: 0 }, REST = { x: 0, z: 0 };
const box = (x, z, hx, hz, y1, o = {}) => ({ type: 'box', x, z, yaw: 0, hx, hz, y0: -1, y1, grab: true, ...o }), trunk = (x, z, r, y1, o = {}) => ({ type: 'cyl', x, z, r, y0: -1, y1, ...o });
const field = (solids, o = {}) => enter({ heightAt: () => 0, solids, edge: 60, ...o });
const body = (x, z, climber = true) => Object.assign(makeBody(x, z), { climber });
const go = (b, wish, sec, each) => { for (let t = 0; t < sec; t += DT) { stepBody(b, { hold: true, ...wish }, DT); if (each?.(b)) break; } return b; }, press = (b, wish) => stepBody(b, { ...wish, jump: true, hold: true }, DT);
const onWall = (b, sec = 1.5) => { go(b, IN, sec); assert.ok(b.grip?.wall, 'on the wall'); return b; };
const hang = b => { go(b, IN, .1); press(b, IN); go(b, IN, 1, q => q.grip); go(b, REST, .4); assert.ok(b.grip && !b.grip.wall && !b.grip.climb, 'hanging'); return b; };

test('hanging from an edge, ERIS moves along it both ways and stops where there is nothing left to hold', () => {
  field([box(0, -3, 2, 2, 2.2), box(3.2, -1, .8, 4, 6)]); const b = hang(body(0, -.6, false)), x = b.x; go(b, LEFT, 1); assert.ok(b.x < x - .6 && b.grip, `at ${b.x}`); go(b, RIGHT, 6); assert.ok(b.grip && b.x > 1.2 && b.x < 2.2, `stopped at ${b.x}`);       // a wall in the way
  go(b, IN, 1); assert.ok(b.grounded && Math.abs(b.y - 2.2) < .05);
});
test('along an edge ERIS goes round the corner while the stick stays put, and can climb up there', () => {
  field([box(0, -3, 2, 2, 2.2)]); const b = hang(body(0, -.6, false)); go(b, RIGHT, 5); assert.ok(b.grip && b.grip.nx > .9, `normal ${b.grip?.nx}`); assert.ok(b.x > 2.1); go(b, REST, .2); go(b, LEFT, 1); assert.ok(b.grounded && b.y > 2.1);
});
test('an edge leads on to the next one beside it', () => {
  field([box(0, -3, 1.2, 2, 2.2), box(2.5, -3, 1.2, 2, 2.3)]); const b = hang(body(0, -.6, false)); go(b, RIGHT, 3); assert.ok(b.grip && b.x > 1.7, `at ${b.x}`); assert.ok(Math.abs(b.y - (2.3 - HANG)) < .03);
});
test('on a wall ERIS goes round corners', () => {
  field([box(0, -3, 1.5, 1.5, 9, { climb: true })]); const b = onWall(body(0, -1.1)); const y = b.y; go(b, RIGHT, 2.4); assert.ok(b.grip?.wall && b.grip.nx > .9); assert.ok(Math.abs(b.y - y) < .02);
});
test('a jump up the wall reaches higher at once, and gets no higher than the top', () => {
  field([box(0, -3, 2, 2, 5, { climb: true })]); const b = onWall(body(0, -.6), 1), y = b.y; press(b, IN); go(b, REST, .4); assert.ok(b.grip && b.y > y + 1.2 && b.y < y + 1.45, `rose ${b.y - y}`);
  for (let i = 0; i < 6; i++) { press(b, IN); go(b, REST, .6); } assert.ok(b.grounded && Math.abs(b.y - 5) < .02);
});
test('a jump sideways leaps along the wall, and over a gap to the next', () => {
  field([box(0, -3, 1.5, 1.5, 9, { climb: true }), box(4.9, -3, 1.5, 1.5, 9, { climb: true })]); const b = onWall(body(.9, -1.1), 2.5); press(b, RIGHT); go(b, RIGHT, 1.2, q => q.grip); assert.ok(b.grip?.wall && b.x > 3.1 && b.grip.nz > .9, `at ${b.x}, ${b.y}`);
});
test('with no direction a jump leaps off', () => { field([box(0, -3, 1.5, 1.5, 9, { climb: true })]); const b = onWall(body(0, -1.1)); const { z } = b; press(b, REST); go(b, REST, 1.5); assert.ok(b.grounded && b.z > z + .5, `${z} to ${b.z}`); });
test('round trunks can be climbed and circled', () => {
  field([trunk(0, -3, .8, 9, { climb: true, grab: true })]); const b = onWall(body(0, -1.7)); go(b, RIGHT, 8); assert.ok(b.grip?.wall); let far = 0, was = Math.atan2(b.z + 3, b.x); go(b, RIGHT, 8, q => { const a = Math.atan2(q.z + 3, q.x); far += Math.abs(Math.atan2(Math.sin(a - was), Math.cos(a - was))); was = a; }); assert.ok(far > 6, `turned ${far}`);
  go(b, REST, .2); const toward = () => ({ x: -b.grip.nx * 3, z: -b.grip.nz * 3 }); for (let i = 0; i < 900 && b.grip; i++) stepBody(b, toward(), DT); assert.ok(b.y > 8.9, `top ${b.y}`);
});
test('roots can be climbed without grips, notched walls can not', () => {
  field([box(0, -3, 1, 1, 5, { climb: 'free' })]); const b = body(0, -1.6, false); go(b, IN, 6, q => q.grounded && q.y > 4); assert.ok(b.y > 4.9); field([box(0, -3, 1, 1, 5, { climb: true })]); const c = body(0, -1.6, false); go(c, IN, 3); assert.ok(!c.grip && c.y < .1);
});
test('a wall lets go where it gives no hold', () => {
  let wet = false; field([box(0, -3, 2, 2, 8, { climb: true, holds: (x, y) => !wet || y < 2 })]); const b = onWall(body(0, -.6), 2.5); assert.ok(b.y > 2); wet = true; go(b, IN, .1); assert.ok(b.slipped && !b.grip); go(b, REST, 1.5); assert.ok(b.grounded);
  go(b, IN, 6); assert.ok(b.y < 2.1, `held at ${b.y}`);
});
test('the map ends in a circle, and goes on where an area joins it', () => {
  field([], { areas: [{ x: 0, z: -85, edge: 30 }] }); const b = body(0, -50); go(b, { x: 0, z: -9 }, 12); assert.ok(b.z < -110 && b.z > -115.1, `north to ${b.z}`); go(b, { x: 9, z: 0 }, 12); assert.ok(b.x < 30.1);
  const c = body(50, 0); go(c, { x: 9, z: 0 }, 5); assert.ok(c.x < 60.01 && c.x > 59);
});
test('climbing about at random never ends inside a wall or below the ground', () => {
  const solids = [box(0, -3, 1.5, 1.5, 6, { climb: true }), box(4, -3, 1.5, 1.5, 2.2), trunk(-4, -3, .8, 7, { climb: true, grab: true }), box(0, 2, 5, .5, 3, { climb: 'free' }), box(8, -3, 1.2, 1.2, 5, { yaw: .5, climb: true })]; field(solids);
  let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, covers = (q, x, z, pad) => { if (q.type === 'cyl') return Math.hypot(x - q.x, z - q.z) < q.r + pad; const dx = x - q.x, dz = z - q.z, c = Math.cos(q.yaw), n = Math.sin(q.yaw); return Math.abs(dx * c - dz * n) < q.hx + pad && Math.abs(dx * n + dz * c) < q.hz + pad; };
  for (let n = 0; n < 40; n++) { const b = body((rnd() - .5) * 14, -.6 - rnd() * .3); let w = REST; for (let i = 0; i < 1500; i++) { if (i % 30 === 0) { const a = Math.floor(rnd() * 8) * .785; w = { x: Math.cos(a) * 3, z: Math.sin(a) * 3 }; } stepBody(b, { ...w, jump: rnd() < .04, hold: true }, DT); assert.ok(b.y >= -1e-6 && Number.isFinite(b.x)); if (!b.grip) for (const q of solids) if (covers(q, b.x, b.z, -.12)) assert.ok(b.y >= q.y1 - .2, `inside at ${b.x}, ${b.y}, ${b.z}`); } }
});

// Moves a body on a wall and keeps an eye on its hands and feet: [right hand, left hand, right foot, left foot]
const watch = (b, limbs, wish, sec, look = () => {}) => {
  const steps = [0, 0, 0, 0]; let was = null;
  go(b, wish, sec, q => {
    if (!q.grip || q.grip.climb) return true; const l = limbs.step(q, q.y, DT), g = q.grip;
    l.spots.forEach((p, i) => { if (was?.[i].held && p.held) assert.ok(Math.hypot(p.x - was[i].x, p.y - was[i].y, p.z - was[i].z) < 1e-6, `limb ${i} slid`); if (was?.[i].held && !p.held) steps[i]++; });
    look(l, g, q); was = l.spots;
  }); return steps;
};
const along = (g, p) => (p.z - g.z) * g.nx - (p.x - g.x) * g.nz;
test('hands and feet take turns on the wall whichever way ERIS goes, and none of them slides or gets left behind', () => {
  for (const [name, wish] of Object.entries({ up: IN, down: OUT, right: RIGHT, left: LEFT, slantwise: { x: 2.1, z: -2.1 } })) {
    field([box(0, -3, 6, 2, 30, { climb: true })]); const b = onWall(body(0, -.6)); b.y = 12; const limbs = makeLimbs(); watch(b, limbs, REST, .5);
    const steps = watch(b, limbs, wish, 2, (l, g, q) => {
      assert.ok(l.spots.filter(p => p.held).length >= 2, `${name}: hangs by fewer than two`); assert.ok(along(g, l.spots[3]) - along(g, l.spots[2]) > .04, `${name}: the feet cross`);
      for (const p of l.spots.slice(2)) assert.ok(p.y - q.y > -.05 && p.y - q.y < .42, `${name}: a foot at ${(p.y - q.y).toFixed(2)}`); for (const p of l.spots.slice(0, 2)) assert.ok(p.y - q.y > .82 && p.y - q.y < 1.3, `${name}: a hand at ${(p.y - q.y).toFixed(2)}`);
    });
    assert.ok(steps.every(n => n >= 3 && n <= 8), `${name}: ${steps}`); watch(b, limbs, REST, 1); assert.deepEqual(watch(b, limbs, REST, 2), [0, 0, 0, 0], `${name}: fidgets at rest`);
  }
});
test('hands and feet stay on a trunk all the way round, and find the next side of a corner', () => {
  const T = trunk(0, -3, .8, 20, { climb: true }); field([T]); let b = onWall(body(0, -1.6)); b.y = 6; let limbs = makeLimbs();
  const steps = watch(b, limbs, RIGHT, 4, l => l.spots.forEach((p, i) => { const off = Math.hypot(p.x - T.x, p.z - T.z) - T.r; assert.ok(off > -.06 && off < .16, `limb ${i} is ${off.toFixed(2)} from the bark`); })); assert.ok(steps.every(n => n > 6), String(steps));
  field([box(0, -3, 1.5, 1.5, 9, { climb: true })]); b = onWall(body(0, -1.1)); b.y = 4; limbs = makeLimbs(); watch(b, limbs, RIGHT, 2.4); watch(b, limbs, REST, 1, () => {}); assert.ok(b.grip.nx > .9);
  for (const p of limbs.step(b, b.y, DT).spots) assert.ok(Math.abs(p.x - 1.5) < .06, `on the new side: ${p.x}`);
});
test('feet stand on the wall below an edge, and hang free where there is none', () => {
  field([box(0, -3, 2, 2, 2.2)]); let b = hang(body(0, -.6, false)); assert.ok(footing(b.grip, b.y)); field([box(0, -3, 2, 2, 2.2, { y0: 1.9 })]); b = hang(body(0, -.6, false)); assert.ok(!footing(b.grip, b.y)); assert.ok(!makeLimbs().step(b, b.y, DT).feet);
});
test('climbing over starts with both hands on the edge', () => {
  field([box(0, -3, 6, 2, 5, { climb: true })]); const b = onWall(body(0, -.6), 1), limbs = makeLimbs(); let l, at = 0;
  go(b, IN, 4, q => { if (!q.grip) return true; l = limbs.step(q, q.y, DT); at = q.grip.climb; return at > .4; }); assert.ok(at > .4); for (const p of l.spots.slice(0, 2)) assert.ok(Math.abs(p.y - 5.045) < .02, `a hand at ${p.y}`);
});
test('with its hands full ERIS catches no edge and holds no wall, and says so', () => {
  for (const laden of [false, true]) {
    field([box(0, -3, 2, 2, 6, { climb: true })]); const wall = Object.assign(body(0, -.7), { laden }); go(wall, IN, 1); assert.equal(!!wall.grip, !laden); assert.equal(wall.refused, laden);
    field([box(0, -3, 2, 2, 2.2)]); const edge = Object.assign(body(0, -.6, false), { laden }); press(edge, IN); go(edge, IN, 1, b => b.grip); assert.equal(!!edge.grip, !laden); assert.equal(edge.refused, laden);
  }
});

// Walking off the top of a wall
const top = (x, z, y, climber = true) => Object.assign(body(x, z, climber), { y });
test('walking or running off the top of a climbing wall, ERIS swings down onto it and goes on down', () => {
  for (const v of [.8, 1.5, 4.6]) {
    field([box(0, -3, 2, 2, 6, { climb: true })]); const b = top(0, -3, 6), off = { x: 0, z: v }; let far = -9; go(b, off, 6, q => { far = Math.max(far, q.z); return q.grip; }); assert.ok(b.grip?.mount && b.grip.nz > .9, `at ${v}`); assert.ok(far < -.6 && b.y > 5.9, 'right at the edge');
    let last = b.y; go(b, off, .8, q => { assert.ok(q.y <= last + 1e-6 && last - q.y < .12, 'smoothly'); last = q.y; }); assert.ok(b.grip?.wall && !b.grip.mount); assert.ok(b.y < 6 - HANG + .02); go(b, OUT, 5); assert.ok(b.grounded && b.y < .01 && b.landed < 1);
  }
});
test('round trunks and yawed walls work the same, and letting go of the stick hangs there', () => {
  field([trunk(0, -3, 1.2, 6, { climb: 'free' })]); const b = top(.3, -3, 6, false); go(b, { x: 2, z: 1 }, 3, q => q.grip); go(b, REST, 2); assert.ok(b.grip?.wall && Math.abs(b.y - 6 + HANG) < .02); assert.ok(Math.abs(Math.hypot(b.x, b.z + 3) - 1.44) < .02);
  field([box(0, -3, 2, 2, 6, { climb: true, yaw: .7 })]); const c = top(0, -3, 6); go(c, { x: 2, z: 2 }, 4, q => q.grip); go(c, REST, 1); assert.ok(c.grip?.wall && c.grip.nx > .6);
});
test('it steps, jumps or falls off as before where there is nothing to swing onto', () => {
  const off = (s, o = {}, wish = OUT, rest = []) => { field([s, ...rest]); const b = Object.assign(top(0, -2, s.y1), o); let held = false; go(b, wish, 1.4, q => { held ||= !!q.grip; }); return held; }, wall = (y1, o = {}) => box(0, -3, 2, 2, y1, { climb: true, ...o });
  assert.ok(off(wall(6))); assert.ok(!off(wall(6), { climber: false }), 'no grips'); assert.ok(!off(wall(6), { laden: true }), 'hands full'); assert.ok(!off(wall(1.3)), 'a low step'); assert.ok(!off(wall(6, { climb: false })), 'no notches'); assert.ok(!off(wall(6, { holds: () => false })), 'under running water'); assert.ok(!off(wall(6), {}, OUT, [box(0, -.6, 2, .4, 5.8)]), 'a step right below');
  field([wall(6)]); const b = top(0, -1.4, 6); press(b, OUT); let held = false; go(b, OUT, 1, q => { held ||= !!q.grip; }); assert.ok(!held && b.z > 0, 'a jump still leaps off');
});
test('seen through its eyes, a stick that is still held forward does not climb right back up', () => {
  field([box(0, -3, 2, 2, 6, { climb: true })]); const b = top(0, -1.5, 6); go(b, OUT, 2, q => q.grip); b.grip.hush = true; go(b, IN, 2); assert.ok(b.grip?.wall && b.y < 6 - HANG + .02, 'waits'); go(b, REST, .1); go(b, IN, 1); assert.ok(b.grounded && Math.abs(b.y - 6) < .02);
});
test('while swinging down the hands stay on the edge', () => {
  field([box(0, -3, 2, 2, 6, { climb: true })]); const b = top(0, -1.5, 6), l = makeLimbs(); go(b, OUT, 2, q => q.grip); go(b, REST, .6, q => { const [right, left] = l.step(q, q.y, DT).spots; if (q.grip.mount) for (const h of [right, left]) assert.ok(Math.abs(h.y - 6.045) < .01); });
});
