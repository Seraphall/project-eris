// Keys and controller buttons: what is bound to what, changing it, and what a controller does in the game and in menus.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ACTIONS, binds, makeBinds } from '../src/binds.js';
import { familyOf, keyName, padGlyph, padName } from '../src/glyphs.js';
import { toward } from '../src/menus.js';
import { makePad, tilt } from '../src/pad.js';

globalThis.document ??= { body: { classList: { toggle() {} } }, querySelectorAll: () => [] };
const store = (kept = {}) => ({ kept, get: k => kept[k] ?? null, set: (k, v) => { kept[k] = v; } });
const single = b => { for (const kind of ['keys', 'pad']) { const all = Object.keys(ACTIONS).filter(a => kind === 'keys' || 'pad' in ACTIONS[a]).flatMap(a => b.of(kind, a)); assert.equal(new Set(all).size, all.length); } };

test('nothing is bound twice to begin with', () => single(makeBinds()));
test('a taken key swaps, and is kept', () => {
  const s = store(), b = makeBinds(); b.load(s); assert.deepEqual(b.set('keys', 'jump', 0, 'KeyE'), { ok: true, other: 'use', swapped: true }); assert.deepEqual([b.of('keys', 'jump'), b.of('keys', 'use')], [['KeyE'], ['Space']]);
  b.set('pad', 'scan', 0, 0); assert.deepEqual([b.of('pad', 'scan'), b.of('pad', 'jump')], [[0], [3]]); b.setFeel({ invert: true });
  const c = makeBinds(); c.load(s); assert.deepEqual([c.of('keys', 'use'), c.of('pad', 'jump'), c.feel.invert], [['Space'], [3], true]); single(c); c.reset('keys'); assert.deepEqual([c.of('keys', 'use'), c.of('pad', 'jump')], [['KeyE'], [3]]);
});
test('no action can lose its last key, and the browser keeps its own', () => {
  const b = makeBinds(); assert.deepEqual(b.set('keys', 'jump', 1, 'KeyE'), { ok: false, other: 'use' }); assert.deepEqual(b.set('pad', 'mute', 0, 0), { ok: false, other: 'jump' });
  assert.ok(b.set('keys', 'jump', 1, 'ArrowUp').ok); assert.deepEqual([b.of('keys', 'jump'), b.of('keys', 'up')], [['Space', 'ArrowUp'], ['KeyW']]);
  for (const k of ['Escape', 'ControlLeft', 'Tab', 'F11', 'MetaLeft', '']) assert.ok(!b.set('keys', 'jump', 0, k).ok); assert.ok(!b.set('pad', 'jump', 0, 16).ok); assert.ok(b.set('keys', 'scan', 1, 'Mouse2').ok); single(b);
});
test('any order of changes leaves everything needed bound, once', () => {
  const b = makeBinds(), ids = Object.keys(ACTIONS), codes = ids.flatMap(a => ACTIONS[a].keys).concat('KeyZ', 'Mouse1'); let n = 7; const r = k => (n = n * 16807 % 2147483647) % k;
  for (let i = 0; i < 4000; i++) { const a = ids[r(ids.length)]; if (!ACTIONS[a].fixed) b.set('keys', a, r(2), codes[r(codes.length)]); const p = ids[r(ids.length)]; if ('pad' in ACTIONS[p]) b.set('pad', p, 0, r(16)); }
  single(b); for (const a of ids) { if (ACTIONS[a].keys.length) assert.ok(b.of('keys', a).length); if (ACTIONS[a].pad >= 0) assert.ok(b.of('pad', a).length || ACTIONS[a].pad === null); }
});
test('damaged settings fall back to the defaults', () => { for (const v of ['{', '3', '{"keys":{"jump":[]}}', '{"keys":{"jump":["KeyE"]}}', '{"pad":{"jump":99}}', '{"keys":{"jump":"Space"}}']) { const b = makeBinds(); b.load(store({ 'eris.controls': v })); assert.deepEqual([b.of('keys', 'jump'), b.of('pad', 'jump')], [['Space'], [0]], v); } });
test('every button has a name and a picture on every controller', () => { for (const f of ['xbox', 'play', 'switch']) for (let n = 0; n < 20; n++) { assert.ok(padName(n, f)); assert.match(padGlyph(n, f), /^<svg.*<\/svg>$/); } assert.equal(padName(0, 'play'), 'Cross'); assert.equal(padName(0, 'switch'), 'B'); assert.equal(keyName('KeyE'), 'E'); });
test('controllers are told apart by name', () => { for (const [id, f] of [['Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)', 'xbox'], ['DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', 'play'], ['054c-09cc-Wireless Controller', 'play'], ['Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)', 'switch'], ['Something else', 'xbox']]) assert.equal(familyOf(id), f, id); });

