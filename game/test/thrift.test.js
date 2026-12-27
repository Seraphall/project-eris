// Drawing no more often than it helps, and lamps that are skipped where they add nothing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ShaderChunk } from 'three';
import { LAMPS, chosen, makeFrames, makeShadowClock, thriftyLamps } from '../src/thrift.js';

// Runs a screen at `hz` for three seconds, and returns the gaps between drawn frames of the last two, counted in the screen's own frames
function gaps(hz, rate, late = () => 0) { const f = makeFrames(), at = []; for (let i = 0; i < hz * 3; i++) if (f.next(1000 + i * 1000 / hz + late(i), rate) && i > hz) at.push(i); return at.slice(1).map((n, i) => n - at[i]); }

test('fast screens draw evenly at about 60, and a 60 Hz screen misses nothing', () => {
  for (const [hz, every] of [[60, 1], [75, 1], [90, 2], [120, 2], [144, 2], [165, 3], [240, 4]]) assert.deepEqual([...new Set(gaps(hz, 60))], [every], `${hz} Hz`);
});
test('without a limit every frame is drawn', () => { for (const hz of [60, 90, 120, 144]) assert.deepEqual([...new Set(gaps(hz, Infinity))], [1]); });
test('small delays do not break the rhythm', () => { let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; assert.deepEqual([...new Set(gaps(120, 60, () => r() * 2.5))], [2]); assert.deepEqual([...new Set(gaps(60, 60, () => r() * 4))], [1]); });
test('a device that cannot keep up still draws every frame it gets', () => assert.deepEqual([...new Set(gaps(35, 60))], [1]));
test('shadows are drawn 30 times a second on any screen', () => { for (const hz of [60, 120, 240]) { const due = makeShadowClock(); let n = 0; for (let i = 0; i < hz * 4; i++) n += due(1 / hz); assert.ok(Math.abs(n / 4 - 30) <= 1.5, `${hz} Hz: ${n / 4}`); } });
test('the lamps are still found in three.js, which an update could change', () => {
  const chunks = { ...ShaderChunk }; for (const [name, from] of LAMPS) assert.ok(from.test?.(chunks[name]) ?? chunks[name].includes(from), name); thriftyLamps(chunks);
  assert.match(chunks.lights_fragment_begin, /getPointLightInfo\( pointLight, geometryPosition, directLight \);[\s\S]*?if \( directLight\.visible \) \{ RE_Direct\([^;]*; \}/); assert.match(chunks.lights_pars_begin, /lVector = pointLight\.position - geometryPosition;\s+light\.direction/);
});
test('the drawing choice starts calm on phones, and keeps what was chosen before', () => {
  const store = o => ({ get: k => o[k] ?? null });
  assert.equal(chosen(store({}), true), 'balanced'); assert.equal(chosen(store({}), false), 'smooth'); assert.equal(chosen(store({ 'eris.smooth': 'on' }), true), 'smooth'); assert.equal(chosen(store({ 'eris.smooth': 'off' }), false), 'balanced');
  assert.equal(chosen(store({ 'eris.drawing': 'cool', 'eris.smooth': 'on' }), true), 'cool'); assert.equal(chosen(store({ 'eris.drawing': 'toString' }), true), 'balanced');
});
test('shadows can be drawn half as often', () => { const due = makeShadowClock(); let n = 0; for (let i = 0; i < 120; i++) n += due(1 / 30, true); assert.ok(Math.abs(n - 60) <= 1); });
test('30 frames are even on every screen', () => { for (const [hz, every] of [[60, 2], [90, 3], [120, 4]]) assert.deepEqual([...new Set(gaps(hz, 30))], [every], `${hz} Hz`); });
