// The ship around the rooms, as seen through the windows and from the observatory: hull, roof, the cockpit's outside, and the tunnel into the observatory.
import * as T from 'three';
import ERIS from '../eris.js';
import { DOME, FLOOR, HATCH, ROOMS, TALL, TUNNEL, WALLS, domeEdge } from './rooms.js';

const { mat, add, group, loft, box, cyl } = ERIS, PI = Math.PI;
const shell = () => mat('#e2e7f0', { rough: .35, metal: .1, rim: .2 }), deep = () => mat('#a3abb8', { rough: .4, metal: .25 }), dark = () => mat('#23262b', { rough: .85, rim: .25 }), glow = () => mat('#80c0ff', { glow: 1.1 }), warm = () => mat('#ffcf86', { glow: 1 });
const plate = () => mat('#b9c3cf', { rough: .7, rim: .1 }), pane = () => mat('#0d1a20', { rough: .15, rim: .8 });

// The outline of the tunnel, up one side and down the other, `out` further out than the inside of its wall
function outline(out) {
  const { w, y1, x2, y2 } = TUNNEL, a = [], side = [[w + out, -.02], [w + out, y1 + out * .4], [x2 + out * .4, y2 + out], [0, y2 + out]];
  for (let i = 0; i < 3; i++) { const [p, q] = [side[i], side[i + 1]], n = i ? 5 : 12; for (let k = 0; k < n; k++) a.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); }
  return [...a, side[3], ...a.map(([x, y]) => [-x, y]).reverse()];
}
// One skin of the tunnel, from the wall of the navigation room to the glass, cut to the shape of the dome
function skin(points, z0, inward) {
  const v = []; for (let i = 0; i + 1 < points.length; i++) { const [a, b] = inward ? [points[i], points[i + 1]] : [points[i + 1], points[i]], at = ([x, y], z) => [x, FLOOR + y, z], A = at(a, z0), B = at(b, z0), C = at(b, domeEdge(b[0], b[1])), D = at(a, domeEdge(a[0], a[1])); v.push(...A, ...B, ...C, ...A, ...C, ...D); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
}
const pipe = (points, r, n = 6) => new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), false, 'catmullrom', 0), points.length * 2, r, n);

function tunnel(g, lamp) {
  const z0 = ROOMS.neck.z0 - .02, inside = outline(0), middle = outline(.08);
  add(g, skin(inside, z0, true), plate()); add(g, skin(outline(.16), z0, false), shell()); add(g, pipe(middle.map(([x, y]) => [x, FLOOR + y, domeEdge(x, y)]), .13, 8), shell());
  for (const z of [-16.1, -15.62]) add(g, pipe(outline(-.015).filter(([, y]) => y > .1).map(([x, y]) => [x, FLOOR + y, z]), .028, 5), lamp).castShadow = false;
  for (const s of [-1, 1]) add(g, box(.05, .16, 1), dark(), [s * (TUNNEL.w - .02), FLOOR + .08, z0 + .45]);
  // The floor ends in a curve, where the round floor of the observatory begins
  const v = [], N = 12, W = TUNNEL.w + .05, end = x => DOME.z - Math.sqrt(4.57 ** 2 - x * x), from = z0 - .25; for (let i = 0; i < N; i++) { const a = -W + 2 * W * i / N, b = a + 2 * W / N, y = FLOOR; v.push(a, y, from, a, y, end(a), b, y, end(b), a, y, from, b, y, end(b), b, y, from); }
  const f = new T.BufferGeometry(); f.setAttribute('position', new T.Float32BufferAttribute(v, 3)); f.computeVertexNormals(); add(g, f, mat('#59646f', { rough: .9, rim: .08 }));
}

