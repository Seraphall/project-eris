// Driftholm's puzzles, done through what the planet really offers ERIS. sky.test.js has the rules behind them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Scene } from 'three';
import '../src/eris.js';
import { enter } from '../src/land.js';
import { CLASP, SKY_LAND, column, heightAt } from '../src/sky/level.js';
import { makeBody, stepBody } from '../src/physics.js';
// The sound code starts a timer when it loads, which would keep this test from ever ending
const every = globalThis.setInterval; globalThis.setInterval = (...a) => { const t = every(...a); t.unref(); return t; };
const { sky } = await import('../src/sky/sky.js'); globalThis.setInterval = every;

const DT = 1 / 60;
async function land(...upgrades) {
  enter(SKY_LAND); const at = await sky.build({ scene: new Scene(), saved: {}, breathe: async () => {} }), body = makeBody(), said = [];
  const game = { me: { deployed: 1 }, body, feel() {}, store() {}, kit: { has: u => upgrades.includes(u), gain() {}, bag: {} }, ui: { tell: name => said.push(name), log: new Set() } }, uses = at.uses(game);
  return { at, body, said, uses, wait(sec) { for (let t = 0; t < sec; t += .05) { at.step(.05, game); at.works.update(.05, t, 1, { scanner: false, log: game.ui.log }); } } };
}

test('ERIS can push the orchard\'s stones into their sockets', async () => {
  const { at, body, said, uses, wait } = await land(), [a, b] = uses.filter(u => u.text === 'Push the stone'), E = [1, 0], W = [-1, 0], S = [0, 1]; wait(.1);
  for (const [push, [dx, dz]] of [[b, W], [a, S], [a, E], [a, S], [a, W], [b, S], [b, E], [b, S], [b, W], [a, S], [b, S]]) { const x = push.at.x - dx * 1.2, z = push.at.z - dz * 1.2; Object.assign(body, { x, z, y: Math.max(heightAt(x, z), push.at.y - .7), grounded: true }); assert.ok(push.on(), `no push toward ${dx}, ${dz}`); push.run(); wait(4); }
  assert.ok(at.ballast.done('orchard')); assert.ok(said.includes('The orchard island is held'));
});

test('ERIS can hold its place under the surface, and open the clasp there', async () => {
  const { at, body, uses } = await land('dive'), clasp = uses.find(u => u.only === 'clasp'); assert.ok(clasp.on()); assert.ok(clasp.afloat, 'nothing to stand on up there, so it has to work while swimming');
  body.diver = true; Object.assign(body, { x: CLASP.x + .9, z: CLASP.z, y: CLASP.y - 1, vy: 0, grounded: false }); assert.ok(body.y < column.top - 1.1);
  const y = body.y; for (let t = 0; t < 2; t += DT) stepBody(body, { x: 0, z: 0, hover: true }, DT); assert.ok(body.swimming && !body.grounded); assert.ok(Math.abs(body.y - y) < .05, `drifted ${body.y - y}`);
  clasp.run(); assert.ok(at.ballast.done('basin'));
});
