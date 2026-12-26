import test from 'node:test';
import assert from 'node:assert/strict';
import { BAY, CUES, END, LINES, SHIP, WORLDS, dark, health, hum, lineAt, lit, shot } from '../src/intro.js';
import { ROOMS } from '../src/ship/rooms.js';
import { SCORES } from '../src/music/scores.js';

const world = { at: [-200, -66, 420], r: 150 }, to = { eye: [-1, 4.9, -34.7], look: [-1.7, 4.5, -36.3], fov: 46 }, far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

test('the lines come one after another, with time to read each, and none runs over a cut', () => {
  let last = 0; for (const [from, until, text] of LINES) { assert.ok(from > last && until <= END, text); assert.ok(until - from >= 1.4 + text.split(' ').length * .24, `${text} is gone too soon`); for (const c of [WORLDS, SHIP, BAY]) assert.ok(until < c || from > c, text); assert.equal(lineAt((from + until) / 2), text); last = until; }
  assert.equal(lineAt(0), ''); assert.equal(lineAt(END), '');
});
test('the lines never say who is aboard, or whether anyone is', () => { assert.doesNotMatch(LINES.map(l => l[2]).join(' '), /\b(operators?|pilots?|crew|captain|human|you|your|we|I|nobody|no one|someone|alone|empty)\b/i); });
test('the first world is whole until the machines are on, and hurt before the cut', () => { assert.equal(health(0), 1); assert.equal(lit(0), 0); assert.ok(health(7) === 1 && lit(7) === 1); assert.equal(health(WORLDS), 0); });
test('it opens from black, dips at the cuts and is clear at the end', () => { assert.equal(dark(0), 1); for (const c of [WORLDS, SHIP, BAY]) assert.equal(dark(c), 1); assert.equal(dark(END), 0); assert.equal(dark(9), 0); assert.ok(hum(5) === 0 && hum(END) > .7); });
test('it ends on the picture that waking up starts from, and gets there through the window', () => {
  for (const tall of [true, false]) {
    const e = shot(END, { world, tall, to }); assert.ok(far(e.eye, to.eye) < 1e-9 && far(e.look, to.look) < 1e-9); assert.equal(e.fov, to.fov);
    const x = ROOMS.charge.x0 - .25; let was = shot(BAY, { world, tall, to }).eye, through = 0; for (let t = BAY; t <= END; t += 1 / 60) { const { eye } = shot(t, { world, tall, to }); if (was[0] < x && eye[0] >= x) { through++; assert.ok(eye[2] > -35.7 && eye[2] < -32.3 && eye[1] > 4.85 && eye[1] < 6.4, `through the wall at ${eye}`); } was = eye; } assert.equal(through, 1);
  }
});
test('the camera only jumps at the cuts, where the screen is black', () => { for (const tall of [true, false]) { let was = shot(0, { world, tall, to }).eye; for (let t = 1 / 60; t < END; t += 1 / 60) { const { eye } = shot(t, { world, tall, to }); if (far(was, eye) > 6) assert.ok(dark(t) > .9, `a jump at ${t}`); was = eye; } } });
test('the music is as long as the film, and sounds have their turn in order', () => { const s = SCORES.intro, bars = s.well.chords.split('|').length; assert.ok(Math.abs(bars * s.beats * 60 / s.bpm - END) < 3); CUES.reduce((a, [t]) => { assert.ok(t >= a && t < END); return t; }, 0); });
