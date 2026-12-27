// The old headwater, north of Sedgemere's spring: a gorge with the first dam in it. Where everything stands, and how its falls move. No rendering.
// The way in is a door that listens for the sound emitter. The dam's walls are notched, so they take climbing grips, but nothing holds on to a wall with water running over it.
import { box, carve, cyl, gap, plain } from './area.js';
import { POOLS, dig } from '../finds.js';

export const GORGE = {
  id: 'gorge', x: 0, z: -84, y: 4.5, r: 16.5, wall: 15, edge: 30, half: 1.7, pass: [[11.5, -42, 2.9], [10, -50, 3.1], [6, -60, 3.8], [1.5, -70, 4.5]],
  floor(x, z, y) { const pool = Math.hypot(x - POOL.x, z - POOL.z); return y - 1 * Math.max(0, 1 - (pool / POOL.r) ** 4); },
};
export const POOL = { x: 0, z: -83, r: 5, y: GORGE.y - .25 };
export const LINES = { z: [-112, -46, 42] };                        // extra lines for the ground mesh, see makeGround
export const LAKE = { y: GORGE.y + 12.1, z: -100.4 };                // behind the dam
const DOOR_AT = { x: 9.4, z: -51.6, y: 3.2, yaw: .42 };
export const GATE = { ...DOOR_AT, wide: 2.1, tall: 3.4 };

// --- The dam. Everything on it is measured from here, with local +z out toward the gorge.
export const DAM = { x: 0, z: -98, y: GORGE.y, yaw: 0, top: 12.6 };
export const SILLS = { P: { x: -7, w: 5, top: 4.6 }, Q: { x: 7, w: 5, top: 6.2 } };       // two blocks in front of it, one lower than the other
// Five notched walls and the two places each one joins. G is the ground, T the top.
export const WALLS = {
  a: { joins: 'GP', x: -7, z: 2.6, w: 5, from: 0, to: 4.6 }, b: { joins: 'GQ', x: 7, z: 2.6, w: 5, from: 0, to: 6.2 },
  c: { joins: 'PQ', x: 0, z: .8, w: 11.4, from: 4.8, to: 8.8 }, d: { joins: 'PT', x: -7.6, z: .8, w: 3.6, from: 4.6, to: 12.6 }, e: { joins: 'QT', x: 7.6, z: .8, w: 3.6, from: 6.2, to: 12.6 },
};
// Each wheel sends one fall over one wall or another. pipe: how its pipe is coloured.
export const WHEELS = [{ id: 'G', x: 0, z: 5.4, y: 0, walls: 'ad' }, { id: 'P', x: -8.6, z: 1.9, y: 4.6, walls: 'ce' }, { id: 'Q', x: 8.6, z: 1.9, y: 6.2, walls: 'bc' }];
export const HEAD = { x: 0, z: -1.2, y: DAM.top }, STONE = { x: -4.2, z: -1, y: DAM.top };       // the headgate and the writing, on top

const at = (kind, lx, lz, w, d, from, to, o) => box(kind, DAM, lx, lz, w, d, from, to, o);
export const door = box('gorgedoor', GATE, 0, 0, GATE.wide * 2 + .6, .5, -1.5, 20);
export const panels = Object.fromEntries(Object.entries(WALLS).map(([id, w]) => [id, id === 'a' || id === 'b' ? at('sill', w.x, 1.5, w.w, 2.4, -2, w.to, { grab: true, climb: true, wall: id }) : at('notched', w.x, w.z - .3, w.w, .6, w.from, w.to, { grab: id !== 'c', climb: true, wall: id })]));
export const gorgeSolids = [
  door, ...[-1, 1].map(s => box('gorgerock', GATE, s * (GATE.wide + 1.5), -.2, 2.6, 2.4, -2, 20)), box('gorgerock', GATE, 0, -.2, GATE.wide * 2 + .4, 1.5, GATE.tall, 20),
  at('dam', 0, -1.1, 30, 3.2, -3, DAM.top), ...Object.values(panels),
  ...[-1, 1].map(s => at('dam', s * 13.2, .6, 3.2, 3.4, -3, DAM.top + 1.4)),
  ...WHEELS.map(w => cyl('fallwheel', DAM, w.x, w.z, .4, w.y - .5, w.y + 1.3)), cyl('headgate', DAM, HEAD.x, HEAD.z, .7, HEAD.y - .5, HEAD.y + 1.7), box('stele', { ...DAM, yaw: 0 }, STONE.x, STONE.z, 1.1, .4, STONE.y - .5, STONE.y + 1.75),
  ...[[-9, 9, 1.3], [10.5, 12, 1.6], [-12, 17, 1.1], [6.5, 22, .9], [-5, 26, 1]].map(([x, z, r]) => cyl('gorgeboulder', DAM, x, z, r, -1, r * .9)),
];
export const shapeGorge = (h, x, z) => {
  h = carve(h, x, z, GORGE); const back = z < DAM.z - 1.6 && z > DAM.z - 13 && Math.abs(x) < 12; return back ? dig(LAKE.y - .4, x, z, POOLS.meadow) : h;       // the lake behind the dam is shallow right up to it, and low enough to jump back out of. Farther back is a deep hole, see finds.js
};
export const offGorge = (x, z) => gap(GORGE, x, z) > GORGE.r + 8 && GORGE.pass.every(([a, b], i, l) => i + 1 === l.length || Math.hypot(x - (a + l[i + 1][0]) / 2, z - (b + l[i + 1][1]) / 2) > 6);

export function makeFalls(saved) {
  const o = plain(saved), t = Array.isArray(o.wheels) ? o.wheels : [];
  const s = {
    wheels: WHEELS.map((_, i) => t[i] === 1 ? 1 : 0), open: !!o.open, door: !!o.door, met: !!o.met,
    save: () => ({ wheels: [...s.wheels], open: s.open, door: s.door, met: s.met }),
    // Does water run over this wall? Once the headgate is open, all of it takes the old way round.
    wet: id => !s.open && WHEELS.some((w, i) => w.walls[s.wheels[i]] === id),
    turn(i) { if (!s.open) s.wheels[i] = 1 - s.wheels[i]; },
  };
  return s;
}
