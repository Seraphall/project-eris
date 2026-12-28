// Small things about how the ship and the bases look that have gone wrong before
import test from 'node:test';
import assert from 'node:assert/strict';
import { FITTINGS, SPOTS, WALLS, postsOf, wideOf } from '../src/ship/rooms.js';
import { FIXTURES, PANE } from '../src/ship/fixtures.js';
import { GROWS } from '../src/ship/grows.js';
import { creep } from '../src/ship/frost-art.js';
import { byId } from '../src/entries.js';
import { FEEDER, PLACES, offBay } from '../src/station/places.js';
import { SEATS } from '../src/station/seats.js';

test('nothing on the walls of the ship cuts through a post, a doorway or its neighbour', () => {
  for (const f of FITTINGS) {
    const w = WALLS.find(q => q.room === f.room && q.along === f.along && q.out === f.out), half = wideOf(f) / 2, name = `${f.kind} in ${f.room} at ${f.c}`;
    assert.ok(w.parts.some(([p, q]) => f.c - half > Math.max(p, w.from) && f.c + half < Math.min(q, w.to)), `${name} is past the end of the wall`);
    for (const [p, q] of w.parts) for (const c of postsOf(Math.max(p, w.from), Math.min(q, w.to))) assert.ok(Math.abs(c - f.c) > half + .06, `${name} is on the post at ${c}`);
    for (const g of FITTINGS) if (g !== f && g.room === f.room && g.along === f.along && g.out === f.out) assert.ok(Math.abs(g.c - f.c) > half + wideOf(g) / 2, `${name} is on another`);
  }
});
test('the horn stands to the side of the archive, not behind it', () => { const { archive } = SPOTS, { horn } = FIXTURES; assert.ok(Math.abs(horn.z - archive.z) > .62 + .62 + .5); });
test('the frost is in the opening of the window, not in front of it', () => { assert.ok(PANE.z > PANE.wall + .1); });
test('every planter has three different plants from its own world', () => { for (const p in GROWS) { assert.equal(new Set(GROWS[p]).size, 3, p); for (const id of GROWS[p]) assert.equal(byId[id].kind, 'Plant'); } });
test('the ice comes to every spot once, starts at the bottom and never stops on the way', () => {
  const w = 80, h = 60, at = creep(w, h), share = k => at.filter(v => v <= k).length / at.length, row = y => at.slice(y * w, (y + 1) * w).reduce((a, b) => a + b) / w; for (const v of at) assert.ok(v >= 0 && v <= 1.0001); for (const k of [.1, .3, .5, .7, .9]) assert.ok(Math.abs(share(k) - k) < .03, `${share(k)} at ${k}`); assert.ok(row(h - 1) < row(h >> 1) && row(h >> 1) < row(4));
});
test('plants stay off the deck of the bay and out of the way of its ramp', () => {
  const base = { x: 9, z: 13 }, { bay: b } = PLACES, at = (x, z) => [base.x + b.x + x * Math.cos(b.face) + z * Math.sin(b.face), base.z + b.z - x * Math.sin(b.face) + z * Math.cos(b.face)];
  for (const [x, z] of [[0, 0], [-.86, 2.43], [2.3, 0], [.36, 3], [1.2, 4]]) assert.ok(!offBay(base, ...at(x, z)), `${x}, ${z}`); for (const [x, z] of [[-3, 1], [3.2, 0], [.3, 6], [-2.4, 3], [0, -3.2]]) assert.ok(offBay(base, ...at(x, z)), `${x}, ${z}`);
});
test('the box of feed stands on the deck, clear of the mats, the pool and the way in', () => {
  assert.ok(Math.hypot(FEEDER.x, FEEDER.z) + .45 < PLACES.bay.r); for (const [id, r] of [['pool', .8], ['mat2', .4]]) assert.ok(Math.hypot(SEATS[id][0] - FEEDER.x, SEATS[id][2] - FEEDER.z) > r + .42, id); assert.ok(FEEDER.x - .45 > .36);
});