// A ring of a loft between two others
const between = (rings, z) => { const i = Math.max(1, rings.findIndex(r => r[0] >= z)), [a, b] = [rings[i - 1], rings[i]], k = (z - a[0]) / (b[0] - a[0]); return a.map((v, n) => v + (b[n] - v) * k); };
// A flat piece with this outline. flat: the points are [x, z] and it lies level, otherwise they are [z, y] and it stands upright.
function sheet(points, thick, flat) { const s = new T.Shape(points.map(([a, b]) => new T.Vector2(a, flat ? -b : b))), g = new T.ExtrudeGeometry(s, { depth: thick - .12, bevelSize: .1, bevelThickness: .06, bevelSegments: 1 }).translate(0, 0, .06 - thick / 2); return flat ? g.rotateX(-PI / 2) : g.rotateY(-PI / 2); }

// The bow, with the cockpit. Its windows are dark, and nothing shows what is behind them.
function bow(g) {
  const nose = [[-52, 1.2, 1, .3, 1.75, .8], [-49.3, 3.4, 2.8, .8, 2.15, .74], [-45, 5.9, 5.1, 1.4, 2.85, .72], [-40.8, 7.7, 7.2, 1.7, 3.5, .74], [-38, 8.3, 8.1, 1.3, 3.72, .86]]; add(g, loft(nose), shell());
  const glass = [[-46.9, 1.7, .5, .15, 4.42, .8], [-45.4, 3, 1.5, .5, 4.95, .72], [-42.4, 4.5, 2, .7, 6.12, .7], [-40.6, 4.5, 1.6, .6, 6.75, .72], [-39.4, 4, .9, .3, 7.05, .8]]; add(g, loft(glass), pane());
  for (const z of [-46.6, -45.3, -43.9, -42.4, -40.7, -39.5]) { const r = between(glass, z), k = .09; add(g, loft([-1, 1].map(s => [z + s * .08, r[1] + k, r[2] + k, r[3], r[4], r[5]])), shell()); }
  add(g, loft([[-46.8, .16, .1, .03, 4.72], [-45.35, .16, .1, .03, 5.74], [-42.4, .16, .1, .03, 7.16], [-39.5, .16, .1, .03, 7.56]]), shell());
  for (const s of [-1, 1]) { add(g, pipe([[-49.3, 1.7], [-45, 2.95], [-40.8, 3.85], [-38, 4.15]].map(([z, x]) => [s * (x + .01), 1.75, z]), .06, 5), glow()); add(g, box(.5, .7, 1.7, .12), deep(), [s * 3.72, 2.3, -40.3]); for (let i = 0; i < 4; i++) add(g, box(.1, .5, .16, .02), dark(), [s * 3.98, 2.3, -40.9 + i * .4]); }
  add(g, cyl(.05, .08, 2, 6), deep(), [0, 1.75, -52.7], [PI / 2, 0, 0]); add(g, new T.IcosahedronGeometry(.1, 0), warm(), [0, 1.75, -53.7]);
}
// Faces between rectangles that lie level, each [x0, x1, z0, z1, y], from the outside of a shape up, over its top and down into a hole
export function steps(list) {
  const v = [], at = ([x0, x1, z0, z1, y]) => [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]];
  for (let i = 0; i + 1 < list.length; i++) { const a = at(list[i]), b = at(list[i + 1]); for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; v.push(...a[k], ...b[k], ...b[n], ...a[k], ...b[n], ...a[n]); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
}
export const hatchAt = (out, y) => [HATCH.x - HATCH.half - out, HATCH.x + HATCH.half + out, HATCH.z - HATCH.half - out, HATCH.z + HATCH.half + out, FLOOR + y];
// The doors in the roof of the pod bay, which slide apart into the roof. Returns a function that opens them, from 0 to 1.
export function buildHatch(root) {
  const g = group(root, [HATCH.x, FLOOR + 4.1, HATCH.z], 'hatch'), h = HATCH.half, doors = [-1, 1].map(s => { const d = group(g); add(d, box(h * 2, .2, h, .03), shell(), [0, 0, s * h / 2]); for (const y of [-.11, .11]) { add(d, box(h * 1.7, .04, h * .62, .015), deep(), [0, y, s * h * .54]); add(d, box(h * 1.7, .03, .06, .008), warm(), [0, y, s * .16]); } return d; });
  return k => doors.forEach((d, i) => { d.position.z = (i ? 1 : -1) * k * (h - .04); });
}
// The engines under the wings, pointing back past the observatory
function engine(g, s) {
  const e = group(g, [s * 10.6, 1.35, 0]), along = [PI / 2, 0, 0]; add(e, loft([[-28.4, 2, 1.6, .5, .1], [-26.6, 3.1, 2.9, .9, 0], [-18, 3.3, 3.1, .95, 0], [-15.6, 2.5, 2.5, .8, 0]]), shell()); add(e, loft([[-28.5, 1.5, 1.1, .35, .1], [-28.3, 1.5, 1.1, .35, .1]]), dark());
  for (const z of [-25.4, -21.6, -18.2]) add(e, loft([[z - .2, 3.36, 3.16, .97], [z + .2, 3.36, 3.16, .97]]), deep()); add(e, cyl(1.32, .95, 1.5, 14, true), mat('#23262b', { rough: .85, rim: .25, double: true }), [0, 0, -14.95], along); add(e, cyl(.93, .93, .08, 14), glow(), [0, 0, -15.3], along); add(e, new T.TorusGeometry(1.32, .07, 5, 18), deep(), [0, 0, -14.2]);
}

