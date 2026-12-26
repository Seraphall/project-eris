import test from 'node:test';
import assert from 'node:assert/strict';
import { ALONG, LIP, POOL, TIP, aloft, angle, fallen, floor, flow, place, rim, share, surface } from '../src/hollow/pour.js';

const ROUND = [...Array(240)].map((_, i) => TIP + i / 240 * TIP);
test('the trough fills while it is upright and only pours while it is down', () => {
  for (const t of ROUND) { assert.ok(share(t) >= 0 && share(t) <= 1); if (angle(t) < .05) assert.ok(flow(t) < .01, `pours at ${t}`); }
  assert.ok(share(TIP * 1.6) > .9 && share(TIP * 1.87) < .01); for (const t of ROUND) assert.ok(Math.abs(share(t + .025) - share(t)) < .05, 'no jumps');
});
test('the water stays inside the trough, and lies level when it is still', () => {
  for (const t of ROUND) surface(t).forEach((y, i) => assert.ok(y <= rim(ALONG[i]) && y >= floor(ALONG[i]) - .02));
  const t = TIP * 1.55, wet = surface(t).map((y, i) => [y, ALONG[i]]).filter(([y, z]) => y > floor(z)).map(([y, z]) => place(z, y, angle(t))[1]); assert.ok(wet.length > 8); assert.ok(Math.max(...wet) - Math.min(...wet) < .005); assert.ok(surface(t).at(-1) < floor(LIP), 'dry at the mouth');
});
test('the stream leaves from the mouth, moves away from the machine and ends in the pool', () => {
  for (const t of ROUND) { if (flow(t) < .01) continue; const a = fallen(t, 0), [z, y] = place(LIP, floor(LIP), angle(t)); assert.ok(Math.hypot(a.z - z, a.y - y) < .03); }
  for (const t of ROUND) { const s = aloft(t), p = fallen(t - s, s); if (flow(t - s) < .01) continue; assert.ok(Math.abs(p.y - POOL) < .02, `lands at ${p.y}`); assert.ok(p.z > .55 && p.z < 1.7); }
});
