// What the cut ground looks like: six-sided pieces of bare soil with a torn edge and a small bronze peg, and everything that comes back on them.
import * as T from 'three';
import ERIS from '../eris.js';
import { hash, random, smooth } from '../level.js';
import { bake, merge } from '../living.js';

const { mat, add, group, cyl, box } = ERIS, PI = Math.PI, STEPS = 40;
const tuft = (() => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 1, 2, 3, 4].flatMap(i => { const a = i * 1.7, c = Math.cos(a), s = Math.sin(a), w = .022, h = .24 + (i % 3) * .1, o = i ? .05 : 0, x = c * o, z = s * o; return [x - s * w, 0, z + c * w, x + s * w, 0, z - c * w, x + c * h * .45, h, z + s * h * .45]; }), 3)); g.computeVertexNormals(); return g; })();

// cfg: from worlds.js. height: of the ground. modelOf(id): a plant, for its shapes and materials
export function buildPlots(scene, { plots, wide, soil, grass, mix }, { height, modelOf, planet }) {
  const V = new T.Vector3(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(), M = new T.Matrix4(), pale = new T.Color(soil[0]), lush = new T.Color(soil[1]), found = [], list = plots.map(([px, pz, crop], n) => {
    const rnd = random(400 + n * 13), at = (a, r) => { const side = PI / 3, b = ((a % side) + side) % side - side / 2, R = r * Math.cos(side / 2) / Math.cos(b); return [px + Math.cos(a) * R, pz + Math.sin(a) * R]; };       // r is measured toward a corner
    // The soil lies just above the drawn ground, with a grid fine enough to follow it
    const v = [], c = [], RINGS = 9, ROUND = 36, p = (i, j) => { const [x, z] = at(j / ROUND * 2 * PI, wide * i / RINGS); return [x, height(x, z) + (i === RINGS ? -.03 : .035 + .02 * Math.sin((x + z) * 7) * (i < RINGS - 1)), z]; };
    const tri = (...q) => { const x = (q[0][0] + q[1][0] + q[2][0]) / 3, z = (q[0][2] + q[1][2] + q[2][2]) / 3, k = .84 + .3 * hash(x * 5.1, z * 3.7) - .16 * (Math.sin((x * .5 + z * .87) * 8) > .5); for (const e of q) { v.push(...e); c.push(k, k, k); } };
    for (let i = 0; i < RINGS; i++) for (let j = 0; j < ROUND; j++) { const a = p(i, j), b = p(i + 1, j), d = p(i, j + 1), e = p(i + 1, j + 1); if (i) tri(a, d, b); tri(d, e, b); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); const earth = mat('#fffffe', { rough: 1, rim: .04, pulse: true, id: `plot-${planet}${n}` }); earth.vertexColors = true; add(scene, g, earth).castShadow = false;
    // Torn turf along the edge, and the peg
    const rim = group(scene), clods = []; for (let j = 0; j < 30; j++) { const [x, z] = at((j + rnd() * .6) / 30 * 2 * PI, wide * (1 + rnd() * .03)); clods.push([new T.DodecahedronGeometry(.1 + rnd() * .08, 0), [x, height(x, z) + .01, z], [rnd() * 3, rnd() * 3, 0], [1.3, .7, 1]]); } const turf = mat(soil[0], { rough: 1, id: `turf-${planet}${n}` }); add(rim, merge(clods), turf);
    const [qx, qz] = at(PI / 6 + n * PI / 3, wide * .98), peg = group(scene, [qx, height(qx, qz), qz]), bronze = mat('#b98a4e', { rough: .35, metal: .5, rim: .4 }); peg.rotation.set(.12, n * 1.7, -.1); add(peg, cyl(.035, .02, .62, 6), bronze, [0, .24, 0]); add(peg, cyl(.075, .06, .06, 6), bronze, [0, .57, 0]); add(peg, box(.2, .13, .02, .008), bronze, [.09, .42, 0], [0, 0, -.06]); add(peg, merge([-.055, 0, .055].map(x => [new T.CylinderGeometry(.013, .013, .03, 6), [.095 + x, .42, 0], [PI / 2, 0, 0]])), mat('#2b2f33', { rough: .9 })); bake(peg);
    // What grows: [where, when it starts, how big]
    const spot = (r0, r1) => { const [x, z] = at(rnd() * 2 * PI, wide * (r0 + (r1 - r0) * Math.sqrt(rnd()))); return [x, height(x, z) + .02, z]; };
    const many = (parts, seeds, o = {}) => { const made = parts.map(([geo, m]) => { const q = new T.InstancedMesh(geo, m, seeds.length); q.castShadow = !o.flat; q.receiveShadow = true; q.visible = false; q.boundingSphere = new T.Sphere(new T.Vector3(px, height(px, pz), pz), wide + 2); scene.add(q); return q; }); return { made, seeds }; };
    const shapes = id => modelOf(id).g.children.filter(m => m.isMesh).map(m => [m.geometry, m.material]);
    const crops = many(shapes(crop), [...Array(9)].map((_, i) => { const a = i < 3 ? i * 2.1 + .5 : i * 1.05 + .9, r = i < 3 ? .3 : .68 + (i % 2) * .12, [x, z] = at(a, wide * r); return { p: [x, height(x, z) + .02, z], from: i < 3 ? 0 : .34 + (i - 3) * .06, size: .85 + rnd() * .35, turn: rnd() * 6 }; }));
    const extra = many(shapes(mix), [...Array(7)].map(() => ({ p: spot(.15, .88), from: .45 + rnd() * .35, size: .65 + rnd() * .4, turn: rnd() * 6 })), { flat: true }), blades = many([[tuft, mat(grass, { sway: .5, double: true, rim: 0, rough: .9 })]], [...Array(330)].map(() => ({ p: spot(0, 1.02), from: .1 + rnd() * .6, size: .7 + rnd() * .7, turn: rnd() * 6 })), { flat: true });
    const matrix = (s, k) => M.compose(V.set(...s.p), Q.setFromEuler(E.set(0, s.turn, 0)), S.setScalar(Math.max(.0001, k * s.size)));
    let drawn = -9; const all = [crops, extra, blades], life = (s, k) => k < 0 ? 0 : s.from ? smooth(s.from, Math.min(1, s.from + .32), k) : .32 + .68 * smooth(0, .8, k);
    const show = k => { const step = k < 0 ? -1 : Math.round(k * STEPS); if (step === drawn) return; drawn = step; k = step < 0 ? -1 : step / STEPS; const green = Math.max(0, k); earth.color.lerpColors(pale, lush, smooth(.05, .95, green)); turf.color.copy(earth.color); for (const { made, seeds } of all) for (const m of made) { m.visible = k >= 0; if (!m.visible) continue; seeds.forEach((s, i) => m.setMatrixAt(i, matrix(s, life(s, k)))); m.instanceMatrix.needsUpdate = true; } };
    const targets = crops.seeds.map((s, i) => { const t = { id: crop, x: s.p[0], y: s.p[1] + (['threadgrass', 'nightbell', 'whisperreed', 'tetherbloom', 'skyplum'].includes(crop) ? .6 : .28) * s.size, z: s.p[2], size: s.size, on: false, pick: full => { crops.made.forEach((m, j) => { if (j && !full) { m.setMatrixAt(i, M.makeScale(0, 0, 0)); m.instanceMatrix.needsUpdate = true; } else m.setMatrixAt(i, matrix(s, 1)); m.instanceMatrix.needsUpdate = true; }); } }; found.push(t); return t; });
    return { x: px, z: pz, y: height(px, pz), crop, show(k) { show(k); for (const t of targets) t.on = k >= 1; } };
  });
  return { list, found, update(k) { list.forEach((p, i) => p.show(k[i])); } };
}
