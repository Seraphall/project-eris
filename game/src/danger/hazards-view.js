// Draws the dangers of hazards.js: stingbells, big waves, steam vents, lightning and torn cables. Each returns { targets, update(dt, t, now) }.
import * as T from 'three';
import ERIS from '../eris.js';
import { hash, lerp, smooth } from '../level.js';
import { blade, merge } from '../living.js';
import { BEDS, BELLS, BREAKERS, REEF, SPARK, STORMS, VENTS, reefLine, stumpOf } from './hazards.js';

const { mat, add, group, cyl } = ERIS, PI = Math.PI, M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(), X = new T.Matrix4();
const ball = (r, d = 1) => new T.IcosahedronGeometry(r, d), cone = (r, h, n = 6) => new T.ConeGeometry(r, h, n), glowing = (color, opacity = 1) => new T.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: T.DoubleSide });
const many = (scene, geo, material, n, name) => { const m = new T.InstancedMesh(geo, material, n); m.frustumCulled = false; m.name = name; scene.add(m); return m; }, set = (m, i, x, y, z, rx, ry, rz, sx, sy = sx, sz = sx) => { M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz)); m.setMatrixAt(i, M); };

// --- Gloamwold. The parts of one stingbell: what stands still, the bell and the sting inside it
const PLANT = {
  foot: () => merge([...[0, 1.3, 2.5, 3.8, 5.1].map((a, i) => [blade(.34 + (i % 2) * .1, .06), [Math.sin(a) * .05, 0, Math.cos(a) * .05], [Math.cos(a) * .85, 0, -Math.sin(a) * .85]]), [cyl(.022, .038, .52, 5), [0, .26, 0]]]),
  bell: () => merge([[cone(.15, .3, 7), [0, -.02, 0]], ...[0, 1, 2, 3, 4, 5, 6].map(i => { const a = i / 7 * PI * 2; return [cone(.028, .13, 4), [Math.sin(a) * .15, -.19, Math.cos(a) * .15], [PI - Math.cos(a) * .3, 0, Math.sin(a) * .3]]; })]),
  sting: () => merge([[cyl(.006, .02, .9, 5), [0, .45, 0]], [cone(.03, .2, 5), [0, .97, 0]]]),
};
const HUES = { foot: ['#2d5a58', { rough: .8, rim: .4, double: true }], bell: ['#b8407e', { rough: .5, rim: .6, glow: .35 }], sting: ['#ff9fd6', { glow: .45 }] };
export function stingbell() { const g = new T.Group(); add(g, PLANT.foot(), mat(...HUES.foot)); add(g, PLANT.bell(), mat(...HUES.bell), [0, .6, .04], [.35, 0, 0]); add(g, PLANT.sting(), mat(...HUES.sting), [0, .5, .09], [2.6, 0, 0]).scale.setScalar(.28); return g; }
function stings(scene, rules, height) {
  const n = BELLS.length, foot = many(scene, PLANT.foot(), mat(...HUES.foot), n, 'stingbells'), bell = many(scene, PLANT.bell(), mat(...HUES.bell), n, 'bells'), sting = many(scene, PLANT.sting(), mat(...HUES.sting), n, 'stings'), y = BELLS.map(b => height(b.x, b.z) - .03);
  foot.castShadow = bell.castShadow = true; BELLS.forEach((b, i) => set(foot, i, b.x, y[i], b.z, 0, b.turn, 0, b.size));
  return { targets: BELLS.map((b, i) => ({ id: 'stingbell', x: b.x, y: y[i] + .5 * b.size, z: b.z, size: b.size })), update(dt, t, now) {
    if (!BEDS.some(b => Math.hypot(b.x - now.x, b.z - now.z) < 45)) return;
    BELLS.forEach((b, i) => {
      const k = rules.t[i], back = k && k < 1 ? smooth(0, .5, k) : 0, out = k >= 1 ? Math.max(0, 1 - (k - 1) * 9) : 0, spent = k > 1 ? smooth(2, 1.75, k) : 0, d = Math.hypot(now.x - b.x, now.z - b.z), aim = d < 5 ? Math.atan2(now.x - b.x, now.z - b.z) : b.turn, quiver = back * Math.sin(t * 70) * .12, sway = Math.sin(t * 1.3 + i) * .06, tilt = .35 + sway - back * .8 + out * 1.5 + spent * .6 * (1 - out) + quiver;
      set(bell, i, b.x + Math.sin(aim) * .04, y[i] + .6 * b.size - spent * .06, b.z + Math.cos(aim) * .04, 0, aim, 0, b.size * (1 + back * .25)); M.multiply(X.makeRotationX(tilt)); bell.setMatrixAt(i, M);
      M.compose(P.set(b.x, y[i] + .55 * b.size, b.z), Q.setFromEuler(E.set(lerp(2.6, 1.55, out), aim, 0, 'YXZ')), S.set(b.size, b.size * lerp(.16 + back * .12, 1.45, out), b.size)); sting.setMatrixAt(i, M);
    }); bell.instanceMatrix.needsUpdate = sting.instanceMatrix.needsUpdate = true;
  } };
}

