// Places outside that wait for a hybrid from the greenhouse: three rings of pale stones on every planet. No rendering; view.js draws them.
// One seedling goes in a ring, and once it is grown the hybrid does its job there, which leads to a seed pod.
import { hybridOf } from '../station/climate.js';

export const GROW = 45;       // seconds until a hybrid is grown
// [x, z, way]: where the ring is, and the direction in which its job happens, as an angle
export const SPOTS = {
  meadow: [[6.5, -1.9, 0], [-22.2, -12.5, -1.57], [27.4, -31, -1.57]], forest: [[12, 11.5, 1.2], [-18, -3, -1.9], [14, -18.5, .6]], coast: [[9.5, -20, 1.57], [-12.5, 11.5, -1.2], [-30, 27.5, 0]],
  ice: [[7.5, -3, 0], [15.5, -16.5, 0], [-15, 15, -1.57]], sky: [[-6.5, 4.6, -1.7], [32, -12, 0], [10, -34, -1.1]], city: [[1.5, 6.2, .3], [6.4, 1.5, -1.6], [-1.5, -6.2, 3.4]],
};
// How far from the ring the pod is, and how high above the ground there
export const REACH = { meadow: 2, forest: 1.3, coast: 1.7, ice: 2.1, sky: 3.6, city: 2 }, HIGH = { meadow: 3.4, sky: 6.2, city: 5.8 };
export const SHY = 7.5;       // how far off the forest's shy animal waits
export const BOUNCE = 10.8, SPOUT = 11, RADIUS = .6;       // how fast a springbulb throws ERIS up, and a tidelamp's bubbles do at the surface, and how close it has to be
export const podAt = (planet, [x, z, way]) => ({ x: x + Math.sin(way) * REACH[planet], z: z + Math.cos(way) * REACH[planet] });
// What is in the pods: the bay takes the remedies, and the seeds grow in the greenhouse
export const GIFTS = [{ item: 'rare', n: 1 }, { item: 'remedy', n: 3 }, { item: 'rare', n: 1 }];
// What stands in the way of a pod: { x, z, r, y0, y1 } over the ground at the pod. Only the snow goes away again.
export const solidsOf = (planet, height) => SPOTS[planet].flatMap(s => {
  const p = podAt(planet, s), y = height(p.x, p.z), one = (r, y0, y1, o) => [{ type: 'cyl', kind: 'post', x: p.x, z: p.z, r, y0: y + y0, y1: y + y1, ...o }];
  return planet === 'meadow' ? one(.8, -1, HIGH.meadow, { grab: true }) : planet === 'city' ? one(.8, -1, HIGH.city, { grab: true }) : planet === 'sky' ? one(1.5, HIGH.sky - 1, HIGH.sky, { grab: true }) : planet === 'ice' ? one(1.4, -1, 1, { kind: 'drift' }) : [];
});

// now(): seconds played. k: -1 while a ring is empty, 0 to 1 while the hybrid grows, also while ERIS is away. got: has the pod been opened?
export function makeSpots(planet, kit, now, saved) {
  const list = SPOTS[planet], hybrid = hybridOf(planet), seedling = `start_${hybrid}`, old = Array.isArray(saved?.k) ? saved.k : [], away = Number.isFinite(saved?.t) ? Math.max(0, now() - saved.t) / GROW : 0;
  const s = {
    hybrid, list, k: list.map((_, i) => Number.isFinite(old[i]) && old[i] >= 0 ? Math.min(1, old[i] + away) : -1), got: list.map((_, i) => saved?.got?.[i] === true),
    save: () => ({ k: s.k.map(k => +k.toFixed(3)), got: [...s.got], t: now() }),
    get planted() { return s.k.filter(k => k >= 0).length; },
    ready: i => s.k[i] < 0 && kit.bag[seedling] > 0,
    plant(i) { if (!s.ready(i)) return false; kit.bag[seedling]--; s.k[i] = 0; return true; },
    step(dt) { const done = []; s.k.forEach((k, i) => { if (k < 0 || k >= 1) return; s.k[i] = Math.min(1, k + dt / GROW); if (s.k[i] >= 1) done.push(i); }); return done; },
    // Opens a pod: { item, n }, or null. there: has ERIS got to it some other way, without the hybrid?
    open(i, there = false) { if (s.k[i] < 1 && !there || s.got[i]) return null; s.got[i] = true; const g = { item: `${GIFTS[i].item}_${planet}`, n: GIFTS[i].n }; kit.gain(g.item, g.n); return g; },
  };
  return s;
}
