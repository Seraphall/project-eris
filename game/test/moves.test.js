// ERIS's movements: every action has one, they start and end where they should, and nothing bends further than ERIS can.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { EMOTES, HELD, MEET, MOVES, against, dangle, glide, goodbye, idle, leaning, looking, moveOf, rising, swim, wade } from '../src/moves.js';

const KEYS = { hip: [3], tilt: [3], bend: [3], look: [3], ear: [2], rock: [1], hand: [2, 3], elbow: [2, 3], dir: [2, 3], back: [2, 3], curl: [2, 3], foot: [2, 3], knee: [2, 3] };
const fits = (v, shape) => Array.isArray(v) && v.length === shape[0] && v.every(q => shape.length > 1 ? fits(q, shape.slice(1)) : Number.isFinite(q));
function sound(pose, name) {
  for (const k in pose) { assert.ok(KEYS[k], `${name} sets ${k}, which eris.js does not know`); assert.ok(fits(pose[k], KEYS[k]), `${name}: ${k} is ${JSON.stringify(pose[k])}`); }
  for (const h of pose.hand || []) assert.ok(h[1] > 0 && h[1] < 1.4 && Math.hypot(h[0], h[2]) < .65, `${name}: hand at ${h}`);
  for (const f of pose.foot || []) assert.ok(f[1] > -.001, `${name}: foot under the floor`);
  for (const k of ['dir', 'back', 'elbow', 'knee']) for (const d of pose[k] || []) assert.ok(Math.hypot(...d) > .01, `${name}: ${k} points nowhere`);
}
const far = (a, b) => Math.max(...a.flat(2).map((v, i) => Math.abs(v - b.flat(2)[i])));

test('every pose is one ERIS can take, at every height and moment', () => {
  for (const [n, m] of Object.entries(MOVES)) { assert.ok(m.hit > .2 && m.hit < m.sec, n); for (const h of [-1, .1, .5, .9, 1.4, 6]) for (let t = 0; t <= m.sec + .1; t += .03) sound(m.pose(t, h), `${n} at ${t.toFixed(2)}, ${h} m`); }
  for (const [n, e] of Object.entries(EMOTES)) for (let t = 0; t < Math.min(e.sec, 12); t += .03) sound(e.pose(t, 2), n);
  for (const [n, f] of Object.entries(MEET)) for (let t = 0; t < 4; t += .05) { sound(f(t), n); sound(f(t, { at: [3, 9, -2], up: [0, 1, 0] }), n); }
  for (let t = 0; t < 3; t += .02) { sound(swim(t % 1, t), 'swim'); sound(glide(t, .5, t / 3), 'glide'); sound(dangle(t), 'dangle'); sound(wade(Math.sin(t)), 'wade'); sound(against(t / 3), 'against'); sound(looking(t), 'looking'); sound(goodbye(t), 'goodbye'); sound(rising(t), 'rising'); sound(leaning(t / 3), 'leaning'); }
  sound(HELD, 'held');
});
test('nothing jumps from one place to another', () => {
  for (const [n, m] of [...Object.entries(MOVES), ...Object.entries(EMOTES)]) { let last = m.pose(0, .8); for (let t = .01; t < Math.min(m.sec, 12); t += .01) { const p = m.pose(t, .8); for (const k of ['hip', 'hand', 'foot']) if (p[k] && last[k]) assert.ok(far(p[k], last[k]) < .1, `${n}: ${k} jumps at ${t.toFixed(2)}`); last = p; } }
  for (let p = 0; p < 1; p += .01) assert.ok(far(swim(p, 1).hand, swim((p + .01) % 1, 1).hand) < .05, `swim at ${p}`);
});
test('hands go to the height of what they work on', () => {
  for (const n of ['push', 'turn', 'press', 'lift', 'heat']) { const m = MOVES[n], at = h => { const p = m.pose(m.hit, h).hand; return n === 'press' ? p[0][1] : (p[0][1] + p[1][1]) / 2; }; assert.ok(at(1) > at(.6) + .1, n); }
  assert.ok(MOVES.pick.pose(.4, .2).hip[1] < .4, 'kneels to a low plant'); assert.ok(MOVES.pick.pose(.4, 1).hip[1] > .55, 'stands at a tall one');
});
test('everything the interact button can say has a movement of its own', () => {
  const files = d => readdirSync(d).flatMap(f => statSync(`${d}/${f}`).isDirectory() ? files(`${d}/${f}`) : f.endsWith('.js') ? [`${d}/${f}`] : []), found = new Set();
  for (const f of files(new URL('../src', import.meta.url).pathname)) for (const line of readFileSync(f, 'utf8').split('\n')) if (/\brun(\(|:)/.test(line) || /get text\(\)/.test(line) || /^  \w+: \{ item:/.test(line)) for (const m of line.matchAll(/(?:\btext: |get text\(\) \{ return )([^,}]+(?:\][^,}]*)?)/g)) for (const s of m[1].matchAll(/['`]([A-Z][a-z]+(?: [^'`$]*)?)/g)) found.add(s[1].trim());
  assert.ok(found.size > 40, `only ${found.size} found`); const verbs = new Set(['press', ...Object.keys(MOVES)]);
  const plain = /^(Use|Read|Return|Recharge|Visit|Tend|Touch|Slow|Wake|Open|Climb)\b/; for (const t of found) { const m = moveOf(t); assert.ok(verbs.has(m)); if (m === 'press') assert.match(t, plain, `"${t}" has no movement`); }
  assert.equal(moveOf('Take an ember'), 'lift'); assert.equal(moveOf('Take a spring'), 'pull'); assert.equal(moveOf('Open the sluice'), 'turn'); assert.equal(moveOf('Warm the seeds', 'look'), 'look');
});
test('idles suit the moment and do not repeat', () => {
  for (let i = 0; i < 1; i += .02) { const n = idle({}, 'visor', () => i); assert.ok(['stretch', 'arm'].includes(n)); assert.ok(EMOTES[idle({ rain: 1, cold: 1, near: 1, plants: 1 }, '', () => i)]); }
  const all = w => new Set([...Array(50)].map((_, i) => idle(w, '', () => i / 50))); assert.ok(all({ rain: true }).has('drops')); assert.ok(all({ cold: true }).has('shiver')); assert.ok(!all({}).has('drops') && !all({}).has('watch'));
});
