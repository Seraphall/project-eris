// Where an animal can be touched, worked out from its own model, so that ERIS's hands meet it no matter how it is built or how big it is.
// A new animal needs nothing here: as long as the part it eats with is a group called 'head', or its claws reach furthest ahead if it has none, the places are found.
import * as T from 'three';
import { clamp } from './level.js';

const ray = new T.Raycaster(); ray.layers.enableAll();       // also finds what bundle.js draws
const FAR = 9, steps = (from, to, n) => Array.from({ length: n }, (_, i) => from + (to - from) * i / (n - 1));
// The first thing of o that is hit from a place in a direction, both as seen from `space`: { at, up: the way the surface faces }, or null
export function feel(o, space, from, dir) {
  ray.set(space.localToWorld(new T.Vector3(...from)), new T.Vector3(...dir).transformDirection(space.matrixWorld)); const hit = ray.intersectObject(o, true).find(h => h.face); if (!hit) return null;
  const up = hit.face.normal.clone().transformDirection(hit.object.matrixWorld); if (up.dot(ray.ray.direction) > 0) up.negate();
  return { at: space.worldToLocal(hit.point.clone()), up: up.transformDirection(space.matrixWorld.clone().invert()) };
}
const boxIn = (o, space) => { const b = new T.Box3(), v = new T.Vector3(), M = new T.Matrix4(), inv = space.matrixWorld.clone().invert(); o.traverse(m => { const p = m.isMesh && m.geometry.attributes.position; if (!p) return; M.multiplyMatrices(inv, m.matrixWorld); for (let i = 0; i < p.count; i++) b.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(M)); }); return b; };

const ROOM = .24, ASIDE = .13, FLAT = .75;       // metres: how much fits between ERIS's palms and its chest, how far from its middle an animal may be held for that, and how high something may be, for half of its width, to be tipped to get in there
const STROKE = .17, HANDY = .16, SETTLE = 160;       // metres: how far behind the tip of its nose an animal is petted, and how high a claw has to be for ERIS to hold something under it. Many poses ease into place, and this many steps are enough for all of them
// g, pose: a model fresh from modelOf. Returns, for eating and for being petted: { head: is it a place on the head?, at and up: the place and the way the surface faces there, as seen from the head or from the
// whole animal, ahead, aside and high: how far in front of its middle, to its left and over the ground that is }, and sole: how high the underside of the middle is, for those that land on a hand. All in the size the model was built in.
export function places({ g, pose }) {
  const settle = treat => { for (let i = 0; i < SETTLE; i++) pose?.(i / 60, 0, { walked: 0, treat, friend: true, rest: 0 }); g.updateMatrixWorld(true); };
  const head = g.getObjectByName('head'), on = head || g, out = {};
  for (const treat of ['eat', 'pet']) {
    settle(treat); const b = boxIn(on, on), mid = head ? 0 : (b.min.z + b.max.z) / 2; let nose = null;
    for (const y of steps(b.min.y + .001, b.max.y - .001, 25)) { const h = feel(on, on, [.002, y, b.max.z + 1], [0, 0, -1]); if (h && (!nose || h.at.z > nose.at.z + .002)) nose = h; } nose ||= { at: new T.Vector3(0, (b.min.y + b.max.y) / 2, b.max.z), up: new T.Vector3(0, 0, 1) };
    if (!head && treat === 'eat') { const v = new T.Vector3(), M = new T.Matrix4(), inv = g.matrixWorld.clone().invert(); g.traverse(m => { const q = m.isMesh && m.geometry.attributes.position; if (!q) return; M.multiplyMatrices(inv, m.matrixWorld); for (let i = 0; i < q.count; i++) if (v.fromBufferAttribute(q, i).applyMatrix4(M).z > nose.at.z + .002 && v.y > HANDY) nose = { at: v.clone(), up: new T.Vector3(0, 0, 1) }; }); }       // what has no head takes its food with a claw
    let spot = nose; if (treat === 'pet') { const z = Math.max(nose.at.z - STROKE, nose.at.z + (mid - nose.at.z) * .8); spot = feel(on, on, [.002, b.max.y + 1, z], [0, -1, 0]) || nose; }
    const p = g.worldToLocal(on.localToWorld(spot.at.clone())); out[treat] = { head: !!head, at: spot.at, up: spot.up, ahead: p.z, aside: p.x, high: p.y };
  }
  const low = [-.05, -.02, .01, .04].map(z => feel(g, g, [.002, -FAR, z], [0, 1, 0])?.at.y).filter(y => y !== undefined); out.sole = low.length ? Math.min(...low) : 0; return out;
}
// The same place on a living animal, as seen from `space`
export function placeOn(a, spot, space, at = new T.Vector3(), up = new T.Vector3()) {
  const on = spot.head ? a.g.getObjectByName('head') : a.g; on.updateWorldMatrix(true, false); space.worldToLocal(on.localToWorld(at.copy(spot.at))); up.copy(spot.up).transformDirection(on.matrixWorld); return { at, up: up.transformDirection(space.matrixWorld.clone().invert()) };
}

