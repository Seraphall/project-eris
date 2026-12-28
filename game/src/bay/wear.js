// What a partner's gear looks like. Collars, straps and blankets are fitted to the animal by feeling for its skin from outside, so each one sits right whatever its shape.
import * as T from 'three';
import ERIS from '../eris.js';
import { SKILL } from './rules.js';

const { mat, add, group } = ERIS, PI = Math.PI, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const cloth = () => mat('#4f74d6', { rough: .85, rim: .35, double: true }), trim = () => mat('#ffcf6a', { rough: .5, glow: .35 }), bronze = () => mat('#c9924a', { rough: .4, metal: .4, rim: .35 }), pouch = () => mat('#e8c78a', { rough: .9 });
// limb: which part of the animal it is on, counted in the order they are built. at: the middle, in the animal's own space, standing still. up: the way a collar's opening faces.
// r: how thick the band is. side: the bell hangs at its side. z: where the two straps run. paws: the tips of both front claws and k: how big the caps are. half: how far a blanket reaches to both sides, as an angle.
const FIT = {
  dewback: { limb: 2, at: [0, 1.05, .67], up: [0, .75, .66], r: .024 }, moonhart: { limb: 2, at: [0, 1.36, .55], up: [0, .85, .5], r: .02 }, knockshell: { limb: 0, at: [.04, .2, -.1], up: [0, 1, .25], r: .014, side: true }, pipfox: { limb: 0, at: [0, .3, .15], up: [0, .45, .9], r: .013 }, rootpup: { limb: 0, at: [0, .25, .1], up: [0, .45, .9], r: .014 }, sillmarten: { limb: 0, at: [0, .22, .09], up: [0, .45, .9], r: .011 },
  skitter: { limbs: [7, 8], paws: [.15, .235, .312], k: .062 }, glintmole: { limbs: [2, 3], paws: [.235, .12, .33], k: .06 }, dunepip: { limbs: [4, 5], paws: [.06, .02, .14], k: .036 }, mosshare: { limbs: [4, 5], paws: [.075, .022, .165], k: .042 }, anchorback: { limbs: [3, 4], paws: [.46, .06, .7], k: .152 }, tilecrab: { limbs: [7, 8], paws: [.165, .145, .36], k: .055 },
  petalwing: { at: [0, 0], z: [.045, -.045], r: .006, bag: .035 }, duskwing: { at: [0, .02], z: [.06, -.06], r: .009, bag: .05 }, cinderwing: { at: [0, .01], z: [.05, -.05], r: .008, bag: .045 }, ribbonray: { at: [0, 0], z: [.06, -.05], r: .006, bag: .038 }, lullseal: { at: [0, .3], z: [.24, -.2], r: .02, bag: .13, back: true }, rillotter: { at: [0, .22], z: [.1, -.1], r: .012, bag: .07, back: true },
  tuftling: { at: [0, .15, -.03], long: .13, half: 1.9 }, capling: { at: [0, .19, .01], long: .1, half: 2.2, round: true }, thrumble: { at: [0, 0, -.01], long: .11, half: 1.5 }, mufflox: { at: [0, .95, -.1], long: .85, half: 1.5 }, puffkit: { at: [0, .16, .03], long: .15, half: 1.7 }, lamplet: { at: [0, .03, 0], long: .16, half: 1.35 },
};

