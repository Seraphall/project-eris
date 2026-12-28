import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { ACTS, keyOf, makeCue, rest } from '../src/acts/cue.js';
import { PROPS } from '../src/acts/props.js';
import { makeStage } from '../src/acts/stage.js';
import { makeBay } from '../src/bay/rules.js';
import { STUDIES } from '../src/bay/studies.js';

const list = Object.entries(ACTS).flatMap(([id, acts]) => acts.map((act, line) => ({ id, act, line, name: `${id} ${line}` })));

test('every line that can be recorded about an animal is a scene that can be seen', () => {
  assert.deepEqual(Object.keys(ACTS).sort(), Object.keys(STUDIES).sort()); for (const id in STUDIES) assert.equal(ACTS[id].length, 3, id);
  for (const { act, name } of list) { const [from, to] = keyOf(act); assert.ok(act.sec >= 6 && act.sec <= 16, name); assert.ok(from >= 0 && to > from + 2 && to < act.sec, name); for (const m of act.cast || []) assert.ok(!m.id || STUDIES[m.id], `${name}: ${m.id}`); }
});

test('the scenes use things that exist, and nothing in them gets lost', () => {
  for (const { id, act, name } of list) {
    const at = { x: 0, y: 0, z: 0 }, sound = v => { for (const k of ['x', 'y', 'z']) assert.ok(Number.isFinite(v[k]) && Math.abs(v[k]) < 40, `${name} ${k} ${v[k]}`); }, on = (p, f, s = 0, up = 0) => ({ x: p.f + f, y: p.up + up, z: p.s + s });
    const cue = makeCue({ world: (x, z, y) => ({ x, y, z }), on, mouth: (p, o) => on(p, o), prop(key, i, place, o) { assert.ok(PROPS.includes(key), `${name}: ${key}`); sound(place); for (const k of ['size', 'turn', 'roll', 'pitch']) assert.ok(o[k] === undefined || Number.isFinite(o[k]), `${name}: ${key} ${k}`); }, head: () => ({ ...at }), trunk: () => ({ ...at }), ride: () => ({ ...at, yaw: 0 }), dust() {}, play() {}, wind: 0, spots: [0, 1, 2, 3].map(i => ({ f: 1 + i, s: 0, up: 1 })) });
    cue.start = 0; cue.radius = 2; const cast = [{}, ...(act.cast || [])].map((m, i) => ({ id: m.id || id, size: 1, mark: { f: m.f || 0, s: m.s || 0, turn: m.turn || 0, up: 0 }, a: { seed: 0, g: { position: at } }, at: i * 100, wakes: 1, now: 0 }));
    let was = 0; for (let t = 0; t <= act.sec; t += .1) { for (const p of cast) { rest(p); p.arc = p.high = 0; } cue.set(t, was); act.play(t, cue, ...cast); was = t; for (const p of cast) for (const k of ['f', 's', 'up', 'turn', 'pitch', 'roll', 'sx', 'sy', 'sz', 'hp', 'hy', 'hr']) assert.ok(Number.isFinite(p[k]), `${name} ${k} at ${t}`); }
  }
});

// A flat world, with water of any depth, and animals without a body
function world({ deep = 0, solids = [] } = {}) {
  const scene = new T.Scene(), body = { x: 0, y: 0, z: 6, vx: 0, vz: 0 }, animals = [], targets = []; let made = 0;
  const modelOf = () => { made++; const g = new T.Group(); g.add(new T.Mesh(new T.BoxGeometry(.2, .2, .2), new T.MeshStandardMaterial())); return { g, pose() {} }; };
  const stage = makeStage(scene, { animals, modelOf, targets, solids, floor: () => -deep, height: () => -deep, wet: () => 0, sound() {}, body, rnd: () => .5 });
  const add = (id, x = 0, z = 0, more = {}) => { const { g, pose } = modelOf(); const y = Math.max(-deep, -.2); g.position.set(x, y, z);       // swimmers stay near the surface
    scene.add(g); const target = { id, x, y: 0, z }; targets.push(target); const a = { id, g, pose, x, y, z, yaw: 0, tx: x, tz: z, v: 0, walked: 0, size: 1, show: 1, on: true, seed: 1, wake: 1, target, ...more }; animals.push(a); return a; };
  let t = 0; const run = (sec, more, each) => { for (const end = t + sec; t < end; t += 1 / 30) { stage.update(1 / 30, t, { calm: false, ...more }); each?.(); } };
  return { deep, scene, stage, body, animals, add, run, get made() { return made; } };
}

