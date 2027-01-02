import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { ACTS, keyOf, makeCue, rest } from '../src/acts/cue.js';
import { MOMENTS } from '../src/acts/moments.js';
import { PROPS } from '../src/acts/props.js';
import { findWay } from '../src/acts/route.js';
import { makeStage } from '../src/acts/stage.js';
import { makeBay } from '../src/bay/rules.js';
import { STUDIES } from '../src/bay/studies.js';
import { kindOf } from '../src/pals.js';

const list = Object.entries(ACTS).flatMap(([id, acts]) => acts.map((act, line) => ({ id, act, line, name: `${id} ${line}` })));

test('every line that can be recorded about an animal is a scene that can be seen', () => {
  assert.deepEqual(Object.keys(ACTS).sort(), Object.keys(STUDIES).sort()); for (const id in STUDIES) assert.equal(ACTS[id].length, 3, id);
  for (const { act, name } of list) { const [from, to] = keyOf(act); assert.ok(act.sec >= 6 && act.sec <= 16, name); assert.ok(from >= 0 && to > from + 2 && to < act.sec, name); for (const m of act.cast || []) for (const k of m.ids || [m.id || Object.keys(STUDIES)[0]]) assert.ok(STUDIES[k], `${name}: ${k}`); }
});

test('the scenes use things that exist, and nothing in them gets lost', () => {
  for (const { id, act, name } of [...list, ...Object.entries(MOMENTS).map(([id, act]) => ({ id, act, name: `${id} greets` }))]) {
    const at = { x: 0, y: 0, z: 0 }, sound = v => { for (const k of ['x', 'y', 'z']) assert.ok(Number.isFinite(v[k]) && Math.abs(v[k]) < 40, `${name} ${k} ${v[k]}`); }, on = (p, f, s = 0, up = 0) => ({ x: p.f + f, y: p.up + up, z: p.s + s });
    const cue = makeCue({ world: (x, z, y) => ({ x, y, z }), on, mouth: (p, o) => on(p, o), fix(i, o) { assert.ok(act.set?.parts[i], `${name}: part ${i}`); for (const k in o) assert.ok(Number.isFinite(o[k]), `${name}: part ${i} ${k}`); }, prop(key, i, place, o) { assert.ok(PROPS.includes(key), `${name}: ${key}`); sound(place); for (const k of ['size', 'turn', 'roll', 'pitch']) assert.ok(o[k] === undefined || Number.isFinite(o[k]), `${name}: ${key} ${k}`); }, head: () => ({ ...at }), trunk: () => ({ ...at }), ride: () => ({ ...at, yaw: 0 }), dust() {}, play() {}, wind: 0, spots: [0, 1, 2, 3].map(i => ({ f: 1 + i, s: 0, up: 1 })) });
    for (const [key] of act.set?.parts || []) assert.ok(PROPS.includes(key), `${name}: ${key}`); cue.start = 0; cue.radius = 2; cue.e = { f: act.gap || 3, s: .2, up: 1 }; cue.lead = { arc: 1, high: -1, w: 2, sec: 2 }; const cast = [{}, ...(act.cast || [])].map((m, i) => ({ id: m.id || m.ids?.[0] || id, size: 1, mark: { f: m.f || 0, s: m.s || 0, turn: m.turn || 0, up: 0 }, a: { seed: 0, g: { position: at } }, at: i * 100, wakes: 1, now: 0 }));
    let was = 0; for (let t = 0; t <= act.sec; t += .1) { for (const p of cast) { rest(p); p.arc = p.high = 0; } cue.set(t, was); act.play(t, cue, ...cast); was = t; for (const p of cast) for (const k of ['f', 's', 'up', 'turn', 'pitch', 'roll', 'sx', 'sy', 'sz', 'hp', 'hy', 'hr']) assert.ok(Number.isFinite(p[k]), `${name} ${k} at ${t}`); }
  }
});

test('every animal can be a friend or has a moment of its own', () => {
  for (const id in STUDIES) assert.notEqual(!!MOMENTS[id], !!kindOf({ id }), id); for (const id in MOMENTS) { assert.ok(STUDIES[id], id); assert.ok(MOMENTS[id].text.length > 30, id); assert.doesNotMatch(MOMENTS[id].text, /\byou\b/i, id); }
});

