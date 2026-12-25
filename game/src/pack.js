// How the base travels in the pod: when each part folds, hops and stands. Pure numbers, so the tests can use it.
// p runs from 0, a part that stands where it belongs, to 1, a part stowed in the pod.
import { clamp, lerp, smooth } from './level.js';

const FOLDED = .46, HOP = .52;
export const TOP = 2.15, SMALL = .24;       // the pod's open top above the ground, and how small a folded ecodome is
// from: where the part stands, as { x, y, z }; to: the pod. Returns
//   open: how far the building is unfolded, crate: the size of its crate, and x, y, z: where the crate is
export function stow(p, from, to) {
  const q = smooth(0, 1, clamp((p - HOP) / (1 - HOP)));
  return { open: 1 - smooth(.02, FOLDED, p), crate: smooth(FOLDED - .16, FOLDED, p) * (p >= 1 ? 0 : 1 - .3 * q), x: lerp(from.x, to.x, q), y: lerp(from.y, to.y + TOP, q) + Math.sin(q * Math.PI) * 1.5, z: lerp(from.z, to.z, q) };
}
// The ecodome shrinks to something that can be carried, plants and all, and makes the same hop. s is its size.
export function stowDome(p, from, to) { const c = stow(p, from, to); return { x: c.x, y: c.y, z: c.z, s: p >= 1 ? 0 : lerp(1, SMALL, 1 - c.open) }; }