// The stern, tucked in under the observatory: a collar where the body ends, the main engine, and lit portholes along the sides
function stern(g) {
  const along = [PI / 2, 0, 0]; add(g, loft([[-8.2, 7.9, 3.6, 1.1, 1.5], [-7.7, 7.75, 3.5, 1.1, 1.53]]), shell()); add(g, loft([[-5.5, 5.75, 2.85, .9, 1.7], [-4.9, 5.2, 2.6, .85, 1.75], [-4.5, 3.6, 2.1, .7, 1.75]]), shell()); add(g, loft([[-4.6, 3.1, 1.7, .6, 1.75], [-4.44, 3.1, 1.7, .6, 1.75]]), dark());
  for (const s of [-1, 1]) { const x = s * .82; add(g, cyl(.7, .48, 1.1, 12, true), mat('#23262b', { rough: .85, rim: .25, double: true }), [x, 1.75, -3.95], along); add(g, cyl(.5, .5, .06, 12), glow(), [x, 1.75, -4.3], along); add(g, new T.TorusGeometry(.7, .05, 5, 16), deep(), [x, 1.75, -3.4]); }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const z = -14.6 + i * 1.5, w = [5.55, 5.07, 4.62, 4.265][i]; add(g, box(.12, .3, .7, .03), warm(), [s * w, 1.45, z], [0, s * (i < 2 ? -.31 : -.235), 0]); }
}

