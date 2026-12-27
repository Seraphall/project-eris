// Filling up the battery: ERIS walks into the pod, sits down in its seat until it is full, and walks out again. Used like the scenes in trip.js.
import * as T from 'three';
import ERIS from './eris.js';
import { clamp, lerp, smooth } from './level.js';
import { heightAt, land } from './land.js';
import { makeCues } from './sound.js';
import { RAMP } from './waterworks.js';

const { span } = ERIS, PI = Math.PI, WALK = .5, FOOT = 1.5, IN = 2.6, FILL = 3, FULL = 4.5, UP = 4.8, OFF = 5.8, OUT = 6.7, END = 7.1;
// body stands where ERIS comes out again, in front of the pod. onFill(k): how full it is, 0 to 1
export function makeCharge({ pod, body, me, cam, tall, pace, onFill }) {
  const { x: x0, y: y0, z: z0 } = land.base, LONG = Math.hypot(body.x - x0, body.z - z0 - RAMP.foot), away = Math.atan2(body.x - x0, body.z - z0 - RAMP.foot), eye = new T.Vector3(), look = new T.Vector3(), q = new T.Quaternion(), M = new T.Matrix4(), Y = new T.Vector3(0, 1, 0), mix = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k; let t = 0;
  const steps = (from, to) => [...Array(Math.floor((to - from) / .29))].map((_, i) => [from + .15 + i * .29, 'step', { ground: 'stone', hard: .6 }]), cue = makeCues([[.05, 'lid', { gain: .6 }], ...steps(WALK, IN), [FILL - .1, 'recharge'], [FULL, 'chirp', 'happy'], ...steps(UP, OUT), [OUT, 'lid', { gain: .6 }]].sort((a, b) => a[0] - b[0]));
  const a = {
    charging: true, over: false, act: 'rest', face: '', crouch: 0, go: 0, dist: 0, hidden: false, x: body.x, y: body.y, z: body.z, yaw: away + PI, skip() { t = END; }, time: () => t,
    step(dt) {
      t += dt; if (t < END) cue(t); pod.userData.ramp = t >= END ? 0 : span(t, 0, .5) - span(t, OUT - .1, END - .05); onFill(span(t, FILL, FULL));
      const d = t < UP ? t < FOOT ? RAMP.foot + LONG * (1 - clamp((t - WALK) / (FOOT - WALK))) : RAMP.foot * (1 - clamp((t - FOOT) / (IN - FOOT))) : t < OFF ? RAMP.foot * clamp((t - UP) / (OFF - UP)) : RAMP.foot + LONG * clamp((t - OFF) / (OUT - OFF)), on = Math.max(0, d - RAMP.foot) / LONG;
      const g = (from, to) => smooth(from, from + .2, t) * (1 - smooth(to - .2, to + .05, t)); a.go = Math.max(g(WALK, IN), g(UP, OUT)); a.dist = (t < UP ? -d : d) * pace;
      a.x = lerp(x0, body.x, on); a.z = on > 0 ? lerp(z0 + RAMP.foot, body.z, on) : z0 + d; const sat = smooth(IN + .15, IN + .4, t) * (1 - smooth(FULL + .05, UP, t)); a.y = Math.max(y0 + RAMP.floor * clamp((RAMP.foot - d) / (RAMP.foot - RAMP.top)), heightAt(a.x, a.z)) - .2 * sat;
      a.yaw = mix(mix(mix(away + PI, PI, smooth(FOOT - .2, FOOT + .15, t)), 0, smooth(IN - .15, IN + .25, t)), away, smooth(OFF - .15, OFF + .2, t)); a.yaw = mix(a.yaw, me.yaw, smooth(OUT, END, t));
      a.act = a.go > .1 ? 'go' : sat > .5 ? 'sit' : 'rest'; a.face = t < IN ? 'neutral' : t < FULL ? 'speechless' : 'happy'; a.still = sat > .5;
      if (t >= END) { a.over = true; a.x = body.x; a.y = body.y; a.z = body.z; a.yaw = me.yaw; } return !a.over;
    },
    film() {
      if (a.over) return; const k = smooth(OUT - .3, END, t), s = tall ? 1.15 : 1; eye.set(x0 - 1.7 * s, y0 + 1.75, z0 + 6.6 * s); look.set(x0, y0 + 1.45, z0 + .6);
      q.setFromRotationMatrix(M.lookAt(eye, look, Y)); cam.position.lerpVectors(eye, cam.position, k); cam.quaternion.slerpQuaternions(q, cam.quaternion.clone(), k); cam.updateMatrixWorld();
    },
  };
  return a;
}
