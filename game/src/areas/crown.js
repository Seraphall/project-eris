// The last crown, south of Gloamwold's base: a ring of giant trees, most of them broken off, with a lantern on each. Where everything stands, and how the lanterns are tied together. No rendering.
// The way in is a wall of roots that takes climbing grips. The tall tree's bark can be climbed, but the broken ones are worn smooth: ERIS glides to their tops.
import { box, carve, cyl, gap, plain } from './area.js';
import { POOLS, dig } from '../finds.js';

export const CROWN = { id: 'crown', x: 0, z: 88, y: 3, r: 17, wall: 17, edge: 30, half: 1.9, pass: [[6, 40, 1.2], [4, 50, 1.6], [1, 60, 2.4], [0, 70, 3]] };
export const LINES = { z: [47, 113, 42] };                          // extra lines for the ground mesh, see makeGround
export const ROOTS = { x: 3.2, z: 53.2, y: 1.8, yaw: -.24, tall: 7.4 };
export const TREE = { x: 0, z: 88, y: CROWN.y, r: 3, top: 15 };
// The four broken trees, from the highest to the lowest, in the order of a glide around the tall one
const HIGH = [12.6, 9.6, 6.6, 3.6];
export const STUMPS = HIGH.map((top, i) => { const a = .75 + i * Math.PI / 2; return { x: TREE.x + Math.sin(a) * 12, z: TREE.z - Math.cos(a) * 12, y: CROWN.y, r: 1.9, top }; });
// A lantern on every tree, the tall one first. Touching one also changes the ones its vines run to.
export const LANTERNS = [{ x: TREE.x + 1.1, z: TREE.z + 1.1, y: TREE.y + TREE.top }, ...STUMPS.map(s => ({ x: s.x, z: s.z, y: s.y + s.top }))];
export const VINES = [[0, 2], [0, 4], [1, 2], [2, 3]];
export const NOTE = { x: TREE.x - 1.5, z: TREE.z - .2, y: TREE.y + TREE.top, yaw: 2.2 };
// Bands of sap that nothing can hold on to, each with one gap of clean bark. at: the middle of the gap, seen from the tree.
export const SAP = [{ y: 4.2, tall: 1, at: 2.4, wide: .5 }, { y: 8.4, tall: 1, at: -.6, wide: .42 }, { y: 11.8, tall: .9, at: 1.6, wide: .36 }];
const off = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
export const sappy = (x, y, z) => SAP.some(s => y > TREE.y + s.y && y < TREE.y + s.y + s.tall && off(Math.atan2(x - TREE.x, z - TREE.z), s.at) > s.wide);
// Shelves of fungus on the tall tree, to rest on
export const SHELVES = [{ a: 1.75, y: 6.6 }, { a: -1.4, y: 10.6 }];
// Three boughs carry the leaves. They stand on the rim of the tall tree's top.
export const BOUGHS = [.1, 2.95, 4.6].map(a => ({ a, x: TREE.x + Math.sin(a) * 2.5, z: TREE.z + Math.cos(a) * 2.5 }));
// After the lanterns are dark, warm spores rise here, and carry a glider
export const SPORES = { x: 0, z: 97.6, r: 2.1, top: CROWN.y + 16.5, up: 3.2 };

export const roots = box('rootwall', ROOTS, 0, 0, 13, 1.4, -2, ROOTS.tall, { grab: true, climb: true });
export const trunk = cyl('crowntree', TREE, 0, 0, TREE.r, -1, TREE.top, { grab: true, climb: true, holds: (x, y, z) => !sappy(x, y, z) });
export const crownSolids = [
  roots, trunk, ...STUMPS.map(s => cyl('crownstump', s, 0, 0, s.r, -1, s.top, { grab: true })),
  ...SHELVES.map(s => cyl('shelf', TREE, Math.sin(s.a) * 3.5, Math.cos(s.a) * 3.5, 1.35, s.y - .3, s.y)),
  ...BOUGHS.map(b => cyl('bough', { ...b, y: TREE.y + TREE.top }, 0, 0, .34, -.5, 6)), ...LANTERNS.map(l => cyl('lantern', l, 0, 0, .42, -.3, 1.7)), box('stele', NOTE, 0, 0, 1.1, .4, -.3, 1.75),
  ...[[-7, 12.5, 1.2], [8, 13.5, 1], [14.5, 1, 1.4], [-15, 2, 1.1]].map(([x, z, r]) => cyl('crownrock', TREE, x, z, r, -1, r * .9)),
];
export const shapeCrown = (h, x, z) => dig(carve(h, x, z, CROWN), x, z, POOLS.forest);
export const offCrown = (x, z) => gap(CROWN, x, z) > CROWN.r + 8 && !(z > 38 && z < 74 && Math.abs(x - 3) < 6.5);

export function makeLanterns(saved) {
  const o = plain(saved), s = {
    lit: LANTERNS.map((_, i) => !Array.isArray(o.lit) || o.lit[i] !== false), done: !!o.done,
    save: () => ({ lit: [...s.lit], done: s.done }),
    touch(i) { if (s.done) return false; for (const j of new Set([i, ...VINES.filter(v => v.includes(i)).map(v => v[0] === i ? v[1] : v[0])])) s.lit[j] = !s.lit[j]; return s.done = !s.lit.some(Boolean); },
  };
  if (!s.lit.some(Boolean)) s.done = true; if (s.done) s.lit.fill(false); return s;
}
export const spores = (done, b) => done && b.y < SPORES.top && gap(SPORES, b.x, b.z) < SPORES.r ? SPORES.up : 0;
