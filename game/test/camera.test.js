import test from 'node:test';
import assert from 'node:assert/strict';
import { VALLEY } from '../src/level.js';
import { FOREST_LAND } from '../src/night/level.js';
import { COAST_LAND } from '../src/coast/level.js';
import { ICE_LAND } from '../src/ice/level.js';
import { CITY_LAND } from '../src/city/level.js';
import { SKY_LAND } from '../src/sky/level.js';
import { ROOMS, SHIP_LAND } from '../src/ship/rooms.js';
import { enter } from '../src/land.js';
import { covers, makeBody, stepBody, topAt } from '../src/physics.js';
import { makeCamera } from '../src/camera.js';
import { between, keep, makeVeil } from '../src/veil.js';
import ERIS from '../src/eris.js';

const DT = 1 / 60, MENU = { open: '', side: 0, bottom: 0 };
const far = (c, b) => Math.hypot(c.cam.position.x - b.x, c.cam.position.y - b.y - 1.12, c.cam.position.z - b.z);
// Backs ERIS toward the camera until something stops it. Returns the camera at the end.
function backInto(b, yaw, usual, sec = 2) {
  const c = makeCamera(); c.size(400, 860); c.usual = usual; c.yaw = yaw; c.pitch = .17;
  for (let t = 0; t < sec; t += DT) { stepBody(b, { x: Math.sin(yaw) * 1.5, z: Math.cos(yaw) * 1.5 }, DT); c.update({ x: b.x, y: b.y, z: b.z, yaw, speed: 0 }, DT, false, MENU, t === 0); }
  return c;
}
const PLACES = { meadow: VALLEY, forest: FOREST_LAND, coast: COAST_LAND, ice: ICE_LAND, sky: SKY_LAND, city: CITY_LAND };

test('backing into something fades it, and leaves the camera where the player put it', () => {
  let hid = 0;
  for (const [name, land] of Object.entries(PLACES)) {
    enter(land); const things = land.solids.filter(s => s.kind !== 'tree' && !s.off);
    for (let i = 0; i < things.length; i += 3) for (const yaw of [i, i + 2.4]) {
      const s = things[i], d = (s.r || Math.hypot(s.hx, s.hz)) + .5, b = makeBody(s.x - Math.sin(yaw) * d, s.z - Math.cos(yaw) * d), c = backInto(b, yaw, 5), at = `${name}, ${s.kind} at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`;
      assert.ok(far(c, b) > 1.5, `${at}: ${far(c, b).toFixed(2)}`); if (c.lift < .01) assert.ok(Math.abs(c.pitch - .17) < 1e-9 && Math.abs(c.cam.rotation.x + .17) < .02, `${at}: the view tilted`);
      const top = topAt(s, b.x, b.z); if (covers(s, b.x + Math.sin(yaw) * .7, b.z + Math.cos(yaw) * .7) && top > b.y + 1.8 && s.y0 < b.y && far(c, b) > 2) { hid++; assert.ok(between(c.cam.position, b).has(s), `${at}: still solid`); }
    }
  }
  assert.ok(hid > 20, `only ${hid} tall things tried`);
});
test('on the ship the camera keeps its distance and angle at every wall, and the box of a room holds whoever is in it', () => {
  enter(SHIP_LAND); const spots = Object.values(ROOMS).map(r => [(r.x0 + r.x1) / 2, r === ROOMS.nav ? -23.2 : r === ROOMS.archive || r === ROOMS.bay ? -23.4 : (r.z0 + r.z1) / 2]); spots.push([0, -10.4]);
  for (const [x, z] of spots) for (let yaw = 0; yaw < 6.2; yaw += .52) {
    const b = makeBody(x, z), c = backInto(b, yaw, 3.7, 5), { lo, hi } = SHIP_LAND.room(b.x, b.z); assert.ok(Math.abs(far(c, b) - 3.7) < .05 && c.lift === 0, `${b.x.toFixed(1)}, ${b.z.toFixed(1)}: ${far(c, b).toFixed(2)}`);
    assert.ok(b.x > lo[0] - .3 && b.x < hi[0] + .3 && b.z > lo[2] - .3 && b.z < hi[2] + .3);
  }
});
test('things fade in and out over a moment, and nothing fades in the open', () => {
  const post = { type: 'cyl', kind: 'post', x: 0, z: 2, r: .3, y0: -1, y1: 3 }; enter({ heightAt: () => 0, solids: [post], edge: 50 }); const v = makeVeil(), eris = { x: 0, y: 0, z: 0 }, eye = { x: 0, y: 2, z: 5 };
  v.update(eye, eris, DT); const k = v.faded.get(post); assert.ok(k > 0 && k < .5); for (let i = 0; i < 30; i++) v.update(eye, eris, DT); assert.equal(v.faded.get(post), 1);
  for (let i = 0; i < 40; i++) v.update({ x: 5, y: 2, z: 0 }, eris, DT); assert.equal(v.faded.size, 0);
});
test('zoom stays within its limits, and in the open the camera is as far away as asked', () => {
  enter({ heightAt: () => 0, solids: [], edge: 50 }); const c = makeCamera(), b = { x: 0, y: 0, z: 0, yaw: 0, speed: 0 }; c.size(400, 860); const settle = () => { for (let i = 0; i < 300; i++) c.update(b, DT, false, MENU); return far(c, b); };
  assert.ok(Math.abs(settle() - 5) < .05); for (let i = 0; i < 60; i++) c.zoomBy(1.12); assert.ok(Math.abs(c.zoom) < 1e-9); assert.ok(Math.abs(settle() - 10) < .05); for (let i = 0; i < 60; i++) c.zoomBy(1 / 1.12); assert.ok(Math.abs(c.zoom - 1) < 1e-9); assert.ok(Math.abs(settle() - 2.25) < .05);
  c.zoom = .4; assert.ok(Math.abs(c.zoom - .4) < 1e-9);
});
test('what ERIS is made of never fades, without exempting the rest of the world', () => {
  const both = ERIS.mat('#a8745a', { rough: .45 }), part = ERIS.mat('#ffffff', { id: 'only-eris' }), root = ERIS.group({ add() {} }), a = ERIS.add(root, ERIS.box(1, 1, 1), both), b = ERIS.add(root, ERIS.box(1, 1, 1), part); keep(root); keep(root);
  assert.notEqual(a.material, both); assert.ok('KEEP' in a.material.defines && !('KEEP' in both.defines) && both.alphaToCoverage); assert.equal(b.material, part); assert.ok('KEEP' in part.defines); assert.ok('KEEP' in ERIS.mat('#ffffff', { id: 'new-ground' }).defines);
});

