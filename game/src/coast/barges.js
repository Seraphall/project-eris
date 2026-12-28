// The barges on the coast: slow, sealed ships that carried cargo between the worlds and landed on water. One lies on the beach and one on the sea floor.
import * as T from 'three';
import ERIS from '../eris.js';
import { merge } from '../living.js';

const { mat, add, group, loft, box, cyl } = ERIS, PI = Math.PI, SIDE = [0, PI / 2, 0], FLAT = [PI / 2, 0, 0];
const cap = () => mat('#a5adb0', { rough: .9, rim: .2, pulse: true }), green = () => mat('#5f9f93', { rough: .5, metal: .35, rim: .35 }), greenIn = () => mat('#3f7a74', { rough: .5, metal: .35, rim: .2, double: true }), glyph = () => mat('#ffd08a', { glow: 1.1 }), dark = () => mat('#30363d', { rough: 1, rim: 0 });
const burnt = () => mat('#38302c', { rough: 1, rim: .1, pulse: true }), soot = () => mat('#4b413a', { rough: 1, rim: 0 });

// What every barge shares. Bow toward +x. A sealed hull on a burnt belly, floats to land on water, and engines at the stern.
function vessel(h, hull, { k = 1, engines = [-1, 1], floats = [-1, 1], metal = green, inner = greenIn } = {}) {
  const at = r => r.map(([x, ...o]) => [x * k, ...o]);
  add(h, loft(at([[-3.5, 1.7, .9, .25, .15], [-2.6, 2.5, 1.2, .3, .05], [2, 2.5, 1.2, .3, .05], [3, 1.8, 1, .3, .12], [3.65, .8, .55, .2, .28]])), hull, [0, 0, 0], SIDE);
  add(h, loft(at([[-3.35, 1.8, .5, .19, -.27], [-2.5, 2.66, .74, .3, -.32], [2, 2.66, .74, .3, -.32], [3.05, 2.02, .82, .3, -.16], [3.8, .92, .66, .24, .14]])), burnt(), [0, 0, 0], SIDE);        // the belly, burnt by coming down through the air
  const seams = [], licks = []; for (let i = 0; i < 6; i++) seams.push([box(.07, .5, 2.8, .1), [(-2.2 + i * .82) * k, -.42, 0]]); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const l = .26 + (i * 5 % 4) * .1 + (i > 5 ? .12 : 0), w = .62 + (i * 3 % 4) * .1; licks.push([loft([[0, w, .03, .01], [l * .6, w * .8, .03, .01], [l, w * .3, .03, .01]]), [(-2.1 + i * .52) * k, -.02, s * 1.24], [-PI / 2, s * -.3, 0]]); }
  add(h, merge(seams), soot()); add(h, merge(licks), soot());
  for (const s of floats) { add(h, loft(at([[-2.3, .2, .16, .05, .06], [-1.8, .46, .4, .13], [1.7, .46, .4, .13], [2.4, .14, .14, .04, .12]])), metal(), [0, -.18, s * 1.72], SIDE); for (const x of [-1.4, 1.3]) add(h, box(.16, .12, .7, .03), hull, [x * k, .02, s * 1.42], [s * .3, 0, 0]); }
  for (const s of engines) engine(group(h, [-3.45 * k, .2, s * .52]), metal, inner);
}
function engine(g, metal = green, inner = greenIn) { add(g, cyl(.24, .3, .4, 10), dark(), [-.05, 0, 0], [0, 0, PI / 2]); add(g, cyl(.24, .46, .6, 10, true), inner(), [-.45, 0, 0], [0, 0, -PI / 2]); add(g, new T.TorusGeometry(.46, .05, 5, 16), metal(), [-.75, 0, 0], [0, PI / 2, 0]); add(g, cyl(.27, .27, .03, 10), burnt(), [-.36, 0, 0], [0, 0, PI / 2]); }
function dish(g) { add(g, cyl(.05, .08, .42, 6), cap(), [0, .2, 0]); const d = group(g, [0, .5, 0]); d.rotation.set(0, PI / 2, 0); const t = group(d); t.rotation.x = -.45; add(t, cyl(.36, .1, .2, 12, true), greenIn(), [0, 0, .1], FLAT); add(t, new T.TorusGeometry(.36, .035, 5, 16), green(), [0, 0, .2]); add(t, cyl(.11, .06, .1, 8), cap(), [0, 0, -.02], FLAT); add(t, cyl(.014, .014, .3, 5), cap(), [0, 0, .13], FLAT); add(t, new T.OctahedronGeometry(.07, 0), glyph(), [0, 0, .28]); }

