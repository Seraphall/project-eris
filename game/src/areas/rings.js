// The wind rings, east of Driftholm's basin: an island with three turning rings of sails on it, and one more far above. Where everything stands, and how the rings turn. No rendering.
// Getting there takes the glider, and the posts that turn the rings listen for the sound emitter. When the wind gets through all three rings it rises from the middle.
import { rising } from '../gusts.js';
import { box, cyl, plain } from './area.js';

export const DIAL = { x: 90, z: -26, y: 6 }, PERCH = { x: 66, z: -13, y: 3 }, NEST = { x: 104, z: -42, y: 23 };
export const RINGS = { id: 'rings', x: DIAL.x, z: DIAL.z, y: DIAL.y, r: 14, wall: 40, edge: 36, pass: [] };
// Pieces of land, in the form the sky's level uses
export const RING_ISLES = { perch: { x: PERCH.x, z: PERCH.z, r: 4, y: PERCH.y, deep: 5, seed: 8 }, dial: { x: DIAL.x, z: DIAL.z, r: 15.6, y: DIAL.y, deep: 12, seed: 9 }, nest: { x: NEST.x, z: NEST.z, r: 5, y: NEST.y, deep: 6, seed: 10 } };
const EAST = { x: 43.6, z: -6.4, y: 1.2 };                             // on the basin's rim
export const GUSTS = [{ ...EAST, r: 1.4, up: 10.5 }, { x: PERCH.x + 1.2, z: PERCH.z - 1, y: PERCH.y, r: 1.4, up: 11 }, { x: DIAL.x - 9.4, z: DIAL.z + 8.6, y: DIAL.y, r: 1.4, up: 12 }];
export const LIFT = { x: DIAL.x, z: DIAL.z, y: DIAL.y, r: 2, up: 28 };       // only while the wind gets through
// --- The rings. Each has room for eight sails and one place without any. at: which place that is. The wind comes in at place 0.
export const PLACES = 8, BLOWS = -2.35, HOOPS = [{ r: 4.6, w: 1.9 }, { r: 7.3, w: 2.9 }, { r: 10, w: 3.7 }];       // from the inside out, and how wide their sails are
export const START = [5, 2, 6];
// Which rings each post turns by one place
export const POSTS = [{ turns: [0, 1] }, { turns: [1, 2] }, { turns: [0] }].map((p, i) => { const a = BLOWS + Math.PI + (i - 1) * .42; return { ...p, x: DIAL.x + Math.sin(a) * 12.3, z: DIAL.z + Math.cos(a) * 12.3, y: DIAL.y, yaw: a }; });
export const NOTE = { x: NEST.x + 1.6, z: NEST.z - 1.6, y: NEST.y, yaw: -.8 }, FUNNEL = { x: DIAL.x + Math.sin(BLOWS) * 12.6, z: DIAL.z + Math.cos(BLOWS) * 12.6, y: DIAL.y };
export const angle = (at, k) => BLOWS + (at + k) / PLACES * Math.PI * 2;
const spin = (s, h, a) => { s.x = DIAL.x + Math.sin(a) * h.r; s.z = DIAL.z + Math.cos(a) * h.r; s.yaw = a; };
export const sails = HOOPS.map((h, i) => [...Array(PLACES - 1)].map((_, k) => { const s = box('sail', { x: 0, z: 0, y: DIAL.y, yaw: 0 }, 0, 0, h.w, .24, -.2, 3.2, { ring: i }); spin(s, h, angle(START[i], k + 1)); return s; }));
export const turnSails = (i, at) => sails[i].forEach((s, k) => spin(s, HOOPS[i], angle(at, k + 1)));
export const ringSolids = [...sails.flat(), ...POSTS.map(p => cyl('ringpost', p, 0, 0, .3, -.5, 1.6)), ...[-1, 1].map(k => cyl('funnel', FUNNEL, Math.cos(BLOWS) * k * 1.7, -Math.sin(BLOWS) * k * 1.7, .4, -.5, 4)), box('stele', NOTE, 0, 0, 1.1, .4, -.5, 1.75)];
export const offRings = (x, z) => Math.hypot(x - EAST.x, z - EAST.z) > 2.6;
const still = rising(GUSTS), high = rising([LIFT]);
export const riseRings = b => still(b);
export const riseLift = high;

export function makeRings(saved) {
  const o = plain(saved), at = Array.isArray(o.at) ? o.at : [], s = {
    at: HOOPS.map((_, i) => Number.isInteger(at[i]) && at[i] >= 0 && at[i] < PLACES ? at[i] : START[i]), done: !!o.done,
    save: () => ({ at: [...s.at], done: s.done }),
    // How many rings the wind gets through, from the outside in
    get through() { let n = 0; for (let i = HOOPS.length; i-- && !s.at[i];) n++; return n; },
    turn(i) { if (s.done) return false; for (const k of POSTS[i].turns) s.at[k] = (s.at[k] + 1) % PLACES; return s.done = s.through === HOOPS.length; },
  };
  if (s.done || s.through === HOOPS.length) { s.done = true; s.at = [0, 0, 0]; } return s;
}
