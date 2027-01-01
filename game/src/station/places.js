// Where the field station's two buildings stand around the pod: the same on every planet, on the flat ground of the base.
// `face` is the way the front looks. No rendering, so levels and tests can use it.
export const PLACES = {
  greenhouse: { x: -5, z: -1.3, face: .75, hx: 1.78, hz: 1.2, tall: 2.35 },
  bay: { x: -.8, z: -5.9, face: .5, r: 2.3 },
};
export const FEEDER = { x: 1.24, z: 1.22, yaw: Math.PI - .35 };       // the box of feed on the bay's deck, beside the ramp, with its front toward the animals
// Solids for a planet's level. They stay off until the base has unfolded.
const DECK = .17;       // ERIS can step up onto the bay's deck and walk between the animals
export function stationSolids(base) {
  const one = (id, p, o) => { const c = Math.cos(p.face), n = Math.sin(p.face), { x = 0, z = 0, yaw = 0, tall, ...rest } = o; return { kind: 'station', id, x: base.x + p.x + x * c + z * n, z: base.z + p.z - x * n + z * c, yaw: p.face + yaw, y0: base.y - 1, y1: base.y + tall, off: true, ...rest }; };
  const { greenhouse: g, bay: b } = PLACES, wall = i => { const a = i * .64; return one('bay', b, { type: 'box', x: -Math.sin(a) * 2.14, z: -Math.cos(a) * 2.14, yaw: a, hx: .66, hz: .08, tall: DECK + [1.85, 1.35, .72][Math.abs(i)] }); };
  return [one('greenhouse', g, { type: 'box', hx: g.hx, hz: g.hz, tall: g.tall }), one('bay', b, { type: 'cyl', r: b.r, tall: DECK }), ...[-2, -1, 0, 1, 2].map(wall),
    one('bay', b, { type: 'cyl', x: -1.02, z: -.5, r: .9, tall: DECK + .9 }), one('bay', b, { type: 'cyl', x: 1.25, z: -.42, r: .74, tall: DECK + .5 }), one('bay', b, { type: 'box', x: .16, z: -1.12, hx: .5, hz: .3, tall: DECK + .7 }), one('bay', b, { type: 'cyl', x: 1.86, z: .78, r: .12, tall: DECK + 1.4 }), one('bay', b, { type: 'box', x: FEEDER.x, z: FEEDER.z, yaw: FEEDER.yaw, hx: .4, hz: .25, tall: DECK + .42 })];
}
// The way to the bay's table for somebody who carries a patient. The nest and the pool leave a narrow gap in front of it, so ERIS goes to the middle of the open side first,
// and from the far side of the box of feed it goes around the front of that.
// p: where ERIS is. Returns the next place to go to and what is left of the way to the table in metres, the way it faces there, and open: is that side of the bay in reach from here?
const GAP = .195, STAND = -.53, ENTRY = .75, ROUND = { x: .5, z: 2.05 };
export function toTable(base, p) {
  const { bay: b } = PLACES, c = Math.cos(b.face), n = Math.sin(b.face), dx = p.x - base.x - b.x, dz = p.z - base.z - b.z, x = dx * c - dz * n, z = dx * n + dz * c, aside = Math.abs(x - GAP), straight = aside < .07 + (z - STAND) * .45, far = !straight && x > .62 && (z > 1.1 || x > 1.7), [gx, gz] = far ? [ROUND.x, ROUND.z] : [GAP, straight ? STAND : ENTRY];
  return { x: base.x + b.x + gx * c + gz * n, z: base.z + b.z - gx * n + gz * c, left: Math.hypot(aside, z - STAND), straight, yaw: b.face + Math.PI, open: z > .2 || aside < .4 && z > STAND - .15 };
}
// Is a spot clear of the buildings and the ground in front of them? For keeping plants out. The bay used to stand on the second spot, and the workbench on the third.
// Those stay as they were, because plants are strewn by chance in a fixed order, and moving a spot would move everything else on every planet.
const CLEAR = [PLACES.greenhouse, { x: -2.9, z: -5.7 }, { x: 2, z: -5.5 }];
export const offStation = (base, x, z) => CLEAR.every(p => Math.hypot(x - base.x - p.x, z - base.z - p.z) > 2.4);
// The bay stands across the gap between the last two, so whatever is strewn there is taken out again afterward: off the deck, and out of the way of the ramp
export function offBay(base, x, z) { const { bay: b } = PLACES, dx = x - base.x - b.x, dz = z - base.z - b.z, c = Math.cos(b.face), n = Math.sin(b.face), side = dx * c - dz * n, front = dx * n + dz * c; return Math.hypot(dx, dz) > b.r + .5 && !(Math.abs(side - .36) < 1.4 && front > 0 && front < 4.8); }
// The stone around a door that listens, see ../listening.js. at: { x, z, y, yaw }
export const nicheSolid = at => ({ type: 'box', kind: 'niche', x: at.x, z: at.z, yaw: at.yaw, hx: 1.7, hz: 1, y0: at.y - .8, y1: at.y + 3.1 });