const G = (down = [], axes = [0, 0, 0, 0], more) => ({ index: 0, id: 'Xbox', connected: true, axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: down.includes(i), value: down.includes(i) ? 1 : 0 })), ...more });
function rig() { let list = [], menu = null; const heard = [], pad = makePad({ read: () => list, context: () => menu }); pad.onPress(a => heard.push(a)); return { pad, heard, now(g, dt = .02) { list = g ? [g] : []; pad.poll(dt); }, menu(m) { menu = m; } }; }
test('sticks rest in the middle and reach the edge', () => { assert.deepEqual(tilt(.1, .1), [0, 0]); assert.ok(Math.abs(Math.hypot(...tilt(.7, .7)) - 1) < 1e-9); assert.ok(tilt(.5, 0, true)[0] < tilt(.5, 0)[0]); });
test('a press counts once, and holding is seen', () => {
  const { pad, heard, now } = rig(); now(G()); now(G([0])); now(G([0])); assert.deepEqual(heard, ['jump']); assert.ok(pad.held('jump')); now(G()); assert.ok(!pad.held('jump')); now(G([2, 5])); assert.deepEqual(heard, ['jump', 'use', 'next']);
  now(G([], [0, -1, 1, 0])); const t = pad.take(); assert.ok(t.move[1] > .99 && t.look[0] > 0); assert.deepEqual(pad.take().look, [0, 0]); let gone = 0; pad.onGone = () => gone++; now(null); now(null); assert.equal(gone, 1); assert.deepEqual(pad.take().move, [0, 0]);
});
test('a menu gets the controller to itself, and directions repeat', () => {
  const { pad, heard, now, menu } = rig(), did = []; now(G()); menu({ move: w => did.push(w), pick: () => did.push('pick'), back: () => { did.push('back'); menu(null); }, turn: n => did.push(n) });
  now(G([13])); for (let i = 0; i < 30; i++) now(G([13])); assert.equal(did.length, 3); did.length = 0; now(G([], [0, -1, 0, 0])); now(G([0], [0, 0, 0, 0])); now(G([5])); now(G([1])); now(G([1])); assert.deepEqual(did, ['up', 'pick', 1, 'back']); assert.deepEqual(heard, []); assert.deepEqual(pad.take().move, [0, 0]);
});
test('a button that is being picked does nothing else', () => { const { pad, heard, now } = rig(); let got = null; now(G()); now(G([0])); pad.capture = n => { got = n; pad.capture = null; }; now(G([0])); assert.equal(got, null); now(G()); now(G([3])); assert.equal(got, 3); now(G([3])); assert.deepEqual(heard, ['jump']); assert.equal(binds.of('pad', 'jump')[0], 0); });
test('the highlight goes to the closest box that way', () => { const B = (x, y, w = 40, h = 20) => ({ left: x, right: x + w, top: y, bottom: y + h }), boxes = [B(0, 40), B(50, 40), B(0, 80, 90), B(50, 0)]; assert.equal(toward(B(0, 0), boxes, 'down'), 0); assert.equal(toward(B(0, 0), boxes, 'right'), 3); assert.equal(toward(boxes[2], boxes, 'up'), 0); assert.equal(toward(boxes[2], boxes, 'down'), -1); });

test('an action that is newer than the kept controls takes nothing away', () => {
  const kept = { keys: { mute: ['KeyV'] }, pad: { mute: 11 } }, b = makeBinds(); b.load({ get: () => JSON.stringify(kept), set() {} }); assert.deepEqual(b.of('keys', 'mute'), ['KeyV']); assert.deepEqual(b.of('keys', 'eyes'), []); assert.deepEqual(b.of('pad', 'mute'), [11]); assert.deepEqual(b.of('pad', 'eyes'), []);
});
