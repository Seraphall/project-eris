// The field station's buildings: a greenhouse and a wildlife bay that unfold beside the pod once the base is up. The workbench is on the ship.
// Also the grips on ERIS's hands. What the buildings do is in rules.js, and where they stand is in places.js.
import * as T from 'three';
import ERIS from '../eris.js';
import { clamp, lerp, smooth } from '../level.js';
import { land } from '../land.js';
import { PLANTS as MEADOW, bake, merge } from '../living.js';
import { PLANTS as FOREST } from '../night/flora.js';
import { PLANTS as COAST } from '../coast/flora.js';
import { PLANTS as SKY } from '../sky/flora.js';
import { PLANTS as ICE } from '../ice/flora.js';
import { PLANTS as CITY } from '../city/flora.js';
import { sound } from '../sound.js';
import { wear } from '../bay/wear.js';
import { partSize } from '../pack.js';
import { FLOOR, buildBay } from './bay.js';
import { outline } from './holo.js';
import { makeLying } from '../bay/lying.js';
import { FLIES, SIZE, seat } from './seats.js';
import { buildGreenhouse } from './greenhouse.js';
import { PLACES } from './places.js';
import { HELPERS } from './rules.js';
import { tend } from './tend.js';

const { mat, add, group, loft, box, cyl } = ERIS, PI = Math.PI;
const shell = () => mat('#e2e7f0', { rough: .3, metal: .1, rim: .2 }), deep = () => mat('#a3abb8', { rough: .35, metal: .25 }), dark = () => mat('#2b3138', { rough: .85, rim: .3 }), glow = () => mat('#80c0ff', { glow: 1.1 }), amber = () => mat('#ffcf6a', { glow: 1.3 }), bronze = () => mat('#b98a4e', { rough: .45, metal: .35, rim: .3 });
const deck = (g, w, d) => { add(g, box(w, .5, d, .06), deep(), [0, -.12, 0]); add(g, box(w - .16, .06, d - .16, .01), dark(), [0, .14, 0]); add(g, box(w * .6, .05, .03, .005), glow(), [0, .02, d / 2 + .005]); };

// Each builder faces +z and returns what moves in it
const BUILD = {
  greenhouse: buildGreenhouse,
  bay: buildBay,
  workshop(g) {
    deck(g, 3, 1.6); add(g, box(2.7, .12, .87, .03), shell(), [0, .95, -.185]); for (const s of [-1, 1]) add(g, box(.5, .75, .7, .04), deep(), [s * 1.05, .52, -.15]); add(g, box(2.7, 1.4, .1, .03), dark(), [0, 1.6, -.62]); add(g, box(2.9, .1, .5, .03), shell(), [0, 2.33, -.45]); add(g, box(2.3, .04, .06, .01), amber(), [0, 2.26, -.3]);
    // Tools on the wall, a vice and a gear on the bench
    for (const [x, h] of [[-1.05, .5], [-.8, .36], [-.55, .44]]) { add(g, box(.06, h, .05, .01), bronze(), [x, 1.75, -.54]); add(g, box(.18, .09, .07, .02), deep(), [x, 1.75 + h / 2, -.54]); } add(g, new T.TorusGeometry(.2, .055, 5, 10), bronze(), [1, 1.7, -.54]); for (let i = 0; i < 6; i++) add(g, box(.09, .09, .08, .01), bronze(), [1 + Math.cos(i * PI / 3) * .27, 1.7 + Math.sin(i * PI / 3) * .27, -.54], [0, 0, i * PI / 3]);
    add(g, box(.3, .2, .3, .03), deep(), [.95, 1.1, -.05]); add(g, box(.36, .03, .26, .005), glow(), [.1, 1.03, -.1]); bake(g);
    const arm = group(g, [-.75, 1, -.2], 'arm'); add(arm, cyl(.13, .16, .14, 8), shell(), [0, .05, 0]); const elbow = group(arm, [0, .1, 0]); add(elbow, box(.09, .62, .09, .02), shell(), [0, .3, 0]); const wrist = group(elbow, [0, .6, 0]); add(wrist, box(.07, .07, .55, .02), shell(), [0, 0, .24]); add(wrist, cyl(.05, .02, .18, 6), amber(), [0, -.09, .5]);
    return { arm, elbow, wrist, top: 2.8 };
  },
};
// A crop, without the shaders that react to a planet's own water or lamps
export function crop(id) { const g = new T.Group(); for (const [geo, colour, o, lit] of MEADOW[id] || FOREST[id] || COAST[id] || SKY[id] || ICE[id] || CITY[id]) if (!o?.snow)  add(g, geo, mat(lit && lit.power > .5 ? lit.glow : colour, lit && lit.power > .5 ? { ...o, glow: .5 } : { ...o })); return g; }
export const TALL = { threadgrass: .75, thirstbulb: .95, hushcap: 1, nightbell: .85, whisperreed: .62, saltpillow: 1, tetherbloom: .8, skyplum: .8, emberbud: .95, frostlace: .9, lanternkelp: .3, sillbloom: .95 };