// Through ERIS's eyes
const wait = (c, b, sec = .5) => { for (let t = 0; t < sec; t += DT) c.update({ ...b, eye: { x: b.x, y: b.y + 1.36, z: b.z } }, DT, true, MENU); };
const IN = 1 / 1.12, open = () => { enter({ heightAt: () => 0, solids: [], edge: 50 }); const c = makeCamera(), b = { x: 0, y: 0, z: 0, yaw: 0, speed: 0 }; c.size(400, 860); c.away = false; return [c, b]; };
test('one pinch stops at the closest zoom, and only the next one goes into ERIS\'s head', () => {
  const [c, b] = open(); for (let i = 0; i < 60; i++) { c.zoomBy(IN); wait(c, b, DT); } assert.ok(!c.eyes && c.zoom > .999); wait(c, b); c.zoomBy(IN); assert.ok(c.eyes); wait(c, b); assert.ok(Math.hypot(c.cam.position.x, c.cam.position.y - 1.36, c.cam.position.z) < 1e-6); assert.ok(c.cam.fov > 70);
});
test('inside, zooming magnifies, and the way out takes a new pinch too', () => {
  const [c, b] = open(); c.enter(true); wait(c, b); for (let i = 0; i < 60; i++) { c.zoomBy(IN); wait(c, b, DT); } wait(c, b); assert.equal(c.lens, 5); assert.ok(c.cam.fov < 18);
  const yaw = c.yaw; c.look(1, 0); assert.ok(Math.abs(c.yaw - yaw) < .21, 'looking around is slower while magnified'); for (let i = 0; i < 60; i++) { c.zoomBy(1.12); wait(c, b, DT); } assert.ok(c.eyes && c.lens === 1); wait(c, b); c.zoomBy(1.12); assert.ok(!c.eyes); wait(c, b, 3); assert.equal(c.cam.fov, c.fov); assert.equal(c.cam.near, .1); assert.ok(Math.abs(far(c, b) - 5) < .05);
});
test('the view stays where the player looks, a menu shows ERIS, and closing it looks ahead again', () => {
  const [c, b] = open(); c.enter(true); wait(c, b); c.look(1, .3); const { yaw, pitch } = c; b.speed = 3; wait(c, b, 4); assert.equal(c.yaw, yaw); assert.equal(c.pitch, pitch); c.look(0, -9); assert.ok(c.pitch < -1.3, 'can look up');
  c.away = true; wait(c, b, DT); assert.ok(c.inside === 0 && c.cam.fov === c.fov && far(c, b) > 1.5); c.away = false; wait(c, b, DT); assert.equal(c.inside, 1); assert.equal(c.yaw, Math.PI);
});