// --- Stillsound. One wall of water with a curl of foam, and the rocks that break it
function waves(scene, rules, height) {
  const rock = mat('#59636b', { rough: .7, rim: .5 }), weed = mat('#5d7a55', { rough: .9, rim: .2 }); for (const [i, b] of BREAKERS.entries()) { const g = group(scene, [b.x, height(b.x, b.z), b.z], 'breaker'); g.rotation.y = i * 1.9; add(g, new T.DodecahedronGeometry(.8, 0), rock, [0, .6, 0], [.3, i, .2]).scale.set(1, 1.5, .95); add(g, new T.DodecahedronGeometry(.55, 0), rock, [.08, 1.65, 0], [i, .5, .3]).scale.y = 1.25; add(g, new T.DodecahedronGeometry(.4, 0), rock, [-.5, .15, .45]); add(g, ball(.3, 0), weed, [-.42, .75, -.3]).scale.set(.9, 1.3, .9); }
  // The section of the wave: a long back, a crest that leans forward, and a hollow front
  const back = [[-5.5, 0], [-3.4, .35], [-1.7, 1.15], [-.5, 2.1], [.35, 2.55], [.95, 2.45]], front = [[.95, 2.45], [.62, 1.9], [.42, 1.2], [.62, .5], [1.3, 0]], N = 44, len = REEF.z1 - REEF.z0 + REEF.skirt * 2;
  const wake = z => Math.min(...BREAKERS.map(b => smooth(.95, 1.9, Math.abs(z - b.z)))), sweep = (line, split) => { const v = [], at = (i, [x, y]) => { const u = i / N, e = smooth(0, .22, u) * smooth(1, .78, u); return [x + Math.sin(u * 9) * .35, y * (.15 + .85 * e) * (1 + Math.sin(u * 23) * .06) * (split ? wake((REEF.z0 + REEF.z1) / 2 + (u - .5) * len) : 1), (u - .5) * len]; }; for (let i = 0; i < N; i++) for (let j = 1; j < line.length; j++) { const a = at(i, line[j - 1]), b = at(i, line[j]), c = at(i + 1, line[j - 1]), d = at(i + 1, line[j]); v.push(...a, ...c, ...b, ...b, ...c, ...d); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; };
  const wave = group(scene, [0, 0, (REEF.z0 + REEF.z1) / 2], 'wave'), deep = mat('#3f93a8', { rough: .15, rim: .5, double: true }), pale = mat('#8fd0d6', { rough: .2, rim: .5, double: true }), foam = mat('#f4fbfa', { rough: .9, glow: .15, double: true }); const halves = [false, true].map(split => { const g = new T.Group(); wave.add(g); add(g, sweep(back, split), deep); add(g, sweep(front, split), pale); add(g, sweep([[-.6, 2.12], [.3, 2.66], [1.05, 2.5], [1.08, 2.2]], split), foam); add(g, sweep([[.7, .3], [1.5, .22], [2, 0]], split), foam); for (const m of g.children) m.frustumCulled = false; return g; }); wave.visible = false;
  const spray = many(scene, ball(.12, 0), foam, 40, 'spray'); spray.visible = false; let burst = 9, last = null;
  return { targets: [], update(dt, t) {
    const { sign, at, k } = rules, on = at !== null; wave.visible = on || sign > .35; const mid = reefLine((REEF.z0 + REEF.z1) / 2);
    if (on) { wave.position.x = mid + at; wave.scale.y = lerp(.45, 1.12, smooth(0, .3, k)) * smooth(1, .82, k); } else { wave.position.x = mid + lerp(-15, REEF.from, sign); wave.scale.y = .02 + .43 * smooth(.35, 1, sign); } wave.position.y = -.35; const open = on && at > -2.2; halves[0].visible = !open; halves[1].visible = open;       // past the rocks it is torn, and leaves the lee of each one dry
    if (on && (last === null || last < -1.4) && at >= -1.4) burst = 0; last = at; burst += dt; spray.visible = burst < 1.1; if (spray.visible) { for (let i = 0; i < 40; i++) { const b = BREAKERS[i % BREAKERS.length], a = hash(i, 1) * 6.3, v = 1 + hash(i, 2) * 2.2; set(spray, i, b.x - .5 + Math.cos(a) * v * burst * .9 + burst, height(b.x, b.z) + 1.2 + (2 + hash(i, 3) * 4.4) * burst - 5 * burst * burst, b.z + Math.sin(a) * v * burst, a, a, 0, Math.max(.01, (.6 + hash(i, 4)) * (1 - burst / 1.1))); } spray.instanceMatrix.needsUpdate = true; }
  } };
}

// --- Hoarfell. Rings of dark stone in thawed ground, with steam over them
function vents(scene, rules, height) {
  const EACH = 16, stone = mat('#4a4750', { rough: .95, rim: .25 }), warm = mat('#6d5a4c', { rough: 1 }), ember = mat('#ff9a55', { glow: .8 }), y = VENTS.map(v => height(v.x, v.z)), steam = many(scene, ball(.5, 1), new T.MeshBasicMaterial({ color: '#dfe8f1', transparent: true, opacity: .55, depthWrite: false }), VENTS.length * EACH, 'steam'); steam.renderOrder = 3; const cores = [];
  VENTS.forEach((v, i) => {
    const g = group(scene, [v.x, 0, v.z], 'vent'), rim = [...Array(9)].map((_, j) => { const a = j * .698 + i, r = .78 + hash(i, j) * .18, X = Math.cos(a) * r, Z = Math.sin(a) * r; return [new T.DodecahedronGeometry(.2 + hash(j, i) * .13, 0), [X, height(v.x + X, v.z + Z) + .06, Z], [a, j, 0]]; }); add(g, merge(rim), stone);
    const pts = [], R = 2.3; for (let j = 0; j < 14; j++) { const c = [0, 1].map(q => { const a = (j + q) / 14 * PI * 2, r = R * (.82 + hash(i, (j + q) % 14) * .3), X = Math.cos(a) * r, Z = Math.sin(a) * r; return [X, height(v.x + X, v.z + Z) + .025, Z]; }), m = c.map(([X, , Z]) => [X / 2, height(v.x + X / 2, v.z + Z / 2) + .05, Z / 2]), o = [0, y[i] + .05, 0]; pts.push(...o, ...m[1], ...m[0], ...m[0], ...m[1], ...c[1], ...m[0], ...c[1], ...c[0]); } const ground = new T.BufferGeometry(); ground.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); ground.computeVertexNormals(); add(g, ground, warm);
    cores.push(add(g, new T.CircleGeometry(.5, 9), ember.clone(), [0, y[i] + .07, 0], [-PI / 2, 0, 0]));
  });
  return { targets: [], update(dt, t, now) { VENTS.forEach((v, i) => {
    const p = rules.power(i), blast = p >= 1, tall = blast ? 5.2 : .7 + p * 2.2, near = Math.hypot(v.x - now.x, v.z - now.z) < 60; cores[i].scale.setScalar(.6 + p * .6);
    for (let j = 0; j < EACH; j++) { const u = (j / EACH + t * (blast ? 1.5 : .35) + hash(i, j)) % 1, a = j * 2.4 + t * .6, wide = (blast ? .3 + u * .8 : .15 + u * .3), use = near && (blast || j % 4 === 0 || p > .2 && j % 2 === 0); set(steam, i * EACH + j, v.x + Math.cos(a) * wide * .6, y[i] + .1 + u * tall, v.z + Math.sin(a) * wide * .6, a, a, 0, use ? (blast ? .55 + u * 1.5 : .22 + u * .55) * smooth(0, .12, u) * smooth(1, .7, u) + .001 : .001); }
  }); steam.instanceMatrix.needsUpdate = true; } };
}

