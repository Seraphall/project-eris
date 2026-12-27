// Filling up the battery: the pod lets down its ramp and opens its roof, ERIS walks in, sits down until it is full, and walks out again. Used like the scenes in trip.js.
import * as T from 'three';
import ERIS from './eris.js';
import { clamp, lerp, smooth } from './level.js';
import { heightAt, land } from './land.js';
import { makeCues } from './sound.js';
import { rising } from './moves.js';
import { RAMP } from './waterworks.js';

const { span } = ERIS, PI = Math.PI, NEAR = 1.2, SPEED = 2.5, EASE = .3, STEP = .27;       // NEAR: how far from the ramp ERIS starts. SPEED: metres a second. EASE: seconds to get up to speed, and to stop
const walkSec = long => long / SPEED + EASE;
// How far along a walk of `long` metres ERIS is after t seconds: it picks up speed, keeps it, and slows down again
export function stride(t, long) { const all = walkSec(long), u = clamp(t, 0, all), a = SPEED / EASE / 2; return u < EASE ? a * u * u : u > all - EASE ? long - a * (all - u) ** 2 : SPEED * (u - EASE / 2); }
// When everything happens, for a way of `out` metres from the foot of the ramp to where play goes on
export function chargeTimes(out) {
  const WALK = .4, IN = WALK + walkSec(NEAR + RAMP.foot), SIT = IN + .75, FILL = SIT + .4, FULL = FILL + 1.6, UP = FULL + .3, GO = UP + 1.05, OUT = GO + walkSec(RAMP.foot + out);
  return { WALK, IN, SIT, FILL, FULL, UP, GO, CLEAR: GO + EASE / 2 + (RAMP.foot + .3) / SPEED, OUT, END: OUT + .7 };       // CLEAR: ERIS is off the ramp
}
// How far the roof and the ramp are open, and how far the mast on the roof is let down, 0 to 1. The mast goes down before the roof tips over, and comes up once it is shut.
export const opening = (t, S) => ({ mast: span(t, 0, .4) - span(t, S.CLEAR + .6, S.CLEAR + 1.1), lid: span(t, .35, .95) - span(t, S.CLEAR, S.CLEAR + .6), ramp: span(t, 0, .8) - span(t, S.CLEAR, S.CLEAR + .7) });

// How ERIS gets onto the ship's cradle from x, z away from its middle: straight at it, never backing off first. It hops from where it stands, or walks up from further away and hops without stopping.
// hop: false if it already stands on the cradle. from: where it hops, or walks to. walk: metres until there. way and face: which way it walks and hops.
export function mount(x, z) {
  const r = Math.hypot(x, z), hop = r > .9, side = clamp(Math.atan2(x, z), -1.35, 1.35), R = !hop ? 0 : r < 1.6 ? Math.max(1, r) : 1.3, from = { x: Math.sin(side) * R, z: Math.cos(side) * R }, walk = Math.hypot(x - from.x, z - from.z), face = side + PI;       // side: the cradle's back is in the way further round
  return { hop, from, walk: walk > .05 ? walk : 0, way: walk > .05 ? Math.atan2(from.x - x, from.z - z) : face, face: hop ? face : Math.atan2(-x, -z) };
}

// body stands where ERIS comes out again, in front of the pod. onFill(k): how full it is, 0 to 1
export function makeCharge({ pod, works, body, me, cam, tall, pace, onFill }) {
  const { x: x0, y: y0, z: z0 } = land.base, LONG = Math.hypot(body.x - x0, body.z - z0 - RAMP.foot), away = Math.atan2(body.x - x0, body.z - z0 - RAMP.foot), S = chargeTimes(LONG), eye = new T.Vector3(), look = new T.Vector3(), q = new T.Quaternion(), M = new T.Matrix4(), Y = new T.Vector3(0, 1, 0), mix = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k; let t = 0;
  const steps = (from, to) => [...Array(Math.floor((to - from - .2) / STEP))].map((_, i) => [from + .2 + i * STEP, 'step', { ground: 'stone', hard: .6 }]);
  const cue = makeCues([[.05, 'lid', { gain: .6 }], ...steps(S.WALK, S.IN), [S.SIT, 'servo'], [S.FILL - .1, 'recharge'], [S.FULL, 'chirp', 'happy'], [S.UP, 'servo'], ...steps(S.GO, S.OUT), [S.CLEAR, 'lid', { gain: .6 }]].sort((a, b) => a[0] - b[0]));
  const a = {
    charging: true, over: false, act: 'rest', face: '', crouch: 0, go: 0, dist: 0, hidden: false, x: body.x, y: body.y, z: body.z, yaw: away + PI, skip() { t = S.END; }, time: () => t,
    step(dt) {
      t += dt; if (t < S.END) cue(t); const o = t < S.END ? opening(t, S) : { mast: 0, lid: 0, ramp: 0 }; pod.userData.mast = o.mast; pod.userData.ramp = o.ramp; works.lid = o.lid; onFill(span(t, S.FILL, S.FULL));
      // d: metres from the middle of the pod, along the ramp and then on over the ground
      const inside = t < S.GO, d = inside ? NEAR + RAMP.foot - stride(t - S.WALK, NEAR + RAMP.foot) : stride(t - S.GO, RAMP.foot + LONG), on = Math.max(0, d - RAMP.foot) / LONG;
      a.x = lerp(x0, body.x, on); a.z = on > 0 ? lerp(z0 + RAMP.foot, body.z, on) : z0 + d; a.y = Math.max(y0 + RAMP.floor * clamp((RAMP.foot - d) / (RAMP.foot - RAMP.top)), heightAt(a.x, a.z)); a.dist = (inside ? -d : d) * pace;
      const g = (from, to) => smooth(from, from + EASE, t) * (1 - smooth(to - EASE, to, t)); a.go = Math.max(g(S.WALK, S.IN), g(S.GO, S.OUT));
      const bend = smooth(RAMP.foot - .45, RAMP.foot + .45, d); a.yaw = inside ? mix(mix(PI, away + PI, bend), 0, smooth(S.IN - .1, S.SIT, t)) : mix(mix(0, away, bend), me.yaw, smooth(S.OUT - .25, S.OUT + .45, t));
      const sat = t > S.SIT && t < S.UP; a.act = a.go > .1 ? 'go' : sat ? 'sit' : 'rest'; a.pose = t > S.UP && t < S.GO ? rising(t - S.UP) : undefined; a.still = sat; a.face = t < S.SIT ? 'neutral' : t < S.FULL ? 'speechless' : 'happy';
      if (t >= S.END) { a.over = true; a.x = body.x; a.y = body.y; a.z = body.z; a.yaw = me.yaw; } return !a.over;
    },
    // Follows ERIS in, stays close while it fills up, and draws back to the player's camera as ERIS comes out
    film() {
      if (a.over) return; const k = smooth(S.GO + .2, S.END, t), s = tall ? 1.15 : 1, j = smooth(0, S.FILL, t); eye.set(x0 - lerp(2.3, 1.5, j) * s, y0 + lerp(2, 1.9, j), z0 + lerp(8.2, 5.2, j) * s); eye.y = Math.max(eye.y, heightAt(eye.x, eye.z) + .4); look.set(x0 - .4 * (1 - j), y0 + lerp(1.3, 1.6, j), z0 + .6);
      q.setFromRotationMatrix(M.lookAt(eye, look, Y)); cam.position.lerpVectors(eye, cam.position, k); cam.quaternion.slerpQuaternions(q, cam.quaternion.clone(), k); cam.updateMatrixWorld();
    },
  };
  return a;
}
