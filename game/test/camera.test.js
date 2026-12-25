import test from 'node:test';
import assert from 'node:assert/strict';
import { VALLEY } from '../src/level.js';
import { FOREST_LAND } from '../src/night/level.js';
import { COAST_LAND } from '../src/coast/level.js';
import { ICE_LAND } from '../src/ice/level.js';
import { SKY_LAND } from '../src/sky/level.js';
import { ROOMS, SHIP_LAND, roomAt } from '../src/ship/rooms.js';
import { enter } from '../src/land.js';
import { makeBody, stepBody } from '../src/physics.js';
import { makeCamera } from '../src/camera.js';

const DT = 1 / 60, MENU = { open: '', side: 0, bottom: 0 };
const far = (c, b) => Math.hypot(c.cam.position.x - b.x, c.cam.position.y - b.y - 1.12, c.cam.position.z - b.z);
// Backs ERIS toward the camera until something stops it, which used to end with the camera in its neck. Returns the distance at the end.
function backInto(b, yaw, usual, sec = 2.5) {
  const c = makeCamera(); c.size(400, 860); c.usual = usual; c.yaw = yaw;
  for (let t = 0; t < sec; t += DT) { stepBody(b, { x: Math.sin(yaw) * 1.5, z: Math.cos(yaw) * 1.5 }, DT); c.update({ x: b.x, y: b.y, z: b.z, yaw, speed: 0 }, DT, false, MENU, t === 0); }
  return far(c, b);
}

test('backing into anything on a planet never brings the camera close to ERIS', () => {
  for (const [name, land] of Object.entries({ meadow: VALLEY, forest: FOREST_LAND, coast: COAST_LAND, ice: ICE_LAND, sky: SKY_LAND })) {
    enter(land); const things = land.solids.filter(s => s.kind !== 'tree');
    for (let i = 0; i < things.length; i += 3) for (const yaw of [i, i + 2.4]) { const s = things[i], d = (s.r || Math.hypot(s.hx, s.hz)) + .5, b = makeBody(s.x - Math.sin(yaw) * d, s.z - Math.cos(yaw) * d), got = backInto(b, yaw, 5); assert.ok(got > 1.5, `${name}, ${s.kind} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}: ${got.toFixed(2)}`); }
  }
});
test('nor does standing against any wall on the ship', () => {
  enter(SHIP_LAND); const spots = Object.values(ROOMS).map(r => [(r.x0 + r.x1) / 2, r === ROOMS.nav ? -23.2 : r === ROOMS.archive || r === ROOMS.bay ? -23.4 : (r.z0 + r.z1) / 2]); spots.push([0, -10.4]);
  for (const [x, z] of spots) for (let yaw = 0; yaw < 6.2; yaw += .52) { const b = makeBody(x, z), got = backInto(b, yaw, 3.7, 5); assert.ok(got > 1.5, `${roomAt(b.x, b.z)} at ${b.x.toFixed(1)}, ${b.z.toFixed(1)}: ${got.toFixed(2)}`); }
});
test('zoom stays within its limits, and in the open the camera is as far away as asked', () => {
  enter({ heightAt: () => 0, solids: [], edge: 50 }); const c = makeCamera(), b = { x: 0, y: 0, z: 0, yaw: 0, speed: 0 }; c.size(400, 860); const settle = () => { for (let i = 0; i < 300; i++) c.update(b, DT, false, MENU); return far(c, b); };
  assert.ok(Math.abs(settle() - 5) < .05); for (let i = 0; i < 60; i++) c.zoomBy(1.12); assert.ok(Math.abs(c.zoom) < 1e-9); assert.ok(Math.abs(settle() - 10) < .05); for (let i = 0; i < 60; i++) c.zoomBy(1 / 1.12); assert.ok(Math.abs(c.zoom - 1) < 1e-9); assert.ok(Math.abs(settle() - 2.25) < .05);
  c.zoom = .4; assert.ok(Math.abs(c.zoom - .4) < 1e-9);
});