const M = new T.Matrix4(), P = new T.Vector3(), Q = new T.Quaternion(), S = new T.Vector3();
// wears(id): does this partner have gear on that can be seen? den: the bay's own rules, see ../bay/rules.js. modelOf: models of this planet's animals. friends(): ids of the kinds ERIS has befriended here.
export function buildStation(scene, { modelOf, wears = () => false, station, friends, planet, den, body }) {
  const { base } = land, marks = new T.OctahedronGeometry(.13, 0), parts = Object.entries(PLACES).map(([id, p]) => {
    const g = group(scene, [base.x + p.x, base.y, base.z + p.z], id); g.rotation.y = p.face; const it = BUILD[id](g, planet), mark = add(g, marks, amber(), [0, it.top, 0]); mark.castShadow = false; mark.scale.y = 1.5;
    return { id, g, mark, ...it, solids: land.solids.filter(s => s.kind === 'station' && s.id === id), at: { x: base.x + p.x, y: base.y + 1.1, z: base.z + p.z } };
  }), [green, bay] = parts; let open = 0, given = null; const guests = {}, beds = tend(green, station, green.at, PLACES.greenhouse.face);
  // Who is home sits in the bay, everyone in their own place. From a few steps away each of them is one still shape, which costs far less to draw.
  const make = (id, size, seat) => { const g = group(bay.seats[seat], [0, 0, 0], id), live = modelOf(id), still = modelOf(id), flat = seat === 'table'; let fit = null, turn = 0; if (flat) { const l = makeLying(live.g, id, live.pose), k = makeLying(still.g, id, still.pose); l.lie(true); k.lie(true); live.pose = (t, v, s) => l.pose(t, { laid: 1, ...(s?.treat && { treat: s.treat }) }); still.pose = t => k.pose(t, { laid: 1 }); still.pose(1.2); still.g.updateMatrixWorld(true); const b = new T.Box3().setFromObject(still.g).getSize(new T.Vector3()).multiplyScalar(size), long = b.z > b.x; turn = long ? Math.PI / 2 : 0; const dots = [], p = new T.Vector3(); for (let i = 0; i < 6; i++) { still.pose(i * 1.1); still.g.updateMatrixWorld(true); still.g.traverse(o => { const q = o.isMesh && o.geometry.attributes.position; if (q) for (let n = 0; n < q.count; n++) { p.fromBufferAttribute(q, n).applyMatrix4(o.matrixWorld).multiplyScalar(size); dots.push(long ? [p.z, p.y, -p.x] : p.toArray()); } }); } fit = outline(dots); } const dressed = wears(id); if (dressed) { wear(id, live); wear(id, still); } live.g.scale.setScalar(size); still.g.scale.setScalar(size); still.pose?.(1.2, 0, { walked: 0, treat: '' }); g.add(live.g, still.g); bake(still.g); for (const q of [live.g, still.g]) q.traverse(o => { o.castShadow = q === still.g; }); return { g, live, still, dressed, turn, fit, place: seat, fly: FLIES.includes(id) }; };
  function settle(home, sick) {
    const want = seat(home); if (sick) want[sick.id] = 'table'; for (const id in guests) if (guests[id].place !== want[id]) { guests[id].g.removeFromParent(); delete guests[id]; }
    for (const id in want) if (guests[id] && guests[id].dressed !== wears(id)) { guests[id].g.removeFromParent(); delete guests[id]; }
    for (const id in want) guests[id] ||= make(id, want[id] === 'table' ? sick.size : SIZE[id] || 1.15, want[id]);
  }
  const o = {
    green, targets: beds.targets, caring: false,       // while a patient is treated, it is drawn by ../bay/care-view.js, and everyone else is out of the picture
    // Where a patient lies, and the floor that ERIS stands on behind the table
    table() { const s = bay.seats.table; bay.g.updateMatrixWorld(true); const at = s.getWorldPosition(new T.Vector3()); return { at: { x: at.x, y: at.y, z: at.z }, yaw: PLACES.bay.face, floor: bay.g.position.y + FLOOR }; }, at: Object.fromEntries(parts.map(p => [p.id, p.at])), settle() { open = 1; }, open: () => open >= 1,
    // A patient that ERIS lays down goes the last bit from its hands to its place. from: where it was, as a matrix
    lay(from) { given = { from, k: 0 }; },
    // folds: how far they have unfolded, 0 to 1, while the base is being packed or unpacked
    update(dt, t, up, folds = null) {
      const was = open; if (folds !== null) up = true; open = folds !== null ? Math.min(.999, folds) : clamp(open + (up ? dt / 1.9 : -9)); if (up && folds === null && was === 0 && open < 1) sound.play('unfold', { at: base, gain: .5 });
      parts.forEach((p, i) => { const k = partSize(i, open); p.g.visible = k > 0; p.g.scale.set(.4 + .6 * k, Math.max(.01, k), .4 + .6 * k); for (const s of p.solids) s.off = k < .5; const ready = open === 1 && (station.waiting(p.id) || p.id === 'bay' && den.well()); p.mark.visible = ready; if (ready) { p.mark.rotation.y = t * 1.6; p.mark.position.y = p.top + Math.sin(t * 2.4) * .07; } });
      if (!open) return;
      green.update(dt, innerHeight * 1.7); beds.update(dt, open === 1);
      const home = folds !== null ? [] : friends().filter(k => HELPERS[k] && k !== den.partner && (station.away(k) ?? 1) === 1), sick = folds === null && den.aboard ? den.patient : null; settle(home, sick); bay.update(t, home.length, sick && !o.caring && !given ? guests[sick.id].fit : null, den.well()); if (!sick) given = null; let i = 0; const { x, z } = bay.at, d = Math.hypot(body.x - x, body.z - z), near = d < 7;
      for (const id in guests) {
        const q = guests[id], s = t + i++ * 2.7, ill = q.place === 'table' && !den.well(); q.g.visible = d < 45 && !o.caring; q.live.g.visible = near; q.still.g.visible = !near; if (!q.g.visible) continue;
        q.g.position.y = q.fly && q.place !== 'table' ? .14 + Math.sin(s * 1.4) * .05 : 0; q.g.rotation.set(0, q.place === 'table' ? q.turn : Math.sin(s * .23) * .4, 0); if (near) q.live.pose?.(ill ? s * .4 : s, 0, { walked: 0, treat: !ill && station.away(id) === 1 ? 'pet' : '' });
        if (q.place === 'table') { q.g.position.set(0, 0, 0); q.g.scale.setScalar(1); if (given) {
          const u = given.k = Math.min(1, given.k + dt / .5), e = u * u * (3 - 2 * u), was = M.copy(q.g.parent.matrixWorld).invert().multiply(given.from); was.decompose(P, Q, S); q.g.position.lerp(P, 1 - e); q.g.quaternion.slerp(Q, 1 - e); q.g.scale.setScalar(lerp(S.x / q.live.g.scale.x, 1, e)); if (u === 1) given = null;
        } }
      }
    },
  }; return o;
}

