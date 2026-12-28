// The inside of the ship as somewhere to walk: rooms, doorways and everything solid. Pure data, no rendering.
// It joins the observatory that space.js already has on the ship's roof, so positions are in the ship's own space. Everything lies along x = 0: the cockpit is in the bow, at -z,
// then the charging bay, hall and navigation room, with the archive and the pod bay in the wings, and the observatory at the stern.

import { FIXTURES, PLANTER, WIDE } from './fixtures.js';

export const FLOOR = 3.76, TALL = 3.7, DOOR = 2.95;                    // height of the deck, of a room, and of a doorway
export const DOME = { x: 0, z: -10.4, r: 5.3 };                        // the observatory
export const WORLDS = 6, TURN = 1.9, RING = 3.1;                       // its ecodomes stand on a ring, spread this far to each side of straight ahead
export const domeAt = (i, n = WORLDS) => { const a = -TURN + i * 2 * TURN / (n - 1); return { a, x: DOME.x + Math.sin(a) * RING, z: DOME.z + Math.cos(a) * RING }; };
// Leaning in for a closer look at an ecodome: ERIS stands on the side toward the middle of the room, and the camera looks past it, away from the door.
// turn is how far round the dome ERIS stands, from the side that faces the middle of the room. aim is the way the camera looks, and ERIS faces yaw.
export const leanAt = i => { const { a, x, z } = domeAt(i), side = i < WORLDS / 2 ? 1 : -1, off = [.62, .49, .42][Math.min(i, WORLDS - 1 - i)], turn = -side * .79, to = a + Math.PI + turn; return { x: x + Math.sin(to) * 1.5, z: z + Math.cos(to) * 1.5, yaw: to - Math.PI, turn, aim: a + side * off }; };
// wakes: how many worlds have to recover before the room has full power again
export const ROOMS = {
  charge: { name: 'Charging bay', x0: -3.5, x1: 3.5, z0: -37.5, z1: -30.5, wakes: 0 },
  hall: { name: 'Hall', x0: -1.5, x1: 1.5, z0: -30, z1: -26, wakes: 1 },
  nav: { name: 'Navigation', x0: -5.5, x1: 5.5, z0: -25.5, z1: -17, wakes: 0 },
  archive: { name: 'Archive', x0: -15, x1: -6, z0: -25.5, z1: -17, wakes: 1 },
  bay: { name: 'Pod bay', x0: 6, x1: 15, z0: -25.5, z1: -17, wakes: 2 },
  beyond: { name: 'Past the sealed door', x0: 2, x1: 5.6, z0: -29.95, z1: -26.05, wakes: 0 },
  neck: { name: 'Observatory', x0: -1.2, x1: 1.2, z0: -16.5, z1: -15.3, wakes: 0, low: true },
};
// The way into the observatory is a tunnel that ends at the glass: straight up to y1, then sloping in to x2 at its top, y2
export const TUNNEL = { w: 1.2, y1: 2.3, x2: .9, y2: 3.02 };
const RISE = .78, FOOT = .06, SIZE = 5.3;                             // the glass roof is a flattened half ball, a little above the deck
export const domeEdge = (x, y) => DOME.z - Math.sqrt(Math.max(0, SIZE ** 2 * (1 - (Math.max(0, y - FOOT) / (SIZE * RISE)) ** 2) - x * x));       // where the glass is on the side of the tunnel, y above the deck
const MID = -21.25, HALF = .95;
// Doorways: two rooms, the middle of the opening, and which way the wall it is in runs
export const DOORS = [
  { from: 'charge', to: 'hall', x: 0, z: -30.25, along: 'x' }, { from: 'hall', to: 'nav', x: 0, z: -25.75, along: 'x' },
  { from: 'nav', to: 'neck', x: 0, z: -16.75, along: 'x', sign: 'Observatory' }, { from: 'nav', to: 'archive', x: -5.75, z: MID, along: 'z', sign: 'Archive' }, { from: 'nav', to: 'bay', x: 5.75, z: MID, along: 'z', sign: 'Pod bay' },
  { from: 'hall', to: 'beyond', x: 1.75, z: -28, along: 'z', plain: true },       // behind the sealed door
];
export const doorWide = HALF;
// Places to use or scan, each in front of a wall or free in a room
export const SPOTS = {
  cradle: { room: 'charge', x: -1.7, z: -36.3 }, starmap: { room: 'nav', x: 0, z: MID }, archive: { room: 'archive', x: -11.2, z: MID }, droppod: { room: 'bay', x: 11.4, z: MID },
  sealed: { room: 'hall', x: 1.5, z: -28 }, cockpit: { room: 'charge', x: 1.75, z: -37.5 },
};
export const BENCH = { room: 'charge', x: 2.68, z: -34 };              // the workbench, against the wall across from the cradle
export const START = { wake: { x: -1.7, z: -34, yaw: 0, aim: 2.62 }, pod: { x: 9, z: -19.4, yaw: -2.1 } };       // where ERIS stands after waking up, and after coming back from a planet. aim: the side the camera is on, if not straight behind, where the cradle is
export const HATCH = { x: SPOTS.droppod.x, z: SPOTS.droppod.z, half: 1.9 };       // the opening in the roof of the pod bay, straight above the drop pod
export const TUBS = [[-4.8, -24.8], [4.8, -24.8], [-4.8, -17.7], [4.8, -17.7], [-3.3, -17.7], [3.3, -17.7]];       // planters along the walls of the navigation room, one for each world

