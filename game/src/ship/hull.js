// The ship around the rooms, as seen through the windows and from the observatory: hull, roof, the cockpit's outside, and the tunnel into the observatory.
import * as T from 'three';
import ERIS from '../eris.js';
import { DOME, FLOOR, ROOMS, TALL, TUNNEL, WALLS, domeEdge } from './rooms.js';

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
  // The floor ends in a curve, where the turning floor of the observatory begins
  const v = [], N = 12, W = TUNNEL.w + .05, end = x => DOME.z - Math.sqrt(4.57 ** 2 - x * x), from = z0 - .25; for (let i = 0; i < N; i++) { const a = -W + 2 * W * i / N, b = a + 2 * W / N, y = FLOOR; v.push(a, y, from, a, y, end(a), b, y, end(b), a, y, from, b, y, end(b), b, y, from); }
  const f = new T.BufferGeometry(); f.setAttribute('position', new T.Float32BufferAttribute(v, 3)); f.computeVertexNormals(); add(g, f, mat('#59646f', { rough: .9, rim: .08 }));
}

// The cockpit from outside. Its windows are dark, and nothing shows what is behind them.
function cockpit(g) {
  const c = group(g, [-6.6, FLOOR, 0]); add(c, loft([[-16.52, 3.5, 3.9, .3, 1.55], [-13.7, 3.5, 3.9, .55, 1.55], [-12.35, 2.5, 2.7, .5, 1.2], [-11.6, 1.4, 1.4, .35, .95]]), shell());
  add(c, loft([[-13.95, 3.56, 1.25, .5, 2.72], [-13.62, 3.52, 1.25, .5, 2.68], [-12.42, 2.62, .95, .42, 2.02], [-12.28, 2.44, .85, .4, 1.96]]), pane());
  for (const x of [-.62, .62]) add(c, loft([[0, .1, .1, .02], [1.62, .1, .1, .02]]), shell(), [x * 1.15, 3.33, -13.72], [.6, x * -.18, 0]);
  add(c, loft([[-16.5, 3.62, .5, .1, .55], [-13.8, 3.62, .5, .1, .55], [-13.4, 3.3, .4, .1, .6]]), deep()); for (const s of [-1, 1]) { add(c, box(.05, .07, 2.3, .01), glow(), [s * 1.82, .95, -15.1]); add(c, box(.06, .5, .9, .02), dark(), [s * 1.76, 2.1, -15.6]); for (let i = 0; i < 4; i++) add(c, box(.05, .05, .84, .01), deep(), [s * 1.8, 1.93 + i * .115, -15.6]); }
  add(c, box(3.1, .12, .3, .04), deep(), [0, 3.5, -15.9]); add(c, cyl(.02, .035, 1.5, 5), dark(), [1.1, 4.2, -15.2]); add(c, new T.IcosahedronGeometry(.06, 0), warm(), [1.1, 4.97, -15.2]);
}

