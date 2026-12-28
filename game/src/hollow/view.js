// What the hidden corner of Sedgemere looks like: blank stones, writing that shows up in the light scanner's glow, the turning stones,
// the door, and the garden behind it. Where things stand and what opens the door is in rules.js.
import * as T from 'three';
import ERIS from '../eris.js';
import { DEEP, PONDS, clamp, hash, heightAt, nearChannel, pondLevel, random, smooth } from '../level.js';
import { land } from '../land.js';
import { PLANTS, bake, feet, merge } from '../living.js';
import { fallShader, pondShader, ringShader } from '../waterworks.js';
import { sound } from '../sound.js';
import { ANSWER, BASIN, HOLLOW, KEEPER, KEPT, ROCKS, SIDES, STONES, SYMBOLS, TURNERS, door, into, out, sprung } from './rules.js';
import { ALONG, BACK, FEED, LIP, N, PIVOT, POOL, TIP, airtime, aloft, angle, fallen, fed, floor, flow, half, place, rim, share, surface, thick } from './pour.js';

const { mat, shader, add, group, loft, box, cyl } = ERIS, PI = Math.PI;
const stone = () => mat('#5d6b69', { rough: .9, rim: .15, pulse: true }), cap = () => mat('#93a39c', { rough: .9, rim: .15, pulse: true }), rock = () => mat('#9aa58c', { rough: .95, rim: .15 }), bronze = () => mat('#b98a4e', { rough: .45, metal: .35, rim: .3 });

