// The forest's machines: everlamps, dawn eyes, turning mirrors, the moonwell and the beams between them. Also the base and the burrows.
import * as T from 'three';
import ERIS from '../eris.js';
import { clamp, lerp, smooth } from '../level.js';
import { bake, col, merge } from '../living.js';
import { buildSleepers } from '../sleepers.js';
import { buildNiche } from '../listening.js';
import { notched } from '../areas/view.js';
import { beastOf } from '../nature/beasts.js';
import { podModel } from '../pod.js';
import { BASE, COURT, DEN, EYES, FOLLY, GROVES, HIGH, HOLE, LAMPS, MIRRORS, NICHE, ROOST, SKYGLASS, SLIDERS, TOP, WELL, atLever, dome, heightAt, plate, setFolly, setSlider, slideAt, SEEDS } from './level.js';
import { MOON } from './world.js';

const { mat, shader, add, group, loft, box, cyl } = ERIS, PI = Math.PI, ADD = { side: T.DoubleSide, blending: T.AdditiveBlending };
const stone = () => mat('#4b566c', { rough: .9, rim: .25, pulse: true }), cap = () => mat('#76849c', { rough: .9, rim: .25, pulse: true }), bronze = () => mat('#8a7fa8', { rough: .4, metal: .45, rim: .4 }), glyph = () => mat('#b9a2ff', { glow: 1.1 });
const silver = () => mat('#dfeaff', { rough: .12, metal: .6, rim: .8, glow: .12 }), glass = () => mat('#a9d8ff', { rough: .1, glow: .35, rim: 1 });
const BEAM = '#cfe4ff', WARM = '#ffd58a', LENS = { y: .78, z: .95 }, DISH = 1.85;       // where the moonwell's lens sits, clear of the dish at every angle, and the height the dish turns at

