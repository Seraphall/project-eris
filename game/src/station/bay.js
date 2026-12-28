// The wildlife bay: a round open deck where every friend that is home rests at once, each in the kind of place it likes.
//   nest for the big ones, two mats for small ones, a pool for swimmers, a perch for whatever flies, and a table for patients
// The front, which is open, faces +z. What the bay does is in rules.js.
import * as T from 'three';
import ERIS from '../eris.js';
import { bake } from '../living.js';
import { FEEDER } from './places.js';
import { SEATS } from './seats.js';

const { mat, add, group, loft, box, cyl } = ERIS, PI = Math.PI;
const shell = mat('#e2e7f0', { rough: .3, metal: .1, rim: .2 }), deep = mat('#a3abb8', { rough: .35, metal: .25 }), dark = mat('#2b3138', { rough: .85, rim: .3 }), glow = mat('#80c0ff', { glow: 1.1 }), amber = mat('#ffcf6a', { glow: 1.3 }), bronze = mat('#b98a4e', { rough: .45, metal: .35, rim: .3 }), water = mat('#4fbcc0', { rough: .15, glow: .25 }), cloth = mat('#e8674f', { rough: .9 });
export const R = 2.3, FLOOR = .17;
// What the nests are lined with and what the perch is cut from, which is whatever the planet has: [outer, inner, tufts, wood]
const LINED = { meadow: ['#c9a765', '#dcc084', '#e0a85c', '#8a6a4a'], forest: ['#2f5a5c', '#3f7f78', '#5ff0e0', '#4a4668'], coast: ['#c9b48c', '#e6cfae', '#e6a9b8', '#b9a58c'], sky: ['#cdbf98', '#f4efd6', '#fff3da', '#a8785a'], ice: ['#b8a898', '#efe6dc', '#ff9a5e', '#7a6458'], city: ['#6f7f45', '#93a552', '#ffd27a', '#8f5f4a'] };

function nest(g, [x, , z], r, [outer, inner, tuft]) {
  add(g, cyl(r, r * 1.06, .14, 11), mat(outer, { rough: 1 }), [x, FLOOR + .06, z]); add(g, new T.TorusGeometry(r * .88, r * .13, 4, 11), mat(outer, { rough: 1 }), [x, FLOOR + .15, z], [PI / 2, 0, .2]); add(g, cyl(r * .8, r * .8, .05, 9), mat(inner, { rough: 1 }), [x, FLOOR + .145, z]);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, d = r * (.86 + (i % 3) * .06); add(g, new T.ConeGeometry(.026, .15, 4), mat(tuft, { rough: .9, ...(i % 3 ? {} : { glow: .25 }) }), [x + Math.cos(a) * d, FLOOR + .22, z + Math.sin(a) * d], [Math.sin(a) * .9, 0, -Math.cos(a) * .9]); }
}

