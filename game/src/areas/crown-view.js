// The last crown: giant trees, lanterns tied together with vines, and the animals that live on bark. Where things stand and how the lanterns are tied is in crown.js.
import { heightAt } from '../night/level.js';
import { PLANTS } from '../night/flora.js';
import { POOLS, inPool } from '../finds.js';
import { stele, words } from '../hollow/view.js';
import { BOUGHS, CROWN, LANTERNS, NOTE, SAP, SHELVES, SPORES, STUMPS, TREE, VINES, crownSolids, makeLanterns, roots, sappy, spores } from './crown.js';
import { T, add, bake, clamp, critter, cyl, group, loft, mat, merge, PI, plants, random, rock, slab, smooth, sound, sower, spread } from './view.js';
const M = () => ({ bark: mat('#5b4f74', { rough: .95, rim: .3 }), deep: mat('#33304a', { rough: 1, rim: .1 }), wood: mat('#8d7f9e', { rough: .9, rim: .25 }), cut: mat('#1a2032', { rough: 1, rim: 0 }), sap: mat('#e0a24a', { rough: .25, glow: .28, rim: .3 }), brass: mat('#a98a56', { rough: .45, metal: .4, rim: .3 }), vine: mat('#6d6a3a', { rough: .8, rim: .25 }), rock: mat('#48586c', { rough: .95, rim: .3 }) });
const ball = (r, d = 1) => new T.IcosahedronGeometry(r, d), fan = (n, f) => [...Array(n)].map((_, i) => f(i, i / n * PI * 2)), cap = (r, h) => { const g = new T.SphereGeometry(r, 9, 4, 0, PI * 2, 0, PI / 2); g.scale(1, h / r, 1); return g; };
// A trunk with ridges of bark: r wide, from y0 to y1, and a little wider at the foot
function barkOf(r, y0, y1, n = 18) {
  const g = new T.CylinderGeometry(r, r, y1 - y0, n, Math.max(2, Math.round((y1 - y0) / 1.4)), true), p = g.attributes.position; g.translate(0, (y0 + y1) / 2, 0);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), k = 1 - .035 * (1 + Math.sin(a * 9 + Math.sin(y * .6) * .8)) + .13 * Math.max(0, 1 - (y - y0 - 1) / 1.6) ** 2; p.setX(i, x * k); p.setZ(i, z * k); } g.computeVertexNormals(); return g.toNonIndexed();
}
// How far out the bark is, seen from the middle of the trunk, on the flat faces between barkOf's edges. foot: its lowest edge
const barkAt = (r, foot, n) => (u, y) => { const at = i => { const a = i / n * PI * 2; return r * (1 - .035 * (1 + Math.sin(a * 9 + Math.sin((y - foot - 1) * .6) * .8)) + .13 * Math.max(0, 1 - (y - foot - 1) / 1.6) ** 2); }, k = (u / (PI * 2) % 1 + 1) % 1 * n, i = Math.floor(k), p = at(i), q = at(i + 1), w = PI * 2 / n, t = (k - i) * w; return p * q * Math.sin(w) / (p * Math.sin(t) + q * Math.sin(w - t)); };
const rootsOf = (r, n, seed) => { const rnd = random(seed); return merge(fan(n, (i, a) => { a += rnd() * .5; const l = 1.3 + rnd() * 1.2; return [new T.ConeGeometry(.42, l * 2, 5), [Math.sin(a) * (r + .1), .02, Math.cos(a) * (r + .1)], [PI / 2 - .12, a, 0]]; })); };
function shelf(g, r = 1.35) { add(g, cap(r, .2), mat('#4fb6b0', { rough: .6, rim: .4, double: true }), [0, -.2, 0]); add(g, cyl(r * .98, r * .55, .16, 9), mat('#d8cfe6', { rough: .8, rim: .3, glow: .15 }), [0, -.27, 0]); add(g, new T.TorusGeometry(r * .72, .05, 4, 14), mat('#9ff0e4', { glow: .5 }), [0, -.06, 0], [PI / 2, 0, 0]); }
// Returns the glass, so that it can be lit
function lantern(g, m, glass) { add(g, cyl(.3, .42, .34, 8), m.brass, [0, .12, 0]); add(g, ball(.36), glass, [0, .78, 0]).scale.set(1, 1.2, 1); add(g, merge(fan(4, (i, a) => [slab(.05, 1, .05, .01), [Math.sin(a) * .4, .78, Math.cos(a) * .4]])), m.brass); add(g, new T.ConeGeometry(.52, .36, 8), m.brass, [0, 1.42, 0]); add(g, new T.TorusGeometry(.12, .03, 4, 8), m.brass, [0, 1.68, 0]); add(g, merge(fan(5, (i, a) => [new T.TorusGeometry(.2, .035, 4, 8, 4), [Math.sin(a) * .36, .3, Math.cos(a) * .36], [i, a, 0]])), m.vine); }
function barkling(g) {
  const fur = mat('#8a6fb0', { rough: .85, rim: .4 }), pale = mat('#e6dcf2', { rough: .85, rim: .3 }), dark = mat('#1d1b2b', { rough: .4 }), body = group(g, [0, .11, 0]);       // flat on a surface: +z is forward, y is away from it
  add(body, ball(.11), fur).scale.set(1.05, .62, 1.7); const head = group(body, [0, .025, .2], 'head'); add(head, ball(.075), fur).scale.set(1.1, .8, 1); add(head, ball(.04), pale, [0, -.015, .055]); for (const s of [-1, 1]) { add(head, ball(.02, 0), mat('#8dfff0', { glow: 1 }), [s * .045, .04, .035]); add(head, new T.ConeGeometry(.028, .08, 4), fur, [s * .05, .055, -.03], [-.5, 0, s * -.4]); }
  add(body, ball(.03, 0), dark, [0, .005, .29]).scale.setScalar(.5); const tail = group(body, [0, 0, -.17]); add(tail, new T.ConeGeometry(.075, .36, 5), fur, [0, .02, -.16], [-PI / 2, 0, 0]); add(tail, ball(.055, 0), mat('#8dfff0', { glow: .7 }), [0, .03, -.32]);
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([s, f]) => { const l = group(body, [s * .1, -.02, f * .11]); add(l, slab(.13, .035, .045, .01), fur, [s * .05, -.03, 0], [0, 0, s * -.5]); return l; });
  return (t, v) => { legs.forEach((l, i) => { l.rotation.y = v ? Math.sin(t * 22 + (i % 3 ? PI : 0)) * .6 : 0; }); tail.rotation.y = Math.sin(t * (v ? 9 : 2)) * .35; head.rotation.y = v ? 0 : Math.sin(t * 1.3) * .5; };
}
// It runs over a trunk: { x, z, r, from, to, skin }. skin(u, y): how far out the bark is there. free(u, y) is false where it won't go.
export function runner(parent, trunk, seed, free = () => true) {
  const rnd = random(seed * 53), g = group(parent, [0, 0, 0], 'barkling'), tilt = group(g), pose = barkling(tilt), a = { id: 'barkling', x: 0, y: 0, z: 0, on: true }; let u = rnd() * 6.3, y = trunk.from + 1.5, to = [u, y], wait = rnd() * 3, dir = 0, run = 0; g.scale.setScalar(1.9);
  const at = (u, y) => { const r = trunk.skin(u, y) - .06; return [trunk.x + Math.sin(u) * r, y, trunk.z + Math.cos(u) * r]; };
  const put = (g, tilt) => (u, y, dir, swing = 0) => { g.position.set(...at(u, y)); g.rotation.set(0, u, 0); tilt.rotation.set(PI / 2, 0, PI - dir + swing, 'ZXY'); };       // its back away from the bark, its nose where it goes
  const me = { target: a, update(dt, t, body, up = true) {
    if (me.play) return;
    g.visible = a.on = up; if (!up) return; const near = Math.hypot(a.x - body.x, a.y - body.y - .8, a.z - body.z) < 1.8; wait -= dt;
    if (!run && (wait < 0 || near)) { for (let i = 0; i < 8; i++) { const v = u + (rnd() - .5) * 2.4 + (near ? 1.6 : 0), h = clamp(y + (rnd() - .5) * 6, trunk.from, trunk.to); let ok = true; for (let k = 0; k <= 1; k += .1) ok &&= free(u + (v - u) * k, y + (h - y) * k); if (ok) { to = [v, h]; run = 1; if (rnd() < .35) sound.play('barkling', { at: a, reach: 14 }); break; } } wait = 2 + rnd() * 5; }
    if (run) { const du = (to[0] - u) * trunk.r, dy = to[1] - y, d = Math.hypot(du, dy), s = Math.min(d, dt * 2.6); if (d < .03) run = 0; else { u += du / d * s / trunk.r; y += dy / d * s; const want = Math.atan2(du, dy); dir += Math.atan2(Math.sin(want - dir), Math.cos(want - dir)) * Math.min(1, dt * 12); } }
    [a.x, a.y, a.z] = at(u, y); put(g, tilt)(u, y, dir); pose(t + seed, run);
  } }; me.critter = critter(me, a, { g, pose }, { put: put(g, tilt), trunk: { x: trunk.x, z: trunk.z, r: trunk.r, skin: trunk.skin, u: () => u, y: () => y, ok: (u, y) => y > trunk.from - .3 && y < trunk.to + .3 && free(u, y) }, twin() { const g = new T.Group(), tilt = group(g); return { g, pose: barkling(tilt), put: put(g, tilt) }; }, released(p) { u = p.u ?? u; y = p.y ?? y; dir = p.dir || 0; run = 0; wait = 2; } }); return me;
}
const bark = r => ({ ...r, from: r.y + 1.3, to: r.y + r.top - 1 });
export const TRUNK = { ...bark(TREE), skin: barkAt(TREE.r, TREE.y - 1, 26) };
// Clean bark with room for all of it: no sap or drips, and no shelf
export const clean = (u, y) => [-.14, 0, .14].every(a => [-.5, 0, .5, .9].every(h => !sappy(TREE.x + Math.sin(u + a), y + h, TREE.z + Math.cos(u + a)))) && SHELVES.every(s => Math.abs(y - TREE.y - s.y) > 1.1 || Math.abs(Math.atan2(Math.sin(u - s.a), Math.cos(u - s.a))) * TREE.r > 2.2);
const CANOPY = [[0, 23.4, 0, 6.4, 3.2], [-5.4, 21.8, 2.2, 4.4, 2.3], [5, 22.4, 2.8, 4.6, 2.4], [1.2, 21.6, -5.6, 4.4, 2.3], [-2.4, 25.4, -1.4, 4, 2.2]];
const MODELS = {
  crowntree(g) { const m = M(); add(g, barkOf(.62, 0, 3.4, 10), m.bark); add(g, rootsOf(.62, 5, 3), m.bark).scale.set(.62, .5, .62); add(g, merge(CANOPY.map(([x, y, z, r, h]) => [cap(r * .27, h * .3), [x * .22, y * .19 - .6, z * .22]])), mat('#2c7f86', { double: true, rim: .4, glow: .12 })); },
  stairfungus(g) { const h = group(g, [0, .35, 0]); shelf(h, .75); const k = group(g, [.35, .72, -.2]); shelf(k, .45); add(g, slab(.5, 1.1, .3, .06), M().bark, [.1, .55, -.55]); },
  barkling, tiedlamp(g) { lantern(g, M(), mat('#ffcf7a', { glow: 1, rough: .3 })); },
  crownnote(g) { stele(g, 'crown'); add(g, merge(words(613, 5, .82)), mat('#9ff0e4', { glow: .9, double: true }), [0, 1.2, .245], [-.03, 0, 0]); },
};
export const crown = {
  land: CROWN, name: 'The last crown', hello: 'Trees this size held up the whole night once. Somebody has hung a lantern on every one that is left.', models: MODELS, far: 60,
  places: { crowntree: [2.65, 1.3, .3], stairfungus: [4.35, 1.25, .4], barkling: [3.1, .8, .9, { walk: .3 }], tiedlamp: [1.95, 1.8, .35], crownnote: [5.75, 1.85, .28] },
  reach: { crowntree: 12, stairfungus: 5, barkling: 6, tiedlamp: 5 }, size: { crowntree: [3, 6, 5], stairfungus: [1.2, .5, .4], barkling: [.4, .4, .4], tiedlamp: [.6, 1, .9], crownnote: [.6, .7, .9] },
  build({ scene, world, saved, at }) {
    const state = makeLanterns(saved), m = M(), still = group(scene), rnd = random(77), leaf = mat('#1f5d6b', { double: true, rim: .4, glow: 1, id: 'crownleaf' }), bead = mat('#9ff0e4', { glow: 1, id: 'crownbead' }); leaf.emissive?.set('#2fb0b8');
    // --- The way in, and the trees
    for (const s of crownSolids) if (s.kind === 'crownrock') rock(still, s, m.rock, s.z);
    { const g = group(still, [roots.x, 0, roots.z]); g.rotation.y = roots.yaw; const h = roots.y1 - roots.y0, bars = [], cuts = []; add(g, slab(12.9, h - .1, 1.1, .2), m.deep, [0, roots.y0 + h / 2 - .05, 0]); for (let i = 0; i < 19; i++) { const x = (i / 18 - .5) * 12.6; bars.push([cyl(.24 + rnd() * .14, .34 + rnd() * .16, h + .1, 6), [x, roots.y0 + h / 2 - .02, .42 - rnd() * .12], [0, rnd() * 6, (rnd() - .5) * .1]], [cyl(.24 + rnd() * .14, .34 + rnd() * .16, h + .1, 6), [x, roots.y0 + h / 2 - .02, -.42 + rnd() * .12], [0, rnd() * 6, (rnd() - .5) * .1]]); }
      for (const side of [-1, 1]) for (let y = roots.y0 + 2.6, j = 0; y < roots.y1 - .3; y += .55, j++) for (let i = 0; i < 7; i++) cuts.push([new T.TorusGeometry(.17, .035, 4, 6, PI), [(i - 3) * .95 + (j % 2 ? .3 : 0), y, side * .74], [0, side > 0 ? 0 : PI, 0]]); add(g, merge(bars), m.bark); add(g, merge(cuts), mat('#b9a2ff', { glow: .8 })); }
    const trunk = group(still, [TREE.x, TREE.y, TREE.z]); add(trunk, barkOf(TREE.r, -1, TREE.top, 26), m.bark); add(trunk, rootsOf(TREE.r, 11, 5), m.bark); add(trunk, cyl(TREE.r * .97, TREE.r * .97, .12, 26), m.wood, [0, TREE.top - .06, 0]); add(trunk, new T.TorusGeometry(TREE.r - .08, .1, 5, 26), m.bark, [0, TREE.top - .06, 0], [PI / 2, 0, 0]);
    const cuts = []; for (let y = 1.9, j = 0; y < TREE.top - .4; y += .62, j++) for (let i = 0; i < 16; i++) { const a = (i + j % 2 * .5) / 16 * PI * 2; if (sappy(TREE.x + Math.sin(a), TREE.y + y, TREE.z + Math.cos(a))) continue; cuts.push([slab(.26, .09, .07, .01), [Math.sin(a) * (TREE.r - .03), y, Math.cos(a) * (TREE.r - .03)], [0, a, 0]]); } add(trunk, merge(cuts), m.cut);
    for (const s of SAP) { const n = 40, parts = []; for (let i = 0; i < n; i++) { const a = i / n * PI * 2, d = Math.abs(Math.atan2(Math.sin(a - s.at), Math.cos(a - s.at))); if (d < s.wide + .06) continue; const drip = .12 + rnd() * .5; parts.push([slab(.5, s.tall + drip, .12, .05), [Math.sin(a) * TREE.r, s.y + s.tall / 2 - drip / 2, Math.cos(a) * TREE.r], [0, a, 0]]); } add(trunk, merge(parts), m.sap); }
    for (const s of SHELVES) { const g = group(still, [TREE.x + Math.sin(s.a) * 3.5, TREE.y + s.y, TREE.z + Math.cos(s.a) * 3.5]); shelf(g); }
    STUMPS.forEach((s, i) => { const g = group(still, [s.x, s.y, s.z]); add(g, cyl(s.r, s.r * 1.04, s.top + 1, 18, 1), m.deep, [0, (s.top - 1) / 2, 0]); add(g, cyl(s.r * .96, s.r * .96, .1, 18), m.wood, [0, s.top - .03, 0]); add(g, new T.TorusGeometry(s.r - .06, .09, 5, 18), m.bark, [0, s.top - .05, 0], [PI / 2, 0, 0]); add(g, merge([.5, 1, 1.4].map(r => [new T.TorusGeometry(r, .02, 3, 16), [0, s.top + .02, 0], [PI / 2, 0, 0]])), m.deep); add(g, rootsOf(s.r, 7, i + 9), m.deep); add(g, merge(fan(5, (k, a) => [new T.ConeGeometry(.26, .5 + rnd() * .6, 4), [Math.sin(a + i) * (s.r - .16), s.top - .05, Math.cos(a + i) * (s.r - .16)]]).slice(0, 2)), m.deep); });
    for (const b of BOUGHS) add(still, loft([[0, .7, .7, .3], [3.2, .56, .56, .24], [6.6, .4, .4, .18]]), m.bark, [b.x, TREE.y + TREE.top - .2, b.z], [-PI / 2, 0, 0]);
    // --- Vines, from lantern to lantern
    const top = l => new T.Vector3(l.x, l.y + .55, l.z); add(still, merge(VINES.map(([a, b], i) => { const p = top(LANTERNS[a]), q = top(LANTERNS[b]), mid = p.clone().lerp(q, .5); mid.y -= 1.1; const d = q.clone().sub(p).setY(0).normalize(); const lift = v => { v.y += .75; return v; }; return [new T.TubeGeometry(new T.CatmullRomCurve3([p, lift(p.clone().addScaledVector(d, 1.9)), mid, lift(q.clone().addScaledVector(d, -1.5)), q]), 22, .06, 5)]; })), m.vine);
    bake(still);
    // --- Leaves, hung with beads that only shine in the dark
    const tree = group(scene, [TREE.x, TREE.y, TREE.z]); add(tree, merge(CANOPY.map(([x, y, z, r, h]) => [cap(r, h), [x, y - 2.4, z], [0, x, 0]])), leaf); const hang = []; for (const [x, y, z, r] of CANOPY) for (let i = 0; i < 9; i++) { const a = i * 2.4 + x, d = r * (.55 + .4 * rnd()), l = .5 + rnd() * 1.3; hang.push([slab(.02, l, .02, .001), [x + Math.sin(a) * d, y - 2.3 - l / 2, z + Math.cos(a) * d]], [new T.OctahedronGeometry(.09, 0), [x + Math.sin(a) * d, y - 2.35 - l, z + Math.cos(a) * d]]); } add(tree, merge(hang), bead).castShadow = false;
    const lamps = LANTERNS.map((l, i) => { const glass = mat('#ffcf7a', { rough: .3, glow: 1, id: 'tiedlamp' + i }), g = group(scene, [l.x, l.y, l.z]); lantern(g, m, glass); return { glass, k: state.lit[i] ? 1 : 0, at: { id: 'tiedlamp', x: l.x, y: l.y + .9, z: l.z } }; }), warm = new T.Color('#ffcf7a'), cold = new T.Color('#3b5560');
    const note = group(scene, [NOTE.x, NOTE.y, NOTE.z]), ink = mat('#9ff0e4', { glow: 1, double: true, id: 'crownnote' }); note.rotation.y = NOTE.yaw; stele(note, 'crown'); add(note, merge(words(613, 5, .82)), ink, [0, 1.2, .245], [-.03, 0, 0]);
    // --- What grows on the floor once it is dark
    const clear = (x, z) => crownSolids.every(s => s.type !== 'cyl' || Math.hypot(x - s.x, z - s.z) > s.r + .5), round = (n, seed, k) => spread(n, seed, r => { const a = r() * 6.283, d = 3.8 + r() * 12.5, x = TREE.x + Math.sin(a) * d, z = TREE.z + Math.cos(a) * d; return clear(x, z) && !inPool(POOLS.forest, x, z) ? [x, heightAt(x, z) - .03, z, k * (.7 + r() * .7), r() * 6] : null; });
    const parts = id => PLANTS[id].map(([geo, c, o, d]) => [geo, c, d && d.power > .3 ? { ...o, glow: .55 } : o]); plants(scene, parts('fern'), round(46, 21, 1)); const sow = sower(scene, PLANTS), dark = [sow('hushcap', round(46, 22, 1.3), parts('hushcap')), sow('starmoss', round(40, 23, 1.2), parts('starmoss')), sow('nightbell', round(30, 24, 1), parts('nightbell'))]; dark.forEach(g => g.grow(state.done ? 1 : 0));
    const motes = new T.InstancedMesh(new T.OctahedronGeometry(.055, 0), mat('#c8fff4', { glow: 1.2 }), 46), S = [...Array(46)].map(() => [rnd() * 6.3, .3 + rnd() * 1.6, rnd()]), X = new T.Matrix4(); motes.castShadow = false; motes.frustumCulled = false; scene.add(motes);
    // --- Barklings: one lives on the tall tree, the rest come back
    const folk = [1, 2].map(n => runner(scene, TRUNK, n, clean)); STUMPS.slice(0, 3).forEach((s, i) => folk.push(runner(scene, { ...bark(s), skin: () => s.r * 1.01 }, i + 3)));
    let k = state.done ? 1 : 0, tell = null; const writing = { id: 'crownnote', x: NOTE.x, y: NOTE.y + 1, z: NOTE.z, on: state.done };
    const targets = [...sow.targets, ...lamps.map(l => l.at), { id: 'crowntree', x: TREE.x, y: TREE.y + 2.2, z: TREE.z - 2.6 }, { id: 'crowntree', x: TREE.x, y: TREE.y + 2.2, z: TREE.z + 2.6 }, ...SHELVES.map(s => ({ id: 'stairfungus', x: TREE.x + Math.sin(s.a) * 3.9, y: TREE.y + s.y, z: TREE.z + Math.cos(s.a) * 3.9 })), ...folk.map(f => f.target), writing];
    return {
      critters: folk.map(f => f.critter), state, targets, save: () => state.save(), rise: b => spores(k > .5, b),
      uses: ({ me, ui, feel, store }) => lamps.map((l, i) => ({ text: 'Touch the lantern', at: l.at, r: 1.9, on: () => !!me.deployed && !state.done, run() {
        const done = state.touch(i); sound.play(state.lit[i] ? 'prism' : 'shutter', { at: l.at }); if (done) { sound.play('healed', { wait: .9 }); feel('love', 6, 1.4); ui.tell('Dark enough to see', 'The last lantern goes out, and for a moment there is nothing at all. Then the whole crown lights up by itself. Warm spores are rising beside the tree.', { sec: 11 }); store(); }
        else if (!tell) { tell = true; ui.tell('They are tied together', 'The lanterns at the other ends of its vines changed too.', { sec: 7 }); }
      } })),
      goal: ({ ui, every }) => state.done ? ui.log.has('crownnote') ? '' : ['Something can be read on top of the tall crowntree now.', () => every('crownnote')] : [`Put out every lantern on the crowntrees: ${state.lit.filter(v => !v).length} of 5 dark. The broken ones are too smooth to climb.`, () => lamps.filter((_, i) => state.lit[i]).map(l => l.at)],
      update(dt, { clock: t, body }) {
        k = clamp(k + (state.done ? dt / 5 : -1)); writing.on = k > .3; const e = smooth(0, 1, k); leaf.emissiveIntensity = .03 + .5 * e + .06 * e * Math.sin(t * .9); bead.emissiveIntensity = .1 + 1.4 * e; ink.emissiveIntensity = 1.1 * e; ink.opacity = 1; ink.visible = e > .02;
        lamps.forEach((l, i) => { l.k += ((state.lit[i] ? 1 : 0) - l.k) * (1 - Math.exp(-dt * 6)); l.glass.emissiveIntensity = l.k * (1.15 + .06 * Math.sin(t * 5 + i * 2)); l.glass.color.lerpColors(cold, warm, l.k); });
        dark.forEach((g, i) => g.grow(smooth(i * .15, .6 + i * .15, k))); folk.forEach((f, i) => f.update(dt, t, body, i < 1 || k > .6));
        motes.visible = k > .4; if (motes.visible) { S.forEach(([a, r, o], i) => { const u = (o + t * .09) % 1, q = a + u * 5; motes.setMatrixAt(i, X.makeScale(1, 1, 1).setPosition(SPORES.x + Math.sin(q) * r, CROWN.y + u * (SPORES.top - CROWN.y), SPORES.z + Math.cos(q) * r)); }); motes.instanceMatrix.needsUpdate = true; }
      },
    };
  },
};