export const RACKS = [-25.1, -17.4];                                   // where the two rows of racks in the archive stand
const solids = [], T = .5, box = (kind, x0, x1, z0, z1, y0 = 0, y1 = TALL, o = {}) => { const s = { type: 'box', kind, shell: kind === 'wall' || kind === 'lintel', x: (x0 + x1) / 2, z: (z0 + z1) / 2, yaw: 0, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, y0: FLOOR + y0, y1: FLOOR + y1, ...o }; solids.push(s); return s; };
const cyl = (kind, x, z, r, y1) => solids.push({ type: 'cyl', kind, x, z, r, y0: FLOOR - .5, y1: FLOOR + y1 });
// Walls stand outside each room's edge, with a gap for every doorway. WALLS keeps them for drawing.
export const WALLS = [];
for (const id in ROOMS) {
  const r = ROOMS[id]; for (const [along, at, out, a, b] of [['x', r.z0, -1, r.x0, r.x1], ['x', r.z1, 1, r.x0, r.x1], ['z', r.x0, -1, r.z0, r.z1], ['z', r.x1, 1, r.z0, r.z1]]) {
    if (id === 'neck' && along === 'x' && out > 0) continue;       // open to the observatory
    const gaps = DOORS.filter(d => d.along === along && (d.from === id || d.to === id) && Math.abs((along === 'x' ? d.z : d.x) - at) < .3).map(d => along === 'x' ? d.x : d.z), cuts = [a - T, ...gaps.flatMap(g => [g - HALF, g + HALF]), id === 'neck' && along === 'z' ? b : b + T], lo = Math.min(at, at + out * T), hi = Math.max(at, at + out * T);
    const parts = []; for (let i = 0; i < cuts.length; i += 2) parts.push([cuts[i], cuts[i + 1]]);
    for (const [p, q] of parts) along === 'x' ? box('wall', p, q, lo, hi) : box('wall', lo, hi, p, q);
    for (const g of gaps) along === 'x' ? box('lintel', g - HALF, g + HALF, lo, hi, DOOR) : box('lintel', lo, hi, g - HALF, g + HALF, DOOR);
    WALLS.push({ room: id, along, at, out, parts, gaps, from: a, to: b });
  }
}
// The posts on a part of a wall that runs from a to b
export const postsOf = (a, b) => { const n = Math.max(1, Math.round((b - a) / 1.75)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };
// What hangs on the walls: which wall, like in WALLS, and where along it. n: how many pipes or lockers side by side. y: how high a vent is. Everything fits between two posts.
const B = 'vent', P = 'pipes', L = 'locker', on = (kind, room, along, out, c, o = {}) => ({ kind, room, along, out, c, ...o });
export const FITTINGS = [
  on(P, 'charge', 'x', -1, -3.12), on(B, 'charge', 'x', 1, -2.3), on(B, 'charge', 'x', 1, 2.3), on(P, 'hall', 'z', -1, -28.9, { n: 4 }), on(B, 'hall', 'z', -1, -27.2),
  on(L, 'nav', 'x', -1, -3.225), on(B, 'nav', 'x', -1, 3.2), on(P, 'nav', 'z', -1, -23.2), on(P, 'nav', 'z', 1, -19.2), on(B, 'archive', 'z', 1, -23.02), on(B, 'archive', 'z', 1, -19.48),
  on(P, 'bay', 'z', -1, -23.02, { n: 4 }), on(L, 'bay', 'z', -1, -17.83), on(B, 'bay', 'x', -1, 8.7, { y: 2.3 }), on(B, 'bay', 'x', -1, 14.1, { y: 2.3 }),
];
export const wideOf = ({ kind, n }) => kind === B ? .9 : kind === P ? (n || 3) * .11 + .1 : (n || 2) * .66 - .04;
// The observatory's low rim, in short straight pieces, open toward the neck
const N = 28; for (let i = 0; i < N; i++) { const a = (i + .5) / N * 2 * Math.PI; if (Math.abs(a - Math.PI) < .24) continue; solids.push({ type: 'box', kind: 'rim', shell: true, x: DOME.x + Math.sin(a) * 5.12, z: DOME.z + Math.cos(a) * 5.12, yaw: a, hx: .62, hz: .22, y0: FLOOR - .5, y1: FLOOR + 3 }); }
for (let i = 0; i < WORLDS; i++) { const p = domeAt(i); cyl('dome', p.x, p.z, 1.13, 1.7); }
box('cradle', -2.7, -.7, -37.4, -36.85, -.5, 2.2); cyl('dais', SPOTS.cradle.x, SPOTS.cradle.z, .85, .16);
box('workshop', BENCH.x - .8, 3.5, BENCH.z - 1.5, BENCH.z + 1.5, -.5, 2.38);
cyl('starmap', SPOTS.starmap.x, SPOTS.starmap.z, 1.12, 1.85);       // as high as the hologram, so that the camera stays out of it
box('archive', -11.65, -10.75, MID - .62, MID + .62, -.5, 1.05); for (const z of RACKS) box('racks', -14.6, -7, z - .35, z + .35, -.5, 2.6);
cyl('pod', SPOTS.droppod.x, SPOTS.droppod.z, 1.32, 2.3); box('shelf', 8, 14.4, -25.5, -24.9, -.5, 1.1);
for (const [x, z] of TUBS) box('tub', x - .5, x + .5, z - .5, z + .5, -.5, .55);
cyl('horn', FIXTURES.horn.x, FIXTURES.horn.z, .62, TALL); for (const p of [FIXTURES.tank, PLANTER]) cyl('stand', p.x, p.z, WIDE, TALL);
// Crates: turn, and how many on top of each other
export const CRATES = [{ x: -2.75, z: -31.3, turn: .15, n: 2 }, { x: 2.8, z: -31.25, turn: -.2, n: 1 }, { x: 6.75, z: -24.75, turn: .1, n: 2 }, { x: 14.2, z: -17.85, turn: -.15, n: 1 }];
for (const c of CRATES) cyl('crate', c.x, c.z, .58, c.n * .78);
// The door between the charging bay and the hall is stuck low down until ERIS has jumped over it once
export const stuck = box('stuck', -HALF, HALF, -30.34, -30.16, -.5, .72);

// What the stone in the hall keeps shut. It is off once the door has opened.
export const seal = box('sealed', 1.45, 2, -28 - HALF, -28 + HALF, -.5, DOOR); export const BED = { x: 3.8, z: -26.4, w: 3.2, d: .7 }, WALL = { x: 3.8, z: -29.95 }; box('tub', BED.x - BED.w / 2, BED.x + BED.w / 2, BED.z - BED.d / 2, BED.z + BED.d / 2, -.5, .5);

const inRoom = (r, x, z, pad = 0) => x > r.x0 - pad && x < r.x1 + pad && z > r.z0 - pad && z < r.z1 + pad;
// Which room a place is in. A doorway belongs to the closest one.
export function roomAt(x, z) { for (const id in ROOMS) if (inRoom(ROOMS[id], x, z)) return id; if (Math.hypot(x - DOME.x, z - DOME.z) < DOME.r) return 'dome'; for (const id in ROOMS) if (inRoom(ROOMS[id], x, z, .3)) return id; return ''; }
// How high the camera can go
export function roofAt(x, z) { if (Math.abs(x) < 1 && z > -16.75 && z < domeEdge(x, TUNNEL.y2)) return FLOOR + TUNNEL.y2; const d = Math.hypot(x - DOME.x, z - DOME.z); if (d < DOME.r && z > ROOMS.neck.z1 - .4) return 3.7 + .12 + .78 * Math.sqrt(Math.max(0, (DOME.r - .1) ** 2 - d * d)); const r = ROOMS[roomAt(x, z)]; return FLOOR + (!r || r.low ? DOOR : TALL); }

// The room around a place, as a box. The camera may be outside it, and then sees into it.
export function around(x, z) { const id = roomAt(x, z); if (id === 'dome' || !id) return { lo: [DOME.x - DOME.r, FLOOR, ROOMS.neck.z1 - .2], hi: [DOME.x + DOME.r, FLOOR + 5, DOME.z + DOME.r] }; const r = ROOMS[id]; return { lo: [r.x0, FLOOR, r.z0], hi: [r.x1, FLOOR + (r.low ? TUNNEL.y2 : TALL), r.z1] }; }

export const SHIP_LAND = { heightAt: () => FLOOR, roofAt, room: around, solids, edge: 80, base: { ...START.pod, y: FLOOR }, dome: null };