// --- Writing. Lines are strokes between points, flat against z = 0.
export const RANGE = 5.2, lit = { value: 0 };                  // how far the scanner's light reaches, and whether ERIS has one
// keep: stays visible without ERIS nearby once it has been read, 0 to 1
export const ink = keep => shader('varying vec3 w;varying float fd;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;vec4 m=viewMatrix*p;fd=-m.z;gl_Position=projectionMatrix*m;}',
  `varying vec3 w;varying float fd;uniform vec3 uFeet;uniform float uTime,lit,keep;
  void main(){float d=distance(w,uFeet+vec3(0.,1.,0.))+.35*sin(w.x*5.+w.y*7.+uTime*1.3),near=smoothstep(${RANGE.toFixed(1)},${(RANGE - 2.2).toFixed(1)},d),edge=near*(1.-near)*4.;
    float k=lit*max(near*(.88+.12*sin(uTime*2.+w.y*6.)),keep*.6*smoothstep(34.,18.,fd));if(k<.01)discard;
    gl_FragColor=vec4(mix(vec3(.5,.32,1.),vec3(.84,.72,1.),near*.85)+edge*.2,k);
    #include <colorspace_fragment>
  }`, { uFeet: feet, lit, keep }, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
export const line = (pts, w) => pts.slice(1).map((q, i) => { const p = pts[i], dx = q[0] - p[0], dy = q[1] - p[1]; return [new T.PlaneGeometry(Math.hypot(dx, dy) + w * .7, w), [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0], [0, 0, Math.atan2(dy, dx)]]; });
export const curve = (n, f) => [...Array(n + 1)].map((_, i) => f(i / n));
const DRAW = {        // about one unit across
  sun: w => [...line(curve(10, k => [Math.cos(k * 2 * PI) * .24, Math.sin(k * 2 * PI) * .24]), w), ...[...Array(8)].flatMap((_, i) => { const a = i * PI / 4, c = Math.cos(a), s = Math.sin(a); return line([[c * .36, s * .36], [c * .5, s * .5]], w); })],
  drop: w => line([[0, .5], ...curve(9, k => { const a = .45 - k * (PI + .9); return [Math.cos(a) * .3, Math.sin(a) * .3 - .18]; }), [0, .5]], w),
  wave: w => [.2, -.02, -.24].flatMap((y, r) => line(curve(10, k => [k - .5, y + Math.sin(k * 4 * PI + r) * .075]), w)),
  eye: w => [...line(curve(8, k => [k - .5, .1 - Math.sin(k * PI) * .3]), w), ...[-.3, 0, .3].flatMap(x => { const y = .1 - Math.sin((x + .5) * PI) * .3; return line([[x, y - .08], [x * 1.35, y - .26]], w); })],
};
const at = (list, x, y, k) => list.map(([g, p, r]) => [g, [p[0] * k + x, p[1] * k + y, 0], r, k]);
// Rows of letters nobody has a key to, the same ones every time
export function words(seed, rows, wide, w = .018) {
  const rnd = random(seed), parts = []; for (let r = 0; r < rows; r++) for (let x = -wide / 2 + .04, end = wide / 2 - (r === rows - 1 ? wide * .3 : 0); x < end; x += .1) {
    if (rnd() < .13) continue; const y = -r * .15, a = rnd(), h = .05; if (a < .8) parts.push(...line([[x, y - h], [x, y + h]], w)); if (a > .25) parts.push(...line([[x - .028, y + (rnd() - .5) * .08], [x + .032, y + (rnd() - .5) * .08]], w)); if (rnd() > .7) parts.push(...line([[x - .02, y + h + .022], [x + .02, y + h + .022]], w));
  } return parts;
}
const WRITING = {
  ...Object.fromEntries(STONES.map((s, i) => [s.id, () => merge([...words(31 + i * 7, 4, .8), ...at(DRAW[s.symbol](.055), .06, .52, .4), ...[...Array(s.n)].flatMap((_, k) => line([[-.36 + k * .07, .42], [-.36 + k * .07, .62]], .03))])])),
  // The mark on ERIS's charging cradle: a ring that isn't closed, and two dots
  kept: () => merge([...words(90, 5, .84), ...line(curve(14, k => { const a = .9 + k * PI * 1.55; return [.3 + Math.cos(a) * .15 - .3, .5 + Math.sin(a) * .15]; }), .03), [new T.CircleGeometry(.035, 6), [0, .5, 0]], [new T.CircleGeometry(.035, 6), [.093, .407, 0]]]),
};
export function stele(g, id) { const tall = id === 'kept' ? 1.9 : 1.75; add(g, loft([[-.6, 1.2, .5, .1], [.12, 1.12, .44, .08], [tall - .2, 1.02, .34, .1], [tall, .74, .24, .08]]), cap(), [0, 0, 0], [-PI / 2, 0, 0]); return tall; }
// Lays flat writing on the front of a stone, which leans back a little, with its middle at height y
export const onStone = (y, tall = 1.75) => { const back = .05 / (tall - .32); return [[0, y, .225 - back * (y - .12)], [-back, 0, 0]]; };
const lying = id => onStone(.86, id === 'kept' ? 1.9 : 1.75);        // where the writing sits on the stones of the hollow
const write = (g, id, keep) => { const m = add(g, WRITING[id](), ink(keep), ...lying(id)); m.castShadow = false; m.renderOrder = 2; return m; };

// An open channel along z. Each step: [z, half the width inside, height of the floor, height of the rim]. A step whose floor is as high as its rim is solid.
function gutter(steps, wall = .028) {
  const v = [], tri = (...p) => v.push(...p.flat()), R = steps.map(([z, w, f, r, under = f - .04]) => [[w + wall * .4, under], [w + wall, r], [w, r], [w - .01, f], [.01 - w, f], [-w, r], [-w - wall, r], [-w - wall * .4, under]].map(p => [...p, z]));
  for (let i = 1; i < R.length; i++) for (let j = 0; j < 8; j++) { const k = (j + 1) % 8, A = R[i - 1], B = R[i]; tri(A[j], A[k], B[k]); tri(A[j], B[k], B[j]); }
  const f = R.at(-1), b = R[0]; for (const [i, j, k] of [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 7], [7, 4, 5], [7, 5, 6]]) { tri(f[i], f[j], f[k]); tri(b[i], b[k], b[j]); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
}
// The water of the tipping cup, one mesh whose points are set every frame: what lies in the trough, what falls from its mouth, what feeds it, and drops
const SIDE = 8, STEPS = 18, FEEDS = 6, DROPS = 14, REACH = .9;
function cupWater(g) {
  const count = N * 2 + 2 + (STEPS + 1 + FEEDS + 1) * SIDE + 4 + DROPS * 6, pos = new Float32Array(count * 3), run = new Float32Array(count * 2), foam = new Float32Array(count), index = []; let n = 0;
  const strip = m => { for (let i = 0; i < m - 1; i++) { const a = n + i * 2; index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } n += m * 2; };
  strip(N + 1); for (const m of [STEPS, FEEDS]) { for (let i = 0; i < m; i++) for (let j = 0; j < SIDE; j++) { const a = n + i * SIDE + j, b = n + i * SIDE + (j + 1) % SIDE; index.push(a, b, b + SIDE, a, b + SIDE, a + SIDE); } n += (m + 1) * SIDE; }
  strip(2); for (let i = 0; i < DROPS; i++, n += 6) for (const s of [0, 1]) for (let j = 0; j < 4; j++) index.push(n + s, n + 2 + j, n + 2 + (j + 1) % 4);
  const geo = new T.BufferGeometry(); geo.setIndex(index); for (const [k, a, size] of [['position', pos, 3], ['flow', run, 2], ['foam', foam, 1]]) geo.setAttribute(k, new T.BufferAttribute(a, size).setUsage(T.DynamicDrawUsage));
  geo.boundingSphere = new T.Sphere(new T.Vector3(0, 1, .3), 1.6); add(g, geo, fallShader());
  const rings = add(g, new T.RingGeometry(.001, REACH, 24, 7).rotateX(-PI / 2), ringShader(REACH), [0, POOL + .012, 0]); rings.renderOrder = 1;
  const put = (x, y, z, u, v, f) => { pos[n * 3] = x; pos[n * 3 + 1] = y; pos[n * 3 + 2] = z; run[n * 2] = u; run[n * 2 + 1] = v; foam[n++] = f; };
  // One ring of a stream around p, square to the way it moves: half as wide as w, half as thick as h
  const hoop = (p, w, h, v, f) => { const l = Math.hypot(p.vz, p.vy) || 1, ny = p.vz / l, nz = -p.vy / l; for (let j = 0; j < SIDE; j++) { const a = (j + .5) / SIDE * 2 * PI, s = Math.sin(a) * h; put(Math.cos(a) * w, p.y + s * ny, p.z + s * nz, Math.cos(a) * 1.3, v, f); } };
  return t => {
    const a = angle(t), tops = surface(t), q = flow(t), world = ALONG.map((z, i) => place(z, tops[i], a)); n = 0;
    // The feed lands on the water, or on the metal when the trough is empty
    let end = .3; for (let i = 0; i < 12; i++) { const p = fed(end); let k = 1; while (k < N - 1 && world[k][0] < p.z) k++; const [z0, y0] = world[k - 1], [z1, y1] = world[k], y = y0 + (y1 - y0) * clamp((p.z - z0) / (z1 - z0)); end = Math.max(.02, end + (p.y - y) / -p.vy * .7); }
    const hit = fed(end).z, slid = t % TIP * .4 + (1 - share(t)) * 2.4;
    world.forEach(([z, y], i) => { const w = half(ALONG[i]) - .006, near = Math.max(0, 1 - Math.abs(z - hit) / .16), wave = near * .006 * Math.sin(t * 19 + i * 2.1) + (tops[i] > floor(ALONG[i]) ? .002 * Math.sin(t * 7 - i) : 0); for (const s of [-1, 1]) put(s * w, y + wave * s, z, s * .5, ALONG[i] * 5 - slid * 5, near * .7 + q * .35 * i / N); });
    { const [z, y] = place(LIP, floor(LIP) - .012, a); for (const s of [-1, 1]) put(s * (half(LIP) - .006), y, z, s * .5, 0, q * .4); }        // the front of the water, at the mouth
    const land = aloft(t); for (let i = 0; i <= STEPS; i++) {
      const s = i / STEPS * land, born = t - s, p = fallen(born, s), m = thick(born), k = s / land, rough = 1 + k * (.16 * Math.sin(born * 41) + .12 * Math.sin(born * 67 + 1)); p.y = Math.max(p.y, POOL - .01);
      hoop(p, m * rough * (half(LIP) - .008 + (.05 - half(LIP)) * smooth(0, .8, k)), m * rough * (.022 + .02 * smooth(0, .7, k)), -born * 7, .15 + k * .6);
    }
    for (let i = 0; i <= FEEDS; i++) { const s = i / FEEDS * end, r = .024 - .009 * i / FEEDS + .003 * Math.sin((t - s) * 31); hoop(fed(s), r * 1.25, r, -(t - s) * 5, .25); }
    for (const z of [-.62, FEED.z]) for (const s of [-1, 1]) put(s * .034, FEED.y + .012, z, s * .3, z * 4 - t * 2, .1);
    for (let i = 0; i < DROPS; i++) {        // thrown up where the stream lands
      const T0 = .5, c = Math.floor(t / T0 - i / DROPS), at = (c + i / DROPS) * T0, age = t - at, born = at - aloft(at), r = hash(i * 7.3 + c, i), b = hash(c, i * 3.1), dir = (i + r) * 2.4, v = .25 + b * .45, y = POOL + (1 + r * .7) * age - 3.2 * age * age;
      const from = fallen(born, airtime(born)), size = y > POOL ? (.012 + b * .014) * thick(born) : 0, x = Math.cos(dir) * v * age, z = from.z + Math.sin(dir) * v * age;
      for (const s of [1, -1]) put(x, y + s * size * 1.3, z, 0, 0, .8); for (let j = 0; j < 4; j++) put(x + [1, 0, -1, 0][j] * size, y, z + [0, 1, 0, -1][j] * size, 0, 0, .8);
    }
    for (const k in geo.attributes) geo.attributes[k].needsUpdate = true;
    const late = t - aloft(t); rings.position.z = fallen(late, airtime(late)).z; let any = 0; rings.material.uniforms.q.value.forEach((_, i, list) => { any += list[i] = thick(late - i / 7 * REACH / .5); }); rings.visible = any > .01; return thick(late);       // how much is landing
  };
}
// A post with a bronze trough that fills, tips over and swings back
function cup(g) {
  add(g, cyl(.42, .55, .5, 8), stone(), [0, .1, 0]); add(g, cyl(.46, .46, .1, 8), cap(), [0, .38, 0]); for (const s of [-1, 1]) add(g, loft([[.3, .1, .22, .03], [1.45, .08, .14, .03]]), stone(), [s * .3, 0, 0], [-PI / 2, 0, 0]);
  for (const s of [-1, 1]) add(g, cyl(.05, .05, .24, 6), bronze(), [s * .26, PIVOT, 0], [0, 0, PI / 2]); add(g, cyl(.05, .06, 1.9, 6), bronze(), [0, .9, -.66]); add(g, gutter([[-.74, .036, FEED.y + .04, FEED.y + .04, FEED.y - .06], [-.64, .036, FEED.y + .04, FEED.y + .04, FEED.y - .06], [-.635, .036, FEED.y - .02, FEED.y + .04], [FEED.z, .036, FEED.y - .02, FEED.y + .03]], .02), bronze()); bake(g);
  const arm = group(g, [0, PIVOT, 0], 'trough'), step = z => [z, half(z), floor(z), rim(z)]; add(arm, gutter([[-.5, half(-.5) - .02, rim(-.5) - .02, rim(-.5) - .02, floor(-.5)], [BACK - .005, half(BACK), rim(BACK), rim(BACK), floor(BACK) - .04], ...[BACK, .12, .15, LIP].map(step)]), bronze());
  const pour = cupWater(g); return t => { arm.rotation.x = angle(t); return pour(t); };
}
// Models for the log and the ecodome
export const HIDDEN = {
  ...Object.fromEntries([...STONES, KEPT].map(s => [s.id, g => { stele(g, s.id); add(g, WRITING[s.id](), mat('#c9b2ff', { glow: 1, double: true }), ...lying(s.id)); }])),
  keeper(g) { cup(g)(TIP * .45); },
};

export function buildHollow(scene, hollow, found, words) {
  const still = group(scene, [0, 0, 0], 'hollow'), rnd = random(404), { y } = HOLLOW, targets = {}, kept = {}, ground = p => heightAt(p.x, p.z);
  // --- Stones with writing
  for (const s of [...STONES, KEPT]) { const h = ground(s), g = group(still, [s.x, h, s.z], 'stele'); g.rotation.y = s.face; stele(g, s.id); g.updateMatrixWorld(true); kept[s.id] = { value: found.has(s.id) ? 1 : 0 }; const m = write(g, s.id, kept[s.id]); scene.attach(m); targets[s.id] = { id: s.id, x: s.x, y: h + 1.05, z: s.z, on: false }; }
  // --- Rock around the garden, and the wall with the door in it
  const slab = (p, w, d, tall, lean, m) => { const g = group(still, [p.x, y - 1.4, p.z]); g.rotation.set(0, p.yaw ?? HOLLOW.yaw, 0); const q = add(g, loft([[0, w + .5, d + .5, .3], [tall * .6, w + .15, d + .1, .3], [tall + 1.1, w * .8, d * .8, .3], [tall + 1.6, w * .45, d * .5, .2]]), m, [0, 0, 0], [-PI / 2, 0, 0]); q.rotation.y = lean; return g; };
  for (const r of ROCKS) slab(r, r.hx * 2, r.hz * 2, r.tall, r.lean, rock());
  for (const q of SIDES) slab(out(q.lx, q.lz), q.hx * 2, q.hz * 2, q.tall, q.s * -.02, rock());
  const front = group(still, [HOLLOW.x, y, HOLLOW.z]); front.rotation.y = HOLLOW.yaw; add(front, box(4.4, 1.2, 1.7, .18), rock(), [0, HOLLOW.tall + .6, HOLLOW.door - .35]); add(front, box(3, .7, 1.2, .2), rock(), [.2, HOLLOW.tall + 1.4, HOLLOW.door - .45], [0, .1, .04]);
  add(front, box(2.5, .12, 3.2, .02), stone(), [0, -.03, HOLLOW.door - .6]);
  const slide = group(scene, [door.x, y, door.z], 'blank'); slide.rotation.y = HOLLOW.yaw; add(slide, box(2.5, HOLLOW.tall + .2, .4, .04), cap(), [0, HOLLOW.tall / 2, 0]);
  const over = { value: 0 }, sign = add(slide, merge(ANSWER.flatMap((_, i) => [...line(curve(12, k => [(i - 1) * .72 + Math.cos(k * 2 * PI) * .27, 1.75 + Math.sin(k * 2 * PI) * .27]), .03), ...[...Array(i + 1)].flatMap((_, n) => { const x = (i - 1) * .72 + (n - i / 2) * .09; return line([[x, 1.66], [x, 1.84]], .032); })])), ink(over), [0, 0, .215]); sign.castShadow = false; sign.renderOrder = 2;
  // --- Turning stones, a symbol on each side
  const turners = TURNERS.map((t, i) => {
    const h = ground(t); add(group(still, [t.x, h, t.z]), cyl(.5, .62, .5, 8), stone(), [0, .02, 0]); const g = group(scene, [t.x, h, t.z], 'turner'); g.rotation.y = t.face; const solid = land.solids.find(q => q.kind === 'turner' && q.x === t.x && q.z === t.z), spin = group(g); add(spin, box(.68, 1.2, .68, .06), cap(), [0, .92, 0]); add(spin, box(.5, .12, .5, .04), stone(), [0, 1.55, 0]); bake(spin);
    const keep = { value: 0 }, m = ink(keep); SYMBOLS.forEach((k, n) => { const f = group(spin, [0, .98, 0]); f.rotation.y = n * PI / 2; const q = add(f, merge(at(DRAW[k](.075), 0, 0, .46)), m, [0, 0, .346]); q.castShadow = false; q.renderOrder = 2; });
    const cut = add(g, merge([...Array(i + 1)].flatMap((_, n) => { const x = (n - i / 2) * .1; return line([[x, .36], [x, .5]], .034); })), m, [0, 0, .36]); cut.castShadow = false; cut.renderOrder = 2;
    return { g, h, solid, spin, keep, a: -hollow.turns[i] * PI / 2, at: { x: t.x, y: h + 1, z: t.z } };
  });
  // --- The garden: grass that never dried, a pool, and the machine that keeps it
  add(still, new T.CircleGeometry(7.1, 28), mat('#6fa956', { rough: .95, rim: .06 }), [HOLLOW.x, y + .035, HOLLOW.z], [-PI / 2, 0, 0]); add(still, new T.TorusGeometry(BASIN, .2, 5, 18), cap(), [KEEPER.x, y + .05, KEEPER.z], [PI / 2, 0, 0]); add(still, cyl(BASIN, BASIN, .04, 18), mat('#3f5d50', { rough: 1 }), [KEEPER.x, y + .03, KEEPER.z]);
  const pool = add(scene, new T.CircleGeometry(BASIN - .1, 28).rotateX(-PI / 2), pondShader(), [KEEPER.x, y + POOL, KEEPER.z]); const mill = group(scene, [KEEPER.x, y, KEEPER.z], 'keeper'); mill.rotation.y = HOLLOW.yaw; const tip = cup(mill); targets.keeper = { id: 'keeper', x: KEEPER.x, y: y + 1.2, z: KEEPER.z };
  bake(still);
  // Plants keep out of the way in, and leave the middle to the pool
  const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), S = new T.Vector3();
  // Returns set(size), for plants that still grow: size(i) is how much of its full size plant i has.
  function plant(parent, id, spots) {
    const made = PLANTS[id].map(([geo, c, o]) => { const m = new T.InstancedMesh(geo, mat(c, o), spots.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m; });
    const set = size => { for (const m of made) { spots.forEach(([x, h, z, k], i) => m.setMatrixAt(i, M.compose(V.set(x, h, z), Q.setFromEuler(E.set(0, x * 7 + z * 3, 0)), S.setScalar(Math.max(.0001, k * size(i)))))); m.instanceMatrix.needsUpdate = true; } };
    set(() => 1); return set;
  }
  const bed = (n, r0, r1, k0, k1) => { const list = []; for (let tries = 0; list.length < n && tries < n * 20; tries++) { const a = rnd() * 2 * PI, r = r0 + (r1 - r0) * rnd(), p = out(Math.sin(a) * r, Math.cos(a) * r), { lx, lz } = into(p.x, p.z); if (lz > 0 && Math.abs(lx) < 1.1 || Math.hypot(p.x - KEPT.x, p.z - KEPT.z) < 1.25) continue; list.push([p.x, y, p.z, k0 + rnd() * (k1 - k0)]); } return list; };
  const inner = group(scene, [0, 0, 0], 'garden'), sedge = bed(26, BASIN + .25, BASIN + 1, .75, 1.15); plant(inner, 'sedge', sedge); plant(inner, 'bellfern', bed(22, 3.6, 6.1, .6, 1.25)); plant(inner, 'threadgrass', bed(9, 3.6, 6, .8, 1.1)); const reeds = bed(8, BASIN + .1, BASIN + .4, .6, .9); plant(inner, 'reed', reeds);
  const scans = (id, list, up) => list.map(([x, h, z, k]) => ({ id, x, y: h + up * k, z })); targets.sedge = scans('sedge', sedge, .6); targets.reed = scans('reed', reeds, .7);
  // --- Sedge that ERIS has planted around the ponds. It comes up one plant after another, see sprung() in rules.js.
  const banks = Object.fromEntries(PONDS.map(p => {
    const g = group(scene, [0, p.y - .3, 0], 'sedge'), list = [], more = random(p.x * 31 | 0); for (let i = 0; i < 90 && list.length < 34; i++) { const a = more() * 2 * PI, r = p.r - .9 + more() * 1.8, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (nearChannel(x, z)[0] > 1.2 && Math.hypot(x - p.pump[0], z - p.pump[1]) > 1.6) list.push([x, Math.max(heightAt(x, z), pondLevel(p, 1) - .25) - .05 - (p.y - .3), z, .8 + more() * .5]); }
    const set = plant(g, 'sedge', list), turn = list.map(([x, , z]) => Math.atan2(x - p.x, z - p.z)); g.visible = false; const spots = scans('sedge', list.map(([x, h, z, k]) => [x, h + p.y - .3, z, k]), .6); for (const s of spots) s.on = false; return [p.id, { g, spots, k: -1, show(k, way) { if (k === this.k) return; this.k = k; const off = a => Math.abs(Math.atan2(Math.sin(a - way), Math.cos(a - way))), first = turn.reduce((a, b) => off(b) < off(a) ? b : a), size = turn.map(a => sprung(k, first, a));       // from the plant nearest to where ERIS stood, so that something shows at once
    set(i => size[i]); g.visible = true; spots.forEach((s, i) => { s.on = size[i] > .6; }); } }];
  }));

  for (const id of hollow.sown) banks[id].show(hollow.grown[id], hollow.way[id]);
  let gone = hollow.open ? 1 : 0, shown = false, clock = 0, was = 0; door.off = hollow.open;
  return {
    targets, turners: turners.map(t => t.at), found: [...Object.values(targets).flat(), ...Object.values(banks).flatMap(b => b.spots)],
    waterAt: (x, z) => Math.hypot(x - KEEPER.x, z - KEEPER.z) < BASIN - .1 ? y + POOL : -99,
    update(dt, { body, on, log, wake }) {        // on: does ERIS have the light scanner? log: what has been scanned
      clock += dt; lit.value += ((on ? 1 : 0) - lit.value) * (1 - Math.exp(-dt * 2)); const near = p => Math.hypot(p.x - body.x, p.z - body.z);
      for (const s of [...STONES, KEPT]) { targets[s.id].on = on; kept[s.id].value += ((log.has(s.id) ? 1 : 0) - kept[s.id].value) * Math.min(1, dt * 1.5); }
      const close = on && [...STONES, KEPT, ...TURNERS].some(s => near(s) < RANGE - 1.4); if (close && !shown) sound.play('reveal'); shown = close || shown && on && [...STONES, KEPT, ...TURNERS].some(s => near(s) < RANGE + 1);
      turners.forEach((t, i) => { const d = -hollow.turns[i] * PI / 2 - t.a; t.a += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * 5)); t.spin.rotation.y = t.a; t.keep.value += ((hollow.open ? 1 : 0) - t.keep.value) * Math.min(1, dt * 2); });
      gone = clamp(gone + (hollow.open ? dt / 2.4 : -1)); door.off = gone > .75; slide.position.y = y - smooth(.1, 1, gone) * (HOLLOW.tall + .25); slide.visible = gone < 1;
      for (const t of turners) { const k = smooth(.2, 1, gone); t.g.position.y = t.h - k * 1.5; t.solid.y1 = t.h + 1.55 - k * 1.28; }        // out of the way once they have done their work
      const d = near(HOLLOW), here = d < 40; pool.visible = mill.visible = inner.visible = here && gone > 0; if (here) { const k = tip(clock); if (k > .3 && was <= .3 && d < 14 && gone > 0) sound.play('trickle', { at: KEEPER }); was = k; pool.material.uniforms.wake.value = wake; }
      hollow.grow(dt); for (const id of hollow.sown) banks[id].show(hollow.grown[id], hollow.way[id]);
    },
  };
}

// A violet lens on the cuff that opens into the scanner
export function wearLight(eris) {
  const hand = eris.root.children.find(o => o.name === 'hand_scanner'), cuff = eris.root.children[eris.root.children.indexOf(hand) - 1]; if (!hand || cuff?.name !== 'cuff' || cuff.getObjectByName('light')) return;
  const g = group(cuff, [0, .047, .118], 'light'); add(g, cyl(.024, .028, .016, 8), bronze()); const l = add(g, new T.SphereGeometry(.017, 8, 4, 0, PI * 2, 0, PI / 2), mat('#a583ff', { glow: 1.2 }), [0, .008, 0]); l.castShadow = false;
  const gun = hand.getObjectByName('scanner'); if (gun) add(gun, new T.TorusGeometry(.036, .007, 5, 14), mat('#a583ff', { glow: 1.2 }), [0, 0, .09]).castShadow = false;
}
