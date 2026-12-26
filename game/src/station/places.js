// Where the field station's two buildings stand around the pod: the same on every planet, on the flat ground of the base.
// `face` is the way the front looks. No rendering, so levels and tests can use it.
export const PLACES = {
  greenhouse: { x: -5, z: -1.3, face: .75, hx: 1.78, hz: 1.2, tall: 2.35 },
  bay: { x: -2.9, z: -5.7, face: .4, hx: 1.65, hz: 1.05, tall: 2.2 },
};
// Solids for a planet's level. They stay off until the base has unfolded.
export const stationSolids = base => Object.entries(PLACES).map(([id, p]) => ({ type: 'box', kind: 'station', id, x: base.x + p.x, z: base.z + p.z, yaw: p.face, hx: p.hx, hz: p.hz, y0: base.y - 1, y1: base.y + p.tall, off: true }));
// Is a spot clear of the buildings and the ground in front of them? For keeping plants out. The workshop stood on the last spot before it moved to the ship.
// That stays open, because plants are strewn by chance in a fixed order, and filling it would move everything else on every planet.
const CLEAR = [...Object.values(PLACES), { x: 2, z: -5.5 }];
export const offStation = (base, x, z) => CLEAR.every(p => Math.hypot(x - base.x - p.x, z - base.z - p.z) > 2.4);
// The stone around a door that listens, see ../listening.js. at: { x, z, y, yaw }
export const nicheSolid = at => ({ type: 'box', kind: 'niche', x: at.x, z: at.z, yaw: at.yaw, hx: 1.7, hz: 1, y0: at.y - .8, y1: at.y + 3.1 });
