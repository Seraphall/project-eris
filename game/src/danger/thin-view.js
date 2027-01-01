// Draws the thin ground of thin.js: plates of dry mud with gaps between them, cracks that spread under ERIS, and plates that fall.
import * as T from 'three';
import ERIS from '../eris.js';
import { hash } from '../level.js';
import { merge } from '../living.js';
import { DEPTH, HOLDS } from './thin.js';

const { mat } = ERIS, CELL = .92, THICK = .22, GONE = 1.7, INSIDE = CELL * .975 * Math.cos(Math.PI / 6) - .03;       // INSIDE: how far a crack can reach whichever way it runs, and stay on its plate
export function buildThin(scene, thin) {
  const n = thin.list.length, M = new T.Matrix4(), Q = new T.Quaternion(), TURN = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(), C = new T.Color(), fell = new Map();
  const slab = new T.InstancedMesh(new T.CylinderGeometry(CELL * .975, CELL * .9, THICK, 6).toNonIndexed(), mat('#fffffd', { rough: .95, rim: .08, id: 'mud' }), n), rays = [[0, .34, .5], [1.5, .22, -.6], [2.5, .4, .35], [3.9, .26, -.4], [5, .36, .7]];
  slab.geometry.computeVertexNormals();
  const lines = new T.InstancedMesh(merge(rays.flatMap(([a, l, turn]) => { const x = Math.sin(a), z = Math.cos(a), rod = (from, way, len, wide) => [new T.BoxGeometry(wide, .012, len), [from[0] + Math.sin(way) * len / 2, 0, from[1] + Math.cos(way) * len / 2], [0, way, 0]], end = [x * l, z * l]; return [rod([0, 0], a, l, .04), rod(end, a + turn, .3, .03), rod([end[0] + Math.sin(a + turn) * .3, end[1] + Math.cos(a + turn) * .3], a - turn * .6, .22, .02), rod(end, a - turn * 1.3, .15, .018)]; })), mat('#3a281b', { rough: 1 }), n);
  const at = lines.geometry.attributes.position, far = Math.max(...Array.from({ length: at.count }, (_, i) => Math.hypot(at.getX(i), at.getZ(i)))), FULL = INSIDE / far;
  thin.list.forEach((p, i) => slab.setColorAt(i, C.set('#c9a877').lerp(new T.Color('#a88457'), hash(p.x * 3, p.z * 3)).lerp(new T.Color('#ecd6ab'), p.holds < HOLDS ? .7 : 0))); slab.castShadow = slab.receiveShadow = true; slab.frustumCulled = lines.frustumCulled = false; slab.name = 'mud'; scene.add(slab, lines);
  function draw(t) {
    thin.list.forEach((p, i) => {
      const k = thin.k[i], f = fell.get(i), on = !p.off || f !== undefined, h = hash(p.x, p.z), drop = f === undefined ? 0 : Math.min(DEPTH - .1, 5 * f * f), tilt = f === undefined ? 0 : Math.min(1, f * 1.6), shake = thin.under === i && k > .25 && !p.off ? Math.sin(t * 60) * .012 : 0;
      M.compose(P.set(p.x, p.y1 - THICK / 2 - drop - k * .035 + shake, p.z), Q.setFromEuler(E.set((h - .5) * .03 + tilt * (h - .5) * 1.5, 0, (.5 - h) * .03 + tilt * (.5 - hash(p.z, p.x)) * 1.5)), S.setScalar(on ? f > GONE - .5 ? Math.max(.001, (GONE - f) * 2) : 1 : .001)); slab.setMatrixAt(i, M);
      const wide = on && !p.off && (k > .05 || p.holds < HOLDS) ? .35 + Math.max(k, p.holds < HOLDS ? .3 : 0) * (FULL - .35) : .001;       // a thin one is cracked from the start
      M.compose(P.set(p.x, p.y1 + .004 - k * .035 + shake, p.z), Q.setFromEuler(E.set((h - .5) * .03, 0, (.5 - h) * .03)).multiply(TURN.setFromAxisAngle(UP, h * 6)), S.set(wide, 1, wide)); lines.setMatrixAt(i, M);
    });
    slab.instanceMatrix.needsUpdate = lines.instanceMatrix.needsUpdate = true;
  }
  draw(0); let last = 0;
  return {
    fall(list) { for (const i of list) fell.set(i, -.06 * (fell.size % 4)); },
    update(dt, t) {
      for (const [i, f] of fell) { if (f + dt > GONE || !thin.list[i].off) fell.delete(i); else fell.set(i, f + dt); }
      const sum = thin.k.reduce((a, b) => a + b, 0); if (sum === last && !fell.size && thin.under < 0) return; last = sum; draw(t);       // nothing moves most of the time
    },
  };
}
