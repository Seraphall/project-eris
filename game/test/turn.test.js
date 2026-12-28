import test from 'node:test';
import assert from 'node:assert/strict';
import { makeHost, nextPage } from '../src/turn.js';

// Just enough of a page to follow which frame and which cover it holds
let reloads = 0; const body = { kids: [], className: '', replaceChildren(...k) { for (const o of body.kids) o.here = false; body.kids = k; for (const o of k) o.here = true; } };
const el = () => ({ style: { setProperty(k, v) { this[k] = v; } }, contentWindow: { focus() {} }, contentDocument: { querySelector: () => ({}) }, remove() { body.kids = body.kids.filter(k => k !== this); } });
globalThis.location = { href: 'https://example.com/eris/#x', reload() { reloads++; } };
globalThis.document = { fullscreenElement: null, body, createElement(tag) { if (tag !== 'template') return el(); const cover = el(); return { content: { firstElementChild: cover }, set innerHTML(v) { cover.html = v; } }; } };

test('outside fullscreen the next page is a plain reload', () => { let quit = 0; nextPage(() => { quit++; }, null); assert.equal(reloads, 1); assert.equal(quit, 0); assert.equal(body.kids.length, 0); });
test('in fullscreen the page stays, and holds the next one under the loading screen', () => {
  let quit = 0; reloads = 0; document.fullscreenElement = {}; nextPage(() => { quit++; }, { html: 'pod', since: Date.now() - 500 }); const { erisHost } = globalThis, [first, cover] = body.kids;
  assert.equal(reloads, 0); assert.equal(quit, 1); assert.equal(first.src, 'https://example.com/eris/'); assert.equal(cover.html, 'pod'); assert.ok(parseInt(cover.style['--gone']) <= -500, 'the loading screen starts over');
  erisHost.started(); erisHost.shown(); assert.deepEqual(body.kids, [first]);
  erisHost.turn(null); assert.equal(body.kids.length, 2); assert.notEqual(body.kids[0], first); first.contentDocument = null; first.onload(); assert.equal(reloads, 0, 'a frame that is gone has no say'); erisHost.started();
});
test('where the game cannot be framed, it falls back to a reload', () => { reloads = 0; const h = makeHost(); h.turn(null); const [f] = body.kids; f.contentDocument = null; f.onload(); assert.equal(reloads, 1); h.started(); });
