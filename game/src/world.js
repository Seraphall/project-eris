// Everything you can see in the test area except ERIS. Shapes and collisions come from level.js.
import * as T from 'three';
import ERIS from './eris.js';
import { BASE, COURT, PONDS, TURBINE, dome, hash, heightAt, nearChannel, noise, random, smooth, solids, terrain } from './level.js';
import { PLANTS, WET, bake, feet, living, reach, scatter, wetness } from './living.js';
import { bloom, buildCarpet, drifts, five, meadowGrass, tintOf } from './carpet.js';
import { buildDaylight, dark } from './daylight.js';
import { offBay, offStation } from './station/places.js';
import { STONES, offHollow } from './hollow/rules.js';
import { thicken } from './nature/air.js';
import { BULBS } from './danger/thin.js';
import { uncut } from './nature/worlds.js';
import { MEADOW, ruin } from './ruins.js';

const { mat, shader, add, group, loft, box, cyl } = ERIS;
const C = { ground: ['#a7c479', '#b9d089', '#93b468'], sand: '#dccf9c', leaf: '#4f9150', stone: '#5d6b69', cap: '#93a39c', glyph: '#35d9b0', rock: '#8fa08a' };
export function buildWorld(scene) {
  const daylight = buildDaylight(scene), rnd = random(5); let tint;

  // --- Ground, one flat colour per triangle
  {
    const { lines, depths, grid } = terrain, v = [], c = [], cols = C.ground.map(x => new T.Color(x)), leaf = new T.Color(C.leaf), sand = new T.Color(C.sand), stone = new T.Color('#a9b49a');
    const tri = (...p) => {
      const x = (p[0][0] + p[1][0] + p[2][0]) / 3, z = (p[0][2] + p[1][2] + p[2][2]) / 3, n = hash(x * 3.1, z * 2.3), k = cols[n < .5 ? 0 : n < .8 ? 1 : 2].clone();
      k.lerp(leaf, smooth(.6, .7, noise(x * .13 + 80, z * .13)) * .22);
      for (const p of PONDS) k.lerp(sand, smooth(1.4, -1.2, Math.hypot(x - p.x, z - p.z) - p.r) * .85);
      k.lerp(stone, smooth(1.5, -.5, Math.hypot(x - COURT.x, z - COURT.z) - COURT.r + n * 1.6) * .7);
      for (const q of p) { v.push(...q); c.push(k.r, k.g, k.b); }
    };
    const at = (i, j) => [lines[i], grid[i][j], depths[j]];
    for (let i = 0; i < lines.length - 1; i++) for (let j = 0; j < depths.length - 1; j++) {
      const a = at(i, j), b = at(i + 1, j), d = at(i, j + 1), e = at(i + 1, j + 1);
      if ((i + j) % 2) { tri(a, d, b); tri(e, b, d); } else { tri(a, e, b); tri(a, d, e); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
    const m = living('#ffffff', { rough: .95, rim: .06, pulse: true, id: 'ground' }, { ground: true }); m.vertexColors = true; add(scene, g, m).castShadow = false; tint = tintOf(terrain, c);
  }

  // --- Ruins
  const ruins = group(scene, [0, 0, 0], 'ruins');
  const stone = mat(C.stone, { rough: .9, rim: .15 }), cap = mat(C.cap, { rough: .9, rim: .15 }), glyph = mat(C.glyph, { glow: 1.1 });
  const court = ruin(ruins, MEADOW, 77), atCourt = s => Math.hypot(s.x - COURT.x, s.z - COURT.z) < COURT.r + 2, blocks = solids.filter(s => s.kind === 'block' && atCourt(s));
  for (const s of solids) {
    const h = s.y1 - s.y0;
    if (s.kind === 'block' && atCourt(s)) court.block(s, COURT.y, { mark: s === blocks.at(-1) ? [2, 3] : [] });
    else if (s.kind === 'pylon' && atCourt(s)) court.pillar(s, heightAt(s.x, s.z));
    else if (s.kind === 'block') {
      const g = group(ruins, [s.x, 0, s.z], 'block'), w = s.hx * 2, d = s.hz * 2; g.rotation.y = s.yaw;
      if (s.low != null) {
        const [a, b, q] = [s.low, s.y1, s.y0], X = s.hx, Z = s.hz, geo = new T.BufferGeometry(), v = [];
        const quad = (p, i, j, k) => v.push(...p, ...i, ...j, ...p, ...j, ...k), slab = (t, lo, z) => { quad([-X, a - lo, z], [X, b - lo, z], [X, b, z], [-X, a, z]); quad([X, b - lo, -z], [-X, a - lo, -z], [-X, a, -z], [X, b, -z]); };
        quad([-X, a, Z], [X, b, Z], [X, b, -Z], [-X, a, -Z]); slab(0, .12, Z); geo.setAttribute('position', new T.Float32BufferAttribute(v, 3)); geo.computeVertexNormals(); add(g, geo, cap);
        const body = new T.BufferGeometry(), u = v.length; quad([-X, q, Z], [X, q, Z], [X, b - .12, Z], [-X, a - .12, Z]); quad([X, q, -Z], [-X, q, -Z], [-X, a - .12, -Z], [X, b - .12, -Z]); quad([-X, q, -Z], [-X, q, Z], [-X, a, Z], [-X, a, -Z]);
        body.setAttribute('position', new T.Float32BufferAttribute(v.slice(u), 3)); body.computeVertexNormals(); add(g, body, stone); continue;
      }
      add(g, box(w - .08, h - .14, d - .08, .05), stone, [0, s.y0 + (h - .14) / 2, 0]); add(g, box(w, .16, d, .035), cap, [0, s.y1 - .08, 0]);
      if (h > 2.2) for (const [x, z, r, len] of [[0, s.hz - .03, 0, w], [0, -s.hz + .03, Math.PI, w], [s.hx - .03, 0, Math.PI / 2, d], [-s.hx + .03, 0, -Math.PI / 2, d]]) {
        const n = Math.max(1, Math.round(len / 1.3)), f = group(g, [x, s.y1 - .62, z]); f.rotation.y = r;
        for (let i = 0; i < n; i++) if (hash(s.x + i * 7, z + x) > .3) { const u = (i - (n - 1) / 2) * 1.1; add(f, box(.34, .1, .05, .01), glyph, [u, 0, 0]); add(f, box(.1, .34, .05, .01), glyph, [u + (i % 2 ? .12 : -.12), -.28, 0]); }
      }
    } else if (s.kind === 'pylon') {
      const g = group(ruins, [s.x, s.y0, s.z], 'pylon'), w = s.r * 1.75; g.rotation.set(s.lean, -s.lean * 9, s.lean * .5);
      add(g, loft([[0, w, w, w * .2], [h * .72, w * .74, w * .74, w * .16], [h, w * .5, w * .32, .05, w * .12]]), stone, [0, 0, 0], [-Math.PI / 2, 0, 0]);
      for (let i = 0; i < 5; i++) for (const q of [-1, 1]) add(g, box(w * (.34 - i * .04), h * .05, .06, .01), glyph, [0, h * (.24 + i * .1), q * (w * (.5 - (.24 + i * .1) * .18))]);
    }
  }
  {   // around the court: flagstones, rubble, and what grows over it
    const under = (x, z, pad) => blocks.some(s => { const c = Math.cos(s.yaw), n = Math.sin(s.yaw), dx = x - s.x, dz = z - s.z; return Math.abs(dx * c - dz * n) < s.hx + pad && Math.abs(dx * n + dz * c) < s.hz + pad; }), r = random(78);
    const bare = (x, z) => Math.abs(heightAt(x, z) - COURT.y) < .25 && nearChannel(x, z)[0] > 1.2 && offStation(BASE, x, z) && STONES.every(s => Math.hypot(x - s.x, z - s.z) > 1) && Math.hypot(x - dome.x, z - dome.z) > 3.2;
    court.court(COURT.x, COURT.z, .6, COURT.r + 1.6, heightAt, (x, z) => bare(x, z) && !under(x, z, -.25));
    const [terrace, , ...rest] = blocks, tall = rest.filter(s => s.y1 - s.y0 > 2.8);
    for (const [s, q, at, len] of [[terrace, 0, -1.9, 1.7], [terrace, 0, -1.5, 1], [terrace, 1, 1.5, 1.5], [terrace, 2, -2.1, 1.4], ...tall.flatMap(s => [0, 1, 2, 3].filter(() => r() < .5).map(q => [s, q, (r() - .5) * (s.hx * 2 - .5), .7 + r() * 1.5]))]) court.vine(s, q, at, len);
    for (let i = 0; i < 260; i++) { const a = r() * 6.283, d = 1 + r() * (COURT.r + .6), x = COURT.x + Math.cos(a) * d, z = COURT.z + Math.sin(a) * d; if (!under(x, z, .03) && bare(x, z)) { court.tuft(x, heightAt(x, z), z, under(x, z, .5) ? 1.5 : .8); if (i % 9 === 0 && under(x, z, .9) && !under(x, z, .25)) court.rubble(x, heightAt(x, z), z, .18 + r() * .2); } }
    court.plants(scene);
  }
  {   // broken ring near the northern hills
    const g = group(ruins, [-27, heightAt(-27, -27) - 1, -27], 'ring'); g.rotation.set(.1, .7, .12);
    for (let i = 0; i < 10; i++) { if (i === 7) continue; const k = i / 10 * Math.PI * 1.3 - .1, s = group(g, [Math.cos(k) * 6.5, Math.sin(k) * 6.5, 0]); s.rotation.z = k; add(s, box(1.2, 2.4, 1.3, .12), stone); add(s, box(.06, 1.4, .34, .01), glyph, [-.6, 0, 0]); }
  }
  bake(ruins);

  // --- Plants and rocks, drawn as instances. Plants dry out or recover with the water near them, and low ones bend away from ERIS.
  const E = new T.Euler(), Q = new T.Quaternion(), V = new T.Vector3(), S = new T.Vector3();
  function plant(parts, spots, { shadow = true, alive = null } = {}) {       // spots: [x, y, z, size, turn, tilt]
    const ms = spots.map(([x, y, z, k, turn, tilt = 0]) => new T.Matrix4().compose(V.set(x, y, z), Q.setFromEuler(E.set(tilt, turn, tilt * .7)), S.setScalar(k)));
    const made = parts.map(([geo, color, o]) => scatter(scene, geo, alive ? living(color, o, alive) : mat(color, o), ms, shadow));
    return { made, ms };
  }
  const open = (x, z) => nearChannel(x, z)[0] > 1 && PONDS.every(p => Math.hypot(x - p.x, z - p.z) > p.r + .4) && Math.hypot(x - COURT.x, z - COURT.z) > COURT.r - .5 && Math.hypot(x - TURBINE.x, z - TURBINE.z) > 4 && Math.hypot(x - BASE.x, z - BASE.z) > 2.2
    && Math.hypot(x - dome.x, z - dome.z) > 2.9 && offStation(BASE, x, z) && solids.every(s => s.type === 'box' || Math.hypot(x - s.x, z - s.z) > s.r + .1);
  function spots(n, max, k0, k1, tilt, from = 1.2) { const out = []; let guard = 0; while (out.length < n && guard++ < n * 9) { const a = rnd() * 6.283, r = from + (max - from) * rnd() ** .75, x = Math.cos(a) * r, z = Math.sin(a) * r; if (open(x, z)) out.push([x, heightAt(x, z) - .03, z, k0 + rnd() * (k1 - k0), rnd() * 6.3, (rnd() - .5) * tilt]); } return out.filter(q => offBay(BASE, q[0], q[2]) && offHollow(q[0], q[2]) && uncut('meadow', q[0], q[2])); }

  const found = [];        // everything here that can be scanned: { id, x, y, z }
  const trees = solids.filter(s => s.kind === 'tree').map(s => [s.x, s.ground - .1, s.z, s.size, s.turn]);
  plant(PLANTS.belltree, trees, { alive: { shrink: 0 } }); for (const t of trees) found.push({ id: 'belltree', x: t[0], y: t[1] + 1.5, z: t[2] });
  const face = new T.DodecahedronGeometry(1, 0); face.applyQuaternion(Q.setFromUnitVectors(V.set(0, 1.618034, 1).normalize().clone(), new T.Vector3(0, 1, 0)));   // a flat side up, to stand on
  if (Math.abs(top(face) - .7947) > .01) { face.copy(new T.DodecahedronGeometry(1, 0)); face.applyQuaternion(Q.setFromUnitVectors(V.set(0, 1, 1.618034).normalize().clone(), new T.Vector3(0, 1, 0))); }
  plant([[face, C.rock, { rough: .95, rim: .2 }]], solids.filter(s => s.kind === 'rock').map(s => [s.x, s.y1 - top(face) * s.size, s.z, s.size, s.turn]));
  plant([[new T.DodecahedronGeometry(.16, 0), C.rock, { rough: .95 }]], spots(90, 40, .4, 1.3, 2));

  const some = (id, list, y, o) => {
    const { made, ms } = plant(PLANTS[id], list, o);
    list.forEach((q, i) => found.push({ id, x: q[0], y: q[1] + y, z: q[2], size: q[3], pick: full => {       // picked threadgrass loses its seeds, a squeezed thirstbulb sags
      for (const m of id === 'threadgrass' ? made.slice(1) : made) { m.setMatrixAt(i, full ? ms[i] : ms[i].clone().scale(id === 'threadgrass' ? S.setScalar(.01) : S.set(.92, .55, .92))); }
    } }));
  };
  some('bellfern', spots(190, 44, .55, 1.3, .15, 2.4), .4, { alive: { shrink: .5, bend: true } });
  some('thirstbulb', [...spots(46, 44, .7, 1.3, .1, 6), ...BULBS.map(([x, z], i) => [x, heightAt(x, z) - .03, z, 1 + i * .08, i * 1.7, 0])], .25, {});
  some('threadgrass', spots(38, 40, .8, 1.25, .1, 5), .5, { alive: { shrink: .3, bend: true } });
  const tuft = new T.BufferGeometry(); tuft.setAttribute('position', new T.Float32BufferAttribute([0, 1, 2, 3].flatMap(i => { const a = i * 1.7, c = Math.cos(a), s = Math.sin(a), w = .022, h = .2 + (i % 3) * .07, o = i ? .05 : 0, x = c * o, z = s * o; return [x - s * w, 0, z + c * w, x + s * w, 0, z - c * w, x + c * h * .4, h, z + s * h * .4]; }), 3)); tuft.computeVertexNormals();
  plant([[tuft, '#a2cc70', { lit: true, sway: .5, double: true, rim: 0, rough: .9 }]], spots(1700, 43, .7, 1.4, .2, .3), { shadow: false, alive: { shrink: .35, bend: true } });
  // Close by, the grass is thick and full of small flowers
  const free = (x, z) => open(x, z) && offHollow(x, z) && uncut('meadow', x, z), shore = (x, z) => PONDS.reduce((k, p) => Math.min(k, smooth(-.2, 2.2, Math.hypot(x - p.x, z - p.z) - p.r)), 1);
  const carpet = buildCarpet(scene, [
    { geo: five, step: .42, material: living('#ffffff', { sway: .5, double: true, rim: 0, rough: .9, carpet: true }, { shrink: .45, bend: true }), grow: meadowGrass({ heightAt, tint, ok: free, lush: shore, tip: '#e2f084', much: .28 }) },
    { geo: bloom, step: .8, material: living('#fffffe', { sway: .4, double: true, rim: .1, rough: .8, carpet: true, glow: .12 }, { shrink: 1, bend: true }), grow: drifts({ heightAt, ok: free, colours: ['#ffffff', '#ffe27a', '#f7a8c4', '#b9a8f5'], share: .56 }) },
  ]);
  // Reeds and flowers that only stand where there is water
  const bank = PONDS.flatMap(p => [...Array(46)].map(() => { const a = rnd() * 6.283, r = p.r + (rnd() - .35) * 1.3, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; return nearChannel(x, z)[0] > 1 && Math.hypot(x - p.pump[0], z - p.pump[1]) > 1.4 ? [x, heightAt(x, z) - .05, z, .7 + rnd() * .6, rnd() * 6.3, (rnd() - .5) * .15] : null; }).filter(Boolean));
  plant(PLANTS.reed, bank, { alive: { shrink: 1, bend: true } });
  for (const [x, y, z, k] of bank) found.push({ id: 'reed', x, y: y + .7 * k, z, get on() { return wetness(x, z) > .6; } });       // only once they are tall enough to see

  // --- Motes by day. After dark they are fireflies, and most of them keep to land that has recovered.
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute([...Array(80)].flatMap(() => [rnd() * 20, rnd() * 5, rnd() * 20]), 3));
  const motes = new T.Points(pg, shader(`uniform float uTime,uDark;uniform vec3 uFeet;varying float k;${WET}void main(){vec3 p=position;p.y+=sin(uTime*.5+p.x*3.)*.3;p.x+=sin(uTime*.3+p.z)*.4;
      p.xz=mod(p.xz-uFeet.xz,20.)-10.+uFeet.xz;p.y+=uFeet.y;k=.5+.5*sin(uTime*1.3+position.z*9.);
      k=mix(.25+k*.5,smoothstep(.45,1.,k)*step(fract(position.x*7.3),mix(.12,1.,wetAt(p.xz))),uDark);vec4 m=viewMatrix*vec4(p,1.);gl_PointSize=min(mix(12.,40.,uDark),mix(46.,170.,uDark)/-m.z);gl_Position=projectionMatrix*m;}`,
    `uniform float uDark;varying float k;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;
      gl_FragColor=vec4(mix(vec3(1.),mix(vec3(.75,1.,.3),vec3(1.,1.,.8),smoothstep(.35,.1,r)),uDark),k*mix(1.,smoothstep(.34,.22,r)+pow(1.-r,2.)*.4,uDark));}`, { uFeet: feet, uReach: reach, uDark: dark })); motes.frustumCulled = false; scene.add(motes);
  return {
    daylight, sun: daylight.sun, found,
    // at: { time, body, camera, health, yaw, pixels }, passed on to the daylight
    update(at) { feet.value.set(at.body.x, at.body.y, at.body.z); daylight.update(at); carpet.update(at.body, at.camera); thicken(scene.fog, 24, 92); },
  };
}
function top(g) { g.computeBoundingBox(); return g.boundingBox.max.y; }

// Puffs of dust from running and landing
export function buildDust(scene) {
  const N = 48, m = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), mat('#e9ecd0', { rough: 1, rim: .1 }), N), P = [...Array(N)].map(() => ({ life: 0 })), M = new T.Matrix4(); let next = 0;
  m.frustumCulled = false; m.count = N; scene.add(m);
  return {
    puff(x, y, z, n, power) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = power * (.5 + Math.random() * .6); Object.assign(P[next++ % N], { x, y: y + .04, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: power * .5 * Math.random(), life: 1, size: .035 + Math.random() * .04 * (1 + power * .4) }); } },
    update(dt) {
      P.forEach((p, i) => { if (p.life > 0) { p.life -= dt * 2.2; const k = Math.exp(-dt * 5); p.vx *= k; p.vz *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; } const s = p.life > 0 ? p.size * Math.sin(Math.min(1, p.life * 1.05) * Math.PI) * 1.4 : 0; M.makeScale(s, s, s).setPosition(p.x || 0, p.y || 0, p.z || 0); m.setMatrixAt(i, M); });
      m.instanceMatrix.needsUpdate = true;
    },
  };
}
