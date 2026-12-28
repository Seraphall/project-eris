// The landing pod and the ecodome beside it: what they look like, and how they open up into a base. The same pod stands in the ship's bay and flies.
import * as T from 'three';
import ERIS from './eris.js';
import { BASE, dome, smooth } from './level.js';
import { bake } from './living.js';
import { domeSize } from './pack.js';

const { mat, add, group, loft, box, cyl, span } = ERIS, PI = Math.PI, SIDE = PI * .4;       // SIDE: from one of the five sides of the pod to the next
const shell = () => mat('#e2e7f0', { rough: .3, metal: .1, rim: .2 }), deep = () => mat('#a3abb8', { rough: .35, metal: .25 }), grey = () => mat('#6d7683', { rough: .5, metal: .2, rim: .2 }), dark = () => mat('#2b3138', { rough: .85, rim: .3 }), black = () => mat('#17181b', { rough: .85, rim: .3 });
const glow = () => mat('#80c0ff', { glow: 1.1 }), amber = () => mat('#ffcf6a', { glow: 1.3 }), bronze = () => mat('#b98a4e', { rough: .45, metal: .35, rim: .3 }), cells = () => mat('#27466f', { rough: .2, metal: .35, rim: .5 });
const ring = (r, thick, sides = 4, n = 28, arc = PI * 2) => new T.TorusGeometry(r, thick, sides, n, arc), FLAT = [PI / 2, 0, 0];
const round = (n, f, from = 0) => { for (let i = 0; i < n; i++) f(from + i / n * PI * 2, i); }, out = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];

// The shell of an ecodome: a rim with a line of light, ribbed glass and the unit at the top that keeps the air right. R is the radius of the glass. Returns the glass.
export function domeShell(g, R, light = glow()) {
  const still = group(g), UP = .32;
  add(still, cyl(R + .17, R + .25, .3, 36), deep(), [0, .07, 0]); add(still, cyl(R + .2, R + .2, .05, 36), dark(), [0, .235, 0]); add(still, ring(R + .06, .05, 6, 48), shell(), [0, UP + .02, 0], FLAT);
  // Blocks around the foot, one under each rib and a vent between them
  round(6, a => { add(still, box(.42, .36, .2, .04), shell(), out(a, R + .17, .12), [0, a, 0]); add(still, box(.2, .035, .03, .008), amber(), out(a, R + .275, .2), [0, a, 0]); }, PI / 6);
  round(12, a => { add(still, box(.5, .16, .05, .015), dark(), out(a, R + .2, .1), [0, a, 0]); for (const y of [.06, .1, .14]) add(still, box(.42, .014, .03, .004), deep(), out(a, R + .226, y), [0, a, 0]); }, PI / 12);
  // Ribs from the ground to the top, a hoop that ties them together, and a clamp wherever the two meet
  const HIGH = .92, hoop = R * Math.cos(HIGH), y = UP + R * Math.sin(HIGH); for (let i = 0; i < 3; i++) add(still, ring(R + .01, .042, 5, 32, PI), shell(), [0, UP, 0], [0, i * PI / 3 - PI / 3, 0]);
  add(still, ring(hoop + .012, .026, 5, 42), shell(), [0, y, 0], FLAT); round(6, a => { add(still, box(.13, .13, .07, .025), deep(), out(a, hoop + .02, y), [-HIGH, a, 0, 'YXZ']); add(still, box(.15, .2, .1, .03), deep(), out(a, R - .01, UP + .16), [-.08, a, 0, 'YXZ']); }, PI / 6);
  const top = UP + R; add(still, cyl(.2, .34, .09, 12), shell(), [0, top + .01, 0]); add(still, cyl(.13, .16, .1, 10), deep(), [0, top + .09, 0]); add(still, cyl(.17, .15, .03, 10), dark(), [0, top + .15, 0]); add(still, new T.IcosahedronGeometry(.045, 1), amber(), [0, top + .19, 0]);
  add(still, cyl(.27, .3, .05, 12), dark(), [0, top - .09, 0]); add(still, ring(.21, .022, 4, 18), mat('#fff2c4', { glow: 1.4 }), [0, top - .125, 0], FLAT); bake(still); still.traverse(m => { if (m.isMesh) m.renderOrder = 0; });
  add(g, cyl(R + .16, R + .16, .06, 36), light, [0, UP - .02, 0]); return add(g, new T.SphereGeometry(R, 24, 8, 0, PI * 2, 0, PI / 2), ERIS.glass('#bff3ee'), [0, UP, 0]);
}

