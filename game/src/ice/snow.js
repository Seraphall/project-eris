// The snow shelf that hangs over the lake shore, and the drift under it that buries the eastern hearth. A deep note from the sound emitter
// brings the shelf down: it sweeps the hearth clear and piles up behind it, as a wall against the wind. How it looks; the rest is in level.js and heat.js.
import * as T from 'three';
import ERIS from '../eris.js';
import { clamp, lerp, random, smooth } from '../level.js';
import { bake } from '../living.js';
import { DRIFT, PILE, SHELF, VALLEYS, drift, heightAt, pile } from './level.js';

const { mat, add, group, loft } = ERIS, PI = Math.PI, HEARTH = VALLEYS.east;
export const FALL = 3.4;                                       // seconds from the note until the snow lies still
export function buildSnow(scene, swept) {
  const snow = mat('#f2f7ff', { rough: .95, rim: .3 }), blue = mat('#bcd8ef', { rough: .6, rim: .4 }), rnd = random(47); let t = swept ? FALL : -1;
  // The drift. The tips of the hearth's fins stick out of it.
  const mound = group(scene, [DRIFT.x, DRIFT.y, DRIFT.z], 'drift'); add(mound, loft([[-.5, DRIFT.r * 2.3, DRIFT.r * 2.3, 1.2], [.5, DRIFT.r * 2.1, DRIFT.r * 2, 1.1, .05], [1.15, DRIFT.r * 1.5, DRIFT.r * 1.4, .8, -.05], [DRIFT.tall, DRIFT.r * .7, DRIFT.r * .6, .3]]), snow, [0, 0, 0], [-PI / 2, 0, 0]);
  for (const [a, r, s] of [[.4, 1.9, .5], [2.2, 2, .62], [3.9, 1.95, .45], [5.2, 2.05, .55]]) add(mound, new T.DodecahedronGeometry(s, 0), snow, [Math.sin(a) * r, .1, Math.cos(a) * r], [a, r, 0]);
  // The shelf: a lip of snow that leans out over the slope, with a crack behind it
  const lip = group(scene, [SHELF.x, SHELF.y, SHELF.z], 'snowshelf'); add(lip, loft([[-6.4, 2, .7, .25, -.5], [-4, 4.4, 1.5, .5, -.1], [-1, 5, 2, .6], [2, 5.3, 1.9, .6, .1], [4.4, 4.2, 1.5, .5, -.1], [6.2, 1.8, .7, .25, -.5]]), snow); add(lip, loft([[-4.6, 2.4, .5, .2], [0, 4.2, .9, .3, -.15], [4.8, 2.4, .5, .2]]), blue, [.1, -.95, 0]); for (let i = 0; i < 9; i++) add(lip, new T.ConeGeometry(.13, .7 + (i * 7 % 4) * .3, 5), blue, [-1.9 + Math.abs(i - 4) * .28, -1.2, (i - 4) * 1.05], [PI, 0, 0]); bake(lip);
  const heap = group(scene, [PILE.x, PILE.y, PILE.z], 'snowpile'); heap.rotation.y = PILE.yaw; add(heap, loft([[-.6, PILE.hx * 2.3, PILE.hz * 3, .8], [.7, PILE.hx * 2.15, PILE.hz * 2.3, .7, .04], [1.9, PILE.hx * 1.9, PILE.hz * 1.6, .5, -.05], [PILE.tall, PILE.hx * 1.5, PILE.hz * .8, .25]]), snow, [0, 0, 0], [-PI / 2, 0, 0]); for (let i = 0; i < 9; i++) add(heap, new T.DodecahedronGeometry(.3 + rnd() * .4, 0), snow, [(rnd() - .5) * PILE.hx * 2.2, .1, (i % 2 ? 1 : -1) * PILE.hz * (1.1 + rnd() * .5)], [i, i * 2, 0]); bake(heap);
  // Tumbling lumps, and the powder over them
  const N = 90, lumps = new T.InstancedMesh(new T.DodecahedronGeometry(1, 0), snow, N), o = new T.Object3D(), bits = [...Array(N)].map((_, i) => ({ s: (rnd() - .5) * 8.5, late: rnd() * 1.1, size: .22 + rnd() ** 2 * .75, end: (rnd() - .5) * PILE.hx * 2, side: (rnd() - .5) * 1.4, turn: rnd() * 6, puff: i % 2 })); lumps.frustumCulled = false; lumps.castShadow = true; scene.add(lumps);
  const pg = new T.BufferGeometry(), at = new Float32Array(N * 3), fade = new Float32Array(N); pg.setAttribute('position', new T.BufferAttribute(at, 3)); pg.setAttribute('k', new T.BufferAttribute(fade, 1)); const powder = new T.Points(pg, ERIS.shader('attribute float k;varying float a;void main(){a=k;vec4 m=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(260.,1500.*(1.2-k*.5)/-m.z);}', 'varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(.95,.98,1.,max(0.,1.-r)*a*.4);\n#include <colorspace_fragment>\n}', {}, { transparent: true, depthWrite: false })); powder.frustumCulled = false; scene.add(powder);
  const u = { get falling() { return t >= 0 && t < FALL; }, start() { if (t < 0) t = 0; }, settle(on) { t = on ? FALL : -1; u.update(0); },
    // How hard the snow pushes at a spot right now
    push: (x, z) => u.falling && t > .9 && t < 2.6 && x > PILE.x - 6 && x < SHELF.x && z > SHELF.z - 5 && z < PILE.z + 2 ? 1 : 0,
    update(dt) {
      if (u.falling) t += dt; const T0 = Math.max(0, t), gone = t >= 0; drift.off = T0 > 1.5; pile.off = T0 < 2.3; mound.visible = T0 < 1.7; mound.scale.setScalar(1 - smooth(1.1, 1.7, T0) * .8); lip.visible = T0 < .8; lip.position.set(SHELF.x - smooth(0, .8, T0) * 2.4, SHELF.y - smooth(0, .8, T0) ** 2 * 1.9, SHELF.z); lip.rotation.z = smooth(.1, .8, T0) * .5;
      heap.visible = gone && T0 > 1.6; heap.scale.y = Math.max(.01, smooth(1.6, 2.9, T0)); lumps.visible = powder.visible = u.falling; if (!u.falling) return;
      // Down the slope, over the hearth, and round to where the pile ends up
      bits.forEach((b, i) => {
        const k = clamp((T0 - .3 - b.late) / 1.9), e = k * k * (1.6 - .6 * k), way = Math.min(1, e / .72), on = smooth(.6, 1, e), x = lerp(lerp(SHELF.x - 1, HEARTH.x, way), PILE.x + Math.cos(PILE.yaw) * b.end, on), z = lerp(lerp(SHELF.z + b.s, HEARTH.z + b.s * .5, way), PILE.z - Math.sin(PILE.yaw) * b.end + b.side, on), y = heightAt(x, z);
        o.position.set(x, y + b.size * .5 + Math.abs(Math.sin(k * 11 + b.turn)) * .8 * (1 - on), z); o.rotation.set(b.turn + k * 9, b.turn * 2, k * 7); o.scale.setScalar(k > 0 && k < 1 ? b.size : .0001); o.updateMatrix(); lumps.setMatrixAt(i, o.matrix); at.set([x, y + 1 + b.size + k * 1.4, z], i * 3); fade[i] = k > 0 ? Math.sin(Math.min(1, k * 1.02) * PI) : 0;
      }); lumps.instanceMatrix.needsUpdate = true; pg.attributes.position.needsUpdate = pg.attributes.k.needsUpdate = true;
    } };
  u.settle(swept); return u;
}