// Dresses a model that has just been built, before it is scaled or put anywhere
export function wear(id, { g, pose }) {
  const f = FIT[id], skill = SKILL[id]; pose?.(1.2, 0, { walked: 0, treat: '' }); g.updateMatrixWorld(true); const limbs = []; g.traverse(o => { if ((o.isGroup || o === g) && o.children.some(c => c.isMesh)) limbs.push(o); });
  const on = (n = 0) => { const limb = limbs[n] || g, q = group(limb, [0, 0, 0], 'gear'); q.applyMatrix4(limb.matrixWorld.clone().invert()); return q; }, skin = (n = 0) => (limbs[n] || g).children.filter(c => c.isMesh && !c.isInstancedMesh);
  const ray = new T.Raycaster(), sides = new Map();
  // Where the skin is, seen from the middle in one direction. Nothing there: as far as the last place that had some.
  function feel(meshes, mid, way, last) { for (const m of meshes) if (!sides.has(m)) { sides.set(m, m.material); m.material = new T.MeshBasicMaterial({ side: T.DoubleSide }); } ray.set(mid.clone().addScaledVector(way, 4), way.clone().negate()); const hit = ray.intersectObjects(meshes, false).find(h => h.distance < 4); return hit ? 4 - hit.distance : last; }
  // A closed line round the animal, in the plane that `up` stands on
  function loop(n, mid, up, out, N = 20) {
    const a = V(1, 0, 0), b = up.clone().cross(a).normalize(), m = skin(n), far = []; let last = 0; for (let i = 0; i < N * 2; i++) { const w = i % N / N * 2 * PI, way = a.clone().multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w)); last = far[i % N] = feel(m, mid, way, last); }
    return far.map((d, i) => { const w = i / N * 2 * PI, e = Math.max(d, (far[(i + N - 1) % N] + far[(i + 1) % N]) / 2); return mid.clone().addScaledVector(a, Math.cos(w) * (e + out)).addScaledVector(b, Math.sin(w) * (e + out)); });
  }
  const band = (q, pts, r, m) => add(q, new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 30, r, 5, true), m);
  if (skill === 'track') {
    const q = on(f.limb), up = V(...f.up).normalize(), pts = loop(f.limb, V(...f.at), up, f.r * .5); band(q, pts, f.r, cloth()); const low = pts.reduce((a, b) => (f.side ? b.x > a.x : b.z * .8 - b.y > a.z * .8 - a.y) ? b : a), k = f.r * 1.9;
    add(q, new T.IcosahedronGeometry(k, 1), trim(), [low.x, low.y - k * .9, low.z + k * .5]); add(q, new T.TorusGeometry(k * 1.02, k * .16, 4, 10), bronze(), [low.x, low.y - k * .95, low.z + k * .5], [PI / 2, 0, 0]);
  } else if (skill === 'dig') {
    f.limbs.forEach((n, i) => { const q = on(n), s = i ? 1 : -1, { k } = f, [x, y, z] = f.paws; add(q, new T.TorusGeometry(k * .5, k * .17, 5, 9), cloth(), [s * x, y, z - k * .35]); for (const j of [-1, 0, 1]) add(q, new T.ConeGeometry(k * .2, k * 1.15, 5), trim(), [s * x + j * k * .36, y - (j ? k * .06 : 0), z + k * .45], [PI / 2 + .25, 0, 0]); });
  } else if (skill === 'fetch') {
    const q = on(), loops = f.z.map(z => loop(0, V(0, f.at[1], z), V(0, 0, 1), f.r * .5)); for (const p of loops) band(q, p, f.r, cloth());
    const all = loops.flat(), edge = f.back ? Math.max(...all.map(p => p.y)) : Math.min(...all.map(p => p.y)), s = f.back ? 1 : -1, { bag: k } = f, z = (f.z[0] + f.z[1]) / 2, y = edge + s * k * (f.back ? .2 : .75);
    add(q, new T.IcosahedronGeometry(k * .72, 1), pouch(), [0, y, z]).scale.set(1, .72, 1.25); add(q, new T.BoxGeometry(k * .5, k * .16, k * 1.6), trim(), [0, y + k * .46, z]); if (!f.back) for (const p of f.z) add(q, new T.CylinderGeometry(f.r * .7, f.r * .7, k * .9, 4), cloth(), [0, edge - k * .3, z + (p - z) * .8]);
  } else {
    // A blanket: rows of points over the back, each on the skin
    const q = on(), m = skin(), W = 14, L = 6, [cx, cy, cz] = f.at, v = [], P = []; for (let j = 0; j <= L; j++) { const z = (j / L - .5) * f.long, row = []; let last = .05; for (let i = 0; i <= W; i++) { const w = (i / W * 2 - 1) * f.half, way = f.round ? V(Math.sin(w), 0, -Math.cos(w)) : V(Math.sin(w), Math.cos(w), 0), mid = f.round ? V(cx, cy + z, cz) : V(cx, cy, cz + z); last = feel(m, mid, way, last); row.push({ mid, way, d: last }); }
      P.push(row.map((p, i) => p.mid.clone().addScaledVector(p.way, Math.max(p.d, ((row[i - 1] || p).d + (row[i + 1] || p).d) / 2) + f.long * .07))); }
    for (let j = 0; j < L; j++) for (let i = 0; i < W; i++) for (const [a, b] of [[j, i], [j + 1, i], [j + 1, i + 1], [j, i], [j + 1, i + 1], [j, i + 1]]) v.push(...P[a][b].toArray());
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(v, 3)); geo.computeVertexNormals(); add(q, geo, cloth()); const rim = [...P[0], ...P.slice(1).map(r => r[W]), ...P[L].slice(0, -1).reverse(), ...P.slice(1, -1).reverse().map(r => r[0])]; band(q, rim, f.long * .03, trim());
  }
  for (const [mesh, m] of sides) mesh.material = m; return g;
}
