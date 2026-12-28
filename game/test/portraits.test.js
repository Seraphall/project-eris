import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';

// Canvases that only remember whether something was drawn on them
globalThis.document = { createElement: () => { const c = { drawn: 0, getContext: () => ({ fillRect() {}, drawImage() { c.drawn++; } }) }; return c; } };
const { drawPortraits, makePortraits } = await import('../src/portraits.js'), { PLANETS } = await import('../src/entries.js');
const tick = () => new Promise(r => setTimeout(r));

test('opening a full log draws nothing yet, and every picture turns up in the frames after it', async () => {
  let renders = 0, built = 0, broken = PLANETS[0].entries[2].id; const warn = console.warn; console.warn = () => {};
  const gl = { domElement: { width: 800, height: 600 }, shadowMap: {}, getViewport: v => v, setViewport() {}, getPixelRatio: () => 1, compileAsync: async () => {}, render() { renders++; } };
  const picture = makePortraits(gl, id => { built++; if (id === broken) throw new Error('no model'); return { g: new T.Group() }; }), ids = PLANETS[0].entries.map(e => e.id), all = ids.map(id => picture(id, true)), twice = picture(ids[0], true);
  assert.equal(renders + built, 0); drawPortraits(0); assert.ok(built <= 1, 'one frame does everything');
  for (let i = 0; i < ids.length * 4; i++) { drawPortraits(0); await tick(); } console.warn = warn;
  ids.forEach((id, i) => assert.equal(all[i].drawn, id === broken ? 0 : 1, id)); assert.equal(twice.drawn, 1); assert.equal(renders, ids.length - 1);
  assert.equal(picture(ids[0], true).drawn, 1); assert.equal(renders, ids.length - 1, 'a picture that is there is not drawn again');
});
