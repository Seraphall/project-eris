// What the sky islands look like, apart from their machines and animals: the land, the clouds below, water, plants and sky.
import * as T from 'three';
import ERIS from '../eris.js';
import { clamp, hash, noise, random, smooth } from '../level.js';
import { feet, scatter } from '../living.js';
import { buildDaylight, tint } from '../daylight.js';
import { BASE, GUSTS, ISLES, MOORING, POND, SITES, WHEEL, heightAt, meshes, open, rimGap, rings, seg, solids } from './level.js';
import { offBay } from '../station/places.js';
import { WATER, waterUniforms } from '../waterlook.js';
import { drawGust } from '../gustview.js';
import { bloom, buildCarpet, drifts, five, meadowGrass } from '../carpet.js';
import { thicken } from '../nature/air.js';
import { uncut } from '../nature/worlds.js';
import { LOOSE_GLSL, PLANTS, adrift, loose, looseAt } from './flora.js';

const { mat, shader, add } = ERIS;
// [while the islands are loose, once they are held]
export const SKY_SKY = {
  day: { top: ['#7d80b4', '#2f8be4'], haze: ['#d9cfe6', '#dff3ff'], fog: ['#c4bcd8', '#cfe9fb'], sky: '#f1f3ff', ground: '#8f88a6', fill: 1.6, rim: '#eaf0ff', tint: '#ffffff' },
  gold: { top: ['#7a7cae', '#5f8ecb'], haze: ['#f0c0b4', '#ffd9a6'], fog: ['#d3a9b4', '#f3cba8'], sky: '#f6dcd8', ground: '#94758a', fill: 1.4, rim: '#ffd8bc', tint: '#f5d0ba' },
  dusk: { top: ['#3d4080', '#36489a'], haze: ['#c886ae', '#f59aa8'], fog: ['#8a6f9f', '#a988b8'], sky: '#b8a4ea', ground: '#5b4d70', fill: 1.2, rim: '#e4a2cc', tint: '#9a83b4' },
  night: { top: ['#12163c', '#0a1a44'], haze: ['#3a3a6c', '#2c5288'], fog: ['#2e3058', '#22406a'], sky: '#8ca2e4', ground: '#34365c', fill: 1, rim: '#7c96d8', tint: '#48609a' },
  seed: 12, birds: { colour: '#5b4a78', seed: 6 },
  sun: '#fffaf0', low: '#ff9c74', moon: '#b8ccff', sunPower: 2.5, moonPower: 1.35,
};
const CLOUDS = -17;       // how high the clouds below lie