// Each block of the ship: x0, x1, z0, z1. The last one is closed: the twin, on the other side of the hall, of what lies past the sealed door.
const BLOCKS = [...['charge', 'hall', 'nav', 'archive', 'bay'].map(id => { const r = ROOMS[id]; return [r.x0, r.x1, r.z0, r.z1]; }), (({ x0, x1, z0, z1 }) => [x0 + .25, x1, z0, z1])(ROOMS.beyond), [-5.6, -2.25, -29.95, -26.05]];
export function buildHull(root, lamp) {
  const g = group(root, [0, 0, 0], 'hull');
  BLOCKS.forEach(([x0, x1, z0, z1], i) => {
    const w = x1 - x0 + 1, d = z1 - z0 + 1, c = group(g, [(x0 + x1) / 2, FLOOR, (z0 + z1) / 2]), W = w - .52, D = d - .52, roof = TALL + .2;
    const slab = (y0, y1, shrink, m, up) => { const a = [W, D, .3], b = [W - shrink, D - shrink, .3]; add(c, loft(up ? [[0, ...a], [y1 - y0, ...b]] : [[0, ...b], [y1 - y0, ...a]]), m, [0, y0, 0], [-PI / 2, 0, 0]); };
    const bay = i === 4; if (bay) { const X = c.position.x, Z = c.position.z, R = (s, y) => [X - (W - s) / 2, X + (W - s) / 2, Z - (D - s) / 2, Z + (D - s) / 2, FLOOR + y]; add(g, steps([R(0, roof + .002), R(.9, roof + .42), hatchAt(0, roof + .42), hatchAt(0, TALL)]), shell()); add(g, steps([hatchAt(.42, roof + .4), hatchAt(.34, roof + .6), hatchAt(.04, roof + .6), hatchAt(.04, roof + .3)]), deep()); for (const s of [-1, 1]) add(g, box(.07, .04, HATCH.half * 1.7, .01), warm(), [HATCH.x + s * (HATCH.half + .19), FLOOR + roof + .61, HATCH.z]); }       // the drop pod leaves through this one
    else slab(roof + .002, roof + .42, .9, shell(), true); slab(-1.1, -.302, 1.4, shell(), false); if (i !== 1 && !bay) add(c, box(W * .5, .16, D * .5, .05), deep(), [0, roof + .46, 0]);
    if (i > 2 && !bay) for (const s of [-1, 1]) add(c, box(W * .3, .1, .5, .03), dark(), [W * .05, roof + .56, s * D * .13]); if (i > 5) add(c, new T.BoxGeometry(w - .55, TALL + .5, d - .6), plate(), [0, TALL / 2 - .05, 0]);
  });
  // The body under the rooms, from the bow to the stern below the observatory, and a ridge along the roof
  add(g, loft([[-38.4, 8.2, 4.1, 1.2, 1.4], [-30, 9.4, 4.5, 1.3, 1.2], [-26, 12.6, 4.6, 1.3, 1.15], [-17, 12.6, 4.4, 1.3, 1.25], [-12, 9.4, 3.9, 1.1, 1.3], [-7.4, 7.2, 3.2, 1, 1.55], [-5, 5, 2.4, .8, 1.75]]), deep()); stern(g);
  const top = FLOOR + TALL + .55; add(g, loft([[-39.2, 2.2, .5, .15, top - .1], [-36, 3.2, .9, .3, top], [-30, 3.2, .9, .3, top], [-26, 3.8, 1.2, .4, top + .1], [-19, 3.2, 1, .35, top], [-17, 2, .4, .15, top - .15]]), shell()); for (const [z, y, lean] of [[-34, .46, 0], [-31, .46, 0], [-28, .595, -.062], [-25, .685, .029], [-22, .6, .029]]) add(g, box(1.5, .1, 1.4, .03), dark(), [0, top + y, z], [lean, 0, 0]);
  // Plates and small lights on the roof of the navigation room
  const flat = FLOOR + TALL + .62; for (const q of [-1, 1]) { for (const z of [-24.1, -22, -19.9, -18.3]) add(g, box(2.3, .012, .045, .003), dark(), [q * 3.95, flat, z]); add(g, box(.045, .012, 7.2, .003), dark(), [q * 4, flat, -21.1]); add(g, box(.7, .09, .5, .03), deep(), [q * 4.6, flat + .03, -20.9]); for (let i = 0; i < 3; i++) add(g, box(.56, .03, .06, .01), dark(), [q * 4.6, flat + .08, -21.05 + i * .15]); add(g, box(1.7, .03, .05, .01), glow(), [q * 3.95, flat, -17.42]); for (const z of [-19.1, -23]) add(g, cyl(.05, .07, .06, 8), warm(), [q * 3.05, flat + .02, z]); }
  // Wings: a long edge sweeping back from the bow, tips past the rooms, a fin on each, and the engines below
  for (const s of [-1, 1]) {
    const m = p => s < 0 ? p.map(([x, z]) => [-x, z]).reverse() : p; add(g, sheet(m([[3.6, -37.6], [5.2, -36.4], [15.4, -26.2], [15.4, -25.4], [3.6, -25.4]]), 1, true), shell(), [0, FLOOR - .72, 0]); add(g, sheet(m([[15.3, -26], [21.5, -18.2], [21.5, -15], [19.4, -15], [15.3, -17]]), .5, true), shell(), [0, FLOOR - .62, 0]);
    add(g, sheet(m([[17.4, -21.6], [20.6, -17.8], [20.6, -16.2], [17.4, -17]]), .56, true), deep(), [0, FLOOR - .62, 0]); add(g, box(.12, .12, 3, .03), glow(), [s * 21.55, FLOOR - .62, -16.6]);
    add(g, sheet([[-24.6, 7.7], [-20.4, 11.6], [-17.6, 11.6], [-16.8, 7.7]], .36, false), shell(), [s * 13.6, 0, 0], [0, 0, 0]); add(g, sheet([[-19.6, 8.4], [-18.7, 11.1], [-17.8, 11.1], [-17.2, 8.4]], .44, false), deep(), [s * 13.6, 0, 0]); add(g, new T.IcosahedronGeometry(.1, 0), warm(), [s * 13.6, 11.7, -17.8]); engine(g, s);
    add(g, box(.08, .12, 7.4, .02), glow(), [s * 4.5, 1.7, -33.9]);
  }
  // Outer walls: bands along the top and bottom, posts at the corners. A band stops at the tunnel.
  const bands = (x0, x1, z, out) => { for (const [y, h, m] of [[-.02, .5, deep()], [TALL - .1, .5, shell()]]) add(g, box(x1 - x0, h, .12, .03), m, [(x0 + x1) / 2, FLOOR + y, z + out * .05]); add(g, box(x1 - x0 - .3, .05, .06, .01), glow(), [(x0 + x1) / 2, FLOOR + .32, z + out * .06]); const n = Math.max(1, Math.round((x1 - x0) / 2.4)); for (const i of [0, n]) add(g, box(.18, TALL + .3, .16, .04), shell(), [x0 + .09 + (x1 - x0 - .18) * i / n, FLOOR + TALL / 2, z + out * .05]); };
  for (const [a, b] of [[1.4, 5.7], [5.75, 15.5]]) { bands(a, b, -16.5, 1); bands(-b, -a, -16.5, 1); }
  for (const s of [-1, 1]) for (const [x, z] of [[15.3, -25.8], [15.3, -16.7], [3.8, -30.4]]) add(g, box(.56, TALL + .42, .56, .12), shell(), [s * x, FLOOR + TALL / 2, z]);
  for (let i = 0; i < 4; i++) { const x = 7.6 + i * 1.9; add(g, box(1.1, .5, .07, .02), dark(), [x, FLOOR + 3.18, -16.47]); for (let k = 0; k < 3; k++) add(g, box(1, .04, .06, .01), deep(), [x, FLOOR + 3.05 + k * .13, -16.43]); }
  for (const x of [-12.6, -8.6]) { add(g, box(2.1, 1.5, .1, .04), deep(), [x, FLOOR + 1.75, -16.47]); for (let k = 0; k < 6; k++) add(g, box(1.8, .06, .1, .02), dark(), [x, FLOOR + 1.2 + k * .22, -16.42]); }
  const mast = group(g, [-9.2, FLOOR + TALL + .55, -21.4]); add(mast, cyl(.05, .1, 1.7, 6), deep(), [0, .85, 0]); add(mast, cyl(1, .22, .4, 12, true), mat('#e2e7f0', { rough: .3, double: true }), [0, 1.3, .25], [.95, 0, 0]);
  bow(g); tunnel(g, lamp); return g;
}
// How deep a wall is drawn: two rooms share the gap between them, half each, so that nothing is there twice
export const depth = w => w.room !== 'neck' && WALLS.some(v => v !== w && v.room !== 'neck' && v.along === w.along && v.out === -w.out && Math.abs(v.at - w.at) < .6 && v.gaps.some(g => w.gaps.includes(g))) ? .248 : .5;
