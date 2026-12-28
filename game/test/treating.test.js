// How a treatment looks: hands that move like hands, animals that lie still, a ring that fits, and the way to the table.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { glide, makeHands } from '../src/bay/hands.js';
import { PATIENTS, TROUBLES } from '../src/bay/hurts.js';
import { makeLying } from '../src/bay/lying.js';
import { buildProp } from '../src/bay/props.js';
import { modelOf as city } from '../src/city/life.js';
import { modelOf as coast } from '../src/coast/life.js';
import { modelOf as ice } from '../src/ice/life.js';
import { enter } from '../src/land.js';
import { VALLEY } from '../src/level.js';
import { modelOf as meadow } from '../src/life.js';
import { BEASTS, beastOf } from '../src/nature/beasts.js';
import { modelOf as forest } from '../src/night/life.js';
import { makeBody, stepBody } from '../src/physics.js';
import { modelOf as sky } from '../src/sky/life.js';
import { outline } from '../src/station/holo.js';
import { PLACES, stationSolids, toTable } from '../src/station/places.js';

const DT = 1 / 60, WORLD = { meadow, forest, coast, sky, ice, city }, all = Object.entries(TROUBLES).flatMap(([here, l]) => [...l, PATIENTS[here]].map(t => [here, t]));
const actor = (here, t) => { const id = t.animal || t.id, { g, pose } = BEASTS[id] ? beastOf(id) : WORLD[here](id), lying = makeLying(g, id, pose, t.limb); lying.lie(true); return { id, g, lying, size: t.size, trouble: { ...t, animal: id }, c: {} }; };

test('a hand gets where it is going without a jump, also when the goal changes on the way', () => {
  const h = makeHands(), goal = (x, y) => [0, 1].map(i => ({ at: [i ? .15 : x, y, .35], up: [0, 1, 0] })); let was = [...h.hands[0].at], v = 0;
  for (let i = 0; i < 180; i++) { h.step(DT, goal(i < 40 ? -.2 : .1, i < 40 ? .5 : .8)); const at = h.hands[0].at, now = Math.hypot(...at.map((q, k) => q - was[k])) / DT; assert.ok(Math.abs(now - v) < 1, `speed changes by ${now - v} in one frame`); v = now; was = [...at]; }
  assert.ok(h.hands[0].off < .005); assert.ok(v < .01); let [a, b] = [0, 0]; for (let i = 0; i < 100; i++) { [a, b] = glide(a, b, 1, 10, .05); assert.ok(a <= 1 + 1e-9, 'it never overshoots'); }
});

test('every hurt animal lies on the ground, and what troubles it is on it', () => {
  for (const [here, t] of all) {
    const a = actor(here, t); a.lying.pose(.4, { laid: 1 }); a.g.updateMatrixWorld(true); const low = new T.Box3().setFromObject(a.g).min.y; assert.ok(low > -.4 && low < .1, `${here} ${t.id}: its lowest point is at ${low}`);
    const body = new T.Box3().setFromObject(a.g).expandByScalar(.12), p = new T.Vector3(); a.prop = buildProp(a); a.g.scale.setScalar(1); a.g.updateMatrixWorld(true); if (t.id === 'tether') continue;
    a.g.traverse(o => { if (o.name !== 'trouble') return; o.traverse(m => { if (m.isMesh && m.visible) assert.ok(body.containsPoint(m.getWorldPosition(p)), `${here} ${t.id}: something floats beside it at ${p.toArray().map(v => v.toFixed(2))}`); }); });
  }
});

test('the pose of an animal that is treated never jumps when its mood changes', () => {
  const a = actor('forest', TROUBLES.forest.find(t => t.id === 'dazzle')), wing = a.g.children[0].children.find(o => o.rotation.z); let was = null, most = 0;
  for (let i = 0; i < 240; i++) { a.lying.pose(i * DT, { laid: 1, treat: i % 80 > 40 ? 'pet' : '' }, DT); if (was !== null) most = Math.max(most, Math.abs(wing.rotation.z - was)); was = wing.rotation.z; } assert.ok(most < .06, `a wing turns by ${most} in one frame`);
});

test('the ring goes around the whole animal and stays close to it', () => {
  const dots = []; for (let x = -.4; x <= .4; x += .02) for (let k = 0; k < 24; k++) { const r = .05 + .15 * Math.cos(x * 3.4) ** 2, w = k / 24 * Math.PI * 2; dots.push([x, .2 + Math.sin(w) * r, Math.cos(w) * r]); } const o = outline(dots);
  assert.ok(Math.abs(o.from + .4) < .01 && Math.abs(o.to - .4) < .03); for (const [x, y, z] of dots) { const r = o.at(x), i = Math.round(Math.atan2(y, z) / Math.PI * (r.length - 1)); assert.ok(r[i] > Math.hypot(y, z), `the animal sticks out at ${x}`); }
  const top = x => Math.max(...o.at(x)); assert.ok(top(0) < .48, 'it is not much wider than the animal'); assert.ok(top(.4) < top(0) - .08, 'and narrower where the animal is');
});

test('ERIS gets to the front of the table from anywhere in the open part of the bay, and faces it there', () => {
  const base = { x: 20, y: 0, z: 0 }, b = PLACES.bay, c = Math.cos(b.face), n = Math.sin(b.face), world = (x, z) => [base.x + b.x + x * c + z * n, base.z + b.z - x * n + z * c], solids = stationSolids(base).map(s => ({ ...s, off: false })); enter({ ...VALLEY, heightAt: () => 0, solids, base });
  for (const [x, z] of [[.2, -.5], [.2, -.3], [.36, 2.8], [1.4, 1], [-1.2, 1.6], [2.2, 1.4], [-2.2, .9], [.7, .5]]) {
    const body = Object.assign(makeBody(...world(x, z)), { y: .2 }); let way = toTable(base, body), t = 0; assert.ok(way.open, `${x}, ${z} is in front`);
    for (; t < 4 && way.left > .1; t += DT) { const dx = way.x - body.x, dz = way.z - body.z, d = Math.hypot(dx, dz) || 1; stepBody(body, { x: dx / d * 1.9, z: dz / d * 1.9 }, DT); way = toTable(base, body); } assert.ok(way.left < .1, `from ${x}, ${z} it stays ${way.left} m away`);
    const [tx, tz] = world(.16, -1.12), to = Math.atan2(tx - body.x, tz - body.z); assert.ok(Math.cos(to - way.yaw) > .97, 'it looks at the table');
  }
  for (const [x, z] of [[0, -3], [-2.6, -.8], [2.6, -.6]]) assert.ok(!toTable(base, Object.fromEntries(['x', 'z'].map((k, i) => [k, world(x, z)[i]]))).open, `${x}, ${z} is behind the wall`); enter(VALLEY);
});
