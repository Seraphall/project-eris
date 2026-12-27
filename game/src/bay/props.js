// What can be seen of a trouble on the animal itself, such as resin on its wings or a splint beside its leg, and what ERIS holds while it treats it.
// Everything sits on the animal's own model and is placed by how big that model is, so that it fits all of them.
import * as T from 'three';
import ERIS from '../eris.js';
import { lerp } from '../level.js';

const { mat, add, group, box, cyl } = ERIS, PI = Math.PI, ball = (r, d = 1) => new T.IcosahedronGeometry(r, d), ring = (r, w, n = 12) => new T.TorusGeometry(r, w, 5, n);
const AMBER = () => mat('#f0a040', { rough: .15, glow: .35, rim: .6 }), BRONZE = () => mat('#b98a4e', { rough: .45, metal: .35, rim: .3 }), ICE = () => mat('#cfeaff', { rough: .15, glow: .3, rim: .7 }), SALT = () => mat('#f4f0e8', { rough: .9, rim: .4 }), WOOD = () => mat('#c9b07a', { rough: .8 });
export const STICKS = [.55, 1, 1.45], TILES = ['round', 'pointed', 'flat'];       // for the splint: how long the three are, next to the leg. For the crab: the shapes of the three tiles

// P(x, y, z): a place on the animal, from -1 to 1 along each side of the box around it. s: half of its smallest side
const BUILD = {
  // Lumps of ice along both wings, which let go one after another
  thawgoose({ g, P, s }) { const lumps = [[-.5, .1], [-.2, .3], [.15, .2], [-.3, -.1], [0, .05]].flatMap(([z, y], i) => [-1, 1].map(q => ({ i, m: add(g, box(s * .2, s * .24, s * .32, s * .04), ICE(), P(q * .5, y - .3, z), [.4 * i, .3 * q, .5 * q]) }))); return c => { const k = c ? c.share * 5.5 : 0; for (const { i, m } of lumps) m.scale.setScalar(Math.min(1, Math.max(.001, i + 1 - k))); }; },
  resin({ g, P, W }) {
    const blobs = [-1, 1].map(q => { const b = group(g, P(q * .55, .1, .1)); for (const [x, y, z, r] of [[0, 0, 0, .05], [q * .05, -.01, .035, .035], [-q * .03, .01, -.04, .04], [q * .02, -.02, -.07, .025]]) add(b, ball(r, 0), AMBER(), [x, y, z]).scale.y = .7; add(b, cyl(.006, .012, .12, 5), AMBER(), [q * .04, -.05, 0], [0, 0, q * .7]); return b; });
    return c => { const at = c ? c.step + c.fill * .7 : 0; blobs.forEach((b, i) => b.scale.setScalar(Math.max(.001, 1 - Math.max(0, Math.min(1, at - i))))); void W; };
  },
  grate({ g, P, L }) { const q = group(g, P(.42, -.93, .5)), w = L * .16; add(q, ring(w, w * .16, 8), BRONZE(), [0, 0, 0], [PI / 2, 0, PI / 8]); for (let i = -2; i <= 2; i++) add(q, box(w * .12, w * .12, w * 1.9 * Math.cos(i * .45), .005), BRONZE(), [i * w * .4, 0, 0]); const y = q.position.y; return c => { const k = c ? c.share : 0; q.position.y = y + k * w * .9; q.rotation.z = k * .5; }; },
  cut({ g, P, s }) { const q = group(g, P(.35, -.72, .5)), w = s * .28; const cloth = add(q, cyl(w, w * .9, w * 1.3, 8), mat('#e8d3a0', { rough: .95, rim: .3 }), [0, 0, 0]), mark = add(q, ball(w * .5, 0), mat('#c4574a', { rough: .8 }), [0, 0, w * .7]); return c => { const k = c ? c.share : 0; cloth.scale.set(k ? 1 : .001, Math.max(.001, k), k ? 1 : .001); mark.scale.setScalar(k > .4 ? .001 : 1); }; },
  paw(o) { return BUILD.cut(o); },
  ring({ g, P, s }) { const q = group(g, P(0, -.12, .98)); add(q, ring(s * .36, s * .1, 10), BRONZE()); for (const a of [0, 2.1, 4.2]) add(q, box(s * .1, s * .22, s * .1, .005), BRONZE(), [Math.cos(a) * s * .45, Math.sin(a) * s * .45, 0], [0, 0, a - PI / 2]); const z = q.position.z; return c => { const k = c ? c.share : 0; q.rotation.z = k * 9; q.position.z = z + k * s * .5; }; },
  dazzle() { return () => {}; },
  tear({ g, P, W }) { const q = group(g, P(.1, .9, .42)), gap = add(q, new T.ConeGeometry(W * .22, W * .5, 3), mat('#1f2a3a', { rough: 1 }), [0, 0, 0], [-1.05, 0, 0]); gap.scale.z = .3; return c => { gap.scale.x = Math.max(.02, 1 - (c ? c.share : 0)); }; },
  salt({ g, P, s }) { const bits = [[0, -.3, .95], [.4, -.1, .8], [-.4, 0, .8], [.1, .2, .75], [-.2, -.6, .85], [.3, -.65, .8]].map(([x, y, z], i) => add(g, ball(s * (.26 + (i % 3) * .06), 0), SALT(), P(x, y, z), [i, i * 2, 0])); return c => { const at = c ? c.step * 2 : 0; bits.forEach((b, i) => { b.visible = i >= at; }); }; },
  crust({ g, P, s, head }) { const q = group(g, head || P(0, .5, .8)), bits = [-1, 1].map(k => add(q, ball(s * .13, 0), SALT(), [k * s * .3, s * .16, s * .42], [1, k, 0])); return c => { const at = c ? c.step + c.fill * .6 : 0; bits.forEach((b, i) => b.scale.setScalar(Math.max(.001, 1 - Math.max(0, Math.min(1, at - i))))); }; },
  hum() { return () => {}; },
  leg({ g, P, s, H }) { const q = group(g, P(.62, -.62, -.35)); q.rotation.z = -.12; const stick = add(q, cyl(s * .06, s * .06, H * .42, 5), WOOD()), bands = [-.1, .1].map(y => add(q, ring(s * .1, s * .035, 8), mat('#e8674f', { rough: .9 }), [0, H * y, 0], [PI / 2, 0, 0])); return c => { const n = c ? c.step : 0; stick.visible = n > 0; bands.forEach((b, i) => { b.visible = n > i + 1; }); }; },
  fall(o) { return BUILD.leg({ ...o, P: (x, y, z) => o.P(x, y, -z + .1) }); },
  cold({ g, P, W }) { const glow = add(g, ball(W * .1, 1), mat('#ffb04a', { glow: 2.2 }), P(0, .1, .1)); glow.castShadow = false; return (c, dt, t) => { glow.scale.setScalar(.15 + (c ? c.share : 0) * 1.1 + Math.sin(t * 5) * .04); }; },
  paws({ g, P, s }) { const cubes = [[-.4, .55], [.4, .55], [-.4, -.5], [.4, -.5]].map(([x, z], i) => add(g, box(s * .34, s * .3, s * .4, .01), ICE(), P(x, -.88, z), [0, i, 0])); return c => { const k = c ? c.share * 4 : 0; cubes.forEach((b, i) => b.scale.setScalar(Math.max(.001, 1 - Math.max(0, Math.min(1, k - i))))); }; },
  singe({ g, P, s }) { const spot = add(g, ball(s * .5, 1), mat('#2c2320', { rough: 1, rim: .1 }), P(0, .5, -.25)); spot.scale.set(1, .5, 1.2); const puffs = [0, 1, 2].map(() => { const m = add(g, ball(s * .1, 0), mat('#cfc8c4', { rough: 1 })); m.castShadow = false; return m; }), at = P(0, .75, -.25); return (c, dt, t) => { const k = c ? c.share : 0; spot.scale.set(1 - k * .75, .5 - k * .3, 1.2 - k * .9); puffs.forEach((p, i) => { const u = (t * .5 + i / 3) % 1; p.position.set(at[0] + Math.sin(u * 5 + i) * s * .15, at[1] + u * s * 1.2, at[2]); p.scale.setScalar(Math.max(.001, Math.sin(u * PI) * (1 - k))); }); }; },
  // It floats: `lift` is how high, and the tether hangs from it to a peg in the ground
  tether({ g, P, size }, prop) { prop.lift = .85; const at = P(0, -.7, -.5), line = add(g, cyl(.008, .008, 1, 4), mat('#e9dca0', { rough: .8, glow: .2 }), at), peg = add(g, cyl(.03, .05, .14, 6), BRONZE()); return (c, dt, t) => { const k = c ? c.share : 0; prop.lift = lerp(.85, 0, k) + (1 - k) * Math.sin(t * 1.6) * .05; const n = Math.max(.02, prop.lift / size); line.scale.y = n; line.position.y = at[1] - n / 2; peg.position.set(at[0], at[1] - n, at[2]); }; },
  stones({ g, P, s }) { const set = [[.62, .5, 0], [-.62, .5, 0], [0, .62, -.6]].map(([x, y, z], i) => add(g, new T.DodecahedronGeometry(s * .3, 0), mat('#7f74a8', { rough: .7, rim: .4 }), P(x, y, z), [i, i, 0])), done = new Set(); return c => { if (c && c.step > (set.step || 0) && !c.sore) { done.add(set.want); set.step = c.step; } if (c) set.want = c.want; set.forEach((m, i) => { m.visible = c?.done || done.has(i); }); }; },
  tile({ g, P, W, H, L }) {
    const roof = []; g.traverse(o => { if (o.isMesh && o.material?.uniforms === undefined && /c4704e|e2a07a/i.test(o.material?.color?.getHexString?.() || '')) roof.push(o); }); const mine = [-.6, 0, .6].map((z, i) => add(g, new T.CylinderGeometry(W * .38, W * .42, L * .3, 7, 1, false, -PI / 2, PI), mat('#c4704e', { rough: .85, rim: .25 }), P(0, -.05, z), [PI / 2, 0, 0])); mine.forEach(m => m.scale.set(1, 1, .72)); void H;
    return Object.assign(c => { const n = c ? c.step : 0; mine.forEach((m, i) => { m.visible = i < n; }); roof.forEach(m => { m.visible = false; }); }, { free() { roof.forEach(m => { m.visible = true; }); } });
  },
  boom() { return () => {}; },
};
// What is on each spot that ERIS strokes. s: half the animal's height, in metres. shade: how much it stands out, 0 to 1
const SPOTS = {
  dry: (g, s, shade) => { const c = new T.Color('#8a5a3c').lerp(new T.Color('#f6ead2'), shade); add(g, ball(s * .3, 0), mat('#' + c.getHexString(), { rough: 1, rim: .1 })).scale.set(1, .8, .35); },
  cable: (g, s) => { const m = mat('#e0a24a', { rough: .4, metal: .3, glow: .25 }); add(g, ring(s * .1, s * .02, 10), m, [0, 0, 0], [.5, .4, 0]); add(g, ring(s * .085, s * .02, 10), m, [.01, s * .02, 0], [1, -.3, .5]); },
  ice: (g, s) => { for (const [x, l] of [[-.08, .3], [0, .42], [.09, .26]]) add(g, new T.ConeGeometry(s * .05, s * l, 5), ICE(), [s * x, -s * l * .4, 0], [PI, 0, 0]); },
  silt: (g, s) => { add(g, ball(s * .26, 0), mat('#5a5140', { rough: 1, rim: .1 })).scale.set(1.2, .8, .4); add(g, ball(s * .13, 0), mat('#8a8470', { rough: 1, rim: .1 }), [s * .16, -s * .1, 0]).scale.z = .5; },
  weed: (g, s) => { for (let i = 0; i < 6; i++) { const l = s * (.22 + (i % 3) * .06); add(g, new T.ConeGeometry(s * .03, l, 4), mat('#2f4a30', { rough: .9, rim: .15 }), [(i - 2.5) * s * .05, l * .4, 0], [0, 0, (2.5 - i) * .22]); } },
  flower: (g, s) => { add(g, cyl(s * .012, s * .016, s * .2, 4), mat('#4f9150', { rough: .8 }), [0, s * .1, 0]); for (let i = 0; i < 5; i++) add(g, ball(s * .055, 0), mat('#ff9fc0', { rough: .5, glow: .4 }), [Math.cos(i * 1.257) * s * .07, s * .22 + Math.sin(i * 1.257) * s * .07, 0]); add(g, ball(s * .045, 0), mat('#ffe39a', { glow: .7 }), [0, s * .22, s * .02]); },
};
export function buildSpot(scene, style, at, s, shade) { const g = group(scene, at.toArray(), 'spot'); SPOTS[style](g, s, shade); g.traverse(o => { o.castShadow = false; }); return g; }
// What ERIS holds
const TOOLS = {
  ember: g => { add(g, ball(.055, 0), mat('#ff7a3a', { glow: 2 })); add(g, ball(.035, 0), mat('#ffd27a', { glow: 2.4 }), [.02, .025, .02]); }, ice: g => { add(g, box(.1, .09, .1, .015), ICE(), [0, 0, 0], [.4, .5, .2]); },
  shade: g => { add(g, cyl(.17, .2, .02, 7), mat('#2f3d58', { rough: .9, rim: .5 })); add(g, cyl(.012, .012, .1, 5), WOOD(), [0, .05, 0]); }, fibre: g => { add(g, cyl(.045, .045, .07, 9), mat('#e8d3a0', { rough: .95, rim: .3 }), [0, 0, 0], [0, 0, PI / 2]); }, kelp: g => { add(g, cyl(.045, .045, .07, 9), mat('#8fa83f', { rough: .6, rim: .3 }), [0, 0, 0], [0, 0, PI / 2]); },
};
export function buildTool(scene, id) { const g = group(scene, [0, 0, 0], 'tool'); TOOLS[id]?.(g); g.traverse(o => { o.castShadow = false; }); return g; }