// What stands around the dome at a base. to: which way the pod is, as an angle
function domeKit(g, R, to) {
  const at = (a, r = R + .3) => { const o = group(g, out(a, r, 0)); o.rotation.y = a; return o; };
  // The lock where the passage from the pod comes in
  { const o = at(to, R + .06); add(o, box(1.22, .98, .5, .1), shell(), [0, .45, .04]); add(o, box(1.0, .1, .56, .03), deep(), [0, .96, .04]); for (const s of [-1, 1]) add(o, box(.05, .56, .03, .008), glow(), [s * .54, .5, .295]); }
  // A pump with two pipes that run along the foot, and a board to read the climate from
  { const o = at(to + 1.25); add(o, box(.46, .42, .3, .05), shell(), [0, .2, .02]); add(o, cyl(.1, .1, .5, 10), deep(), [0, .47, .02], [0, 0, PI / 2]); add(o, ring(.1, .018, 4, 12), bronze(), [.27, .47, .02], [0, PI / 2, 0]); add(o, box(.2, .1, .02, .006), dark(), [0, .24, .175]); add(o, box(.14, .02, .02, .004), amber(), [0, .24, .185]); }
  for (const [r, y, m] of [[R + .29, .05, bronze()], [R + .27, .15, grey()]]) add(g, ring(r, .025, 5, 20, 1.05), m, [0, y, 0], [PI / 2, 0, PI / 2 - to - 1.2]);
  { const o = at(to - 2.05); add(o, cyl(.035, .05, .72, 6), deep(), [0, .3, .04]); const p = group(o, [0, .72, .05]); p.rotation.x = -.5; add(p, box(.46, .3, .05, .02), shell()); add(p, box(.38, .22, .02, .006), mat('#12303a', { rough: .3, glow: .7 }), [0, 0, .025]); [.24, .16, .3].forEach((w, i) => add(p, box(w, .022, .012, .003), i === 1 ? amber() : glow(), [(w - .32) / 2, .06 - i * .06, .036])); }
  { const o = at(to + 2.7); add(o, box(.3, .26, .24, .04), deep(), [0, .12, 0]); add(o, cyl(.018, .025, 1, 5), grey(), [0, .7, 0]); add(o, box(.24, .025, .025, .006), grey(), [0, 1.08, 0]); for (const s of [-1, 1]) add(o, cyl(.035, .02, .05, 6), shell(), [s * .11, 1.12, 0]); add(o, new T.IcosahedronGeometry(.032, 0), amber(), [0, 1.22, 0]); }
}

