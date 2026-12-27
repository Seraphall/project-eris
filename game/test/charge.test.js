// Recharging in the pod: ERIS is taller than the doorway, so the roof has to be out of the way whenever it is near.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chargeTimes, mount, opening, stride } from '../src/charge.js';
import { RAMP } from '../src/waterworks.js';

const S = chargeTimes(3.08), each = f => { for (let t = 0; t <= S.END; t += 1 / 60) f(t); };
const from = t => t < S.GO ? 1.2 + RAMP.foot - stride(t - S.WALK, 1.2 + RAMP.foot) : stride(t - S.GO, RAMP.foot + 3.08);       // metres from the middle of the pod
test('the roof and the ramp are fully open while ERIS is on the ramp or inside', () => {
  each(t => { const o = opening(t, S); if (from(t) < RAMP.foot - .3) { assert.ok(o.lid > .99, `roof at ${t}`); assert.ok(o.ramp > .99, `ramp at ${t}`); } });
});
test('the mast is down whenever the roof is far open, and everything is back at the end', () => {
  each(t => { const o = opening(t, S); if (o.lid > .2) assert.ok(o.mast > .9, `mast at ${t}`); });
  for (const t of [0, S.END]) for (const k of Object.values(opening(t, S))) assert.ok(Math.abs(k) < 1e-6);
});
test('a walk starts and ends at rest, never jumps and covers the whole way', () => {
  for (const long of [1.5, 4.15, 6]) { let last = 0; for (let t = 0; t < 6; t += 1 / 60) { const d = stride(t, long); assert.ok(d >= last - 1e-9 && d - last < .05); last = d; } assert.ok(Math.abs(last - long) < 1e-6); assert.ok(stride(1 / 60, long) < .01); }
});
test('ERIS goes straight at the cradle, from anywhere it can be used', () => {
  for (let a = -1.3; a <= 1.3; a += .1) for (let r = .95; r <= 2.4; r += .05) {
    const x = Math.sin(a) * r, z = Math.cos(a) * r, m = mount(x, z), at = Math.hypot(m.from.x, m.from.z); assert.ok(m.hop); assert.ok(at <= Math.max(r, 1) + 1e-9, `backs off from ${r}`); assert.ok(at >= .95 && at < 1.6);
    if (m.walk) assert.ok(Math.cos(m.way - m.face) > .99 || m.walk < .06, `turns between walking and hopping at ${r}, ${a}`);
  }
  for (const r of [0, .4, .85]) { const m = mount(0, r); assert.equal(m.hop, false); assert.equal(Math.hypot(m.from.x, m.from.z), 0); }
});
