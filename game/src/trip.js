// Coming and going once ERIS knows a planet. 'back': the pod lands, ERIS walks out and the base unfolds from it.
// 'leave': the base folds into the pod, ERIS takes a last look, gets in, and the pod climbs away. The first landing is in arrive.js.
import * as T from 'three';
import ERIS from './eris.js';
import { clamp, lerp, smooth } from './level.js';
import { heightAt, land } from './land.js';
import { makeFlight } from './flight.js';
import { makeCues, sound } from './sound.js';
import { stow, stowDome } from './pack.js';
import { PLACES } from './station/places.js';
import { RAMP } from './waterworks.js';

const { mat, add, group, box, span } = ERIS, PI = Math.PI, IDS = Object.keys(PLACES), STOW = 2.1;       // STOW: seconds for one part to fold and hop
const BACK = { DOWN: 1.3, TOUCH: 3.1, LID: 3.3, PEEK: 3.5, WALK: 4, OUT: 6.4, FREE: 3.6, LIFT: 5.9, END: 8.2 };       // FREE: the first crate comes out. LIFT: the pod itself opens up
const LEAVE = { CALL: .2, FOLD: .7, WALK: 2.3, FOOT: 3.8, TURN: 5.4, UP: 5.8, IN: 7.1, SHUT: 7.5, FIRE: 8, LIFT: 8.5, END: 11.2 };
const steps = (from, to, ground) => [...Array(Math.round((to - from) / .31))].map((_, i) => [from + .2 + i * .31, 'step', { ground: ground(i), hard: .7 }]);