// A flat world, with water of any depth, and animals without a body
function world({ deep = 0, solids = [], sight } = {}) {
  const scene = new T.Scene(), body = { x: 0, y: 0, z: 6, vx: 0, vz: 0 }, animals = [], targets = [];
  const modelOf = () => { const g = new T.Group(); g.add(new T.Mesh(new T.BoxGeometry(.2, .2, .2), new T.MeshStandardMaterial())); return { g, pose() {} }; };
  const stage = makeStage(scene, { animals, targets, solids, floor: () => -deep, height: () => -deep, wet: () => 0, sound() {}, body, sight, rnd: () => .5 });
  const add = (id, x = 0, z = 0, more = {}) => { const { g, pose } = modelOf(); const y = Math.max(-deep, -.2); g.position.set(x, y, z);       // swimmers stay near the surface
    scene.add(g); const target = { id, x, y: 0, z }; targets.push(target); const a = { id, g, pose, x, y, z, yaw: 0, tx: x, tz: z, v: 0, walked: 0, size: 1, show: 1, on: true, seed: 1, wake: 1, target, ...more }; animals.push(a); return a; };
  let t = 0; const run = (sec, more, each) => { for (const end = t + sec; t < end; t += 1 / 30) { stage.update(1 / 30, t, { calm: false, ...more }); each?.(); } };
  return { deep, scene, stage, body, animals, add, run, mates(id, act) { (act.cast || []).forEach((m, i) => add(m.id || m.ids?.[0] || id, .9 * (i + 1), 0, { size: m.young ? .5 : 1 })); } };
}

test('an observation counts once it was seen, and not when ERIS looked away', () => {
  for (const [see, count] of [[() => true, 1], [() => false, 0], [q => q.t < 4, 0]]) {
    const w = world(), a = w.add('dewback'), seen = [], q = w.stage.start(a, [1], true); assert.ok(q); w.run(q.act.sec + 1, { look: see, onSeen: (id, i) => seen.push(`${id}${i}`) }); assert.ok(seen.every(s => s === 'dewback1')); assert.equal(seen.length > 0, count > 0, String(see));
  }
});

test('scenes begin by themselves, but only with animals that ERIS could see', () => {
  for (const sight of [true, false]) { const w = world({ sight: () => sight }); w.add('dewback'); let any = false; w.run(20, {}, () => { any ||= w.stage.on.length > 0; }); assert.equal(any, sight); }
});

test('an animal is given back where it stands, with everything as it was', () => {
  const w = world(), a = w.add('dewback'); w.mates('dewback', ACTS.dewback[2]); const before = w.scene.children.length, q = w.stage.start(a, [2], true); assert.ok(q); assert.equal(a.play, q); assert.ok(!w.stage.ready(a)); assert.ok(q.ps.length === 3 && q.ps.every(p => w.animals.includes(p.a)), 'only animals that live here'); let far = 0, last = { x: a.x, z: a.z };
  for (let i = 0; i < 1200 && w.stage.on.length; i++) { w.stage.step(q, 1 / 30); far = Math.max(far, Math.hypot(a.x - last.x, a.z - last.z)); last = { x: a.x, z: a.z }; }
  assert.ok(w.animals.every(a => a.play === null)); assert.ok(far < .2, `jumped ${far}`); assert.ok(Math.hypot(a.g.position.x - a.x, a.g.position.z - a.z) < 1e-6); assert.equal(w.scene.children.length, before, 'the things in the scene are gone');
});

test('a scene without its partner waits until one has walked over, and that one goes home again', () => {
  const w = world(), a = w.add('rootboar'), b = w.add('rootboar', 38, -6); w.run(13, { calm: true }); assert.equal(w.stage.start(a, [2], true), null, 'nobody is made up for it'); assert.ok(b.play?.trip, 'it was sent for');
  let met = false; w.run(60, {}, () => { met ||= !!a.play && a.play === b.play && a.play.line === 2; }); assert.ok(met, 'they met'); let home = false; w.run(60, {}, () => { home ||= !b.away && Math.hypot(b.x - 38, b.z + 6) < 1; }); assert.ok(home, 'it is back');
});

test('a wild animal that is called comes to ERIS, has its moment and goes home', () => {
  for (const id of ['hopper', 'sailback', 'kitefinch', 'hushowl']) {
    const w = world(), a = w.add(id, -14, 0); let near = 99, met = 0; assert.ok(w.stage.visit(a, () => met++), id); assert.ok(!w.stage.can(a), 'one call at a time');
    let home = false; w.run(70, { calm: true }, () => { if (a.play?.moment) near = Math.min(near, Math.hypot(a.x - w.body.x, a.z - w.body.z)); home ||= met > 0 && !a.play && Math.hypot(a.x + 14, a.z) < .5; }); assert.equal(met, 1, id); assert.ok(near < 2.5, `${id} came to ${near}`); assert.ok(home, `${id} went home`);
  }
});

