// The landing: the pod comes down through the sky and settles at the base, then ERIS jumps out. Runs before the player has control.
import * as T from 'three';
import ERIS from './eris.js';
import { clamp, lerp, smooth } from './level.js';
import { heightAt, land } from './land.js';
import { makeFlight } from './flight.js';
import { makeCues } from './sound.js';

const { span } = ERIS, DOWN = 3.1, TOUCH = 6.1, LID = 6.7, PEEK = 7.2, LEAP = 8.35, OUT = 9.25, END = 11.2, SWOOP = 3.4;

// how: 'land' for the first arrival, 'back' when ERIS is already on the ground
export function makeArrival({ how, pod, works, dust, body, me, cam, tall }) {
  const flight = makeFlight(pod), eye = new T.Vector3(), look = new T.Vector3(), q = new T.Quaternion(), M = new T.Matrix4(), UP = new T.Vector3(0, 1, 0);
  const { x: x0, y: y0, z: z0 } = land.base, end = how === 'land' ? END : SWOOP, face = Math.atan2(body.x - x0, body.z - z0); let t = 0, hit = false, out = false, puff = 0;
  if (how !== 'land') flight.set(0, 0);       // the roar of re-entry carries on through the white
  const cue = makeCues(how === 'land' ? [[DOWN - .6, 'ignite', { gain: .7 }], [TOUCH, 'touchdown'], [LID, 'lid'], [PEEK + .2, 'chirp', 'surprised'], [LEAP, 'jump'], [OUT, 'land', { ground: 'dry', hard: 1 }], [OUT + .8, 'chirp', 'happy']] : [[SWOOP * .5, 'chirp', 'neutral'], [SWOOP * .72, 'chirp', 'happy']]);
  const a = {
    over: false, act: 'rest', face: '', crouch: 0, hidden: how === 'land',
    skip() { t = end; },
    // Moves the pod and ERIS. Returns false once the player takes over.
    step(dt, clock) {
      t += dt; if (t < end) cue(t);
      if (how === 'land') {
        const fall = clamp(t / DOWN), sink = clamp((t - DOWN) / (TOUCH - DOWN)), far = (1 - fall) ** 1.6, h = t < DOWN ? 15 + far * 58 : 15 * (1 - sink) ** 2;
        pod.position.set(x0 + far * 62, y0 + h, z0 - far * 105); pod.rotation.set(-far * .6, 0, -far * .35); if (t >= DOWN) pod.rotation.x = Math.sin(t * 3.1) * .035 * (1 - sink);
        const f = t < DOWN ? smooth(DOWN - .7, DOWN, t) : t < TOUCH ? .8 + .2 * Math.sin(clock * 31) : 1 - smooth(TOUCH, TOUCH + .25, t); flight.set(f * .95, (1 - smooth(.45, .95, fall)) * .95);
        if (sink > .55 && t < TOUCH && (puff += dt) > .05) { puff = 0; const r = Math.random() * 6.283; dust.puff(x0 + Math.cos(r) * 1.6, heightAt(x0, z0), z0 + Math.sin(r) * 1.6, 2, 3.2 * sink); }
        if (t >= TOUCH && !hit) { hit = true; dust.puff(x0, y0, z0, 26, 4.6); }
        const u = Math.max(0, t - TOUCH); pod.scale.y = t > TOUCH ? 1 - Math.exp(-u * 7) * Math.sin(u * 20) * .1 : 1;
        works.lid = span(t, LID, LID + .4) * (1 - span(t, OUT + .5, OUT + 1.1));
        const up = span(t, PEEK, PEEK + .35), j = clamp((t - LEAP) / (OUT - LEAP)), hx = body.x, hz = body.z, hy = heightAt(hx, hz); a.hidden = t < PEEK;
        // clear of the rim before moving out over it
        const go = clamp((j - .08) / .92), top = y0 + 3.05; a.x = lerp(x0, hx, go); a.z = lerp(z0, hz, go); a.y = j > .4 ? lerp(top, hy, ((j - .4) / .6) ** 2) : j > 0 ? lerp(y0 + 1.35, top, 1 - (1 - j / .4) ** 2) : y0 + .45 + up * .9; a.yaw = face + (t < LEAP ? Math.sin((t - PEEK) * 4.2) * .55 * up : 0);
        a.act = j > 0 && j < 1 ? j < .5 ? 'jump' : 'fall' : t > OUT + .75 && t < END - .5 ? 'proud' : 'rest'; a.face = t < LEAP - .35 ? 'surprised' : t < END - .6 ? 'happy' : '';
        a.crouch = t < LEAP ? span(t, LEAP - .25, LEAP) * .14 : Math.max(0, .17 * (1 - (t - OUT) * 3)) * (j >= 1);
        if (j >= 1 && !out) { out = true; dust.puff(hx, hy, hz, 12, 2.6); }
      } else { a.act = t < SWOOP * .55 ? 'sit' : 'rest'; a.face = t < SWOOP * .5 ? 'speechless' : 'happy'; a.x = body.x; a.y = body.y; a.z = body.z; a.yaw = me.yaw; }
      if (t >= end) { a.over = true; flight.set(0, 0); pod.position.set(x0, y0, z0); pod.rotation.set(0, 0, 0); pod.scale.y = 1; works.lid = 0; }
      return !a.over;
    },
    // Called after the game camera has placed itself, and leaves the view on it at the end
    film(clock) {
      if (a.over) return; let k = 0; const p = pod.position;
      if (how === 'land') {
        k = smooth(OUT + .35, END, t);
        if (t < DOWN) { eye.set(x0 - 3.2, y0 + 1.5, z0 + 15.5); look.set(p.x, lerp(y0 + 3, p.y, .62), p.z); }
        else if (t < LID - .15) { const s = tall ? 1.1 : 1; eye.set(x0 - 5.6 * s, heightAt(x0 - 5.6 * s, z0 + 8.2 * s) + .8, z0 + 8.2 * s); look.set(x0, Math.max(y0 + 1.5, p.y + .9), z0); }
        else { const s = tall ? 1.04 : 1, j = clamp((t - LEAP) / (OUT - LEAP)); eye.set(x0 - 5.8 * s, y0 + 2.1, z0 + 9.4 * s); look.set(lerp(x0, body.x, j * .8), y0 + lerp(1.75, 1.1, j), lerp(z0, body.z, j * .8)); }
        const shake = t < TOUCH && t > DOWN ? .012 + .03 * clamp((t - DOWN) / (TOUCH - DOWN)) : t >= TOUCH ? .12 * Math.exp(-(t - TOUCH) * 6) : .01; eye.x += Math.sin(clock * 57) * shake; eye.y += Math.sin(clock * 71) * shake;
      } else { const u = 1 - (1 - clamp(t / SWOOP)) ** 3; eye.set(cam.position.x - body.x, 0, cam.position.z - body.z).normalize().multiplyScalar(24).setY(56).add(cam.position); eye.lerp(cam.position, u); look.set(body.x, body.y + 1.12, body.z); k = u ** 8; }
      q.setFromRotationMatrix(M.lookAt(eye, look, UP)); cam.position.lerpVectors(eye, cam.position, k); cam.quaternion.slerpQuaternions(q, cam.quaternion.clone(), k); cam.updateMatrixWorld();
    },
    time: () => t,
  };
  return a;
}