// packed: does the base travel along? well: has the planet recovered? foot: where ERIS starts or ends its walk
export function makeTrip({ how, packed, well, pod, works, post, garden, dust, body, me, cam, tall, pace }) {
  const flight = makeFlight(pod), scene = pod.parent, { x: x0, y: y0, z: z0 } = land.base, dome = { x: land.dome.x, y: y0, z: land.dome.z }, here = { x: x0, y: y0, z: z0 }, back = how === 'back', S = back ? BACK : LEAVE;
  const eye = new T.Vector3(), look = new T.Vector3(), q = new T.Quaternion(), M = new T.Matrix4(), Y = new T.Vector3(0, 1, 0), end = back && !packed ? S.OUT + 1.3 : S.END, LONG = Math.hypot(body.x - x0, body.z - z0 - RAMP.foot), away = Math.atan2(body.x - x0, body.z - z0 - RAMP.foot), face = Math.atan2(body.x - x0, body.z - z0);
  let t = back || packed ? 0 : S.WALK - .7, hit = false, puff = 0, blown = 0; const landed = IDS.map(() => false);
  const crates = packed ? IDS.map(id => { const g = group(scene, [0, 0, 0], 'crate'); add(g, box(.66, .5, .66, .05), mat('#e2e7f0', { rough: .3, metal: .1, rim: .2 }), [0, .25, 0]); add(g, box(.7, .1, .7, .02), mat('#a3abb8', { rough: .35, metal: .25 }), [0, .25, 0]); for (const s of [-1, 1]) add(g, box(.3, .04, .02, .005), mat('#ffcf6a', { glow: 1.3 }), [0, .4, s * .335]); g.visible = false; return { id, g, from: { x: x0 + PLACES[id].x, y: y0, z: z0 + PLACES[id].z } }; }) : [];
  const cue = makeCues((back ? [[S.DOWN - .5, 'ignite', { gain: .7 }], [S.TOUCH, 'touchdown'], [S.LID, 'lid'], [S.PEEK + .2, 'chirp', 'happy'], ...steps(S.WALK, S.OUT, i => i < 4 ? 'stone' : 'dry'), ...(packed ? [...IDS.map((_, i) => [S.FREE + i * .2, 'pop', { pitch: .8 + i * .1 }]), [S.LIFT - .9, 'unfold'], [S.OUT + .6, 'chirp', 'happy']] : [[S.OUT + .2, 'lid']])]
    : [...(packed ? [[S.CALL, 'chirp', 'neutral'], [S.CALL + .1, 'servo'], [S.FOLD - .1, 'unfold', { gain: .7 }], ...IDS.map((_, i) => [S.FOLD + STOW + i * .18 - .05, 'pop', { pitch: 1.1 - i * .1 }])] : [[S.WALK - .5, 'lid']]), ...steps(S.WALK, S.FOOT, () => 'dry'), [S.FOOT + .5, 'chirp', well ? 'love' : 'speechless'], ...steps(S.UP, S.IN, () => 'stone'), [S.SHUT, 'lid'], [S.FIRE, 'ignite']]).sort((a, b) => a[0] - b[0]));

  // Where everything that travels is by now. Part 3 is the ecodome.
  function base() {
    const at = i => back ? 1 - clamp((t - S.FREE - i * .2) / STOW) : clamp((t - S.FOLD - i * .18) / STOW);
    if (packed) {
      crates.forEach((c, i) => { const s = stow(at(i), c.from, here); a.open[c.id] = s.open; c.g.visible = s.crate > .01; c.g.scale.setScalar(Math.max(.01, s.crate)); c.g.position.set(s.x, s.y, s.z); c.g.rotation.y = lerp(PLACES[c.id].face, 0, clamp((at(i) - .5) * 2)); const down = at(i) < .5 === back; if (down && !landed[i]) { landed[i] = true; dust.puff(c.from.x, y0, c.from.z, 7, 1.6); } });
      a.dome = stowDome(at(3), dome, here); pod.userData.dome = { x: a.dome.x - x0, y: a.dome.y - y0, z: a.dome.z - z0, s: a.dome.s }; garden.carry(a.dome); works.fold(back ? smooth(S.LIFT, S.LIFT + 1.8, t) : 1 - smooth(S.FOLD - .1, S.FOLD + 1.2, t));
    } else works.fold(0);
  }
  function settle() { for (const c of crates) c.g.removeFromParent(); pod.userData.dome = null; pod.userData.ramp = 0; works.lid = 0; flight.set(0, 0); pod.position.set(x0, y0, z0); pod.rotation.set(0, 0, 0); pod.scale.y = 1; if (packed) { works.fold(1); post.settle(); garden.carry(null); } }

  const a = {
    over: false, leaving: !back, act: 'rest', face: '', crouch: 0, go: 0, dist: 0, hidden: back, x: body.x, y: body.y, z: body.z, yaw: face + PI, open: {}, dome: null, packed,
    skip() { t = end; }, time: () => t,
    step(dt, clock) {
      t += dt; if (t < end) cue(t); base(); if (back) land_(dt, clock); else leave(dt, clock);
      if (t >= end) { a.over = true; if (back) { settle(); a.x = body.x; a.y = body.y; a.z = body.z; a.yaw = me.yaw; } }
      return !a.over;
    },
    film(clock) {
      if (a.over && back) return; const s = tall ? 1.1 : 1, p = pod.position; let k = 0, shake = .005;
      if (back) {
        k = smooth(S.OUT + .3, end, t);
        if (t < S.LID) { eye.set(x0 - 5.6 * s, heightAt(x0 - 5.6 * s, z0 + 8.2 * s) + .8, z0 + 8.2 * s); look.set(lerp(x0, p.x, .7), Math.max(y0 + 1.5, p.y + .9), lerp(z0, p.z, .7)); shake = t < S.TOUCH ? .02 + .02 * clamp((t - S.DOWN) / (S.TOUCH - S.DOWN)) : .12 * Math.exp(-(t - S.TOUCH) * 6); }
        else { const j = smooth(S.LID, S.OUT, t); eye.set(x0 - lerp(2.6, 1.4, j) * s, y0 + lerp(2.4, 3.6, j), z0 + lerp(8.6, 12.4, j) * s); look.set(x0 - .5 * j, y0 + lerp(1.6, 1, j), z0 - j); }
      } else if (t < S.FOOT - .5) { const j = smooth(0, S.FOOT, t); eye.set(x0 - lerp(1.2, 2.4, j) * s, y0 + lerp(4, 2.7, j), z0 + lerp(13.2, 10.2, j) * s); look.set(x0 - (tall ? .8 : 0), y0 + 1, z0); }
      else if (t < S.SHUT + .35) { const j = smooth(S.TURN, S.IN, t); eye.set(x0 - lerp(1.5, 2.3, j) * s, y0 + lerp(1.35, 1.7, j), z0 + lerp(6, 7, j) * s); look.set(x0, y0 + lerp(.95, 1.5, j), z0 + lerp(RAMP.foot, .4, j)); }
      else { eye.set(x0 - 5.6 * s, heightAt(x0 - 5.6 * s, z0 + 8.2 * s) + .8, z0 + 8.2 * s); look.set(p.x, p.y + 1.5, p.z); shake = .035 * smooth(S.FIRE, S.LIFT, t) * (1 - smooth(S.LIFT, S.END, t)); }
      eye.x += Math.sin(clock * 57) * shake; eye.y = Math.max(eye.y, heightAt(eye.x, eye.z) + .4) + Math.sin(clock * 71) * shake;
      q.setFromRotationMatrix(M.lookAt(eye, look, Y)); cam.position.lerpVectors(eye, cam.position, k); cam.quaternion.slerpQuaternions(q, cam.quaternion.clone(), k); cam.updateMatrixWorld();
    },
    // How white the screen is at the end of the climb
    white: () => back ? 0 : smooth(S.END - .8, S.END - .05, t),
  };
  const dusty = (dt, k) => { if (k > .05 && (puff += dt) > .05) { puff = 0; const r = Math.random() * 6.283; dust.puff(x0 + Math.cos(r) * 1.6, heightAt(x0, z0), z0 + Math.sin(r) * 1.6, 2, 3.2 * k); } };
  // Along the ramp by d metres from the middle of the pod, then on to where the player takes over
  function walk(d) { const on = Math.max(0, d - RAMP.foot) / LONG; a.x = lerp(x0, body.x, on); a.z = on > 0 ? lerp(z0 + RAMP.foot, body.z, on) : z0 + d; a.y = Math.max(y0 + RAMP.floor * clamp((RAMP.foot - d) / (RAMP.foot - RAMP.top)), heightAt(a.x, a.z)); a.dist = d * pace; }

  function land_(dt, clock) {
    const fall = clamp(t / S.DOWN), sink = clamp((t - S.DOWN) / (S.TOUCH - S.DOWN)), far = (1 - fall) ** 1.6, h = t < S.DOWN ? 13 + far * 34 : 13 * (1 - sink) ** 2;
    pod.position.set(x0 + far * 26, y0 + h, z0 - far * 48); pod.rotation.set(t < S.DOWN ? -far * .5 : Math.sin(t * 3.1) * .035 * (1 - sink), 0, -far * .3);
    flight.set((t < S.DOWN ? smooth(S.DOWN - .6, S.DOWN, t) : t < S.TOUCH ? .8 + .2 * Math.sin(clock * 31) : 1 - smooth(S.TOUCH, S.TOUCH + .25, t)) * .95, (1 - smooth(.3, .9, fall)) * .95);
    if (sink > .55 && t < S.TOUCH) dusty(dt, sink); if (t >= S.TOUCH && !hit) { hit = true; dust.puff(x0, y0, z0, 26, 4.6); }
    const u = Math.max(0, t - S.TOUCH); pod.scale.y = 1 - Math.exp(-u * 7) * Math.sin(u * 20) * .1;
    works.lid = span(t, S.LID, S.LID + .3) * (1 - span(t, packed ? S.LIFT - .4 : S.OUT + .2, packed ? S.LIFT : S.OUT + .7)); pod.userData.ramp = span(t, S.LID, S.WALK - .1) - (packed ? 0 : span(t, S.OUT + .1, S.OUT + .8));
    const d = (RAMP.foot + LONG) * clamp((t - S.WALK) / (S.OUT - S.WALK)), up = span(t, S.PEEK, S.PEEK + .35); walk(d); a.y -= .2 * (1 - up) * (d <= 0); a.hidden = t < S.LID;
    a.go = smooth(S.WALK, S.WALK + .2, t) * (1 - smooth(S.OUT - .2, S.OUT + .05, t)); const turned = smooth(S.OUT, S.OUT + .5, t);
    a.yaw = away * smooth(RAMP.foot - .4, RAMP.foot + .5, d); if (packed) { const to = face + PI - a.yaw, w = Math.atan2(Math.sin(to), Math.cos(to)), rest = Math.atan2(Math.sin(me.yaw - a.yaw), Math.cos(me.yaw - a.yaw)), r = smooth(end - .7, end, t); a.yaw += lerp(w, rest, r) * turned; }       // turns to watch the base go up
    else a.yaw += Math.atan2(Math.sin(me.yaw - a.yaw), Math.cos(me.yaw - a.yaw)) * turned;
    a.act = a.go > .1 ? 'go' : t < S.PEEK ? 'sit' : 'rest'; a.face = 'happy';
  }
  function leave(dt, clock) {
    const foot = S.FOOT, up = clamp((t - S.UP) / (S.IN - S.UP)), d = t < foot ? RAMP.foot + LONG * (1 - clamp((t - S.WALK) / (foot - S.WALK))) : RAMP.foot * (1 - up); walk(d); a.dist = -d * pace;
    const g = (from, to) => smooth(from, from + .2, t) * (1 - smooth(to - .2, to + .05, t)); a.go = Math.max(g(S.WALK, foot), g(S.UP, S.IN));
    // To the ramp, round to face the world once more, back to the pod, and round again inside
    const start = face + PI, toRamp = away + PI, out = -.3, mix = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k; a.yaw = mix(start, toRamp, smooth(S.WALK - .3, S.WALK + .1, t)); a.yaw = mix(a.yaw, out, smooth(foot, foot + .55, t)); a.yaw = mix(a.yaw, PI, smooth(S.TURN, S.UP + .1, t)); a.yaw = mix(a.yaw, 0, smooth(S.IN, S.IN + .4, t)) + (t > foot + .6 && t < S.TURN ? Math.sin((t - foot - .6) * 3.4) * .22 : 0);
    a.y -= smooth(S.SHUT - .15, S.SHUT + .2, t) * .2; a.hidden = t > S.SHUT + .55; a.act = a.go > .1 ? 'go' : packed && t < S.FOLD + .4 && t > S.CALL ? 'point' : t > S.SHUT - .25 ? 'sit' : 'rest'; a.face = t > foot + .3 && t < S.UP + .4 ? well ? 'love' : 'speechless' : t < S.WALK ? 'happy' : 'neutral';
    works.lid = span(t, packed ? S.FOLD + .9 : S.WALK - .5, packed ? S.FOLD + 1.2 : S.WALK) - span(t, S.SHUT, S.SHUT + .5); pod.userData.ramp = span(t, packed ? S.FOLD - .4 : S.WALK - .6, packed ? S.FOLD + .4 : S.WALK + .3) - span(t, S.SHUT - .1, S.SHUT + .5);
    const rise = Math.max(0, t - S.LIFT), f = smooth(S.FIRE, S.LIFT, t); pod.position.set(x0 + rise ** 3 * .5, y0 + rise ** 2 * 2.6 + rise ** 3 * .7, z0 - rise ** 3 * 1.1); pod.rotation.set(-smooth(.8, 2.6, rise) * .35, 0, -smooth(.8, 2.6, rise) * .2); flight.set(f * .95, smooth(1.6, 2.7, rise) * .3, true);
    if (t > S.FIRE && rise < 1.3) dusty(dt, f); if (rise > 0 && !blown) { blown = 1; dust.puff(x0, y0, z0, 24, 4.4); }
  }
  if (!back && packed) sound.loop('scan', 0); base(); return a;
}
