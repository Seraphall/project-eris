// Proposed looks for the barges and the story props around the small sun. Not used by the game yet.
import * as T from 'three';
import ERIS from '../../src/eris.js';
import { merge } from '../../src/living.js';

const { mat, add, group, loft, box, cyl } = ERIS, PI = Math.PI, SIDE = [0, PI / 2, 0], FLAT = [PI / 2, 0, 0];
const stone = () => mat('#6d767f', { rough: .9, rim: .2, pulse: true }), cap = () => mat('#a5adb0', { rough: .9, rim: .2, pulse: true }), green = () => mat('#5f9f93', { rough: .5, metal: .35, rim: .35 }), greenIn = () => mat('#3f7a74', { rough: .5, metal: .35, rim: .2, double: true }), glyph = () => mat('#ffd08a', { glow: 1.1 }), dark = () => mat('#30363d', { rough: 1, rim: 0 });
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
function dish(g) { add(g, cyl(.05, .08, .42, 6), cap(), [0, .2, 0]); const d = group(g, [0, .5, 0]); d.rotation.set(0, PI / 2, 0); const t = group(d); t.rotation.x = -.45; add(t, cyl(.36, .1, .2, 12, true), greenIn(), [0, 0, .1], FLAT); add(t, new T.TorusGeometry(.36, .035, 5, 16), green(), [0, 0, .2]); add(t, new T.OctahedronGeometry(.07, 0), glyph(), [0, 0, .28]); }

export function barge(g) {
  const hull = mat('#7d7468', { rough: .9, rim: .15, pulse: true }), h = group(g, [0, .62, 0]); h.rotation.set(.1, 0, .04); vessel(h, hull);
  add(h, box(5.6, .12, 2.6, .03), green(), [-.35, .64, 0]);
  const lid = q => { add(q, new T.SphereGeometry(.84, 14, 4, 0, PI * 2, 0, PI / 2), green()).scale.y = .42; add(q, new T.TorusGeometry(.84, .07, 5, 18), cap(), [0, 0, 0], FLAT); add(q, cyl(.16, .2, .12, 8), cap(), [0, .36, 0]); add(q, cyl(.78, .78, .04, 14), greenIn(), [0, 0, 0]); add(q, cyl(.3, .3, .06, 8), cap(), [0, -.02, 0]); };
  [-2.1, -.2, 1.7].forEach((x, i) => {
    add(h, cyl(.82, .82, .62, 14, true), greenIn(), [x, .97, 0]); add(h, new T.TorusGeometry(.84, .05, 5, 18), green(), [x, 1.26, 0], FLAT);
    for (const s of [-1, 1]) add(h, new T.OctahedronGeometry(.13, 0), glyph(), [x, .98, s * .84]).scale.set(1, 1.6, .4);
    if (i) { lid(group(h, [x, 1.32, 0])); for (let n = 0; n < 4; n++) { const a = n * PI / 2 + PI / 4; add(h, box(.14, .26, .1, .02), cap(), [x + Math.sin(a) * .88, 1.27, Math.cos(a) * .88], [0, a, 0]); } }
    else { add(h, cyl(.79, .79, .04, 14), mat('#cfc3a2', { rough: 1, rim: 0 }), [x, .76, 0]); const hinge = group(h, [x - .84, 1.32, 0]); hinge.rotation.z = 1.75; lid(group(hinge, [.84, 0, 0])); }       // open, with the dried scale of the water inside
  });
  dish(group(h, [2.95, .58, 0]));       // hears the beacon
}
export function sunk(g) {
  const hull = mat('#5d6f6c', { rough: .95, rim: .2, pulse: true }), weed = mat('#6d9a5c', { rough: .9, rim: .3 }), bell = mat('#9fe0d8', { rough: .1, glow: .35, rim: .8 }), old = () => mat('#4f8078', { rough: .7, metal: .2, rim: .25 }), oldIn = () => mat('#3a625d', { rough: .7, metal: .2, rim: .2, double: true }), h = group(g, [0, .42, 0]); h.rotation.set(.16, 0, -.12);
  vessel(h, hull, { k: .78, engines: [1], floats: [-1], metal: old, inner: oldIn }); add(h, box(4, .08, 2.1, .03), dark(), [-.2, .64, 0]);
  for (const x of [-2, -1, 0, 1]) add(h, new T.TorusGeometry(1, .06, 4, 14, x === 0 ? PI * .62 : PI), old(), [x, .64, 0], [0, PI / 2, 0]);       // ribs of the cargo hold; the cover is torn off toward the bow
  for (const [x, l, a, b] of [[-1.5, .96, 0, PI], [-.5, .96, PI * .52, PI * .48]]) add(h, new T.CylinderGeometry(1.02, 1.02, l, 12, 1, true, a, b), oldIn(), [x, .64, 0], [0, 0, PI / 2]);
  for (const [x, z, k] of [[-.55, .3, .85], [.45, -.32, 1], [.5, .5, .75], [1.35, .05, 1]]) { add(h, new T.SphereGeometry(.4 * k, 9, 6, 0, PI * 2, 0, PI * .55), bell, [x, .72, z]); add(h, new T.TorusGeometry(.4 * k, .04, 4, 14), old(), [x, .7, z], FLAT); }
  for (const [x, z, a] of [[1.9, 2, .9], [-.5, 2.3, 2]]) add(g, new T.SphereGeometry(.38, 9, 6, 0, PI * 2, 0, PI * .55), bell, [x, .25, z], [1.2, a, 0]);
  const lost = group(g, [-3.3, .36, 1.5]); lost.rotation.set(.3, .9, -.25); engine(lost, old, oldIn); const sheet = add(g, new T.CylinderGeometry(1.02, 1.02, 1, 7, 1, true, .4, 1.3), oldIn(), [2.9, -.62, -1.5], [.2, .5, PI / 2]); sheet.name = 'cover';
  for (let i = 0; i < 9; i++) add(h, new T.IcosahedronGeometry(.13 + (i % 3) * .05, 0), weed, [-2 + i * .5, .5 - (i % 2) * .5, i % 2 ? 1.27 : -1.2]);
  const m = group(h, [-.05, .16, 1.28]); add(m, new T.TorusGeometry(.26, .035, 4, 22, PI * 1.6), glyph(), [0, 0, 0], [0, 0, .95]); for (const s of [-1, 1]) add(m, new T.SphereGeometry(.06, 7, 5), glyph(), [s * .1, .02, 0]);
}

