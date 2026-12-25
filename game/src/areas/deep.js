// The deep gardens, north of Fathomstead's great well: a ring of rock on the sea floor with four gardens in it and a room in the middle. Currents run through the
// doors between them, one way at a time. Where everything stands, and how the currents turn. No rendering.
// The way in is plugged with old ice, so it takes a heat core, and nobody gets this far down without a dive seal.
import { box, carve, cyl, gap, plain } from './area.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const DEEP = { id: 'deep', x: 0, z: -90, y: -13, r: 18, wall: 19.5, edge: 33, half: 1.8, skirt: [11, 7], pass: [[14, -60, -13], [10.6, -66, -13], [7, -74, -13]] };
export const LINES = { z: [-113, -60, 46] };                        // extra lines for the ground mesh, see makeGround
export const PLUG = { x: 10.2, z: -66.7, y: DEEP.y, yaw: .47, tall: 4 };
const TOP = 18.5, INNER = 4.6, MID = 11.4, WIDE = 1.6, TALL = 3.7;       // how high the walls stand, the room in the middle, where the doors are, and their size
const out = (a, r) => ({ x: DEEP.x + Math.sin(a) * r, z: DEEP.z + Math.cos(a) * r, y: DEEP.y });
// The four gardens and the room, and the doors between them. on: which garden is on each side. A door that runs forward takes ERIS from the first to the second.
export const ROOMS = ['south', 'east', 'north', 'west', 'middle'];
const Q = Math.PI / 4;
export const DOORS = [
  { on: [0, 1], ...out(Q, MID), yaw: Q + Math.PI / 2 }, { on: [1, 2], ...out(3 * Q, MID), yaw: 3 * Q + Math.PI / 2 }, { on: [2, 3], ...out(5 * Q, MID), yaw: 5 * Q + Math.PI / 2 }, { on: [3, 0], ...out(7 * Q, MID), yaw: 7 * Q + Math.PI / 2 },
  { on: [2, 4], ...out(4 * Q, INNER), yaw: 0 }, { on: [1, 4], ...out(2 * Q, INNER), yaw: -Math.PI / 2 },
];
export const START = [0, 1, 1, 0, 1, 1];                            // 1: runs backward
// One wheel in each garden but the first, and the doors whose current it turns around
export const WHEELS = [{ room: 1, turns: [0, 3], ...out(2 * Q, 14.6) }, { room: 2, turns: [1, 2], ...out(4 * Q, 14.6) }, { room: 3, turns: [1, 2, 5], ...out(6 * Q, 14.6) }];
export const HEART = { x: DEEP.x, z: DEEP.z, y: DEEP.y }, NOTE = { ...out(7 * Q, 2.9), yaw: 3 * Q };
export const roomAt = (x, z) => { const d = gap(DEEP, x, z); return d < INNER ? 4 : Math.round(Math.atan2(x - DEEP.x, z - DEEP.z) / (2 * Q) + 4) % 4; };

const wall = (kind, p, yaw, w, d, from, to) => box(kind, { ...p, yaw }, 0, 0, w, d, from, to);
export const plug = box('deepice', PLUG, 0, 0, 5.4, 1.6, -1, PLUG.tall + .3);
export const deepSolids = [
  plug, box('deeparch', PLUG, 0, 0, 9, 3, PLUG.tall, 21),
  ...[1, 3, 5, 7].flatMap(k => { const a = k * Q, yaw = a + Math.PI / 2, a0 = INNER - .3, a1 = MID - WIDE, b0 = MID + WIDE, b1 = 21, half = (p, q) => box('deepwall', { ...out(a, (p + q) / 2), yaw }, 0, 0, q - p, .9, -1, TOP); return [half(a0, a1), half(b0, b1), wall('deepwall', out(a, MID), yaw, WIDE * 2 + .1, .9, TALL, TOP)]; }),
  ...[...Array(8)].map((_, k) => wall('deepwall', out(k * Q, INNER), k * Q, 2 * INNER * Math.tan(Q / 2) + .3, .9, k === 2 || k === 4 ? TALL : -1, TOP)),
  ...WHEELS.map(w => cyl('deepwheel', w, 0, 0, .4, -.5, 1.4)), cyl('stillheart', HEART, 0, 0, .8, -.5, 2.2), box('stele', NOTE, 0, 0, 1.1, .4, -.5, 1.75),
  ...[[.35, 15.5, 1.3], [-.5, 14, 1], [1.25, 8, .9], [1.95, 15, 1.2], [2.75, 9, 1], [3.6, 15.6, 1.4], [4.35, 8.4, .9], [5.1, 15.4, 1.2]].map(([a, r, s]) => cyl('deeprock', out(a, r), 0, 0, s, -1, s * .95)),
];
export const shapeDeep = (h, x, z) => carve(h, x, z, DEEP);
export const offDeep = (x, z) => gap(DEEP, x, z) > DEEP.r + 12;

export function makeCurrents(saved) {
  const o = plain(saved), d = Array.isArray(o.back) ? o.back : [], fine = d.length === DOORS.length && d.every(v => v === 0 || v === 1) && d[4] === START[4];
  const s = {
    back: fine ? [...d] : [...START], still: !!o.still, open: !!o.open, save: () => ({ back: [...s.back], still: s.still, open: s.open }),
    turn(i) { if (!s.still) for (const k of WHEELS[i].turns) s.back[k] = 1 - s.back[k]; },
    // The way the water goes through a door, 1 forward or -1 back
    way: k => s.back[k] ? -1 : 1, leads: k => s.back[k] ? [...DOORS[k].on].reverse() : DOORS[k].on,
  };
  if (!fine) s.still = false; return s;
}
// The current in a door is faster than ERIS can swim or walk. It only ever helps or stops: nothing pushes ERIS sideways into a wall.
export const FAST = 5.2, flow = { state: null };                    // state: set by the view. Without one the water is still.
export function current(b) {
  const s = flow.state; if (!s || s.still || !b.diver || b.y > DEEP.y + TALL + .6 || gap(DEEP, b.x, b.z) > DEEP.r + 2) return;
  DOORS.forEach((d, k) => {
    const fx = Math.sin(d.yaw) * s.way(k), fz = Math.cos(d.yaw) * s.way(k), dx = b.x - d.x, dz = b.z - d.z, u = dx * fx + dz * fz, v = Math.abs(dx * fz - dz * fx); if (u < -2.4 || u > 3 || v > WIDE + .5) return;
    const k_ = smooth(-2.4, -1.4, u) * smooth(3, 1.8, u), least = FAST * k_, going = b.vx * fx + b.vz * fz; if (going < least) { b.vx += fx * (least - going); b.vz += fz * (least - going); }
  });
}