export function buildBay(g, planet = 'meadow') {
  const lined = LINED[planet] || LINED.meadow, wood = mat(lined[3], { rough: .9 });
  // Deck and ramp. The top of the ramp lies over the edge of the dark floor, so neither cuts through the other.
  add(g, cyl(R, R + .1, .5, 16), deep, [0, -.12, 0]); add(g, cyl(R - .1, R - .1, .06, 16), dark, [0, .14, 0]); add(g, new T.TorusGeometry(R + .03, .022, 4, 28, PI * .8), glow, [0, .07, 0], [PI / 2, 0, PI * .1]);
  const ramp = group(g, [.36, .089, R + .15]); ramp.rotation.x = .22; add(ramp, box(1.15, .07, .8, .02), shell); for (const z of [-.06, .1, .26]) add(ramp, box(.85, .02, .05, .005), dark, [0, .04, z]);
  // A wall that is high at the back and low at the sides, so that big animals can look out
  for (let i = -2; i <= 2; i++) {
    const a = i * .64, h = [1.85, 1.35, .72][Math.abs(i)], w = 1.3, p = group(g, [-Math.sin(a) * (R - .16), FLOOR, -Math.cos(a) * (R - .16)]); p.rotation.y = a;
    add(p, box(w, h, .1, .03), shell, [0, h / 2, 0]); add(p, box(w - .22, h * .34, .04, .01), deep, [0, h * .24, .05]); add(p, box(w - .1, .05, .13, .015), i ? deep : amber, [0, h, 0]);
    for (const s of [-1, 1]) add(p, box(.09, h + .1, .17, .02), deep, [s * w / 2, h / 2, 0]);
    if (!i) for (const [x, y, k] of [[-.13, .02, .1], [.13, .02, .1], [-.29, -.12, .09], [.29, -.12, .09], [0, -.23, .17]]) add(p, cyl(k, k, .04, 9), glow, [x, 1.5 + y, .07], [PI / 2, 0, 0]);
  }
  // The roof is a hand of five fingers held over the animals. Every second one is glass.
  const top = [0, 2.6, -R + .05], panes = []; add(g, box(.2, 2.6, .2, .05), deep, [0, 1.3, -R + .02]); add(g, cyl(.2, .26, .3, 8), shell, [0, 2.62, -R + .05]);
  for (let i = -2; i <= 2; i++) {
    const n = Math.abs(i), long = [2.75, 2.6, 2.2][n], wide = [1.32, 1.24, 1.02][n], p = group(g, top); p.rotation.set(-.1 + n * .035, i * .5, 0, 'YXZ'); add(p, box(.07, .09, long - .1, .02), deep, [0, -.06, long / 2]);
    if (n === 1) { panes.push([loft([[.12, .16, .025, .01], [long * .8, wide, .025, .01], [long, wide * .72, .025, .01]]), p]); const run = long * .7, out = wide / 2 - .08; for (const s of [-1, 1]) add(p, box(.04, .05, Math.hypot(run, out), .01), shell, [s * (out / 2 + .08), 0, .12 + run / 2], [0, s * Math.atan2(out, run), 0]); }
    else { add(p, loft([[.05, .2, .08, .03], [long * .8, wide, .07, .03], [long, wide * .7, .05, .02]]), shell); add(p, box(wide * .5, .03, .05, .008), amber, [0, -.05, long * .86]); }
  }
  nest(g, SEATS.nest, .92, lined); nest(g, SEATS.mat, .4, lined); nest(g, SEATS.mat2, .33, lined);
  // A pool in a raised rim, with a spout over it and stones to climb out on
  const [px, , pz] = SEATS.pool; add(g, cyl(.74, .8, .2, 10), shell, [px, FLOOR + .07, pz]); add(g, cyl(.62, .62, .03, 10), water, [px, FLOOR + .17, pz]); add(g, box(.09, .74, .09, .02), deep, [1.95, FLOOR + .37, -.72]); add(g, box(.36, .07, .1, .02), deep, [1.78, FLOOR + .73, -.68], [0, .3, 0]); add(g, cyl(.018, .03, .52, 6), water, [1.62, FLOOR + .44, -.63]);
  for (const [x, z, r] of [[.72, .1, .1], [.86, .24, .07], [1.78, .16, .11]]) add(g, new T.DodecahedronGeometry(r, 0), wood, [x, FLOOR + .06, z]);
  // The perch is a real branch, held by two clamps on the wall
  for (const [x, y, z, l, rz, ry] of [[.78, 1.42, -1.42, 1.5, 1.5, -.35], [1.2, 1.6, -1.2, .5, .7, .5], [.42, 1.58, -1.52, .4, -.6, 0]]) add(g, cyl(.028, .045, l, 5), wood, [x, y, z], [0, ry, rz]); add(g, box(.1, .14, .6, .02), deep, [.2, 1.4, -1.83]); add(g, box(.1, .14, .56, .02), deep, [1.27, 1.4, -1.46], [0, -.6, 0]);
  // The care table: a soft top and a scanning ring that travels along it
  const [tx, , tz] = SEATS.table; add(g, cyl(.17, .25, .46, 8), deep, [tx, FLOOR + .22, tz]); add(g, box(1.02, .1, .62, .04), shell, [tx, FLOOR + .48, tz]); add(g, box(.9, .06, .5, .025), mat('#6fa8b8', { rough: 1 }), [tx, FLOOR + .55, tz]);
  // A box of feed from the greenhouse on the deck beside the ramp, and a post with the partner's scarf and a light for each friend that is home
  const f = group(g, [FEEDER.x, FLOOR, FEEDER.z]); f.rotation.y = FEEDER.yaw; add(f, box(.8, .34, .5, .04), shell, [0, .17, 0]); add(f, box(.84, .05, .54, .02), deep, [0, .025, 0]); add(f, box(.84, .05, .54, .02), deep, [0, .34, 0]); add(f, box(.7, .02, .4, .008), dark, [0, .362, 0]); add(f, box(.34, .05, .03, .008), amber, [0, .2, .25]); for (const s of [-1, 1]) add(f, box(.03, .06, .22, .01), bronze, [s * .41, .22, 0]);
  [[-.24, -.07, '#f0a45c'], [-.04, .08, '#c98ae0'], [.2, -.06, '#8fc46a'], [-.24, .11, '#8fc46a'], [.01, -.1, '#f0a45c'], [.22, .11, '#c98ae0']].forEach(([x, z, c], i) => { const y = .41 + (i % 2) * .015; add(f, new T.IcosahedronGeometry(.075, 0), mat(c, { rough: .6 }), [x, y, z], [0, i, 0]); add(f, new T.ConeGeometry(.02, .1, 4), mat('#4f9150', { rough: .8 }), [x, y + .09, z]); });
  const post = group(g, [1.86, FLOOR, .78]); post.rotation.y = -.75; add(post, box(.11, 1.22, .11, .025), deep, [0, .61, 0]); add(post, box(.3, .5, .07, .025), shell, [0, 1.2, .03]); add(post, box(.05, .05, .2, .01), bronze, [0, .84, .1]); add(post, new T.TorusGeometry(.085, .028, 5, 9), cloth, [0, .74, .17], [.2, 0, 0]); add(post, new T.ConeGeometry(.07, .17, 3), cloth, [0, .61, .19], [PI + .1, 0, 0]);
  const spots = [0, 1, 2, 3].map(i => new T.Vector3(i % 2 ? .065 : -.065, i < 2 ? 1.29 : 1.13, .08).applyEuler(post.rotation).add(post.position)), places = panes.map(([q, p]) => [q, p.position.clone(), p.rotation.clone()]), yaw = post.rotation.y;
  bake(g);
  // What moves, lights up or is see-through stays out of the joined mesh
  const pane = ERIS.glass('#bff3ee'); for (const [q, at, r] of places) { const m = add(g, q, pane, at.toArray()); m.rotation.copy(r); m.castShadow = false; }
  const lamps = spots.map(p => { const l = group(g, p.toArray()); l.rotation.y = yaw; return add(l, cyl(.035, .035, .025, 6), dark, [0, 0, 0], [PI / 2, 0, 0]); });
  const ring = group(g, [tx, FLOOR + .5, tz], 'ring'); add(ring, new T.TorusGeometry(.4, .03, 5, 14, PI), shell, [0, 0, 0], [0, PI / 2, 0]); add(ring, new T.TorusGeometry(.365, .01, 4, 14, PI), glow, [0, 0, 0], [0, PI / 2, 0]); for (const o of [ring, ...lamps]) o.traverse(m => { m.castShadow = false; });
  const seats = Object.fromEntries(Object.entries(SEATS).map(([k, [x, y, z, a]]) => { const s = group(g, [x, FLOOR + y, z], k); s.rotation.y = a; return [k, s]; }));
  return {
    seats, top: 3.25,
    // home: how many friends rest here. patient: how far the one on the table reaches from its middle line, or 0. The ring opens wide enough to pass over it.
    update(t, home, patient, caring) { ring.visible = !caring; lamps.forEach((l, i) => { l.material = i < home ? amber : dark; }); const wide = Math.max(1, patient / .33); ring.scale.set(1, wide, wide); ring.position.x = tx + (patient ? Math.sin(t * .8) * .34 : -.44); },
  };
}