test('an observation counts once it was seen, and not when ERIS looked away', () => {
  for (const [see, count] of [[() => true, 1], [() => false, 0], [q => q.t < 4, 0]]) {
    const w = world(), a = w.add('dewback'), seen = []; w.run(20, { want: { a, lines: [1] }, look: see, onSeen: (id, i) => seen.push(`${id}${i}`) }); assert.ok(seen.every(s => s === 'dewback1')); assert.equal(seen.length > 0, count > 0, String(see));
  }
});

test('an animal is given back where it stands, with everything as it was', () => {
  const w = world(), a = w.add('dewback'), before = w.scene.children.length, q = w.stage.start(a, [2], true); assert.ok(q); assert.equal(a.play, q); assert.ok(!w.stage.ready(a)); let far = 0, last = { x: a.x, z: a.z };
  for (let i = 0; i < 1200 && w.stage.on.length; i++) { w.stage.step(q, 1 / 30); far = Math.max(far, Math.hypot(a.x - last.x, a.z - last.z)); last = { x: a.x, z: a.z }; }
  assert.equal(a.play, null); assert.ok(far < .2, `jumped ${far}`); assert.ok(Math.hypot(a.g.position.x - a.x, a.g.position.z - a.z) < 1e-6); assert.equal(w.scene.children.length, before, 'visitors and things are gone');
  const { made } = w; for (let n = 0; n < 3; n++) { const p = w.stage.start(a, [2], true); assert.ok(p); w.stage.drop(p); } assert.equal(w.made, made, 'visitors are used again');
});

test('running up to a wild animal ends its scene, and a friend does not mind', () => {
  for (const friend of [false, true]) { const w = world(), a = w.add('moonhart', 0, 0, { friend }); const q = w.stage.start(a, [1], true); assert.ok(q); w.run(1); Object.assign(w.body, { x: a.x + 3, z: a.z, vx: 5 }); w.run(.2); assert.equal(a.play === q, friend); }
  const w = world(), a = w.add('moonhart'); w.stage.start(a, [1], true); a.call = { x: 1, z: 1 }; w.run(.1); assert.equal(a.play, null, 'called away');
});

test('there is a place for the scenes on open ground or in open water', () => {
  const own = act => act.by || act.ride || act.keep || ['trunk', 'pool', 'home'].includes(act.at) || act.cast?.some(m => m.only);
  for (const { id, act, line, name } of list) if (!own(act)) { const w = world({ deep: act.at === 'water' ? (act.depth[0] + Math.min(act.depth[1], 3)) / 2 : 0 }), a = w.add(id); if (act.at === 'water' && !w.stage.start(a, [line], true)) { a.g.position.y = a.y = -w.deep; } assert.ok(a.play || w.stage.start(a, [line], true), name); }
});

test('observations from before stay as they were', () => {
  const kit = { bag: {} }, saved = { studies: { heron: [true, false, true], dewback: [true, true, true] } }, bay = makeBay({ here: 'meadow', kit, now: () => 0, helpers: ['dewback'], saved });
  assert.ok(bay.seen('heron', 0) && !bay.seen('heron', 1) && bay.seen('heron', 2)); assert.ok(bay.studied('dewback')); assert.deepEqual(JSON.parse(JSON.stringify(bay.save())).studies, saved.studies);
});
