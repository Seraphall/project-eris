import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { EFFECTS, makeKit } from '../src/sfx.js';
import { makeDesk } from '../src/sound.js';
import { byId } from '../src/entries.js';
import { HELPERS, TREATS } from '../src/station/rules.js';

const src = new URL('../src/', import.meta.url), files = readdirSync(src, { recursive: true }).filter(f => f.endsWith('.js')).map(f => [f, readFileSync(new URL(f, src), 'utf8')]);

test('everything ERIS can pick and every animal has a sound', () => {
  for (const id of [...TREATS, ...Object.keys(HELPERS), ...Object.values(byId).filter(e => e.kind === 'Animal').map(e => e.id)]) assert.equal(typeof EFFECTS[id], 'function', id);
});
test('every sound that is played by name exists', () => {
  let n = 0; for (const [f, text] of files) for (const [, name] of text.matchAll(/sound\.play\('(\w+)'/g)) { n++; assert.equal(typeof EFFECTS[name], 'function', `${name} in ${f}`); }
  assert.ok(n > 100, `only ${n} found`);
});

// Just enough of an audio context to see what is still connected to what
function fakeContext() {
  const sources = [], param = () => new Proxy({ value: 0 }, { get: (o, k) => k in o ? o[k] : () => {}, set: (o, k, v) => { o[k] = v; return true; } });
  const node = more => { const n = { to: new Set(), connect(m) { n.to.add(m); return m; }, disconnect() { n.to.clear(); }, ...more }; return n; }, knobs = names => Object.fromEntries(names.map(k => [k, param()]));
  const source = () => { const n = node({ ...knobs(['frequency', 'detune', 'playbackRate']), start() {}, stop(t) { n.until = t; }, onended: null }); sources.push(n); return n; };
  return { sources, sampleRate: 100, currentTime: 1, destination: node(), createGain: () => node(knobs(['gain'])), createStereoPanner: () => node(knobs(['pan'])), createBiquadFilter: () => node(knobs(['frequency', 'Q'])), createConvolver: () => node(),
    createDynamicsCompressor: () => node(knobs(['threshold', 'ratio', 'attack', 'release'])), createBuffer: (sides, n) => ({ duration: 1, getChannelData: () => new Float32Array(n) }), createOscillator: source, createBufferSource: source };
}
test('a sound that has ended is taken off the desk, and not before', () => {
  for (const name of Object.keys(EFFECTS)) {
    const ctx = fakeContext(), desk = makeDesk(ctx), into = new Set(), make = ctx.createStereoPanner; ctx.createStereoPanner = () => { const n = make(); into.add(n); return n; };
    assert.ok(desk.play(name), name); const [pan] = into; assert.ok(pan.to.has(desk.main), name);
    const last = ctx.sources.reduce((a, b) => b.until > a.until ? b : a); for (const s of ctx.sources) if (s !== last) assert.equal(s.onended, null, `${name} is cut short`);
    last.onended(); assert.equal(pan.to.size, 0, `${name} stays on the desk`);
  }
});
test('an effect without any sound in it is done at once', () => { let n = 0; makeKit(fakeContext(), null)(0, 1, null, null).done(() => { n++; }); assert.equal(n, 1); });
