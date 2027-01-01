// Plants and ground that dry out or recover with the water nearby, plus the plant models.
import * as T from 'three';
import ERIS from './eris.js';
import { PONDS, smooth } from './level.js';

const { mat, cyl } = ERIS;
// Plants that only lose a part of their model when they are picked, and keep the rest as it was: the first part that comes off, counted as in PLANTS
export const SHEDS = { hushcap: 2 };                                                      // the white spots, which are its spores
export const feet = { value: new T.Vector3() };                                          // where ERIS stands
export const reach = { value: PONDS.map(p => new T.Vector3(p.x, p.z, 0)) };                     // how far each pond's water has spread: x, z, radius
const beds = { value: PONDS.map(p => new T.Vector4(p.x, p.z, p.r, 0)) };                 // x, z, radius, how full
export const col = c => ({ value: new T.Color(c) });

// How well watered a spot is, 0 to 1. The same sum runs in the shader below.
export const wetness = (x, z) => reach.value.reduce((k, v) => Math.max(k, smooth(v.z, v.z - 8, Math.hypot(x - v.x, z - v.y))), 0);
export function spread(ponds, healed, dt) {
  PONDS.forEach((p, i) => { const v = reach.value[i], want = healed ? 95 : ponds[p.id] * 27; v.z += Math.sign(want - v.z) * Math.min(Math.abs(want - v.z), dt * (healed ? 9 : 5)); beds.value[i].w = ponds[p.id]; });
}
export const WET = `uniform vec3 uReach[3];float wetAt(vec2 p){float k=0.;for(int i=0;i<3;i++)k=max(k,1.-smoothstep(uReach[i].z-8.,uReach[i].z,distance(p,uReach[i].xy)));return k;}`;

