import test from 'node:test';
import assert from 'node:assert/strict';
import { DAY, LENGTH, MORNING, makeClock, skyAt } from '../src/clock.js';

const all = [...Array(1000)].map((_, i) => i / 1000);
test('a day goes round once and comes back to where it started', () => {
  const c = makeClock({ time: .9 }); let least = 1; for (let i = 0; i < LENGTH * 10; i++) { const t = c.step(.1); assert.ok(t >= 0 && t < 1); least = Math.min(least, t); }
  assert.ok(least < .001); assert.ok(Math.abs(c.time - .9) < 1e-6);
});
test('a first landing, or a save from before there were days, starts in the morning', () => {
  for (const time of [undefined, null, NaN, 'noon']) assert.equal(makeClock({ time }).time, MORNING);
  const s = skyAt(MORNING); assert.ok(s.day > .9 && s.dir[0] > 0);
});
test('a fixed clock never moves', () => { const c = makeClock({ time: .1, fixed: .8 }); c.step(500); assert.equal(c.time, .8); });
test('day, gold, dusk and night always add up to 1', () => { for (const t of all) { const s = skyAt(t); const p = [s.day, s.gold, s.dusk, s.night]; assert.ok(p.every(k => k >= 0) && Math.abs(p.reduce((a, b) => a + b) - 1) < 1e-9, `at ${t}`); } });
test('the sun and the moon never shine together', () => { for (const t of all) { const s = skyAt(t); assert.equal(Math.min(s.sun, s.moon), 0, `at ${t}`); } });
test('the sky never jumps, not even at midnight or sunset', () => {
  for (let t = 0; t < 1; t += .0005) { const a = skyAt(t), b = skyAt(t + .0005); for (const k of ['day', 'gold', 'dusk', 'night', 'sun', 'moon', 'up']) assert.ok(Math.abs(a[k] - b[k]) < .05, `${k} at ${t}`); }
  assert.ok(skyAt(DAY / 2).day === 1 && skyAt((1 + DAY) / 2).night === 1);
});