// --- Gloamwold
const nstone = () => mat('#4b566c', { rough: .9, rim: .25, pulse: true }), ncap = () => mat('#76849c', { rough: .9, rim: .25, pulse: true }), bronze = () => mat('#8a7fa8', { rough: .4, metal: .45, rim: .4 }), nglyph = () => mat('#b9a2ff', { glow: 1.1 });
const sun = (r, rays, p) => merge([[new T.CylinderGeometry(r, r, .02, 10), p, FLAT], ...[...Array(rays)].map((_, i) => { const a = i / rays * PI * 2; return [new T.BoxGeometry(r * .8, .016, .02), [p[0] + Math.cos(a) * r * 1.9, p[1] + Math.sin(a) * r * 1.9, p[2]], [0, 0, a]]; })]);
export function stand(g) {       // spotless: made for a small sun, and never given one
  add(g, cyl(.42, .52, .16, 8), nstone(), [0, .08, 0]); add(g, cyl(.09, .14, .62, 6), bronze(), [0, .44, 0]); add(g, cyl(.46, .14, .24, 12), bronze(), [0, .82, 0]); add(g, cyl(.4, .4, .03, 12), mat('#dfeaff', { rough: .12, metal: .6, rim: .8, glow: .12 }), [0, .945, 0]); add(g, new T.TorusGeometry(.44, .035, 4, 18), ncap(), [0, .95, 0], FLAT);
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4, c = group(g, [Math.sin(a) * .46, .92, Math.cos(a) * .46]); c.rotation.y = a; add(c, loft([[0, .08, .06, .015], [.3, .06, .05, .012, -.1], [.62, .04, .035, .01, -.08]]), bronze(), [0, 0, 0], [-PI / 2, 0, 0]); add(c, box(.1, .1, .05, .015), ncap(), [0, .62, .06]); }       // padded arms, still open
  for (let i = 0; i < 8; i++) { const a = i * PI / 4; add(g, box(.03, .02, .12, .004), nglyph(), [Math.sin(a) * .47, .17, Math.cos(a) * .47], [0, a, 0]); }
}
export function plate(g) {       // the sun is on its way in, from the third world to this one
  add(g, box(.9, 1.15, .16, .05), nstone(), [0, .75, 0], [-.25, 0, 0]); add(g, cyl(.5, .6, .3, 8), ncap(), [0, .15, 0]); const q = nglyph(), f = group(g, [0, .77, .1]); f.rotation.x = -.25;
  for (const [x, y, r] of [[0, .25, .05], [-.22, .02, .08], [.2, -.05, .06], [-.05, -.28, .045]]) add(f, new T.OctahedronGeometry(r, 0), q, [x, y, 0]); add(f, new T.TorusGeometry(.13, .014, 4, 10, PI), q, [-.22, .02, 0], [0, 0, PI]);
  const arrow = ([x1, y1], [x2, y2], cut) => { const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy), a = Math.atan2(dy, dx), at = t => [x1 + dx * t, y1 + dy * t, 0], bits = []; for (const [s, e] of cut) bits.push([new T.BoxGeometry(l * (e - s), .022, .02), at((s + e) / 2), [0, 0, a]]); const tip = at(1); for (const s of [-1, 1]) bits.push([new T.BoxGeometry(.085, .022, .02), [tip[0] - Math.cos(a + s * .6) * .036, tip[1] - Math.sin(a + s * .6) * .036, 0], [0, 0, a + s * .6]]); add(f, merge(bits), q); return at; };
  arrow([-.035, .212], [-.135, .11], [[0, 1]]); const at = arrow([.135, -.04], [-.07, -.004], [[0, .2], [.76, 1]]); add(f, sun(.024, 8, at(.46)), mat('#ffe0a0', { glow: 1.1 }));
}
// --- Hoarfell: only the sun meant for Gloamwold was ever taken
export function sled(g) {
  const copper = () => mat('#a8745a', { rough: .45, metal: .4, rim: .3 }), copperIn = () => mat('#7c5343', { rough: .5, metal: .4, rim: .2, double: true }), istone = () => mat('#5f6978', { rough: .9, rim: .25, pulse: true }), white = () => mat('#f2f7ff', { rough: .9, rim: .25 }), ig = () => mat('#8fe6ff', { glow: 1 }), black = () => mat('#1d1816', { rough: 1, rim: 0 }), felt = () => mat('#c9b48e', { rough: 1, rim: .1 });
  for (const s of [-1, 1]) { add(g, loft([[-2.2, .12, .14, .03], [1.6, .12, .14, .03], [2.4, .1, .12, .03, .5]]), copper(), [s * .8, .1, 0]); for (const z of [-1.5, 0, 1.4]) add(g, box(.1, .42, .1, .02), copper(), [s * .78, .34, z]); } add(g, box(1.8, .14, 4, .04), istone(), [0, .58, -.1]);
  for (const z of [-1.4, 0, 1.4]) {
    const gone = z > 1; add(g, cyl(.62, .42, .42, 12, true), gone ? mat('#2a211e', { rough: 1, rim: 0, double: true }) : copperIn(), [0, .84, z]); add(g, new T.TorusGeometry(.62, .06, 5, 16), copper(), [0, 1.05, z], FLAT); add(g, cyl(.46, .44, .05, 12), gone ? black() : felt(), [0, .7, z]);
    if (gone) { add(g, new T.CircleGeometry(.66, 9), black(), [0, .656, 1.24], [-PI / 2, 0, .2]); } else for (let i = 0; i < 6; i++) { const a = i * PI / 3; add(g, box(.24, .32, .07, .025), felt(), [Math.sin(a) * .47, .88, z + Math.cos(a) * .47], [.44, a, 0, 'YXZ']).rotation.order = 'YXZ'; }
    for (const s of [-1, 1]) { const p = group(g, [s * .91, .6, z]); p.rotation.y = s * PI / 2; add(p, box(.5, .3, .05, .02), copper()); if (gone) { add(p, new T.TorusGeometry(.12, .018, 4, 12, PI), ig(), [0, .05, .035], [0, 0, PI]); for (const a of [-.6, 0, .6]) add(p, box(.018, .07, .02, .004), ig(), [Math.sin(a) * .17, .05 - Math.cos(a) * .15, .035], [0, 0, a]); } }
  }
  add(g, box(1.6, .06, .5, .025), white(), [.05, .67, -.72]); add(g, loft([[0, .1, .1, .03], [1.6, .08, .08, .02, .3]]), copper(), [0, .5, 2.1]);
}
