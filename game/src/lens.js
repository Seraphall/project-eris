// What the light of the light scanner does to things that were made for it. Everything that reacts carries the same violet mark:
// a ring that isn't closed, with a dot in it. Hidden writing is in hollow/view.js, and shines in the same light.
import * as T from 'three';
import ERIS from './eris.js';
import { merge } from './living.js';

const { mat, add, group } = ERIS;
export const VIOLET = '#9a6cff';
// Adds the mark, `size` across, facing +z. set(k): 0 asleep, 1 in the light
export function mark(parent, at, turn = [0, 0, 0], size = .4, id = '') {
  const m = mat(VIOLET, { glow: .5, id: 'lensmark' + id }), g = group(parent, at, 'lensmark'); g.rotation.set(...turn);
  const o = add(g, merge([[new T.TorusGeometry(size * .42, size * .07, 4, 16, Math.PI * 1.6), [0, 0, 0], [0, 0, .9]], [new T.OctahedronGeometry(size * .13, 0), [0, 0, 0]]]), m); o.castShadow = false;
  return { g, set(k, t = 0) { m.emissiveIntensity = .45 + .1 * Math.sin(t * 1.6) + k * 1.8; } };
}