// Each block of the ship: x0, x1, z0, z1. The last one is what lies past the sealed door.
const BLOCKS = [...['charge', 'hall', 'nav', 'archive', 'bay'].map(id => { const r = ROOMS[id]; return [r.x0, r.x1, r.z0, r.z1]; }), [-.75, 2.6, -29.95, -26.05]];
export function buildHull(root, lamp) {
  const g = group(root, [0, 0, 0], 'hull');
  BLOCKS.forEach(([x0, x1, z0, z1], i) => {
    const w = x1 - x0 + 1, d = z1 - z0 + 1, c = group(g, [(x0 + x1) / 2, FLOOR, (z0 + z1) / 2]), W = w - .52, D = d - .52, roof = TALL + .2;
    const slab = (y0, y1, shrink, m, up) => { const a = [W, D, .3], b = [W - shrink, D - shrink, .3]; add(c, loft(up ? [[0, ...a], [y1 - y0, ...b]] : [[0, ...b], [y1 - y0, ...a]]), m, [0, y0, 0], [-PI / 2, 0, 0]); };
    slab(roof + .002, roof + .42, .9, shell(), true); slab(-1.5, -.302, 1.9, shell(), false); add(c, box(W * .5, .16, D * .5, .05), deep(), [0, roof + .46, 0]); add(c, box(W * .62, .24, D * .62, .08), deep(), [0, -1.58, 0]);
    for (const s of [-1, 1]) add(c, box(W * .3, .1, .5, .03), dark(), [W * .05, roof + .56, s * D * .13]); if (i === 5) add(c, new T.BoxGeometry(w - .55, TALL + .5, d - .6), plate(), [0, TALL / 2 - .05, 0]);
  });
  // Outer walls: bands along the top and bottom, posts at the corners. A band stops at the tunnel and at the cockpit.
  const bands = (x0, x1, z, out) => { for (const [y, h, m] of [[-.02, .5, deep()], [TALL - .1, .5, shell()]]) add(g, box(x1 - x0, h, .12, .03), m, [(x0 + x1) / 2, FLOOR + y, z + out * .05]); add(g, box(x1 - x0 - .3, .05, .06, .01), glow(), [(x0 + x1) / 2, FLOOR + .32, z + out * .06]); const n = Math.max(1, Math.round((x1 - x0) / 2.4)); for (const i of [0, n]) add(g, box(.18, TALL + .3, .16, .04), shell(), [x0 + .09 + (x1 - x0 - .18) * i / n, FLOOR + TALL / 2, z + out * .05]); };
  bands(-4.82, -1.4, -16.5, 1); bands(1.4, 12.5, -16.5, 1); bands(-16.5, -9.05, -17.5, 1); bands(-16.5, -9.3, -25, -1);
  for (const [x, z] of [[-16.3, -24.8], [-16.3, -17.7], [-8.82, -16.7], [12.3, -16.7], [12.3, -25.8], [-6.8, -37.8], [.8, -37.8], [-6.8, -30.4], [.8, -30.4]]) add(g, box(.56, TALL + .42, .56, .12), shell(), [x, FLOOR + TALL / 2, z]);
  for (let i = 0; i < 4; i++) { const x = 4.6 + i * 1.9; add(g, box(1.1, .5, .07, .02), dark(), [x, FLOOR + 3.18, -16.47]); for (let k = 0; k < 3; k++) add(g, box(1, .04, .06, .01), deep(), [x, FLOOR + 3.05 + k * .13, -16.43]); }
  add(g, box(2.1, 1.5, .1, .04), deep(), [-12.8, FLOOR + 1.75, -17.47]); for (let k = 0; k < 6; k++) add(g, box(1.8, .06, .1, .02), dark(), [-12.8, FLOOR + 1.2 + k * .22, -17.42]);
  // The spine that carries the rooms, down to the old cabin, and an aerial on the roof
  add(g, loft([[-34, 2.4, .8, .2, FLOOR - 1.9], [-17, 2.6, 1, .25, FLOOR - 1.9], [-10.6, 2.2, 1.1, .3, FLOOR - 1.75]]), deep()); for (const x of [-13, 8]) add(g, box(7, .5, 1.2, .12), deep(), [x * .62, FLOOR - 1.8, -21.2]);
  const mast = group(g, [-13.6, FLOOR + TALL + .55, -21.4]); add(mast, cyl(.05, .1, 2.2, 6), deep(), [0, 1.1, 0]); add(mast, cyl(1, .22, .4, 12, true), mat('#e2e7f0', { rough: .3, double: true }), [0, 1.75, .25], [.95, 0, 0]);
  cockpit(g); tunnel(g, lamp); return g;
}
// How deep a wall is drawn: two rooms share the gap between them, half each, so that nothing is there twice
export const depth = w => w.room !== 'neck' && WALLS.some(v => v !== w && v.room !== 'neck' && v.along === w.along && v.out === -w.out && Math.abs(v.at - w.at) < .6 && v.gaps.some(g => w.gaps.includes(g))) ? .248 : .5;
