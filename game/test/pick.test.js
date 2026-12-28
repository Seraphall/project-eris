// Picking targets with a button: what is closest comes first.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makePicker } from '../src/pick.js';
import { drawPointer } from '../src/cursor.js';

const [a, b, c] = ['a', 'b', 'c'], L = (...d) => [a, b, c].map((t, i) => ({ t, d: d[i] })).filter(q => q.d !== undefined);
const rig = () => { const pick = makePicker(); let now = null, t = 10; return { go: (list, by = 1, wait = .5) => now = pick(list, now, by, t += wait), drop() { now = null; } }; };
test('the closest comes first, then further out, and round again', () => { const { go } = rig(), l = L(3, 1, 2); assert.deepEqual([go(l), go(l), go(l), go(l)], [b, c, a, b]); });
test('one step back returns to the one before', () => { const { go } = rig(), l = L(1, 2, 3); go(l); go(l); go(l); assert.deepEqual([go(l, -1), go(l, -1), go(l), go(l)], [b, a, b, c]); });
test('everything comes up once, also when things move', () => { const { go } = rig(); assert.deepEqual([go(L(1, 2, 3)), go(L(3, 1, 2)), go(L(1, 2, 3))], [a, b, c]); });
test('after a while, or once the target is let go, it starts over with the closest', () => { const { go, drop } = rig(), l = L(1, 2, 3); go(l); go(l); go(l); assert.equal(go(l, 1, 9), a); go(l); drop(); assert.equal(go(l), a); });
test('it copes with one target, with none, and with some that went away', () => { const { go } = rig(); assert.equal(go([]), null); assert.equal(go(L(1)), a); assert.equal(go(L(1)), a); go(L(1, 2, 3)); go(L(1, 2, 3)); assert.equal(go(L(1, undefined, 3), -1), a); });
test('the pointer wears ERIS\'s colours', () => { for (const happy of [false, true]) { const s = drawPointer({ Shell: '#123456', Eyes: '#abcdef' }, happy); assert.ok(s.includes('#123456') && s.includes('#abcdef') && !/undefined|NaN/.test(s)); } });