// shrink: how much smaller when dry (1 hides it). bend: leans away from ERIS. ground: adds cracked mud in the pond beds.
export function living(color, o, { shrink = 0, bend = false, ground = false } = {}) {
  const m = mat(color, { ...o, living: [shrink, bend, ground] }); if (m.userData.living) return m; m.userData.living = true;
  const inner = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = s => {
    inner(s); Object.assign(s.uniforms, { uFeet: feet, uReach: reach, uBeds: beds });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform vec3 uFeet;${WET}`).replace('#include <project_vertex>', `
      #ifdef USE_INSTANCING
      { vec3 root = instanceMatrix[3].xyz;
        ${shrink ? `transformed *= mix(${(1 - shrink).toFixed(2)}, 1., wetAt(root.xz));` : ''}
        ${bend ? `vec3 away = root - uFeet; float near = smoothstep(.75, .1, length(away.xz)) * smoothstep(.8, .2, abs(away.y));
        vec3 dir = normalize(vec3(away.x + .001, 0., away.z)); float size = length(instanceMatrix[1].xyz), up = max(transformed.y, 0.);
        transformed += (inverse(mat3(instanceMatrix)) * dir) * up * near * .8 * size; transformed.y *= 1. - near * .45;` : ''} }
      #endif
      #include <project_vertex>`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec4 uBeds[3];${WET}
      vec2 h22(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5);}
      float crack(vec2 p){vec2 i=floor(p),q=fract(p);float a=8.,b=8.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y);float d=length(g+h22(i+g)*.8+.1-q);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float wet = wetAt(vW.xz), lum = dot(diffuseColor.rgb, vec3(.3, .6, .1)); diffuseColor.rgb = mix(lum * vec3(1.32, .88, .36), diffuseColor.rgb, wet);
        ${ground ? `for (int i = 0; i < 3; i++) { float d = distance(vW.xz, uBeds[i].xy), bed = smoothstep(uBeds[i].z - .6, uBeds[i].z - 2.6, d);
          if (bed > 0.) { vec3 mud = mix(vec3(.42, .27, .16), vec3(.2, .15, .1), uBeds[i].w); mud *= 1. - .6 * smoothstep(.09, .03, crack(vW.xz * 1.1)) * (1. - uBeds[i].w); diffuseColor.rgb = mix(diffuseColor.rgb, mud, bed * .9); } }` : ''} }`);
  };
  m.customProgramCacheKey = () => `${key}living${shrink}${bend}${ground}`; return m;
}

export function merge(list) {      // [geometry, position, rotation, scale]
  const out = [], M = new T.Matrix4();
  for (const [g0, p = [0, 0, 0], r = [0, 0, 0], k = 1] of list) {
    const g = g0.index ? g0.toNonIndexed() : g0.clone(), s = Array.isArray(k) ? k : [k, k, k];
    g.applyMatrix4(M.compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), new T.Vector3(...s))); out.push(...g.attributes.position.array);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(out, 3)); g.computeVertexNormals(); return g;
}
// Things spread over a whole planet are drawn in pieces of a few dozen metres, so that what is behind the camera, or too far away for the
// sun's shadows, costs nothing. Small sets stay whole, because every piece is one more thing to draw.
const PIECE = 1500, MOST = 3;                                 // triangles that make a piece worth it, and the most pieces along one side
function pieces(spots, tris) {       // spots: [x, z] of every item. Returns lists of indices.
  const all = spots.map((_, i) => i), n = Math.min(MOST, Math.floor(Math.sqrt(tris / PIECE))); if (n < 2) return [all];
  const lo = [0, 1].map(k => Math.min(...spots.map(p => p[k]))), hi = [0, 1].map(k => Math.max(...spots.map(p => p[k]))), size = Math.max(24, (hi[0] - lo[0]) / n, (hi[1] - lo[1]) / n), cells = new Map();
  for (const i of all) { const c = [0, 1].map(k => Math.floor((spots[i][k] - lo[k]) / size - 1e-6)).join(); cells.has(c) ? cells.get(c).push(i) : cells.set(c, [i]); }
  return [...cells.values()];
}
const SWAY = 3;                                               // how far the shaders may move a plant from where it stands
// Many copies of one shape, with a matrix each. Has the parts of an InstancedMesh that the planets use.
export function scatter(scene, geo, m, ms, shadow = true) {
  const tris = (geo.index || geo.attributes.position).count / 3, where = [];
  const made = !ms.length ? [] : pieces(ms.map(q => [q.elements[12], q.elements[14]]), tris * ms.length).map(list => {
    const q = new T.InstancedMesh(geo, m, list.length); list.forEach((i, k) => { q.setMatrixAt(k, ms[i]); where[i] = [q, k]; }); q.castShadow = shadow; q.receiveShadow = true; q.computeBoundingSphere(); q.boundingSphere.radius += SWAY; scene.add(q); return q;
  });
  return { setMatrixAt(i, v) { const [q, k] = where[i]; q.setMatrixAt(k, v); q.instanceMatrix.needsUpdate = true; }, get visible() { return !!made[0]?.visible; }, set visible(v) { for (const q of made) q.visible = v; } };
}
function join(group, meshes, split = false) {
  const sets = new Map(), mixed = ERIS.mixed(); for (const o of meshes) { const m = o.material.userData.look && !('KEEP' in o.material.defines) ? mixed : o.material; sets.set(m, [...(sets.get(m) || []), o]); }
  const M = new T.Matrix4(), inv = group.matrixWorld.clone().invert(), count = o => (o.geometry.index || o.geometry.attributes.position).count / 3;
  for (const [m, all] of sets) for (const ids of split ? pieces(all.map(o => [o.matrixWorld.elements[12], o.matrixWorld.elements[14]]), all.reduce((n, o) => n + count(o), 0)) : [all.map((_, i) => i)]) {
    const list = ids.map(i => all[i]), out = []; for (const o of list) { const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(M.multiplyMatrices(inv, o.matrixWorld)); out.push(g.attributes.position.array); o.removeFromParent(); }
    const flat = new Float32Array(out.reduce((n, a) => n + a.length, 0)); let i = 0; for (const a of out) { flat.set(a, i); i += a.length; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(flat, 3)); g.computeVertexNormals();
    if (m === mixed) { const color = new Float32Array(flat.length), look = new Float32Array(flat.length / 3 * 4); let v = 0; list.forEach((o, k) => { if (o.material === mixed) { const { color: c, look: l } = o.geometry.attributes; color.set(c.array, v * 3); look.set(l.array, v * 4); v += c.count; return; } const c = o.material.color, l = o.material.userData.look; for (let e = v + out[k].length / 3; v < e; v++) { c.toArray(color, v * 3); look.set(l, v * 4); } }); g.setAttribute('color', new T.BufferAttribute(color, 3)); g.setAttribute('look', new T.BufferAttribute(look, 4)); }
    const q = new T.Mesh(g, m); q.castShadow = q.receiveShadow = true; group.add(q);
  }
}
const plain = o => o.isMesh && !o.isInstancedMesh && !o.material.isShaderMaterial;
// Join meshes that share a material, so detailed models cost a few draw calls instead of hundreds. Plain materials
// count as one, because their looks go into each point (mixed in kit.js). A mesh that was joined before can be joined again. bake flattens a whole
// group that never moves; condense joins only the pieces of each limb, so the limbs can still be posed.
export function bake(group) { group.updateMatrixWorld(true); const list = []; group.traverse(o => { if (plain(o)) list.push(o); }); join(group, list, true); }
export function condense(group) { group.updateMatrixWorld(true); const limbs = []; group.traverse(o => { if (o.isGroup) limbs.push(o); }); for (const l of limbs) join(l, l.children.filter(plain)); }
export const blade = (h, w) => { const g = new T.ConeGeometry(w, h, 4); g.scale(1, 1, .4); g.translate(0, h / 2, 0); return g; };
// The point at height h of a blade or stalk that stands at p and is turned by r, for what grows on its tip
export const tip = (h, p = [0, 0, 0], r = [0, 0, 0]) => new T.Vector3(0, h, 0).applyEuler(new T.Euler(...r)).add(new T.Vector3(...p)).toArray();
// How high a shape is at x, z, seen from above, for what lies on its back. Outside it, the spot is pulled toward its middle. Returns the point.
export function onto(geo, x, z, mid = [0, 0]) {
  const p = geo.attributes.position, ix = geo.index, n = ix ? ix.count : p.count, v = k => { const i = ix ? ix.getX(k) : k; return [p.getX(i), p.getY(i), p.getZ(i)]; };
  for (let s = 1; s > 0; s -= .1) { const X = mid[0] + (x - mid[0]) * s, Z = mid[1] + (z - mid[1]) * s; let top = -Infinity; for (let i = 0; i < n; i += 3) { const [a, b, c] = [v(i), v(i + 1), v(i + 2)], d = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]); if (Math.abs(d) < 1e-9) continue; const q = ((X - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (Z - a[2])) / d, r = ((b[0] - a[0]) * (Z - a[2]) - (X - a[0]) * (b[2] - a[2])) / d; if (q >= 0 && r >= 0 && q + r <= 1) top = Math.max(top, a[1] + q * (b[1] - a[1]) + r * (c[1] - a[1])); } if (top > -Infinity) return [X, top, Z]; }
  return [x, 0, z];
}
// A flat spot on the side of a pillar with n sides and radius r, on the side that faces a, moved out by k. wide: half the width of what goes there, so it stays off the corners. Returns [x, z, turn].
export function facet(n, r, a, k = 0, wide = 0) { const w = 2 * Math.PI / n, turn = (Math.floor(a / w) + .5) * w, side = r * Math.sin(w / 2) - wide, t = Math.max(-side, Math.min(side, r * Math.cos(w / 2) * Math.tan(a - turn))), d = r * Math.cos(w / 2) + k; return [Math.sin(turn) * d + Math.cos(turn) * t, Math.cos(turn) * d - Math.sin(turn) * t, turn]; }
const fan = (n, f) => [...Array(n)].map((_, i) => f(i, i * 2.4));
const LEAF = '#4f9150', PETAL = '#fdf3e3';

// Each plant is a list of [geometry, colour, options]
export const PLANTS = {
  bellfern: [      // from the ERIS viewer
    [merge([...fan(8, (i, a) => { const t = i % 2 ? .95 : .55; return [blade(.62, .075), [Math.sin(a) * .05, 0, Math.cos(a) * .05], [t * Math.cos(a), 0, -t * Math.sin(a)]]; }), [cyl(.012, .02, .8, 5), [0, .4, 0]], [cyl(.01, .014, .55, 5), [.14, .28, .06], [0, 0, -.2]]]), LEAF, { sway: .06, rim: .25 }],
    [merge([[cyl(.05, .13, .15, 6), [0, .8, 0]], [cyl(.035, .1, .12, 6), [.2, .54, .06], [0, 0, -.2]]]), PETAL, { sway: .06, glow: .2 }]],
  belltree: [
    [merge([[cyl(.13, .27, 3.4, 6), [0, 1.7, 0]], [cyl(.07, .12, 1.4, 5), [.12, 4, 0], [0, 0, -.16]], [cyl(.05, .08, 1.5, 5), [-.55, 3, .1], [0, 0, .8]]]), '#6d5a57', { rough: .9 }],
    [merge([[new T.ConeGeometry(1.9, 1.35, 7), [.2, 4.75, 0]], [new T.ConeGeometry(1.25, 1.1, 7), [.25, 5.5, 0], [0, .5, 0]], [new T.ConeGeometry(.95, .75, 6), [-1.1, 3.65, .1], [0, .2, .1]]]), '#2f7d68', { sway: .002, rim: .12 }],
    [merge(fan(6, i => [cyl(.03, .1, .2, 5), [.2 + Math.cos(i * 1.05) * 1.45, 3.98, Math.sin(i * 1.05) * 1.45]])), PETAL, { sway: .002, glow: .35 }]],
  threadgrass: [
    [merge(fan(13, (i, a) => [blade(.75 + (i % 4) * .16, .03), [Math.sin(a) * .1, 0, Math.cos(a) * .1], [.26 * Math.cos(a), 0, -.26 * Math.sin(a)]])), '#7fae4e', { sway: .12, rim: .2 }],
    [merge(fan(7, (i, a) => [new T.OctahedronGeometry(.045, 0), tip(.74 + (i % 4) * .16, [Math.sin(a) * .1, 0, Math.cos(a) * .1], [.26 * Math.cos(a), 0, -.26 * Math.sin(a)]), [0, a, 0], [1, 2, 1]])), '#f0a45c', { sway: .12, glow: .25 }]],
  thirstbulb: [
    [merge([[new T.IcosahedronGeometry(.27, 1), [0, .17, 0], [0, 0, 0], [1, .85, 1]], [new T.IcosahedronGeometry(.15, 1), [.32, .1, .1]], [new T.IcosahedronGeometry(.12, 1), [-.2, .08, .27]]]), '#a35d78', { rough: .55, rim: .35 }],
    [merge([...fan(6, i => [blade(.2, .035), [Math.cos(i * 1.05) * .08, .37, Math.sin(i * 1.05) * .08], [Math.sin(i * 1.05) * .5, 0, -Math.cos(i * 1.05) * .5]]), [blade(.12, .025), [.32, .22, .1]], [blade(.1, .022), [-.2, .17, .27]]]), '#ffd98a', { glow: .25 }]],
  reed: [
    [merge(fan(6, (i, a) => [blade(.9 + (i % 3) * .25, .03), [Math.sin(a) * .1, 0, Math.cos(a) * .1], [.13 * Math.cos(a), 0, -.13 * Math.sin(a)]])), '#3f8f63', { sway: .08, rim: .2 }],
    [merge(fan(3, (i, a) => [new T.CylinderGeometry(.035, .035, .2, 5), tip(.82 + i * .24, [Math.sin(a) * .1, 0, Math.cos(a) * .1], [.13 * Math.cos(a), 0, -.13 * Math.sin(a)]), [.13 * Math.cos(a), 0, -.13 * Math.sin(a)]])), '#8a5a3c', { sway: .08 }]],
  sedge: [
    [merge(fan(9, (i, a) => [blade(.7 + (i % 3) * .14, .028), [Math.sin(a) * .08, 0, Math.cos(a) * .08], [.3 * Math.cos(a), 0, -.3 * Math.sin(a)]])), '#4c9f86', { sway: .1, rim: .25 }],
    [merge(fan(5, (i, a) => [new T.IcosahedronGeometry(.062, 0), tip(.68 + (i % 3) * .14, [Math.sin(a) * .08, 0, Math.cos(a) * .08], [.3 * Math.cos(a), 0, -.3 * Math.sin(a)]), [0, a, 0], [1, 1.5, 1]])), '#6f8dff', { sway: .1, glow: .35 }]],
  lily: [
    [merge([0, 1, 2].map(i => { const g = new T.CylinderGeometry(.34 - i * .06, .3 - i * .06, .03, 8, 1, false, .3, 5.6); return [g, [[0, 0, 0], [.55, 0, .2], [.12, 0, -.5]][i], [0, i * 2, 0]]; })), '#3f9d6a', { rim: .2, double: true }],
    [merge([...fan(7, i => [blade(.24, .06), [Math.cos(i * .9) * .04, .03, Math.sin(i * .9) * .04], [Math.sin(i * .9) * .75, 0, -Math.cos(i * .9) * .75]]), ...fan(5, i => [blade(.2, .05), [0, .05, 0], [Math.sin(i * 1.26) * .35, 0, -Math.cos(i * 1.26) * .35]])]), '#f5b3cf', { glow: .25 }],
    [new T.IcosahedronGeometry(.05, 0).translate(0, .13, 0), '#ffe08a', { glow: .6 }]],
};