// The landing pod. The function it returns poses it: k runs from 0 (just landed) to 1 (a working base), lid from 0 (shut) to 1 (open).
// ramp, from 0 to 1, lets the panel on the +z side down to the ground, where a second length slides out of it. Behind that panel is a doorway. A planet doesn't pass it: the landing sets it as userData.ramp on the pod. RAMP has the way in. userData.mast, from 0 to 1, lets the mast down out of the way of the roof.
export const RAMP = { foot: 2.95, top: .95, floor: 1 };
const WALL = .82, DOOR = PI * .147;       // WALL: how far out the cabin's wall is. The shut panels leave no more than six centimetres in front of it. DOOR: half as wide as the doorway, as an angle
export function podModel(g) {
  const still = group(g);
  // Below the floor: a tank between two collars, with the engine under it
  add(still, cyl(.95, 1.02, .2, 15), deep(), [0, .8, 0]); add(still, cyl(.86, .86, .16, 15), dark(), [0, .63, 0]); add(still, cyl(1.02, .9, .16, 15), shell(), [0, .48, 0]); add(still, new T.CylinderGeometry(.3, .5, .3, 12, 1, true), mat('#17181b', { rough: .85, rim: .3, double: true }), [0, .27, 0]); round(10, a => add(still, box(.07, .15, .06, .015), bronze(), out(a, .87, .63), [0, a, 0]), PI / 10);
  // The cabin is hollow, with a floor for ERIS
  add(still, new T.CylinderGeometry(WALL, WALL + .02, .98, 15, 1, true, DOOR, PI * 2 - DOOR * 2).toNonIndexed(), mat('#3a424d', { rough: .8, rim: .25, double: true }), [0, 1.44, 0]); add(still, cyl(.9, .9, .05, 15), dark(), [0, .97, 0]); add(still, cyl(.96, .96, .07, 20), glow(), [0, .925, 0]); add(still, ring(.62, .014, 4, 24), glow(), [0, 1, 0], FLAT); for (let i = -2; i <= 2; i++) add(still, box(1.1 - Math.abs(i) * .12, .012, .03, .003), grey(), [0, .999, i * .2]);
  add(still, ring(WALL + .03, .035, 5, 24, PI * 2 - DOOR * 2).rotateZ(PI / 2 + DOOR), shell(), [0, 1.92, 0], FLAT);
  for (const s of [-1, 1]) { add(still, box(.08, .96, .12, .02), shell(), out(s * DOOR, WALL + .01, 1.45), [0, s * DOOR, 0]); add(still, box(.02, .7, .02, .005), glow(), out(s * (DOOR - .055), WALL + .055, 1.45), [0, s * DOOR, 0]); }
  round(5, a => { add(still, box(.15, .98, .12, .03), shell(), out(a, .9, 1.44), [0, a, 0]); add(still, box(.05, .28, .03, .008), amber(), out(a, .965, 1.6), [0, a, 0]); add(still, box(.09, .16, .04, .01), deep(), out(a, .96, 1.14), [0, a, 0]); }, SIDE / 2);
  // On the inside, across from the door: the cradle for the way down, with a screen to each side
  add(still, box(.5, .74, .06, .03), deep(), [0, 1.4, -.76]); add(still, box(.36, .58, .03, .015), black(), [0, 1.4, -.725]); for (const s of [-1, 1]) { add(still, box(.022, .5, .02, .005), glow(), [s * .21, 1.4, -.722]); const a = PI + s * .72; add(still, box(.3, .22, .03, .01), mat('#12303a', { rough: .3, glow: .7 }), out(a, WALL - .05, 1.55), [0, a, 0]); add(still, box(.32, .06, .1, .015), deep(), out(a, WALL - .08, 1.36), [0, a, 0]); }
  bake(still);

  // The roof, which tips back
  const lid = group(g, [0, 1.92, -.9], 'lid'); add(lid, cyl(.5, .94, .36, 10), shell(), [0, .21, .9]); add(lid, cyl(.91, .91, .05, 20), deep(), [0, .025, .9]); add(lid, cyl(.36, .42, .1, 10), deep(), [0, .42, .9]); add(lid, ring(.3, .02, 4, 18), glow(), [0, .47, .9], FLAT); add(lid, ring(.5, .02, 4, 20), mat('#fff2c4', { glow: 1 }), [0, -.005, .9], FLAT);
  round(5, a => { const s = Math.atan2(.36, .42), p = group(lid, [Math.sin(a) * .735, .215, .9 + Math.cos(a) * .735]); p.rotation.order = 'YXZ'; p.rotation.set(s, a, 0); add(p, box(.07, .05, .54, .015), deep()); const q = group(lid, [Math.sin(a + SIDE / 2) * .7, .22, .9 + Math.cos(a + SIDE / 2) * .7]); q.rotation.order = 'YXZ'; q.rotation.set(s, a + SIDE / 2, 0); add(q, box(.3, .05, .26, .015), dark()); for (let i = 0; i < 3; i++) add(q, box(.24, .02, .025, .005), deep(), [0, .03, -.07 + i * .07]); }, SIDE / 2); bake(lid);

  const legs = group(g); for (let i = 0; i < 4; i++) {
    const l = group(legs); l.rotation.y = i * PI / 2 + .78; add(l, box(.17, .15, .95, .03), dark(), [0, .42, 1.15], [.6, 0, 0]); add(l, box(.2, .04, .5, .012), shell(), [0, .535, 1.12], [.6, 0, 0]); for (const s of [-1, 1]) add(l, cyl(.03, .03, .72, 6), bronze(), [s * .12, .29, 1.22], [PI / 2 + .32, 0, 0]);
    add(l, cyl(.1, .14, .15, 8), bronze(), [0, .155, 1.56]); add(l, cyl(.27, .33, .1, 10), deep(), [0, .05, 1.6]); add(l, ring(.27, .022, 4, 14), shell(), [0, .1, 1.6], FLAT);
  } bake(legs);

  // The five panels. What they show once they are down is a deck: a pale frame around dark plates
  const petals = [0, 1, 2, 3, 4].map(i => {
    const h = group(g); h.rotation.y = i * SIDE; const p = group(h, [0, .92, .93]), flat = group(p); add(flat, loft([[0, 1.05, .1, .03], [1, 1, .1, .03], [1.25, .7, .08, .03]]), shell(), [0, 0, 0], [-PI / 2, 0, 0]);
    add(flat, box(.5, .06, .03, .01), glow(), [0, .6, .06]); add(flat, box(.8, .035, .02, .006), deep(), [0, .24, .052]); add(flat, box(.8, .035, .02, .006), deep(), [0, .92, .052]); for (const s of [-1, 1]) { add(flat, box(.05, .5, .02, .006), deep(), [s * .4, .58, .052]); add(flat, cyl(.035, .035, .16, 6), bronze(), [s * .36, 0, 0], [0, 0, PI / 2]); }
    if (!i) { for (const s of [-1, 1]) add(flat, box(.045, .84, .03, .008), bronze(), [s * .45, .54, -.055]); for (let q = 0; q < 5; q++) add(flat, box(.6, .05, .012, .004), grey(), [0, .2 + q * .18, -.05]); }
    if (i) { add(flat, box(.82, .84, .016, .006), dark(), [0, .56, -.052]); if (i === 2 || i === 3) for (const s of [-1, 1]) for (let q = 0; q < 3; q++) add(flat, box(.35, .23, .012, .004), cells(), [s * .19, .28 + q * .26, -.062]); else { for (let q = 0; q < 4; q++) add(flat, box(.66, .03, .012, .004), grey(), [0, .26 + q * .18, -.062]); add(flat, box(.42, .04, .012, .004), amber(), [0, 1.06, -.05]); } }
    bake(flat); return p;
  });
  const slide = group(petals[0]); add(slide, box(.8, 1.16, .05, .02), deep(), [0, .62, -.075]); const treads = group(petals[0]); for (let i = 0; i < 5; i++) { add(slide, box(.6, .035, .02, .006), glow(), [0, .24 + i * .2, -.102]); add(treads, box(.6, .035, .02, .006), glow(), [0, .2 + i * .18, -.052]); } slide.visible = treads.visible = false; bake(slide); bake(treads);

  // Behind the other four: equipment that slides out of the wall once the panels are down
  const kit = [pipes, porthole, rack, desk].map((build, i) => { const a = (i + 1) * SIDE, s = group(g, out(a, WALL - .02, .98)); s.rotation.y = a; build(s); bake(s); return s; });

  const mast = group(g, [0, 2.3, 0]), pole = group(mast); add(pole, cyl(.045, .07, 1.4, 6), deep(), [0, .7, 0]); add(pole, cyl(.1, .14, .12, 8), shell(), [0, .08, 0]); add(pole, cyl(.075, .075, .05, 8), bronze(), [0, .75, 0]); add(pole, box(.62, .03, .03, .008), grey(), [0, .98, 0]); for (const s of [-1, 1]) { add(pole, cyl(.012, .016, .34, 5), grey(), [s * .29, 1.14, 0]); add(pole, new T.IcosahedronGeometry(.028, 0), amber(), [s * .29, 1.33, 0]); } bake(pole);
  const dish = group(mast, [0, 1.45, 0]); add(dish, cyl(.1, .1, .12, 8), shell()); const bowl = group(dish, [0, .12, .14]); bowl.rotation.x = .8; add(bowl, cyl(.7, .16, .26, 14, true), mat('#e2e7f0', { rough: .3, double: true })); add(bowl, ring(.7, .022, 4, 28), deep(), [0, .13, 0], FLAT); add(bowl, cyl(.17, .1, .14, 8), deep(), [0, -.16, 0]); round(3, a => { const r = group(bowl); r.rotation.y = a; add(r, cyl(.012, .012, .72, 4), grey(), [0, .285, .325], [-.93, 0, 0]); }); add(bowl, cyl(.05, .07, .08, 8), shell(), [0, .5, 0]); add(bowl, new T.IcosahedronGeometry(.055, 0), glow(), [0, .44, 0]); bake(dish);

  const X = dome.x - BASE.x, Z = dome.z - BASE.z, away = Math.hypot(X, Z), way = Math.atan2(X, Z), lab = group(g, [X, 0, Z]), R = dome.r - .13, glass = domeShell(lab, R), extra = group(lab); domeKit(extra, R, way + PI); bake(extra);
  // The passage between the two, which grows out from the middle
  const NEAR = 1.05, FAR = away - R - .28, tube = group(g, [X / away * (NEAR + FAR) / 2, .45, Z / away * (NEAR + FAR) / 2]), long = FAR - NEAR; tube.rotation.y = way; add(tube, box(.78, .72, long, .14), deep()); add(tube, box(.5, .06, long - .1, .02), shell(), [0, .37, 0]); for (let i = 0; i < 4; i++) { const z = (i / 3 - .5) * (long - .1); add(tube, box(.88, .82, .09, .1), shell(), [0, 0, z]); } for (const s of [-1, 1]) for (let i = 0; i < 3; i++) add(tube, box(.03, .16, long / 3 - .16, .01), i === 1 ? mat('#bfe6ff', { glow: .8 }) : dark(), [s * .39, .1, (i - 1) * (long - .1) / 3]); bake(tube);
  return (k, t, open = 0, ramp = g.userData.ramp || 0) => {
    lid.rotation.x = -open * 1.9; petals.forEach((p, i) => { p.rotation.x = span(k, i * .04, .35 + i * .04) * 1.95; }); if (ramp > 0) petals[0].rotation.x = Math.max(petals[0].rotation.x, smooth(0, .7, ramp) * 1.99); slide.visible = ramp > .35; treads.visible = ramp > .05; slide.position.y = smooth(.45, 1, ramp) * 1.0; const up = span(k, .25, .6) * (1 - (g.userData.mast || 0)); mast.scale.set(1, Math.max(.02, up), 1); mast.visible = up > 0; dish.rotation.y = t * .5;
    kit.forEach((s, i) => { s.scale.z = .14 + .86 * smooth(.32 + i * .05, .55 + i * .05, k); });
    const d = domeSize(k), l = d.wide;
    lab.visible = tube.visible = l > 0; lab.scale.set(Math.max(.01, l), Math.max(.01, d.tall), Math.max(.01, l)); tube.scale.z = Math.max(.01, l); glass.visible = l > .1;
  };
}
// The equipment. Each stands on the cabin's floor level, is at most .7 wide and .8 high, and faces +z. Folded up it is pressed flat, to a seventh of its depth.
function pipes(g) {
  add(g, box(.66, .8, .1, .03), deep(), [0, .47, .03]); for (const x of [-.2, 0, .2]) { add(g, cyl(.04, .04, .74, 7), x ? grey() : bronze(), [x, .47, .115]); for (const y of [.2, .74]) add(g, cyl(.055, .055, .05, 7), shell(), [x, y, .115]); }
  for (const [x, y] of [[-.2, .56], [.2, .38]]) { add(g, cyl(.02, .02, .1, 6), dark(), [x, y, .19], FLAT); add(g, ring(.075, .016, 4, 12), amber(), [x, y, .235]); for (const a of [.4, .4 + PI / 2]) add(g, box(.15, .016, .014, .004), amber(), [x, y, .235], [0, 0, a]); } add(g, cyl(.085, .085, .04, 12), shell(), [0, .56, .165], FLAT); add(g, box(.014, .06, .012, .003), mat('#e8674f', { glow: .4 }), [.01, .57, .19], [0, 0, -.6]);
}
function porthole(g) {
  add(g, box(.66, .8, .08, .03), shell(), [0, .47, .02]); add(g, cyl(.24, .24, .06, 16), mat('#ffdf9a', { glow: .75 }), [0, .54, .05], FLAT); add(g, ring(.25, .04, 6, 20), deep(), [0, .54, .09]); for (const a of [0, PI / 2]) add(g, box(.46, .025, .03, .006), deep(), [0, .54, .095], [0, 0, a]); round(6, a => add(g, cyl(.018, .018, .03, 6), bronze(), [Math.sin(a) * .25, .54 + Math.cos(a) * .25, .13], FLAT));
  add(g, box(.7, .04, .3, .012), deep(), [0, .87, .16], [.22, 0, 0]); add(g, box(.5, .06, .16, .02), dark(), [0, .14, .1]);
}
function rack(g) {
  add(g, box(.66, .8, .16, .03), deep(), [0, .47, .05]); add(g, cyl(.19, .19, .05, 16), dark(), [-.1, .64, .14], FLAT); add(g, ring(.19, .024, 5, 18), shell(), [-.1, .64, .165]); round(5, a => add(g, box(.05, .16, .012, .004), grey(), [-.1 + Math.sin(a) * .09, .64 + Math.cos(a) * .09, .17], [0, .4, -a]));
  for (let i = 0; i < 3; i++) add(g, box(.12, .1, .05, .012), i ? dark() : shell(), [.22, .52 + i * .13, .15]); for (let i = 0; i < 4; i++) { const x = -.24 + i * .16; add(g, cyl(.06, .06, .26, 8), shell(), [x, .24, .2]); add(g, cyl(.062, .062, .04, 8), i === 3 ? grey() : amber(), [x, .29, .2]); add(g, cyl(.03, .03, .03, 6), bronze(), [x, .385, .2]); } add(g, box(.68, .04, .22, .01), dark(), [0, .1, .16]);
}
function desk(g) {
  add(g, box(.66, .8, .08, .03), shell(), [0, .47, .02]); add(g, box(.56, .34, .04, .015), black(), [0, .66, .07]); add(g, box(.5, .28, .02, .005), mat('#12303a', { rough: .3, glow: .7 }), [0, .66, .09]); [.3, .4, .2, .34].forEach((w, i) => add(g, box(w, .02, .012, .003), i === 2 ? amber() : glow(), [(w - .42) / 2, .75 - i * .055, .103]));
  add(g, box(.64, .05, .32, .015), deep(), [0, .4, .19]); add(g, box(.36, .02, .14, .005), dark(), [-.1, .43, .2]); for (let i = 0; i < 3; i++) add(g, box(.3, .012, .02, .003), grey(), [-.1, .442, .16 + i * .04]); for (const [x, c] of [[.16, '#8fc46a'], [.25, '#e58a5a']]) { add(g, cyl(.03, .03, .1, 8), mat(c, { rough: .3, glow: .35 }), [x, .475, .24]); add(g, cyl(.034, .034, .02, 8), shell(), [x, .53, .24]); } for (const s of [-1, 1]) add(g, box(.04, .28, .2, .01), deep(), [s * .26, .26, .13]);
}