// The workbench, which stands on the ship. ready: is there something it can make now?
export function buildWorkshop(parent, at, yaw) {
  const g = group(parent, at, 'workshop'); g.rotation.y = yaw; const { arm, elbow, wrist, top } = BUILD.workshop(g), mark = add(g, new T.OctahedronGeometry(.13, 0), amber(), [0, top, 0]); mark.castShadow = mark.visible = false; mark.scale.y = 1.5; let busy = 0;
  return {
    craft() { busy = 2.4; },       // the arm gets to work
    update(dt, t, ready) {
      mark.visible = ready; mark.rotation.y = t * 1.6; mark.position.y = top + Math.sin(t * 2.4) * .07;
      busy = Math.max(0, busy - dt); const w = busy ? 7 : .5, k = busy ? .5 : .12; arm.rotation.y = .5 + Math.sin(t * w) * k; elbow.rotation.x = .25 + Math.sin(t * w * 1.3) * k * .5; wrist.rotation.x = .35 + Math.cos(t * w * 1.7) * k * .5;
    },
  };
}
// Bands and hooks on both of ERIS's hands. They sit on the palm, so the left ones fold away with it for the scanner.
export function wearGrips(eris) {
  eris.root.traverse(o => {
    if (o.name !== 'palm' || o.getObjectByName('grips')) return; const g = group(o, [0, 0, 0], 'grips');
    add(g, new T.TorusGeometry(.036, .008, 5, 12), bronze(), [0, 0, .03]);
    for (const x of [-.017, .017]) add(g, merge([[cyl(.006, .009, .05, 5), [x, .022, .055], [1.35, 0, 0]], [new T.ConeGeometry(.0075, .05, 5), [x, .012, .093], [2.35, 0, 0]]]), mat('#f1cf9f', { rough: .5, rim: .3 }));
  });
}
// The sound emitter: a collar with three small horns, on ERIS's chest just under the neck
export function wearEmitter(eris) {
  const chest = eris.root.getObjectByName('chest'), neck = chest.getObjectByName('neck'); if (chest.getObjectByName('emitter')) return; const g = group(chest, [0, neck.position.y - .015, neck.position.z], 'emitter'), green = mat('#5f9f93', { rough: .45, metal: .4, rim: .35 });
  add(g, new T.TorusGeometry(.098, .013, 5, 18), green, [0, 0, 0], [PI / 2, 0, 0]); for (const a of [-.62, 0, .62]) { const h = group(g, [Math.sin(a) * .1, -.006, Math.cos(a) * .1]); h.rotation.y = a; add(h, cyl(.03, .01, .055, 8, true), mat('#5f9f93', { rough: .45, metal: .4, rim: .35, double: true }), [0, 0, .024], [PI / 2, 0, 0]); add(h, cyl(.018, .018, .006, 8), mat('#ffd08a', { glow: 1.1 }), [0, 0, .02], [PI / 2, 0, 0]); }
}
// The glider: a pack on ERIS's back with two wings of tether silk that fold along it. Returns open(k), from 0 to 1.
export function wearGlider(eris) {
  const chest = eris.root.getObjectByName('chest'), neck = chest.getObjectByName('neck'), old = chest.getObjectByName('glider'); if (old) return old.userData.open;
  const g = group(chest, [0, neck.position.y - .13, neck.position.z - .125], 'glider'), wood = mat('#a8785a', { rough: .7, rim: .3 }), silk = mat('#f4efd6', { rough: .8, rim: .4, glow: .28, double: true, id: 'silk' }), edge = mat('#c79a5b', { rough: .45, metal: .35, rim: .3 }); for (const s of [-1, 1]) { add(g, box(.03, .19, .05, .01), wood, [s * .078, 0, 0]); add(g, box(.17, .03, .05, .01), wood, [0, s * .085, 0]); } add(g, new T.OctahedronGeometry(.02, 0), mat('#b58aff', { glow: 1 }), [0, .087, -.032]);       // an open frame, with room for the heat core
  // Each wing is three ribs with silk between them, spread like a fan from the shoulder
  const RIBS = [[1.18, .06], [1.02, -.42], [.62, -.86]], wings = [-1, 1].map(s => {
    const w = group(g, [s * .085, .07, -.01], 'wing'), ribs = RIBS.map(() => { const r = group(w); return r; }); ribs.forEach((r, i) => { const [l] = RIBS[i]; add(r, box(l, .016, .016, .004), i ? wood : edge, [s * l / 2, 0, 0]); });
    const cloth = new T.BufferGeometry(), v = new Float32Array(5 * 3 * 3); cloth.setAttribute('position', new T.BufferAttribute(v, 3)); const m = add(w, cloth, silk); m.frustumCulled = false; return { s, ribs, cloth, v };
  }), tip = (s, l, a) => [Math.cos(a) * l * s, 0, -Math.sin(a) * l];
  let was = -1; const open = k => {
    if (Math.abs(k - was) < .002) return; was = k; const e = k * k * (3 - 2 * k), spread = smooth(.15, 1, k);
    for (const { s, ribs, cloth, v } of wings) {
      const w = ribs[0].parent; w.rotation.set(0, 0, 0); w.rotation.order = 'ZXY'; w.rotation.z = s * (-1.42 * (1 - e) + .1 * e); w.rotation.x = -.12 * e;
      const len = .34 + .66 * e, pts = RIBS.map(([l, a], i) => { const q = (i ? .03 * i : 0) * (1 - spread) - a * spread; ribs[i].rotation.y = s * q * 1; ribs[i].scale.x = len; return tip(s, l * len, q * 1); }), P = [pts[0], pts[1], pts[2], [0, 0, -.3 * spread]], O = [0, 0, 0];
      const tri = [O, P[0], P[1], O, P[1], P[2], O, P[2], P[3], P[0], P[0], P[1], P[1], P[2], P[2]]; tri.forEach((q, i) => { v[i * 3] = q[0]; v[i * 3 + 1] = q[1] + (i % 3 && i < 9 ? .012 : 0); v[i * 3 + 2] = q[2]; }); cloth.attributes.position.needsUpdate = true; cloth.computeVertexNormals();
    }
  }; open(0); g.userData.open = open; return open;
}
// The heat core: a small caged cinder on ERIS's back, between the shoulders
// The dive seal: a collar and cuffs of dark rubber, and a glass bell on the back that fills with bubbles
export function wearDive(eris) {
  const chest = eris.root.getObjectByName('chest'), neck = chest.getObjectByName('neck'); if (chest.getObjectByName('dive')) return; const g = group(chest, [0, neck.position.y, 0], 'dive'), rubber = mat('#38473f', { rough: .8, rim: .35 }), rim = mat('#f2b8cc', { rough: .35, rim: .4 });
  add(g, new T.TorusGeometry(.082, .022, 6, 18), rubber, [0, -.01, neck.position.z], [PI / 2, 0, 0]); add(g, new T.TorusGeometry(.082, .007, 4, 18), rim, [0, .014, neck.position.z], [PI / 2, 0, 0]);
  for (const s of [-1, 1]) { add(g, cyl(.034, .034, .11, 9), mat('#9fe0d8', { rough: .1, glow: .3, rim: .8 }), [s * .062, -.2, neck.position.z - .2]); for (const y of [-.262, -.138]) add(g, cyl(.039, .039, .02, 9), rubber, [s * .062, y, neck.position.z - .2]); add(g, box(.03, .02, .16, .005), rubber, [s * .062, -.2, neck.position.z - .1]); }       // the last piece holds it to the back
}
export function wearHeat(eris) {
  const chest = eris.root.getObjectByName('chest'), neck = chest.getObjectByName('neck'); if (chest.getObjectByName('heat')) return; const g = group(chest, [0, neck.position.y - .13, neck.position.z - .125], 'heat'), coil = mat('#7fb2d8', { rough: .35, metal: .45, rim: .4 });
  add(g, new T.IcosahedronGeometry(.036, 1), mat('#ff8a3c', { glow: 1.6 })); add(g, cyl(.052, .058, .02, 10), coil, [0, 0, .03], [PI / 2, 0, 0]); add(g, merge([-.03, 0, .03].map(y => [new T.TorusGeometry(Math.sqrt(.045 ** 2 - y * y), .005, 4, 12), [0, y, 0], [PI / 2, 0, 0]])), coil);
}
