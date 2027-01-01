// The cloudwhale comes closer when it is called, and never into an island.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE, ISLES, isleAt } from '../src/sky/level.js';
import { ROUND, STAY, makeVisit, round } from '../src/sky/whale.js';

test('a called whale comes to the edge, keeps off the land and goes back to its round', () => {
  for (const body of [{ x: BASE.x, y: BASE.y, z: BASE.z }, { x: ISLES.orchard.x - 8, y: 3.6, z: 0 }]) {
    const a = { w: 2.4, yaw: 0, ...round(2.4) }, visit = makeVisit(a); let close = 99, on = true, t = 0;
    for (; on && t < 300; t += .1) { on = visit.step(.1, body); close = Math.min(close, Math.hypot(a.x - body.x, a.z - body.z)); if (visit.mode === 'in') assert.ok(!isleAt(a.x, a.z, 5), `${a.x} ${a.z}`); }
    assert.ok(close < 30, String(close)); assert.ok(!on && t > STAY, String(t)); assert.ok(Math.abs(Math.hypot(a.x, a.z) - ROUND) < .5);
  }
});