// a: the animal, see nursed.js. Returns { set(care or null, dt, t), lift: metres it floats, free() }
export function buildProp(a) {
  const { g, size, trouble } = a, at = g.position.clone(), turn = g.rotation.clone(); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.setScalar(1); a.lying.lean(false); a.lying.pose(.4); g.updateMatrixWorld(true); const { root } = a.lying, down = root.position.y;       // built while it lies there straight
  const b = new T.Box3().setFromObject(g).translate(new T.Vector3(0, -down, 0)), c = b.getCenter(new T.Vector3()), h = b.getSize(new T.Vector3()).multiplyScalar(.5), P = (x, y, z) => [c.x + h.x * x, c.y + h.y * y, c.z + h.z * z], q = g.getObjectByName('head')?.getWorldPosition(new T.Vector3()); if (q) q.y -= down; a.lying.lean(true); g.updateMatrixWorld(true); const real = new T.Box3().setFromObject(g); a.half = real.getSize(new T.Vector3()).multiplyScalar(size / 2); a.mid = real.getCenter(new T.Vector3()).multiplyScalar(size);
  const holder = group(root, [0, 0, 0], 'trouble'), prop = { lift: 0 }, make = BUILD[trouble.id], move = make?.({ g: holder, P, W: h.x * 2, H: h.y * 2, L: h.z * 2, s: Math.min(h.x, h.y, h.z), size, head: q && [q.x, q.y, q.z], model: g }, prop); g.position.copy(at); g.rotation.copy(turn); g.scale.setScalar(size); holder.traverse(o => { if (o.isMesh) o.castShadow = false; });
  prop.set = (care, dt, t) => move?.(care, dt, t); prop.free = () => { move?.free?.(); holder.removeFromParent(); }; prop.set(null, 0, 0); return prop;
}