// --- Driftholm. Rods, burnt ground, the glow that comes first, and the bolt
function bolts(scene, rules, height) {
  const bronze = mat('#a9763f', { rough: .4, metal: .4, rim: .4 }), tip = mat('#d8c6ff', { glow: .4, id: 'rodtip' }), burnt = mat('#4a4150', { rough: 1 });
  const rods = STORMS.map((s, i) => { const y = height(s.rod.x, s.rod.z), g = group(scene, [s.rod.x, y, s.rod.z], 'rod'); g.rotation.set(.03, i, -.04); add(g, merge([[cyl(.05, .1, 4.1, 6), [0, 2, 0]], [cyl(.26, .34, .3, 7), [0, .1, 0]], [new T.TorusGeometry(.2, .035, 5, 10), [0, 2.9, 0], [PI / 2, 0, 0]], [new T.TorusGeometry(.13, .03, 5, 10), [0, 3.3, 0], [PI / 2, 0, 0]]]), bronze); const top = tip.clone(); add(g, ball(.16, 1), top, [0, 4.2, 0]); return top; });
  STORMS.forEach((s, i) => { for (let j = 0; j < 5; j++) { const a = j * 1.26 + i, r = .8 + hash(i, j) * (s.r - 1.6), x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r, y = height(x, z); if (y < -40 || Math.abs(height(x + .5, z) - y) > .2) continue; const g = group(scene, [x, y + .02, z], 'burnt'); g.rotation.y = a; add(g, merge([0, 1, 2, 3, 4, 5].map(q => { const w = q * 1.05, l = .35 + hash(q, j) * .5; return [new T.BoxGeometry(.07, .012, l), [Math.sin(w) * l / 2, 0, Math.cos(w) * l / 2], [0, w, 0]]; })), burnt); } });
  const glow = new T.Mesh(new T.CircleGeometry(1, 24), glowing('#b9a4ff', .5)), ring = new T.Mesh(new T.RingGeometry(.9, 1, 28), glowing('#f3ecff', .9)), bolt = new T.Mesh(new T.BufferGeometry(), glowing('#f6f0ff')); for (const m of [glow, ring]) { m.rotation.x = -PI / 2; m.visible = false; scene.add(m); } bolt.visible = false; bolt.frustumCulled = false; scene.add(bolt); let shown = null;
  function jag(p, y0, seed) { const v = [], H = 34, n = 13; for (const [x0, z0, from, w0] of [[0, 0, 0, .16], [1, .6, 5, .07], [-1, .4, 8, .06]]) { let a = [p.x, y0, p.z]; const kinks = i => i ? [(hash(i, seed) - .5) * 2.6, (hash(seed, i) - .5) * 2.6] : [0, 0]; for (let i = 1; i <= n; i++) { const [kx, kz] = kinks(i), b = [p.x + kx, y0 + H * i / n, p.z + kz]; if (from) { if (i <= from || i > from + 3) { a = b; continue; } b[0] = a[0] + x0 * .9; b[2] = a[2] + z0; b[1] = a[1] - 1.8; } for (const [ox, oz] of [[w0, 0], [0, w0]]) v.push(a[0] - ox, a[1], a[2] - oz, a[0] + ox, a[1], a[2] + oz, b[0] + ox, b[1], b[2] + oz, a[0] - ox, a[1], a[2] - oz, b[0] + ox, b[1], b[2] + oz, b[0] - ox, b[1], b[2] - oz); a = b; } } bolt.geometry.setAttribute('position', new T.Float32BufferAttribute(v, 3)); bolt.geometry.attributes.position.needsUpdate = true; }
  return { targets: [], update(dt, t) {
    const { spot, flash, last, rod } = rules, k = spot ? Math.min(1, rules.t / 1.5) : 0; glow.visible = ring.visible = !!spot || flash > .02; const p = spot || last;
    if (p) { const r = spot ? 1.35 : 1.35 + (1 - flash) * 1.6; glow.position.set(p.x, p.y + .06, p.z); ring.position.set(p.x, p.y + .07, p.z); glow.scale.setScalar(spot ? lerp(.3, 1.35, k) : r); ring.scale.setScalar(spot ? lerp(2.4, 1.35, k) : r); glow.material.opacity = spot ? (.25 + .4 * k) * (.75 + .25 * Math.sin(t * (14 + k * 26))) : flash * .8; ring.material.opacity = spot ? .9 : flash; }
    if (flash > 0 && last && shown !== last) { shown = last; jag(last, last.rod >= 0 ? last.y + 4.2 : last.y, Math.floor(t * 7) % 97 + 3); } bolt.visible = flash > .3; bolt.material.opacity = flash > .8 || Math.sin(flash * 60) > 0 ? 1 : .35;
    rods.forEach((m, i) => { const hot = spot && rod === i ? .6 + k : last?.rod === i ? flash * 2.4 : 0; if (m.emissiveIntensity !== undefined) m.emissiveIntensity = .4 + hot; });
  } };
}

