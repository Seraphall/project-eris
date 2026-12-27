// The compass has to agree with the camera, and with the directions the game's own words give.
import test from 'node:test';
import assert from 'node:assert/strict';
import { along, bearing, heading, marks, nameOf } from '../src/compass.js';
import { BASE as MEADOW, PONDS } from '../src/level.js';
import { LAKE } from '../src/danger/thin.js';
import { HOLLOW } from '../src/hollow/rules.js';
import { GORGE } from '../src/areas/gorge.js';
import { CROWN } from '../src/areas/crown.js';
import { COVE } from '../src/areas/cove.js';
import { LOCKS } from '../src/areas/locks.js';
import { DIAL } from '../src/areas/rings.js';
import { DEEP } from '../src/areas/deep.js';
import { BASE as FOREST, EYES, NICHE, TOWER } from '../src/night/level.js';
import { BASE as ICE, EMBERS, ENGINE, VALLEYS } from '../src/ice/level.js';
import { BASE as SKY, ISLES } from '../src/sky/level.js';
import { MENDS } from '../src/mend/rules.js';

const MIDDLE = { x: 0, z: 0 }, off = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);

test('the heading is where the camera looks', () => {
  for (let yaw = -9; yaw < 9; yaw += .37) assert.ok(off(heading(yaw), bearing(MIDDLE, { x: -Math.sin(yaw), z: -Math.cos(yaw) })) < 1e-6);       // the camera looks along -sin, -cos, see camera.js
  assert.equal(nameOf(heading(0)), 'north'); assert.equal(nameOf(heading(-Math.PI / 2)), 'east'); assert.equal(nameOf(359), 'north'); assert.equal(nameOf(-90), 'west');
});
test('the strip has a mark for whatever is ahead, all the way round', () => {
  const all = marks(); assert.equal(all.find(m => m.deg === 0).text, 'N'); assert.equal(all.find(m => m.deg === 90).text, 'E'); assert.equal(all.find(m => m.deg === -90).text, 'W'); assert.equal(all.find(m => m.deg === 360).text, 'N');
  assert.equal(along(all[0].deg), 0); assert.equal(along(all.at(-1).deg), 1);
});
test('places lie where their names and descriptions say', () => {
  const pond = id => PONDS.find(p => p.id === id), is = (way, from, to, what, most = 35) => assert.ok(off(bearing(from, to), ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'].indexOf(way) * 45) <= most, `${what}: ${Math.round(bearing(from, to))} degrees is not ${way}`);
  for (const id of ['east', 'west', 'south']) is(id, MIDDLE, pond(id), `${id} pond`); is('north-east', MIDDLE, LAKE, 'dry lake'); is('north-west', MIDDLE, HOLLOW, 'hollow'); is('north', MIDDLE, GORGE, 'gorge'); is('north', MEADOW, MENDS.meadow, 'water wheel');
  is('south', MIDDLE, CROWN, 'crown'); is('west', FOREST, TOWER, 'sky glass'); is('east', MIDDLE, NICHE, 'sun stand'); for (const id of ['west', 'east']) is(id, MIDDLE, EYES[id], `${id} eye`, 40);
  is('east', MIDDLE, COVE, 'cove'); is('north', ICE, EMBERS, 'ember well'); is('south', ICE, MENDS.ice, 'snow bell'); is('north', MIDDLE, ENGINE, 'winter engine'); is('west', MIDDLE, LOCKS, 'glacier'); is('east', MIDDLE, VALLEYS.east, 'lake shore');
  is('north', SKY, MENDS.sky, 'kite winch'); is('north', SKY, ISLES.harbour, 'harbour'); is('east', SKY, DIAL, 'wind rings'); is('north', MIDDLE, DEEP, 'deep gardens');
});