test('the way on foot leads around a wall', () => {
  const wall = { type: 'box', x: 0, z: 0, hx: .3, hz: 4, yaw: 0, y0: 0, y1: 2 }, from = { x: -5, y: 0, z: 0 }, to = { x: 5, y: 0, z: 0 }, flat = { height: () => 0, wet: () => -9 }, { pts, left } = findWay(from, to, { ...flat, solids: [wall] }); assert.equal(left, 0); assert.deepEqual(pts[pts.length - 1], to);
  for (let i = 1; i < pts.length; i++) for (let k = 0; k <= 1; k += .02) { const x = pts[i - 1].x + (pts[i].x - pts[i - 1].x) * k, z = pts[i - 1].z + (pts[i].z - pts[i - 1].z) * k; assert.ok(Math.abs(x) > .3 || Math.abs(z) > 4, `through the wall at ${x}, ${z}`); }
  const shut = [[0, 2, 2, .2], [0, -2, 2, .2], [2, 0, .2, 2], [-2, 0, .2, 2]].map(([x, z, hx, hz]) => ({ ...wall, x, z, hx, hz })); assert.ok(findWay(from, { x: 0, y: 0, z: 0 }, { ...flat, solids: shut }).left > 1, 'no way in');
});

test('running up to a wild animal ends its scene, and a friend does not mind', () => {
  for (const friend of [false, true]) { const w = world(), a = w.add('moonhart', 0, 0, { friend }); const q = w.stage.start(a, [1], true); assert.ok(q); w.run(1); Object.assign(w.body, { x: a.x + 3, z: a.z, vx: 5 }); w.run(.2); assert.equal(a.play === q, friend); }
  const w = world(), a = w.add('moonhart'); w.stage.start(a, [1], true); a.call = { x: 1, z: 1 }; w.run(.1); assert.equal(a.play, null, 'called away');
});

test('there is a place for the scenes on open ground or in open water', () => {
  const own = act => act.set || act.by || act.ride || act.keep || ['trunk', 'pool', 'home'].includes(act.at);
  for (const { id, act, line, name } of list) if (!own(act)) { const w = world({ deep: act.at === 'water' ? (act.depth[0] + Math.min(act.depth[1], 3)) / 2 : 0 }), a = w.add(id); w.mates(id, act); if (act.at === 'water' && !w.stage.start(a, [line], true)) { a.g.position.y = a.y = -w.deep; } assert.ok(a.play || w.stage.start(a, [line], true), name); }
});

test('a scene that needs something lasting happens where that always stands', () => {
  const houses = whole => [[-9, 0], [9, 2], [0, -11]].map(([x, z]) => ({ whole, type: 'box', kind: 'house', x, z, yaw: .3, hx: 1.6, hz: 1.5, y0: -1, y1: 5 }));
  for (const { id, act, line, name } of list) if (act.set) for (const whole of act.set.roof ? [0, .8] : [0]) {
    const w = world({ solids: act.set.wall || act.set.side || act.set.roof ? houses(whole) : [] }), a = w.add(id, 1, 1); w.mates(id, act); w.stage.dress(.1); const { sets } = w.stage, where = () => sets.map(s => [s.line, s.x, s.z].join()).join(' '), was = where(); assert.ok(sets.some(s => s.act === act), `${name}: nowhere to put it`);
    const s = sets.filter(s => s.act === act).sort((p, q) => Math.hypot(p.x, p.z) - Math.hypot(q.x, q.z))[0]; Object.assign(w.body, { x: s.x + 5, z: s.z + 5 }); assert.ok(w.stage.start(a, [line], true), `${name}: it sets out`);
    let played = false; w.run(60, { calm: true }, () => { w.stage.dress(1 / 30); played ||= a.play?.line === line && a.play.phase === 'play'; if (!a.play && !played && !a.away) w.stage.start(a, [line], true); }); assert.ok(played, name); assert.equal(where(), was);
  }
});

test('observations from before stay as they were', () => {
  const kit = { bag: {} }, saved = { studies: { heron: [true, false, true], dewback: [true, true, true] } }, bay = makeBay({ here: 'meadow', kit, now: () => 0, helpers: ['dewback'], saved });
  assert.ok(bay.seen('heron', 0) && !bay.seen('heron', 1) && bay.seen('heron', 2)); assert.ok(bay.studied('dewback')); assert.deepEqual(JSON.parse(JSON.stringify(bay.save())).studies, saved.studies);
});