// --- Models, shared with the collection log and the ecodome
function lampModel(g, tall, head, still = g) {
  const k = tall / 6.4, y = tall - .9 * k; add(still, cyl(.5 * k, .72 * k, .7 * k, 6), stone(), [0, .25 * k, 0]); add(still, loft([[0, .4 * k, .4 * k, .08 * k], [y - .2 * k, .2 * k, .2 * k, .04 * k]]), cap(), [0, .5 * k, 0], [-PI / 2, 0, 0]);
  add(still, cyl(.62 * k, .3 * k, .3 * k, 6), bronze(), [0, y, 0]); add(still, cyl(.12 * k, .85 * k, .42 * k, 6), bronze(), [0, y + 1.12 * k, 0]); for (let i = 0; i < 6; i++) { const a = i * PI / 3; add(still, box(.06 * k, .85 * k, .06 * k, .01), bronze(), [Math.sin(a) * .5 * k, y + .5 * k, Math.cos(a) * .5 * k]); }
  add(g, cyl(.46 * k, .4 * k, .74 * k, 6), head, [0, y + .5 * k, 0]); return y + .5 * k;
}
function eyeModel(g, iris) {       // faces +z
  add(g, cyl(.6, .8, .55, 8), stone(), [0, .2, 0]); add(g, loft([[0, .62, .5, .1], [1.41, .4, .36, .08]]), stone(), [0, .4, 0], [-PI / 2, 0, 0]);
  add(g, new T.TorusGeometry(.72, .13, 5, 14), cap(), [0, HIGH, 0]); for (const s of [-1, 1]) add(g, merge([[box(.16, .5, .3, .04), [s * .78, HIGH, 0]]]), bronze()); add(g, box(.3, .22, .34, .05), bronze(), [0, HIGH + .85, 0]);
  const lens = add(g, new T.SphereGeometry(.6, 10, 7), ERIS.glass('#a9d8ff'), [0, HIGH, 0]); lens.scale.z = .45; add(g, new T.TorusGeometry(.3, .045, 5, 12), iris, [0, HIGH, .14]); add(g, new T.IcosahedronGeometry(.1, 0), iris, [0, HIGH, .16]);
}
function mirrorModel(g) {        // faces +z
  add(g, cyl(.38, .5, .4, 8), stone(), [0, .15, 0]); add(g, cyl(.13, .17, 1.35, 6), cap(), [0, .95, 0]); const h = group(g, [0, HIGH, 0], 'mirror');
  add(h, new T.TorusGeometry(.7, .08, 5, 14), bronze()); add(h, cyl(.64, .64, .05, 14), silver(), [0, 0, .01], [PI / 2, 0, 0]); add(h, cyl(.13, .13, .2, 6), bronze(), [0, -.76, 0]); for (const s of [-1, 1]) add(h, box(.1, .34, .16, .02), bronze(), [s * .78, 0, 0]); add(h, cyl(.2, .24, .06, 6), glyph(), [0, 0, .03], [PI / 2, 0, 0]); return h;
}
function wellModel(g) {          // the head sends its beam along +z. The dish tips as one piece around the ball it stands on, high enough to clear the lens. Returns it, the shutter's petals and the lens's glass.
  add(g, cyl(.95, 1.15, .45, 10), stone(), [0, .2, 0]); add(g, cyl(.86, .86, .14, 10), cap(), [0, .47, 0]); add(g, cyl(.15, .28, DISH - .5, 8), bronze(), [0, DISH / 2 + .2, 0]);
  const dish = group(g, [0, DISH, 0], 'dish'); add(dish, new T.IcosahedronGeometry(.32, 1), bronze()); add(dish, cyl(1.05, .3, .42, 10, true), mat('#dfeaff', { rough: .15, metal: .55, rim: .8, glow: .1, double: true }), [0, .3, 0]); add(dish, new T.TorusGeometry(1.05, .07, 5, 14), bronze(), [0, .51, 0], [PI / 2, 0, 0]);
  const petals = [...Array(6)].map((_, i) => { const p = group(dish, [0, .57, 0]); p.rotation.y = i * PI / 3; const q = group(p, [0, 0, 1]); add(q, loft([[-.98, .06, .05, .01], [0, 1.08, .06, .02]]), stone()); add(q, box(.3, .03, .1, .01), glyph(), [0, .04, -.28]); return q; });
  add(g, box(.13, .13, LENS.z, .02), cap(), [0, LENS.y, LENS.z / 2]); const lens = group(g, [0, LENS.y, LENS.z], 'lens'), eye = mat('#a9d8ff', { rough: .1, glow: .35, rim: 1, id: 'lens' }); add(lens, cyl(.3, .16, .36, 10), cap(), [0, 0, -.02], [PI / 2, 0, 0]); add(lens, new T.TorusGeometry(.27, .05, 5, 14), bronze(), [0, 0, .17]); add(lens, new T.SphereGeometry(.24, 12, 8), eye, [0, 0, .16]).scale.z = .35; return { dish, petals, eye };
}
function prismModel(g, k = 1) { add(g, new T.OctahedronGeometry(.3 * k, 0), glass()).scale.y = 1.35; add(g, new T.OctahedronGeometry(.4 * k, 0), ERIS.glass('#e6f4ff')).scale.y = 1.35; return g; }
// A disc with rays, cut into stone. p: its middle
const sun = (r, rays, p) => merge([[new T.CylinderGeometry(r, r, .02, 10), p, [PI / 2, 0, 0]], ...[...Array(rays)].map((_, i) => { const a = i / rays * PI * 2; return [new T.BoxGeometry(r * .8, .016, .02), [p[0] + Math.cos(a) * r * 1.9, p[1] + Math.sin(a) * r * 1.9, p[2]], [0, 0, a]]; })]);
function plateModel(g) {       // the sun is on its way in, from the third world to this one
  add(g, box(.9, 1.15, .16, .05), stone(), [0, .75, 0], [-.25, 0, 0]); add(g, cyl(.5, .6, .3, 8), cap(), [0, .15, 0]); const q = glyph(), f = group(g, [0, .77, .085]); f.rotation.x = -.25;
  for (const [x, y, r] of [[0, .25, .05], [-.22, .02, .08], [.2, -.05, .06], [-.05, -.28, .045]]) add(f, new T.OctahedronGeometry(r, 0), q, [x, y, 0]); add(f, new T.TorusGeometry(.13, .014, 4, 10, PI), q, [-.22, .02, 0], [0, 0, PI]);
  const arrow = ([x1, y1], [x2, y2], cut) => { const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy), a = Math.atan2(dy, dx), at = t => [x1 + dx * t, y1 + dy * t, 0], bits = []; for (const [s, e] of cut) bits.push([new T.BoxGeometry(l * (e - s), .022, .02), at((s + e) / 2), [0, 0, a]]); const tip = at(1); for (const s of [-1, 1]) bits.push([new T.BoxGeometry(.085, .022, .02), [tip[0] - Math.cos(a + s * .6) * .036, tip[1] - Math.sin(a + s * .6) * .036, 0], [0, 0, a + s * .6]]); add(f, merge(bits), q); return at; };
  arrow([-.035, .212], [-.135, .11], [[0, 1]]); const at = arrow([.135, -.04], [-.07, -.004], [[0, .2], [.76, 1]]); add(f, sun(.024, 8, at(.46)), mat('#ffe0a0', { glow: 1.1 }));
}
// A telescope on a turntable, pointing up and along +z. Returns the lens, which can be taken out.
function skyModel(g) {
  add(g, cyl(.62, .8, .3, 10), stone(), [0, .15, 0]); add(g, cyl(.5, .5, .08, 10), bronze(), [0, .34, 0]); for (const s of [-1, 1]) add(g, loft([[0, .16, .5, .04], [1.05, .14, .24, .04]]), cap(), [s * .42, .34, 0], [-PI / 2, 0, 0]); add(g, cyl(.07, .07, 1, 8), bronze(), [0, 1.3, 0], [0, 0, PI / 2]);
  const tube = group(g, [0, 1.3, 0], 'tube'); tube.rotation.x = -.62; add(tube, cyl(.31, .25, 1.5, 10, true), mat('#8a7fa8', { rough: .4, metal: .45, rim: .4, double: true }), [0, 0, .35], [PI / 2, 0, 0]); add(tube, cyl(.2, .2, .5, 10), stone(), [0, 0, -.55], [PI / 2, 0, 0]); add(tube, cyl(.1, .13, .2, 8), bronze(), [0, 0, -.88], [PI / 2, 0, 0]); for (const z of [-.3, .4, 1.08]) add(tube, new T.TorusGeometry(z > 1 ? .32 : .29, .04, 5, 14), bronze(), [0, 0, z]);
  for (let i = 0; i < 4; i++) add(g, box(.12, .1, .03, .005), glyph(), [Math.sin(i * PI / 2) * .7, .16, Math.cos(i * PI / 2) * .7], [0, i * PI / 2, 0]); const lens = add(tube, new T.SphereGeometry(.27, 12, 8), glass(), [0, 0, 1.02]); lens.scale.z = .3; return lens;
}
// Made for a small sun, which never came: spotless, with its arms still open
function standModel(g) {
  add(g, cyl(.42, .52, .16, 8), stone(), [0, .08, 0]); add(g, cyl(.09, .14, .62, 6), bronze(), [0, .44, 0]); add(g, cyl(.46, .14, .24, 12), bronze(), [0, .82, 0]); add(g, cyl(.4, .4, .03, 12), mat('#dfeaff', { rough: .12, metal: .6, rim: .8, glow: .12 }), [0, .945, 0]); add(g, new T.TorusGeometry(.44, .035, 4, 18), cap(), [0, .95, 0], [PI / 2, 0, 0]);
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4, c = group(g, [Math.sin(a) * .46, .92, Math.cos(a) * .46]); c.rotation.y = a; add(c, loft([[0, .08, .06, .015], [.3, .06, .05, .012, -.1], [.62, .04, .035, .01, -.08]]), bronze(), [0, 0, 0], [-PI / 2, 0, 0]); add(c, box(.1, .1, .05, .015), cap(), [0, .62, .06]); }       // padded arms, still open
  for (let i = 0; i < 8; i++) { const a = i * PI / 4; add(g, box(.03, .02, .12, .004), glyph(), [Math.sin(a) * .335, .163, Math.cos(a) * .335], [0, a, 0]); }
}
// The tower that folds: three floors, each one a little narrower, and a lever on the roof. Returns drop(y), which puts the roof at a height, and the lever.
function follyModel(scene) {
  const dark = mat('#1c2233', { rough: 1, rim: 0 }), m = { stone: stone(), cap: cap(), dark, glyph: glyph() }, each = FOLLY.tall / 3, g = group(scene, [FOLLY.x, 0, FOLLY.z], 'folly'); g.rotation.y = FOLLY.yaw;
  const floors = [0, 1, 2].map(i => { const f = group(g), top = FOLLY.y + each * (i + 1), h = FOLLY.half - i * .05; notched(f, { x: 0, z: 0, yaw: 0, hx: h, hz: h, y0: top - each - (i ? .25 : .6), y1: top, grab: true }, m); bake(f); return { f, top }; });
  const at = atLever(), box0 = group(scene, [at.x, 0, at.z], 'lever'); box0.rotation.y = FOLLY.yaw + .785; add(box0, box(.42, .3, .34, .04), stone(), [0, .13, 0]); add(box0, box(.3, .05, .22, .01), glyph(), [0, .29, 0]); const arm = group(box0, [0, .26, 0]); add(arm, cyl(.035, .045, .62, 6), bronze(), [0, .31, 0]); add(arm, new T.IcosahedronGeometry(.085, 0), glyph(), [0, .64, 0]);
  return { arm, drop(y) { floors.forEach(({ f, top }, i) => { f.position.y = Math.min(0, y - (2 - i) * .05 - top); }); box0.position.y = y; } };
}
// A dead tree without leaves, with places to sit
function roostModel(g) {
  const wood = mat('#5a5468', { rough: .95, rim: .4 }); add(g, loft([[0, .75, .7, .2], [.5, .5, .48, .14], [2, .4, .38, .1, .04], [ROOST.tall, .2, .2, .05, .1]]), wood, [0, -.2, 0], [-PI / 2, 0, 0]);
  for (const [a, y, l] of ROOST.limbs) { const q = group(g, [0, y, 0]); q.rotation.y = a; add(q, loft([[0, .2, .18, .05], [l * .6, .13, .12, .03, .04], [l, .07, .07, .02, .02]]), wood); add(q, loft([[0, .09, .08, .02], [.5, .03, .03, .01]]), wood, [0, .04, l * .7], [-.9, .5, 0]); }
}
export const MACHINES = {
  cradled: standModel,
  skyglass(g) { skyModel(g); },
  lamp(g) { lampModel(g, 6.4, mat(WARM, { glow: 1.3 })); }, eye(g) { eyeModel(g, mat('#cfe4ff', { glow: 1 })); }, mirror(g) { mirrorModel(g); }, plate: plateModel,
  well(g) { const { dish, petals } = wellModel(g); dish.rotation.x = -.5; petals.forEach(p => { p.rotation.x = 1.9; }); },
};