export function buildWorld(scene) {
  const daylight = buildDaylight(scene, SKY_SKY), rnd = random(29), found = [];
  // --- Islands: a top of flat triangles, and rock that narrows to a point below
  {
    const C = x => new T.Color(x), grass = ['#8fcf86', '#9ed78f', '#80c07c'].map(C), pale = C('#d8c79c'), stone = C('#a9a4b4'), rock = ['#8d7f92', '#9c8d9c', '#7d7086'].map(C), dirt = C('#9a7564'), bed = C('#6f7f8c'), v = [], c = [];
    const tri = (p, col) => { for (const q of p) { v.push(...q); c.push(col.r, col.g, col.b); } };
    for (const id in ISLES) {
      const i = ISLES[id], { rim, grid } = meshes[id], at = (k, j) => [i.x + rim[j % seg][0] * k / rings, grid[k][j % seg], i.z + rim[j % seg][1] * k / rings];
      const top = (a, b, d) => {
        const x = (a[0] + b[0] + d[0]) / 3, y = (a[1] + b[1] + d[1]) / 3, z = (a[2] + b[2] + d[2]) / 3, n = hash(x * 3.1, z * 2.3), k = grass[n < .5 ? 0 : n < .8 ? 1 : 2].clone(); k.lerp(pale, smooth(.6, .74, noise(x * .16 + 30, z * .16)) * .55); k.lerp(dirt, smooth(1.1, .1, rimGap(x, z) + n * .4) * .55);
        if (SITES[id]) { const b_ = SITES[id], off = Math.max(Math.abs(x - b_.x) - b_.cols * .75, Math.abs(z - b_.z) - b_.rows * .75); k.lerp(stone, smooth(1.9, .3, off + n) * .8); } if (id === 'far') k.lerp(stone, smooth(4.4, 2.6, Math.hypot(x - MOORING.x, z - MOORING.z) + n) * .8); if (id === 'harbour') k.lerp(stone, smooth(3.6, 2, Math.hypot(x - WHEEL.x, z - WHEEL.z) + n) * .8);
        if (id === 'basin') k.lerp(bed, smooth(POND.r + .4, POND.r - 1, Math.hypot(x - POND.x, z - POND.z) + n * .4) * .85); if (y < i.y - 2) k.lerp(rock[0], .5); tri([a, b, d], k);
      };
      for (let j = 0; j < seg; j++) for (let k = 0; k < rings; k++) { const a = at(k, j), b = at(k, j + 1), d = at(k + 1, j), e = at(k + 1, j + 1); if (k) top(a, b, e); top(a, e, d); }
      // Underneath: rings that shrink as they go down, with ragged ends
      const L = 7, down = (l, j) => { const f = l / L, [x, z] = rim[j % seg], w = (1 - f) ** .7 * (1 + .08 * Math.sin(j * 2.7 + l * 1.9 + i.seed)) + .02, n = hash(j % seg + i.seed * 7, l), y = l ? i.y - .6 - i.deep * (f ** 1.25) * (.86 + n * .28) : grid[rings][j % seg]; return [i.x + x * (l ? w : 1), l === L ? i.y - i.deep - 1 : y, i.z + z * (l ? w : 1)]; };
      for (let j = 0; j < seg; j++) for (let l = 0; l < L; l++) { const a = down(l, j), b = down(l, j + 1), d = down(l + 1, j), e = down(l + 1, j + 1), k = (n => l === 0 && n < .75 ? dirt : rock[Math.floor(n * 2.99)])(hash(j * 3 + i.seed, l * 5)); tri([a, b, d], k); tri([b, e, d], k.clone().multiplyScalar(.94)); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
    const m = adrift('#ffffff', { rough: .95, rim: .06, pulse: true, id: 'sky-ground' }); m.vertexColors = true; add(scene, g, m).castShadow = false;
  }
  // --- The clouds below, which never let the ground through
  const fog = { f: { value: scene.fog.color }, fogNear: { value: 24 }, fogFar: { value: 120 }, uTint: tint };
  // Corners sit a little off the grid, or its rows show up as straight stripes from above
  const quilt = new T.PlaneGeometry(520, 520, 90, 90).rotateX(-Math.PI / 2), jog = quilt.attributes.position; for (let i = 0; i < jog.count; i++) { const x = jog.getX(i), z = jog.getZ(i); jog.setX(i, x + (hash(x, z) - .5) * 4.2); jog.setZ(i, z + (hash(z + 7, x - 3) - .5) * 4.2); }
  const sea = add(scene, quilt.rotateY(.55), shader('uniform float uTime;varying vec3 w;varying float h,fd;float s(vec2 p,float a,float b,float t){return sin(p.x*a+t)*cos(p.y*b-t*.7);}void main(){vec4 p=modelMatrix*vec4(position,1.);h=s(p.xz,.11,.13,uTime*.12)*.5+s(p.zx+9.,.23,.19,uTime*.17)*.3+s(p.xz-4.,.41,.47,uTime*.21)*.2;p.y+=h*2.6;w=p.xyz;vec4 m=viewMatrix*p;fd=-m.z;gl_Position=projectionMatrix*m;}',
    'varying vec3 w;varying float h,fd;uniform vec3 uTint,f;uniform float fogNear,fogFar;void main(){vec3 n=normalize(cross(dFdx(w),dFdy(w)));if(n.y<0.)n=-n;float l=clamp(dot(n,normalize(vec3(.4,.8,.3))),0.,1.);vec3 c=mix(vec3(.62,.66,.86),vec3(1.,.985,.97),smoothstep(.55,1.,l)*.7+smoothstep(-.7,.8,h)*.4);c*=uTint;gl_FragColor=vec4(mix(c,f,smoothstep(fogNear,fogFar,fd)*.92),1.);\n#include <colorspace_fragment>\n}', fog, { transparent: false, depthWrite: true }), [0, CLOUDS, -6]); sea.castShadow = sea.receiveShadow = false; sea.frustumCulled = false;

  // --- Plants and rocks, drawn as instances
  const E = new T.Euler(), Q = new T.Quaternion(), V = new T.Vector3(), S = new T.Vector3();
  function plant(parts, spots, { shadow = true } = {}) {       // spots: [x, y, z, size, turn, tilt]
    const ms = spots.map(([x, y, z, k, turn, tilt = 0]) => new T.Matrix4().compose(V.set(x, y, z), Q.setFromEuler(E.set(tilt, turn, tilt * .7)), S.setScalar(k)));
    const made = parts.map(([geo, color, o, d]) => scatter(scene, geo, adrift(color, o, d), ms, shadow)); return { made, ms };
  }
  function spots(share, k0, k1, tilt, ok = () => true, rim = .7) { const out = []; for (const id in share) { const i = ISLES[id]; let n = 0, guard = 0; while (n < share[id] && guard++ < share[id] * 40) { const a = rnd() * 6.283, r = i.r * 1.1 * Math.sqrt(rnd()), x = i.x + Math.cos(a) * r, z = i.z + Math.sin(a) * r; if (!open(x, z, .1, rim) || !ok(x, z, id)) continue; n++; out.push([x, heightAt(x, z) - .03, z, k0 + rnd() * (k1 - k0), rnd() * 6.3, (rnd() - .5) * tilt]); } } return out.filter(q => offBay(BASE, q[0], q[2]) && uncut('sky', q[0], q[2])); }
  // Floating plants are aimed at where they float
  const some = (id, list, y, o, gone) => { const { made, ms } = plant(PLANTS[id], list, o); const add_ = list.map((q, i) => ({ id, x: q[0], y: q[1] + y, z: q[2], size: q[3], ...(gone && { pick: full => { for (const m of made.slice(gone)) { m.setMatrixAt(i, full ? ms[i] : ms[i].clone().scale(S.setScalar(.01))); } } }) })); found.push(...add_); return { made, list: add_ }; };
  const trees = solids.filter(s => s.kind === 'tree').map(s => [s.x, s.ground - .1, s.z, s.size, s.turn]); plant(PLANTS.driftpine, trees); for (const t of trees) found.push({ id: 'driftpine', x: t[0], y: t[1] + 1.5, z: t[2] });
  const boulder = new T.DodecahedronGeometry(1, 0); boulder.applyQuaternion(Q.setFromUnitVectors(V.set(0, 1, 1.618034).normalize().clone(), new T.Vector3(0, 1, 0))); boulder.computeBoundingBox(); const flat = boulder.boundingBox.max.y;
  plant([[boulder, '#9a90a6', { rough: .95, rim: .2 }, { pale: false }]], solids.filter(s => s.kind === 'rock').map(s => [s.x, s.y1 - flat * s.size, s.z, s.size, s.turn])); plant([[new T.DodecahedronGeometry(.15, 0), '#a89db2', { rough: .95 }, { lift: 1.7, pale: false }]], spots({ home: 14, orchard: 44, basin: 44, harbour: 50, west: 8, east: 8, far: 8 }, .4, 1.5, 2), { shadow: false });
  some('tetherbloom', spots({ home: 14, orchard: 26, basin: 14, harbour: 16, west: 2, east: 2, far: 5 }, .8, 1.35, .15), .95, {}, 1);
  some('skyplum', spots({ home: 5, orchard: 16, basin: 6, harbour: 7, far: 2 }, .85, 1.3, .1), .6, {}, 1);
  some('cloudmoss', spots({ home: 16, orchard: 14, basin: 20, harbour: 14, west: 3, east: 3, far: 5 }, .8, 1.6, .1), .15, { shadow: false });
  const cups = some('raincup', (() => { const out = []; for (let k = 0; out.length < 26 && k < 400; k++) { const a = rnd() * 6.283, r = POND.r - .6 + rnd() * 2.6, x = POND.x + Math.cos(a) * r, z = POND.z + Math.sin(a) * r; if (rimGap(x, z) > .6 && heightAt(x, z) > POND.y - .45) out.push([x, heightAt(x, z) - .03, z, .8 + rnd() * .6, rnd() * 6.3, 0]); } return out; })(), .55);
  const tuft = new T.BufferGeometry(); tuft.setAttribute('position', new T.Float32BufferAttribute([0, 1, 2, 3, 4].flatMap(i => { const a = i * 1.7, c = Math.cos(a), s = Math.sin(a), w = .02, h = .24 + (i % 3) * .1, o = i ? .05 : 0, x = c * o, z = s * o; return [x - s * w, 0, z + c * w, x + s * w, 0, z - c * w, x + c * h * .45, h, z + s * h * .45]; }), 3)); tuft.computeVertexNormals();
  plant([[tuft, '#92d484', { lit: true, sway: .5, double: true, rim: 0, rough: .9 }, { tall: .8, bend: true }]], spots({ home: 360, orchard: 260, basin: 240, harbour: 240, west: 24, east: 24, far: 40 }, .6, 1.5, .2, () => true, .25), { shadow: false });
  const turf = ['#8fcf86', '#9ed78f', '#80c07c'].map(c => new T.Color(c)), free = (x, z) => open(x, z, .1, .3) && uncut('sky', x, z), carpet = buildCarpet(scene, [
    { geo: five, step: .44, material: adrift('#ffffff', { sway: .5, double: true, rim: 0, rough: .9, carpet: true }, { tall: .8, bend: true }), grow: meadowGrass({ heightAt, tint: (x, z, out) => out.copy(turf[Math.floor(noise(x, z) * 2.99)]), ok: free, tip: '#e4f29a' }) },
    { geo: bloom, step: .8, material: adrift('#fffffe', { sway: .4, double: true, rim: .1, rough: .8, carpet: true, glow: .12 }, { tall: .6, bend: true }), grow: drifts({ heightAt, ok: free, colours: ['#ffffff', '#ffd9f0', '#fff0a0', '#c0b0ff'], share: .56 }) },
  ]);

  // --- Water. Without weight it stands over its bed (see lifts.js) with loose drops around it; with it, it falls and fills the pond. The first three drops are only places for a dripnewt to swim.
  const drops = [...Array(11)].map((_, i) => ({ r: i < 3 ? 1.15 - i * .2 : .22 + rnd() * .4, a: i * 2.4, d: i < 3 ? .5 + i * .5 : 3 + rnd() * 1.2, y: 2 + (i % 4) * .62 + rnd() * .5, s: rnd() * 9 })), wet = shader('uniform float uTime;varying vec3 n,v;void main(){vec4 q=vec4(position,1.);vec3 o=normalize(position);\n#ifdef USE_INSTANCING\nfloat e=instanceMatrix[3].x*3.;q.xyz*=1.+.07*sin(uTime*1.7+e+o.y*4.)+.05*sin(uTime*2.3+e+o.x*5.);q=instanceMatrix*q;\n#endif\nvec4 m=viewMatrix*modelMatrix*q;n=normalize(mat3(viewMatrix)*o);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
    'varying vec3 n,v;uniform vec3 uTint;void main(){float f=pow(1.-max(dot(normalize(n),v),0.),1.8),h=smoothstep(.93,.98,dot(normalize(n),normalize(vec3(-.35,.7,.6))));gl_FragColor=vec4(mix(vec3(.25,.62,.86),vec3(.85,.97,1.),f)*uTint+h*.7,.42+f*.5);\n#include <colorspace_fragment>\n}', { uTint: tint });
  const hung = new T.InstancedMesh(new T.IcosahedronGeometry(1, 3), wet, drops.length); hung.frustumCulled = false; scene.add(hung); const M = new T.Matrix4(), dropAt = (q, t) => [POND.x + Math.cos(q.a + t * .05) * q.d, POND.y + q.y + Math.sin(t * .5 + q.s) * .16, POND.z + Math.sin(q.a + t * .05) * q.d];
  const pool = add(scene, new T.CircleGeometry(POND.r - .15, 36).rotateX(-Math.PI / 2), shader('varying vec3 w;varying float r,fd;void main(){r=length(position.xz);vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;vec4 m=viewMatrix*p;fd=-m.z;gl_Position=projectionMatrix*m;}',
    `varying vec3 w;varying float r,fd;uniform float uTime,wake,rain,fogNear,fogFar;uniform vec3 uTint,uFeet,f;${WATER}float ring(vec2 p,float s){vec2 c=floor(p)+.5;float n=fract(sin(dot(c,vec2(12.9,78.2))+s)*43758.5),t=fract(uTime*.8+n);return smoothstep(.06,0.,abs(length(fract(p)-.5)-t*.45))*(1.-t);}
     void main(){vec3 c=mix(vec3(.2,.52,.72),vec3(.45,.82,.9),smoothstep(1.6,${(POND.r - .2).toFixed(1)},r));c+=smoothstep(${(POND.r - .5).toFixed(1)},${(POND.r - .15).toFixed(1)},r+sin(atan(w.x,w.z)*9.+uTime)*.05)*.25;c+=(ring(w.xz*1.4,1.)+ring(w.xz*1.4+.5,7.))*rain*.4;float s=distance(w.xz,uFeet.xz);c+=smoothstep(.07,0.,abs(fract(s*1.6-uTime*1.3)-.5))*smoothstep(1.7,.2,s)*wake*.45;
     c+=web(w.xz*1.1,uTime)*.14;gl_FragColor=vec4(mix(shine(c*uTint,w,fd,1.),f,smoothstep(fogNear,fogFar,fd)),.82);\n#include <colorspace_fragment>\n}`, { ...fog, uFeet: feet, wake: { value: 0 }, rain: { value: 0 }, ...waterUniforms }), [POND.x, POND.y - 1, POND.z]); pool.castShadow = false;
  const streaks = new T.BufferGeometry(), RAIN = 220, sv = []; for (let i = 0; i < RAIN; i++) { const x = rnd() * 2 - 1, z = rnd() * 2 - 1, s = rnd(); sv.push(x, s, z, x, s + .06, z); } streaks.setAttribute('position', new T.Float32BufferAttribute(sv, 3));
  const rain = new T.LineSegments(streaks, shader('uniform float uTime;void main(){vec3 p=position;float s=fract(p.x*7.3+p.z*3.1),y=fract(p.y-uTime*1.3-s);p=vec3(p.x*11.,y*9.,p.z*11.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', 'uniform float k;uniform vec3 uTint;void main(){gl_FragColor=vec4(vec3(.8,.93,1.)*uTint,.55*k);}', { k: { value: 0 }, uTint: tint })); rain.position.set(ISLES.basin.x, ISLES.basin.y, ISLES.basin.z); rain.frustumCulled = false; rain.visible = false; scene.add(rain);
  let level = 0, falling = 0;

  // --- Dust that falls up around loose islands, and leaves on the wind where things have weight
  const pg = new T.BufferGeometry(), motes = 150; pg.setAttribute('position', new T.Float32BufferAttribute([...Array(motes)].flatMap(() => [rnd() * 26, rnd() * 8, rnd() * 26]), 3));
  const dust = new T.Points(pg, shader(`uniform float uTime;uniform vec3 uFeet;varying float k,free;${LOOSE_GLSL}void main(){vec3 p=position;p.xz=mod(p.xz-uFeet.xz,26.)-13.+uFeet.xz;free=looseAt(p.xz);float up=mod(p.y+uTime*.55,8.);p.y=uFeet.y-2.+up;p.x+=sin(uTime*.6+position.z)*.3;k=smoothstep(0.,1.2,up)*smoothstep(8.,5.,up);vec4 m=viewMatrix*vec4(p,1.);gl_PointSize=min(14.,64./-m.z)*(.4+free*.6);gl_Position=projectionMatrix*m;}`,
    'varying float k,free;uniform vec3 uTint;void main(){vec2 p=abs(gl_PointCoord-.5);if(p.x+p.y>.5)discard;gl_FragColor=vec4(vec3(.86,.72,1.)*(.4+.6*uTint),k*free*.85);\n#include <colorspace_fragment>\n}', { ...loose, uFeet: feet, uTint: tint })); dust.frustumCulled = false; scene.add(dust);
  for (const g of GUSTS) drawGust(scene, g);

  // --- Pieces of land nobody can reach. They drift further out while the harbour pulls, and come closer when it stops.
  const far = [...Array(16)].map((_, i) => { const a = i / 16 * 6.283 + rnd() * .25, d = 92 + rnd() * 55 + (Math.sin(a) < -.86 ? 40 : 0); return { a, d, y: -4 + rnd() * 24, s: 3 + rnd() * 7, turn: rnd() * 6 }; }).filter(q => [1, .78].every(k => Math.hypot(Math.cos(q.a) * q.d * k - ISLES.dial.x, Math.sin(q.a) * q.d * k - 6 - ISLES.dial.z) > 40)), cone = new T.ConeGeometry(1, 1.5, 9, 2), lid = new T.CylinderGeometry(1.03, 1, .16, 9); { const p = cone.attributes.position; for (let i = 0; i < p.count; i++) { const n = 1 + (hash(Math.round(p.getX(i) * 9), Math.round(p.getZ(i) * 9 + p.getY(i) * 5)) - .5) * .35; p.setX(i, p.getX(i) * n); p.setZ(i, p.getZ(i) * n); } cone.rotateX(Math.PI); cone.translate(0, -.75, 0); cone.computeVertexNormals(); }
  const lumps = [[cone, '#8d7f98'], [lid, '#9ccb8e']].map(([g, c]) => { const m = new T.InstancedMesh(g, mat(c, { rough: 1, rim: .15 }), far.length); m.frustumCulled = false; m.castShadow = false; scene.add(m); return m; }); let near = -1;
  function gather(k) { if (Math.abs(k - near) < .001) return; near = k; far.forEach((q, i) => { const d = q.d * (1 - .22 * k), y = q.y * (1 - .72 * k) + 1.5 * k; M.compose(V.set(Math.cos(q.a) * d, y, Math.sin(q.a) * d - 6), Q.setFromEuler(E.set((1 - k) * Math.sin(q.turn) * .3, q.turn, (1 - k) * Math.cos(q.turn) * .3)), S.setScalar(q.s)); for (const m of lumps) m.setMatrixAt(i, M); }); for (const m of lumps) m.instanceMatrix.needsUpdate = true; }

  return {
    sun: daylight.sun, daylight, found, dropAt: (i, t) => { const [x, y, z] = dropAt(drops[i], t); return [x, y - (drops[i].fall || 0), z, drops[i].r]; }, get surface() { return pool.position.y; }, get level() { return level; }, get raining() { return falling; },
    waterAt: (x, z) => level > .5 && Math.hypot(x - POND.x, z - POND.z) < POND.r - .2 ? POND.y - .2 : -99,
    settle(held) { level = held; },
    // held: how firmly the basin sits. gathered: 0 to 1, once the harbour has let go
    update(dt, { time, clock, body, camera, health, yaw, pixels, wake, held, gathered }) {
      feet.value.set(body.x, body.y, body.z); carpet.update(body, camera); daylight.update({ time, body, camera, health, yaw, pixels }); thicken(scene.fog, 26 + 14 * health, 120 + 50 * health); fog.fogNear.value = scene.fog.near; fog.fogFar.value = scene.fog.far;
      // The drops let go one by one, and the pond fills from them
      const was = level; level = clamp(level + (held > .25 ? dt / 5 : 0)); falling += ((level > 0 && level < 1 ? 1 : 0) - falling) * Math.min(1, dt * 2); hung.visible = level < 1;
      if (hung.visible) { drops.forEach((q, i) => { const [x, y, z] = dropAt(q, clock), k = clamp((level * 1.5 - i / drops.length * .5) * 1.6), fall = q.fall = k * k * (q.y + .6); M.compose(V.set(x, y - fall, z), Q.identity(), S.setScalar(k >= 1 || i < 3 ? .0001 : q.r).multiply({ x: 1 - k * .2, y: 1 + k * .5, z: 1 - k * .2 })); hung.setMatrixAt(i, M); }); hung.instanceMatrix.needsUpdate = true; }
      pool.visible = level > .02; pool.position.y = POND.y - POND.deep + .05 + (POND.deep - .25) * smooth(.1, 1, level); pool.scale.setScalar(.55 + .45 * smooth(0, .9, level)); pool.material.uniforms.wake.value = wake; pool.material.uniforms.rain.value = falling; rain.visible = falling > .02; rain.material.uniforms.k.value = falling;
      const cup = smooth(.6, 1, level); if (level !== was || !cups.set) { cups.set = true; for (const m of cups.made) m.visible = cup > 0; for (const t of cups.list) t.on = cup > .9; }
      dust.visible = looseAt(body.x, body.z) > .02; gather(smooth(0, 1, gathered));
    },
  };
}
