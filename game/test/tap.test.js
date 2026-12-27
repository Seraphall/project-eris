// A tap on a button has to count while another finger holds the joystick, once and only once.
import test from 'node:test';
import assert from 'node:assert/strict';
import { HELD, makeHold, makeTaps } from '../src/tap.js';

globalThis.MouseEvent ??= class extends Event { constructor(type, o = {}) { super(type, o); this.detail = o.detail ?? 0; } };
function setup() {
  const on = {}, clicks = [], root = { addEventListener: (n, f) => { on[n] = f; } }; let under = null;
  const node = name => { const b = { closest: () => name && b, dispatchEvent: e => clicks.push([name, e.detail]) }; return b; };
  makeTaps(root, () => under); const send = (type, id, target, more = {}) => on[type]({ pointerId: id, pointerType: 'touch', isPrimary: id === 1, target, ...more });
  return { clicks, stick: node(''), x: node('x'), press: (id, t) => send('pointerdown', id, t), lift: (id, t) => { under = t; send('pointerup', id, t); }, cancel: id => send('pointercancel', id),
    browser: t => { let stopped = false; on.click({ isTrusted: true, detail: 1, target: t, preventDefault() {}, stopImmediatePropagation() { stopped = true; } }); return !stopped; } };
}

test('a button works while another finger is on the joystick', () => { const s = setup(); s.press(1, s.stick); s.press(2, s.x); s.lift(2, s.x); assert.deepEqual(s.clicks, [['x', 1]]); });
test('it also works when the button was touched first', () => { const s = setup(); s.press(1, s.x); s.press(2, s.stick); s.lift(1, s.x); assert.deepEqual(s.clicks, [['x', 1]]); });
test('a finger that is alone is left to the browser', () => { const s = setup(); s.press(1, s.x); s.lift(1, s.x); assert.deepEqual(s.clicks, []); assert.ok(s.browser(s.x)); });
test('the browser cannot click the same tap a second time', () => { const s = setup(); s.press(1, s.stick); s.press(2, s.x); s.lift(2, s.x); assert.ok(!s.browser(s.x)); assert.ok(s.browser(s.x)); });
test('sliding off the button, or a cancelled touch, does nothing', () => { const s = setup(); s.press(1, s.stick); s.press(2, s.x); s.lift(2, s.stick); s.press(3, s.x); s.cancel(3); s.lift(3, s.x); assert.deepEqual(s.clicks, []); });
test('a hold and a tap on the same button do different things', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] }); const on = {}, got = [], send = (n, e = {}) => on[n]({ button: 0, pointerId: 1, clientX: 5, clientY: 5, preventDefault() {}, ...e }); makeHold({ addEventListener: (n, f) => { on[n] = f; } }, { onTap: () => got.push('tap'), onHold: () => got.push('hold') });
  send('pointerdown'); t.mock.timers.tick(100); send('pointerup'); send('click'); t.mock.timers.tick(900); assert.deepEqual(got, ['tap']);
  send('pointerdown'); t.mock.timers.tick(HELD * 1000 + 1); assert.deepEqual(got, ['tap', 'hold']); send('pointerup'); send('click'); assert.deepEqual(got, ['tap', 'hold'], 'letting go is not a tap');
  send('pointerdown'); send('pointermove', { clientX: 60 }); t.mock.timers.tick(900); send('pointerup'); assert.equal(got.length, 2, 'a swipe is no hold'); send('pointerdown'); t.mock.timers.tick(HELD * 1000 + 1); send('pointerup'); send('pointerdown'); send('pointerup'); send('click'); assert.deepEqual(got.slice(2), ['hold', 'tap'], 'no click came after the hold');
});