export function bargeModel(g) {
  const hull = mat('#7d7468', { rough: .9, rim: .15, pulse: true }), h = group(g, [0, .62, 0]); h.rotation.set(.1, 0, .04); vessel(h, hull);
  add(h, box(5.6, .12, 2.6, .03), green(), [-.35, .64, 0]);
  const lid = q => { add(q, new T.SphereGeometry(.84, 14, 4, 0, PI * 2, 0, PI / 2), green()).scale.y = .42; add(q, new T.TorusGeometry(.84, .07, 5, 18), cap(), [0, 0, 0], FLAT); add(q, cyl(.16, .2, .12, 8), cap(), [0, .36, 0]); add(q, cyl(.78, .78, .04, 14), greenIn(), [0, 0, 0]); add(q, cyl(.3, .3, .06, 8), cap(), [0, -.02, 0]); };
  [-2.1, -.2, 1.7].forEach((x, i) => {
    add(h, cyl(.82, .82, .62, 14, true), greenIn(), [x, .97, 0]); add(h, new T.TorusGeometry(.84, .05, 5, 18), green(), [x, 1.26, 0], FLAT);
    for (const s of [-1, 1]) add(h, new T.OctahedronGeometry(.13, 0), glyph(), [x, .98, s * .84]).scale.set(1, 1.6, .4);
    if (i) { lid(group(h, [x, 1.32, 0])); for (let n = 0; n < 4; n++) { const a = n * PI / 2 + PI / 4; add(h, box(.14, .26, .1, .02), cap(), [x + Math.sin(a) * .88, 1.27, Math.cos(a) * .88], [0, a, 0]); } }
    else { add(h, cyl(.815, .815, .04, 14), mat('#cfc3a2', { rough: 1, rim: 0 }), [x, .76, 0]); const hinge = group(h, [x - .84, 1.32, 0]); hinge.rotation.z = 1.75; lid(group(hinge, [.84, 0, 0])); }       // open, with the dried scale of the water inside
  });
  dish(group(h, [2.95, .58, 0]));       // hears the beacon
}
// One that came down too hard: the cover of its hold is torn open over a load of glass bells, and an engine has come off
export function sunkModel(g) {
  const hull = mat('#5d6f6c', { rough: .95, rim: .2, pulse: true }), weed = mat('#6d9a5c', { rough: .9, rim: .3 }), bell = mat('#9fe0d8', { rough: .1, glow: .35, rim: .8 }), old = () => mat('#4f8078', { rough: .7, metal: .2, rim: .25 }), oldIn = () => mat('#3a625d', { rough: .7, metal: .2, rim: .2, double: true }), h = group(g, [0, .42, 0]); h.rotation.set(.16, 0, -.12);
  vessel(h, hull, { k: .78, engines: [1], floats: [-1], metal: old, inner: oldIn }); add(h, box(4, .08, 2.1, .03), dark(), [-.2, .64, 0]);
  for (const x of [-2, -1, 0, 1]) add(h, new T.TorusGeometry(1, .06, 4, 14, x === 0 ? PI * .62 : PI), old(), [x, .64, 0], [0, PI / 2, 0]);       // ribs of the cargo hold; the cover is torn off toward the bow
  for (const [x, l, a, b] of [[-1.5, .96, 0, PI], [-.5, .96, PI * .52, PI * .48]]) add(h, new T.CylinderGeometry(1.02, 1.02, l, 12, 1, true, a, b), oldIn(), [x, .64, 0], [0, 0, PI / 2]);
  for (const [x, z, k] of [[-.55, .3, .85], [.45, -.32, 1], [.5, .5, .75], [1.35, .05, 1]]) { add(h, new T.SphereGeometry(.4 * k, 9, 6, 0, PI * 2, 0, PI * .55), bell, [x, .72, z]); add(h, new T.TorusGeometry(.4 * k, .04, 4, 14), old(), [x, .7, z], FLAT); }
  for (const [x, z, a] of [[1.9, 2, .9], [-.5, 2.3, 2]]) add(g, new T.SphereGeometry(.38, 9, 6, 0, PI * 2, 0, PI * .55), bell, [x, .25, z], [1.2, a, 0]);
  const lost = group(g, [-3.3, .3, 1.5]); lost.rotation.set(.3, .9, -.25); engine(lost, old, oldIn); add(g, new T.CylinderGeometry(1.02, 1.02, 1, 7, 1, true, .4, 1.3), oldIn(), [2.9, -.62, -1.5], [.2, .5, PI / 2]);
  for (let i = 0; i < 9; i++) add(h, new T.IcosahedronGeometry(.13 + (i % 3) * .05, 0), weed, [-2 + i * .5, .5 - (i % 2) * .5, i % 2 ? 1.27 : -1.2]);
  const m = group(h, [-.05, .16, 1.28]); add(m, new T.TorusGeometry(.26, .035, 4, 22, PI * 1.6), glyph(), [0, 0, 0], [0, 0, .95]); for (const s of [-1, 1]) add(m, new T.SphereGeometry(.06, 7, 5), glyph(), [s * .1, .02, 0]);
}