export function buildWorks(scene, light, flock) {
  const found = [], still = group(scene, [0, 0, 0], 'masonry'), heads = Object.fromEntries(GROVES.map(g => [g.id, mat(WARM, { glow: 1.5, id: 'lamp-' + g.id })])), hot = new T.Color(WARM), cold = new T.Color('#39424f');
  // --- Lamps, with a halo each and a pool of light under the big ones
  const at = [], sizes = [], which = [], pools = [];
  for (const l of LAMPS) {
    const y = heightAt(l.x, l.z), g = group(still, [l.x, y, l.z]); g.rotation.y = l.x; const top = y + lampModel(g, l.tall, heads[l.grove]), i = GROVES.findIndex(q => q.id === l.grove); at.push(l.x, top, l.z); sizes.push(l.tall); which.push(i); l.head = top; found.push({ id: 'lamp', x: l.x, y: y + Math.min(2.6, l.tall * .62), z: l.z });
    const h = top - y; const c = add(scene, cyl(.3, l.tall * .62, h, 12, true), shader('varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', 'varying vec2 u;uniform float k;void main(){gl_FragColor=vec4(1.,.84,.52,k*.13*u.y*u.y);\n#include <colorspace_fragment>\n}', { k: { value: 1 } }, ADD), [l.x, y + h / 2, l.z]); pools.push({ c, grove: l.grove });
  }
  const hg = new T.BufferGeometry(); hg.setAttribute('position', new T.Float32BufferAttribute(at, 3)); hg.setAttribute('size', new T.Float32BufferAttribute(sizes, 1)); hg.setAttribute('grove', new T.Float32BufferAttribute(which, 1)); const lit = { value: new T.Vector3(1, 1, 1) }, px = { value: 800 };
  const halos = new T.Points(hg, shader('attribute float size,grove;uniform vec3 lit;uniform float px;varying float k;void main(){k=grove<.5?lit.x:grove<1.5?lit.y:lit.z;vec4 m=viewMatrix*vec4(position,1.);m.xyz*=1.-min(.4,1.2/length(m.xyz));gl_Position=projectionMatrix*m;gl_PointSize=min(420.,size*.55*px/-m.z);}', 'varying float k;void main(){float r=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-r),2.4);gl_FragColor=vec4(1.,.85,.55,a*k*.75);\n#include <colorspace_fragment>\n}', { lit, px }, { blending: T.AdditiveBlending })); halos.frustumCulled = false; scene.add(halos);
  // --- Eyes, and the buried lines that join each one to its lamps
  const irises = {}; for (const k in EYES) {
    const e = EYES[k], from = k === 'near' ? MIRRORS.m1 : MIRRORS[k === 'west' ? 'm3' : 'm4'], g = group(scene, [e.x, e.y, e.z], 'eye'); g.rotation.y = Math.atan2(from.x - e.x, from.z - e.z); irises[k] = mat('#9fb4d8', { glow: 1, id: 'iris-' + k }); eyeModel(g, irises[k]); bake(g); found.push({ id: 'eye', x: e.x, y: e.y + 2, z: e.z });
  }
  const o = new T.Object3D(); for (const g of GROVES) {
    const spots = []; for (const l of LAMPS.filter(q => q.grove === g.id)) { const e = EYES[g.id], d = Math.hypot(l.x - e.x, l.z - e.z), n = Math.floor(d / 1.7); for (let i = 1; i < n; i++) { const t = i / n, x = lerp(e.x, l.x, t), z = lerp(e.z, l.z, t); if (Math.hypot(x - g.x, z - g.z) > 1.4 || g.id !== 'near') spots.push([x, z, Math.atan2(l.x - e.x, l.z - e.z)]); } }
    for (const [geo, m, dy] of [[box(.36, .2, .7, .05), stone(), -.07], [box(.09, .05, .45, .01), heads[g.id], .04]]) { const q = new T.InstancedMesh(geo, m, spots.length); spots.forEach(([x, z, r], i) => { o.position.set(x, heightAt(x, z) + dy, z); o.rotation.y = r; o.updateMatrix(); q.setMatrixAt(i, o.matrix); }); q.receiveShadow = true; q.frustumCulled = false; scene.add(q); }
  }
  // --- Mirrors. Each one faces halfway between where light comes from and where it goes.
  const UP = new T.Vector3(0, 1, 0), source = { m1: WELL, m2: EYES.near, m3: MIRRORS.m2, m4: MIRRORS.m2 }, mirrors = {};
  const facing = (m, stop) => { const a = source[m], p = MIRRORS[m], n = q => { const d = Math.hypot(q.x - p.x, q.z - p.z); return [(q.x - p.x) / d, (q.z - p.z) / d]; }, [ax, az] = n(a), [bx, bz] = n(stop); return Math.atan2(ax + bx, az + bz); };
  for (const k in MIRRORS) { const p = MIRRORS[k], g = group(scene, [p.x, p.y, p.z], 'mirror'), h = mirrorModel(g), yaws = p.stops.map(s => facing(k, s)); mirrors[k] = { g, h, yaws, a: yaws[light.turn[k]], }; const t = { id: 'mirror', key: k, x: p.x, y: p.y + 2, z: p.z }; mirrors[k].target = t; found.push(t); }
  const folly = follyModel(scene), lever = { ...atLever(), y: 0 }, foot = { x: FOLLY.x, y: FOLLY.y + 1.2, z: FOLLY.z }; let pulled = light.raised ? 1 : 0;
  // --- The flock on the western eye, and the tree it can move to
  const tree = group(scene, [ROOST.x, ROOST.y, ROOST.z], 'roost'); roostModel(tree); bake(tree); const branch = { x: ROOST.x, y: ROOST.y + 1.7, z: ROOST.z }, resting = { id: 'veilswift', x: 0, y: 0, z: 0, live: true }; found.push(resting);
  const eyeYaw = Math.atan2(MIRRORS.m3.x - EYES.west.x, MIRRORS.m3.z - EYES.west.z), turned = new T.Quaternion(), dir = new T.Vector3(), CLING = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), eyeYaw).multiply(new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(-1, 0, 0), new T.Vector3(0, 0, 1), new T.Vector3(0, 1, 0))));
  // Most of the birds huddle on the front of the eye, bellies against the glass and backs to the light. The last two sit on top of its ring. Each also has a place of its own on a limb.
  // For the huddle: how far to the side, how high, how far out the feet hold on, and how much the bird leans over
  const HUDDLE = [[-.23, .4, -.01, .2], [.19, .45, -.02, -.13], [-.43, .07, .01, .3], [-.02, .11, .1, -.07], [.41, .04, .02, -.27], [-.2, -.25, .08, .1], [.22, -.29, .07, -.18]], RING = [[-.43, .71, 0, .5], [.36, .75, 0, -.9]];
  const birds = [...Array(9)].map((_, i) => {
    const { g, pose } = beastOf('veilswift'), up = i >= HUDDLE.length, [u, v, off, lean] = up ? RING[i - HUDDLE.length] : HUDDLE[i], [a, y, l] = ROOST.limbs[i % 3], out = l * (.38 + .24 * Math.floor(i / 3)); scene.add(g);
    const hold = up ? new T.Quaternion().setFromAxisAngle(UP, eyeYaw + lean) : CLING.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(.1, lean, 0, 'YXZ')));
    return { g, pose, hold, grip: 0, seed: i * 1.7, x: 0, y: 0, z: 0, vx: 0, vz: 0, yaw: 0, fly: 0, on: { x: EYES.west.x + Math.sin(eyeYaw) * off + Math.cos(eyeYaw) * u, y: EYES.west.y + HIGH + v, z: EYES.west.z + Math.cos(eyeYaw) * off - Math.sin(eyeYaw) * u }, bed: { x: ROOST.x + Math.sin(a) * out, y: ROOST.y + y + .09, z: ROOST.z + Math.cos(a) * out, yaw: a + PI / 2 } };
  });
  function flight(dt, clock, still) {
    const m = flock.mode, home = m === 'asleep' || m === 'back' && Math.hypot(flock.x - EYES.west.x, flock.z - EYES.west.z) < 2, bed = flock.settled && Math.hypot(flock.x - ROOST.x, flock.z - ROOST.z) < 2; let sx = 0, sy = 0, sz = 0;
    birds.forEach((b, i) => {
      const spin = clock * 1.9 + i * .7, seat = home ? b.on : bed ? b.bed : null, tx = seat ? seat.x : flock.x + Math.cos(spin) * (1.5 + i % 3 * .4), ty = seat ? seat.y : flock.y + Math.sin(clock * 1.3 + b.seed) * .5, tz = seat ? seat.z : flock.z + Math.sin(spin) * (1.5 + i % 3 * .4);
      const d = Math.hypot(tx - b.x, ty - b.y, tz - b.z), k = still ? 1 : 1 - Math.exp(-dt * (seat ? 3.2 : 2.6 + i * .12)), x = b.x, z = b.z; b.x += (tx - b.x) * k; b.y += (ty - b.y) * k; b.z += (tz - b.z) * k; if (!still && Math.hypot(b.x - x, b.z - z) > dt * .4) { const w = Math.atan2(b.x - x, b.z - z); b.yaw += Math.atan2(Math.sin(w - b.yaw), Math.cos(w - b.yaw)) * Math.min(1, dt * 7); }
      const want = seat && d < .35 ? 0 : 1; b.fly = still ? want * !seat : clamp(b.fly + Math.sign(want - b.fly) * dt * 3); if (seat === b.bed && !b.fly) b.yaw += Math.atan2(Math.sin(seat.yaw - b.yaw), Math.cos(seat.yaw - b.yaw)) * (still ? 1 : Math.min(1, dt * 4));
      b.g.position.set(b.x, b.y, b.z); turned.setFromAxisAngle(UP, b.yaw); b.grip = home ? 1 - b.fly : still ? 0 : Math.max(0, b.grip - dt * 3); b.g.quaternion.copy(turned).slerp(b.hold, b.grip);
      // Asleep, they breathe and barely stir
      b.g.scale.setScalar(1.25 * (1 + Math.sin(clock * 1.5 + b.seed) * .025 * b.grip)); b.pose((home ? clock * .3 : clock) + b.seed, 0, { fly: b.fly }); sx += b.x / 9; sy += b.y / 9; sz += b.z / 9;
    });
    resting.x = sx; resting.y = sy; resting.z = sz;
  }
  const prism = prismModel(group(scene, [MIRRORS.m2.x, MIRRORS.m2.y + HIGH, MIRRORS.m2.z], 'prism'), 1.5);
  // --- The moonwell. Its dish lies level until it is opened, then all of it turns to face the moon.
  const wg = group(scene, [WELL.x, WELL.y, WELL.z], 'well'), { dish, petals, eye } = wellModel(wg); wg.rotation.y = Math.atan2(MIRRORS.m1.x - WELL.x, MIRRORS.m1.z - WELL.z); const level = new T.Quaternion(), toMoon = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), MOON.clone().applyAxisAngle(new T.Vector3(0, 1, 0), -wg.rotation.y)); let shutter = light.open ? 1 : 0, aimed = shutter; found.push({ id: 'well', x: WELL.x, y: WELL.y + 1.1, z: WELL.z });
  const tube = 'varying vec2 u;varying float fd;varying vec3 n,v;void main(){u=uv;vec4 m=modelViewMatrix*vec4(position,1.);fd=length(m.xyz);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}';
  const shaft = add(scene, cyl(1.7, .95, 90, 14, true), shader(tube, 'varying vec2 u;varying vec3 n,v;uniform float k;void main(){float f=pow(abs(dot(normalize(n),v)),1.6);gl_FragColor=vec4(.62,.8,1.,f*k*.3*(1.-u.y)*smoothstep(0.,.02,u.y));\n#include <colorspace_fragment>\n}', { k: { value: 0 } }, ADD)); shaft.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), MOON); shaft.position.set(WELL.x, WELL.y + DISH, WELL.z).addScaledVector(MOON, 45.4); shaft.frustumCulled = false;
  {   // the second star tablet
    const g = group(scene, [plate.x, COURT.y + TOP, plate.z], 'plate'); plateModel(g); g.rotation.y = Math.atan2(WELL.x - plate.x, WELL.z - plate.z); found.push({ id: 'plate', x: plate.x, y: COURT.y + TOP + .8, z: plate.z });
  }
  const sg = group(scene, [SKYGLASS.x, SKYGLASS.y, SKYGLASS.z], 'skyglass'), lens = skyModel(sg); sg.rotation.y = Math.atan2(BASE.x - SKYGLASS.x, BASE.z - SKYGLASS.z); found.push({ id: 'skyglass', x: SKYGLASS.x, y: SKYGLASS.y + 1.3, z: SKYGLASS.z });
  // --- The ledges that slide in and out of the tall tower, each with the dark slot it goes into
  const sliders = SLIDERS.map(s => {
    setSlider(s, 1);       // out, wherever an earlier landing left it
    const { solid, hx, hz, down, slide: [nx, nz] } = s, g = group(scene, [solid.x, solid.y1, solid.z], 'slider'), lit = mat('#b9a2ff', { glow: 1.1, id: 'slider-' + s.lag }); g.rotation.y = solid.yaw;
    add(g, box(hx * 2 - .06, down - .1, hz * 2 - .06, .03), stone(), [0, -down / 2 - .04, 0]); add(g, box(hx * 2, .12, hz * 2, .03), cap(), [0, -.06, 0]); add(g, box(hx * 2 + .03, .05, hz * 2 + .03, .01), lit, [0, -.2, 0]);
    const slot = group(still, [solid.x, solid.y1, solid.z]); slot.rotation.y = solid.yaw; add(slot, box(nx ? .04 : hx * 2 + .16, down + .16, nz ? .04 : hz * 2 + .16, .01), mat('#1c2233', { rough: 1, rim: 0 }), [-nx * (hx + .02), -down / 2, -nz * (hz + .02)]);
    return { s, g, lit, t: s.lag, k: 1 };
  });
  bake(still);
  // --- Beams, taken from a pool as the light spreads. They thin out close to the camera, so one overhead never hides ERIS.
  const pool = [], A = new T.Vector3(), B = new T.Vector3(), D = new T.Vector3();
  function ray(i) {
    if (pool[i]) return pool[i]; const g = group(scene), u = { k: { value: 1 }, held: { value: 0 }, len: { value: 1 } };
    const sh = (c, a, pw) => shader(tube, `varying vec2 u;varying float fd;varying vec3 n,v;uniform float uTime,held,len;uniform vec3 c;void main(){float f=pow(abs(dot(normalize(n),v)),${pw});float m=u.y*len;float a=${a}*f*(.86+.14*sin(m*3.-uTime*9.));a*=mix(1.,smoothstep(1.,.45,u.y),held)*smoothstep(2.,8.,fd);gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n}`, { ...u, c: col(c) }, ADD);
    const tubes = [add(g, new T.CylinderGeometry(.07, .07, 1, 8, 1, true), sh('#ffffff', '.95', '.7')), add(g, new T.CylinderGeometry(.24, .24, 1, 10, 1, true), sh('#8fc0ff', '.5', '2.2'))]; for (const m of tubes) m.frustumCulled = false;
    const tip = add(scene, new T.IcosahedronGeometry(.3, 1), shader(tube, 'varying vec3 n,v;void main(){gl_FragColor=vec4(.8,.92,1.,pow(abs(dot(normalize(n),v)),2.5)*.8);\n#include <colorspace_fragment>\n}', {}, ADD)); return pool[i] = { g, u, tip };
  }
  const high = p => p === WELL ? LENS.y : HIGH;
  // --- The burrows, and beside the middle one what the glintmoles have collected
  const soil = mat('#4d4658', { rough: 1, rim: .15 });
  for (const at of [DEN, HOLE]) { const hole = group(scene, [at.x, heightAt(at.x, at.z), at.z], 'burrow'); add(hole, new T.TorusGeometry(.95, .42, 5, 11), soil, [0, .05, 0], [PI / 2, 0, 0]); add(hole, cyl(.75, .75, .05, 10), mat('#0b0d14', { rough: 1, rim: 0 }), [0, .06, 0]); for (let i = 0; i < 9; i++) { const a = i * .72 + .4, r = 1.15 + (i % 3) * .28; add(hole, i % 2 ? new T.OctahedronGeometry(.08, 0) : box(.13, .05, .1, .01), i % 3 ? bronze() : glyph(), [Math.cos(a) * r, .22 - (i % 3) * .06, Math.sin(a) * r], [i, a, .3]); } bake(hole); }
  const loot = prismModel(group(scene, [DEN.x + 1.05, heightAt(DEN.x, DEN.z) + .72, DEN.z + .55]), .8);

  const niche = buildNiche(scene, NICHE, [stone(), cap(), '#b9a2ff'], g => standModel(group(g, [0, 0, .06]))), stand = { id: 'cradled', x: NICHE.x + Math.sin(NICHE.yaw) * .1, y: NICHE.y + .95, z: NICHE.z + Math.cos(NICHE.yaw) * .1, on: false }; found.push(stand);
  const sleepers = buildSleepers(scene, SEEDS, heightAt); found.push(sleepers.target);

  // --- Base
  const pod = group(scene, [BASE.x, BASE.y, BASE.z], 'pod'), base = podModel(pod); let opened = 0;
  return {
    found, mirrors, slid: [], lever, foot, branch, resting, lid: 0, pod, lens: true, door: false, awake: false,       // door: has the listening door opened? awake: have the sleeping seeds been warmed?
    update(dt, clock, deployed, view) {
      this.slid.length = 0; for (const q of sliders) {       // slid: where a ledge has just begun to move
        q.t += dt; const { k, warn } = slideAt(q.t), { solid } = q.s, shake = warn ? Math.sin(clock * 55) * .012 : 0; if (k !== q.k && (q.k === 0 || q.k === 1)) this.slid.push(solid); q.k = k;
        setSlider(q.s, k); q.g.position.set(solid.x + shake, solid.y1, solid.z + shake); q.g.visible = k > 0; q.lit.emissiveIntensity = warn ? .5 + .6 * Math.sin(clock * 22) ** 2 : .2 + k * .9;
      }
      lens.visible = this.lens; niche.update(dt, clock, this.door); sleepers.update(dt, clock, this.awake); stand.on = this.door; px.value = view.h * (view.pixels || 1); lit.value.set(light.lit.near, light.lit.west, light.lit.east); for (const p of pools) { p.c.material.uniforms.k.value = light.lit[p.grove]; p.c.visible = light.lit[p.grove] > .01; }
      for (const g of GROVES) { const k = light.lit[g.id], flick = k > .02 && k < .98 ? .75 + .25 * Math.sin(clock * 43) * Math.sin(clock * 17) : 1; heads[g.id].emissiveIntensity = k * 1.5 * flick; heads[g.id].color.lerpColors(cold, hot, k); }
      for (const k in irises) { const s = light.sees[k] ? 1 : 0; irises[k].emissiveIntensity += ((s ? 2.4 : .15) - irises[k].emissiveIntensity) * Math.min(1, dt * 5); }
      for (const k in mirrors) { const m = mirrors[k], want = m.yaws[light.turn[k]], d = Math.atan2(Math.sin(want - m.a), Math.cos(want - m.a)); m.a += d * (1 - Math.exp(-dt * 6)); m.h.rotation.y = m.a; }
      const roof = setFolly(light.fold), m4 = mirrors.m4; folly.drop(roof); lever.y = roof + .5; pulled += ((light.raised ? 1 : 0) - pulled) * Math.min(1, dt * 6); folly.arm.rotation.x = lerp(-.7, .7, pulled); m4.g.position.y = roof - FOLLY.low; m4.target.y = m4.g.position.y + 2; flight(dt, clock);
      prism.visible = light.prism; prism.rotation.y = clock * .5; prism.position.y = MIRRORS.m2.y + HIGH + Math.sin(clock * 1.2) * .04; mirrors.m2.h.visible = !light.prism; loot.visible = !light.have && !light.prism; loot.rotation.y = clock * .8;
      shutter += ((light.open ? 1 : 0) - shutter) * Math.min(1, dt * 2.2); aimed += ((light.open ? 1 : 0) - aimed) * Math.min(1, dt * 1.5); dish.quaternion.slerpQuaternions(level, toMoon, smooth(0, 1, aimed)); petals.forEach(p => { p.rotation.x = shutter * 1.95; }); eye.emissiveIntensity = .35 + smooth(.3, 1, shutter) * 1.6; shaft.material.uniforms.k.value = smooth(.3, 1, shutter); shaft.visible = shutter > .05;
      light.beams.forEach((b, i) => {
        const r = ray(i); A.set(b.a.x, b.a.y + high(b.a), b.a.z); B.set(b.b.x, b.b.y + high(b.b), b.b.z); if (b.a === WELL) { const d = Math.hypot(B.x - A.x, B.z - A.z), k = (LENS.z + .2) / d; A.x += (B.x - A.x) * k; A.z += (B.z - A.z) * k; } const len = A.distanceTo(B); D.subVectors(B, A).normalize(); r.g.visible = r.tip.visible = true; r.g.position.copy(A).addScaledVector(D, len * b.k / 2); r.g.quaternion.setFromUnitVectors(UP, D); r.g.scale.set(1, Math.max(.001, len * b.k), 1); r.u.len.value = len * b.k; r.u.held.value = b.held ? 1 : 0; r.tip.position.copy(A).addScaledVector(D, len * b.k); r.tip.visible = !b.held;
      });
      for (let i = light.beams.length; i < pool.length; i++) pool[i].g.visible = pool[i].tip.visible = false;
      opened += Math.sign(deployed - opened) * Math.min(Math.abs(deployed - opened), dt / 3.2); base(clamp(opened, 0, 1), clock, this.lid); dome.off = opened < .5;
    },
    built: () => opened >= 1, fold(k) { opened = k; }, settle() { opened = 1; flight(0, 0, true); niche.settle(this.door); sleepers.settle(this.awake); },
  };
}