// --- Fathomstead. A broken post, its cable, and what runs out of the end
function cables(scene, rules, height, sea) {
  const EACH = 12, metal = mat('#4c6a6c', { rough: .6, metal: .3, rim: .4 }), rubber = mat('#22282c', { rough: .7, rim: .4 }), copper = mat('#d98a4e', { rough: .4, glow: .3 }), live = glowing('#c8fbff'), sparks = many(scene, new T.BoxGeometry(.035, .035, .3), live, rules.list.length * EACH, 'sparks');
  const pools = rules.list.map((c, i) => {
    const p = stumpOf(c), y = height(p.x, p.z), g = group(scene, [p.x, y, p.z], 'cablepost'); g.rotation.set(.07, c.turn, .1); add(g, merge([[cyl(.12, .17, 1.9, 6), [0, .9, 0]], [cyl(.25, .3, .25, 6), [0, .05, 0]], [new T.BoxGeometry(.75, .09, .09), [.12, 1.65, 0], [0, 0, .12]], [ball(.09, 0), [.42, 1.78, 0]], [ball(.09, 0), [-.2, 1.72, 0]]]), metal);
    const e = [c.x, height(c.x, c.z) + .09, c.z], way = new T.CatmullRomCurve3([new T.Vector3(p.x, y + 1.7, p.z), new T.Vector3(lerp(p.x, c.x, .45), y + 1.25, lerp(p.z, c.z, .45)), new T.Vector3(lerp(p.x, c.x, .8) + .15, y + .12, lerp(p.z, c.z, .8)), new T.Vector3(...e)]); add(scene, new T.TubeGeometry(way, 14, .05, 5), rubber); add(scene, cone(.06, .2, 5), copper, e, [1.2, 0, .4]);
    const pool = new T.Mesh(new T.CircleGeometry(1, 26), glowing('#7ff3ff', .3)), edge = new T.Mesh(new T.RingGeometry(.94, 1, 30), glowing('#dffdff', .8)); for (const m of [pool, edge]) { m.rotation.x = -PI / 2; m.scale.setScalar(c.r); m.renderOrder = 4; scene.add(m); } return { pool, edge, y: e[1] };
  });
  return { targets: [], update(dt, t) { rules.list.forEach((c, i) => {
    const p = rules.power(i), { pool, edge, y } = pools[i], top = sea(c.x, c.z), wet = top > y + .02, flick = p >= 1 ? 1 : p > 0 && Math.sin(t * 47) > .2 ? p : 0, level = (wet ? top : y) + .05; for (const m of [pool, edge]) { m.visible = wet && flick > 0; m.position.set(c.x, level, c.z); } pool.material.opacity = flick * (.3 + .12 * Math.sin(t * 50)); edge.material.opacity = flick * .85;
    for (let j = 0; j < EACH; j++) { const beat = Math.floor(t * 16) + j * 7, a = hash(beat, i) * 6.3, r = (wet && p >= 1 ? c.r * .9 : p >= 1 ? SPARK.dry : .35) * hash(i + 3, beat), on = flick > 0 && (p >= 1 || j < 4); set(sparks, i * EACH + j, c.x + Math.cos(a) * r, wet && j % 3 ? level + .03 : y + hash(beat, 9) * .5, c.z + Math.sin(a) * r, hash(beat, 5), a + hash(beat, 6) * 2, 0, on ? .6 + hash(beat, 7) : .001); }
  }); sparks.instanceMatrix.needsUpdate = true; } };
}

const VIEWS = { forest: stings, coast: waves, ice: vents, sky: bolts, city: cables };
export const buildHazards = (id, scene, rules, { height, sea }) => VIEWS[id](scene, rules, height, sea);
