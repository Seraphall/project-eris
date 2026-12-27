// The old cistern under Sedgemere's dry lake: where its pillars, walls and door stand. No rendering; cistern-view.js draws it. The lake itself is in thin.js.
// ERIS gets in by falling through the mud. The door only opens from the inside, and stays open after that.
import { DEPTH, LAKE, PILLARS, SHELF, into, spot } from './thin.js';

export const FLOOR = LAKE.y - DEPTH, WALL = LAKE.r - .75, DOOR = { ...spot(LAKE, LAKE.r + 1.5, 0), yaw: LAKE.way, wide: 1.35, tall: 2.5 }, POOL = { ...spot(LAKE, -1.4, -.4), r: 2.5, y: FLOOR + .13 };
export const GAUGE = spot(LAKE, -LAKE.r - 3.2, -.9), NOTE = { ...spot(LAKE, -LAKE.r - 3.1, 1.1), face: LAKE.way }, MARK = PILLARS[3];       // MARK: the pillar with the water lines on it
// The walls are as thick as the ground around them, so nothing falls in behind. Whoever breaks through right at the shore stands on top of them.
export const RIM = LAKE.y - .3, JAMBS = [-1, 1].map(k => ({ ...spot(LAKE, LAKE.r + .25, k * 2.2), yaw: LAKE.way, hx: .75, hz: 1.35 }));
// Two old buttresses against the hills, so that the top of the wall is no way around to the shelf
export const PROPS = [-2.05, 2.05].map(a => ({ ...spot(LAKE, Math.cos(a) * 8.5, Math.sin(a) * 8.5), yaw: LAKE.way + a, hx: .55, hz: 1.65, y1: LAKE.y + 3.4 }));
const wall = [...Array(24)].map((_, i) => (i + .5) / 24 * Math.PI * 2).filter(a => Math.cos(a) < Math.cos(.25)).map(a => ({ type: 'box', kind: 'cisternwall', ...spot(LAKE, Math.cos(a) * (WALL + .65), Math.sin(a) * (WALL + .65)), yaw: LAKE.way + a, hx: 1.16, hz: .95, y0: FLOOR - 1, y1: RIM }));
export const door = { type: 'box', kind: 'cisterndoor', x: DOOR.x, z: DOOR.z, yaw: DOOR.yaw, hx: 3.1, hz: .25, y0: FLOOR - 1, y1: LAKE.y };
export const cisternSolids = [
  ...PILLARS.flatMap(p => [{ type: 'cyl', kind: 'pillarhead', ...p, r: .96, y0: LAKE.y - .5, y1: LAKE.y + .06 }, { type: 'cyl', kind: 'cisternpillar', ...p, r: .42, y0: FLOOR - 1, y1: LAKE.y - .5 }]), ...wall, ...PROPS.map(p => ({ type: 'box', kind: 'cisternwall', ...p, y0: FLOOR - 1 })), ...JAMBS.map(j => ({ type: 'box', kind: 'cisternwall', ...j, y0: FLOOR - 1, y1: RIM })), door,
  { type: 'cyl', kind: 'raingauge', ...GAUGE, r: .45, y0: LAKE.y - .5, y1: LAKE.y + 1.95 }, { type: 'box', kind: 'stele', x: NOTE.x, z: NOTE.z, yaw: NOTE.face, hx: .55, hz: .2, y0: LAKE.y - .6, y1: LAKE.y + 1.75 },
];
// Is ERIS down there? And on the inside of the door?
export const below = b => { const { u, v, d } = into(LAKE, b.x, b.z); return b.y < LAKE.y - 1.5 && (d < LAKE.r + .5 || u > 0 && u < LAKE.r + 1.6 && Math.abs(v) < 2.3); };
export const atDoor = b => { const { u, v } = into(LAKE, b.x, b.z); return b.y < LAKE.y - 1.2 && Math.abs(v) < 2 && Math.abs(u - LAKE.r - 1.5) < 3.4; };
// The rain gauge: rain fills its tube in under a minute, and dry weather empties it again, slowly. level: 0 to 1
export const FILLS = 45, DRIES = 420;
export const makeCistern = saved => { const o = saved && typeof saved === 'object' ? saved : {}, s = { open: o.open === true, met: o.met === true, level: Number.isFinite(o.level) ? Math.min(1, Math.max(0, o.level)) : 0, rain(k, dt) { s.level = Math.min(1, Math.max(0, s.level + (k > .05 ? k * dt / FILLS : -dt / DRIES))); }, save: () => ({ open: s.open, met: s.met, level: Math.round(s.level * 100) / 100 }) }; return s; };
export { SHELF };