// How an animal lies across ERIS's arms, with its nose to ERIS's left. g: the animal, in the size it is carried in, turned the way it is carried, and with nothing around it moved or turned.
// Returns { at: where its own middle goes, seen from the middle between ERIS's palms, wide: how far each hand is from that middle, up: how much higher or lower [right, left] is, deep: metres from there to ERIS, lean: how far it is tipped, with the side toward ERIS up }. A wide one is held nearer to the edge on ERIS's side, so that it stays clear of the chest
export function cradle(g) {
  g.updateMatrixWorld(true); const space = new T.Object3D(); let b = boxIn(g, space); const half = (b.max.z - b.min.z) / 2, lean = half > ROOM + ASIDE && b.max.y - b.min.y < half * FLAT ? Math.min(Math.acos((ROOM + ASIDE) / half) + .08, .8) : 0;       // something wide and flat doesn't fit between ERIS's hands and chest, so it is tipped against ERIS
  if (lean) { g.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), lean)); g.updateMatrixWorld(true); b = boxIn(g, space); } const sum = new T.Vector3(), [p, q, r, n] = [0, 0, 0, 0].map(() => new T.Vector3()); let all = 0;
  g.traverse(m => { const v = m.isMesh && m.geometry.attributes.position; if (!v) return; const ix = m.geometry.index, k = ix ? ix.count : v.count, get = (o, i) => o.fromBufferAttribute(v, ix ? ix.getX(i) : i).applyMatrix4(m.matrixWorld); for (let i = 0; i + 2 < k; i += 3) { get(p, i); get(q, i + 1); get(r, i + 2); const size = n.subVectors(q, p).cross(r.clone().sub(p)).length(); all += size; sum.addScaledVector(p.add(q).add(r), size / 3); } });
  const x = sum.x / all, mid = sum.z / all, spare = clamp(mid - b.min.z - ROOM, 0, ASIDE), under = (x, z) => feel(g, space, [x, b.min.y - 1, z], [0, 1, 0])?.at.y, own = under(x, mid) ?? b.min.y;
  for (const k of [1, .75, .5, .25, 0]) for (const wide of [.16, .14, .12, .1, .08, .06]) {
    const z = mid - spare * k, u = [under(x - wide, z), under(x + wide, z)]; if (u.some(y => y === undefined) || Math.abs(u[0] - u[1]) > .1) continue; const y = (u[0] + u[1]) / 2; if (k && !lean && y > own + .05) continue;       // a wing that rises to the side is no place to hold it
    return { at: [-x, -y, -z], wide, up: [u[0] - y, u[1] - y], deep: z - b.min.z, tall: b.max.y - y, lean };
  }
  return { at: [-x, -own, -mid], wide: .06, up: [0, 0], deep: mid - b.min.z, tall: b.max.y - b.min.y, lean };
}
