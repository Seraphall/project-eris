// What stands in the greenhouse's beds: the models of hybrids and rare plants, and how a plant shows that its climate is right or wrong.
import * as T from 'three';
import ERIS from '../eris.js';
import { HYBRIDS, RARES, right, thrives } from './climate.js';
import { hybrid } from './greenhouse.js';
import { TALL, crop } from './models.js';

// A rare plant has the shape of its crop, in colours of its own: one for each part, and how much it glows
const DRESS = {
  sunbulb: [['#ffc83d', .35], ['#fff0b0', .5], ['#ff9a3d', .6]], ghostbell: [['#cfd6e6', .1], ['#f4f2ff', .7], ['#ffffff', 1.2]], pearlpillow: [['#f2eadc', .15], ['#ffffff', .5], ['#b9d8ff', .6]],
  dawnlace: [['#ffc2a0', .3], ['#ff8f7a', .5], ['#ffe2b8', .8]], stormbloom: [['#5a6f9c', .1], ['#8fb0ff', .55], ['#e4edff', .9]], goldkelp: [['#d9a832', .25], ['#ffd873', .7], ['#fff2b8', 1.2]],
};
export function rare(id) { const g = crop(RARES[id].of), look = DRESS[id]; g.children.forEach((m, i) => { const [c, glow] = look[i % look.length]; m.material = ERIS.mat(c, { rough: .4, rim: .5, glow, double: m.material.side === T.DoubleSide }); }); return g; }
export const plantOf = id => HYBRIDS[id] ? hybrid(id) : RARES[id] ? rare(id) : crop(id);
export const tallOf = id => HYBRIDS[id] ? .8 : RARES[id] ? TALL[RARES[id].of] * 1.15 : TALL[id];

// Keeps the building the same as the rules say. at: where the building stands, face: which way it looks. Returns { targets, update(dt) }: a hybrid or a rare plant can be scanned in its bed.
export function tend(green, station, at, face) {
  const c = Math.cos(face), s = Math.sin(face), shown = station.beds.map(() => ({ id: '', k: 0 }));
  const targets = green.beds.map(b => ({ id: '', x: at.x + b.g.position.x * c + .1 * s, y: at.y + .1, z: at.z - b.g.position.x * s + .1 * c, on: false }));
  return { targets, update(dt, up) {
    green.beds.forEach((b, i) => {
      const q = shown[i], id = station.beds[i]?.crop || '', t = targets[i], dials = station.dials[i]; green.climate(i, dials, station.thriving(i)); t.on = up && !!(HYBRIDS[id] || RARES[id]) && station.grown(i) >= 1; t.id = id;
      // A plant that was crossed stays until the carriage has been there, and then withers away
      if (!id && q.id && green.waits(i)) { q.spent = true; return; } if (!id && q.spent && q.k > .03) { q.k *= Math.exp(-dt * 3); for (const p of b.g.children) p.scale.setScalar(tallOf(q.id) * q.k); return; }
      if (q.id !== id) { b.g.clear(); q.id = id; q.k = 0; q.spent = false; if (id) for (const [x, z] of [[-.17, -.42], [.17, -.02], [-.13, .4]]) { const p = plantOf(id); p.position.set(x, 0, z); p.rotation.y = x * 20 + z * 9; b.g.add(p); } }
      if (!id) return; const n = right(id, dials).length, want = (.14 + .56 * station.grown(i)) * (thrives(id, dials) ? 1.12 : .82 + n * .06), ease = q.k ? 1 - Math.exp(-dt * 2) : 1; q.k += (want - q.k) * ease;
      for (const p of b.g.children) { p.scale.setScalar(tallOf(id) * q.k); p.rotation.x += ((3 - n) * .08 - p.rotation.x) * ease; }
    });
  } };
}
