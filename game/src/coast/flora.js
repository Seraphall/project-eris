// The coast's plants, the shader that keeps them shut and shaking while a horn is loud, and the rings that sound draws in sand and water.
import * as T from 'three';
import ERIS from '../eris.js';
import { smooth } from '../level.js';
import { blade, feet, merge, onto } from '../living.js';
import { BEACON, COVES } from './level.js';

const { mat, cyl } = ERIS, IDS = Object.keys(COVES);
const coves = { value: IDS.map(id => new T.Vector4(COVES[id].x, COVES[id].z, COVES[id].r, 0)) };       // x, z, radius, how quiet it is
const calm = { value: new T.Vector3(BEACON.x, BEACON.z, 0) };                       // once the beacon stops, quiet spreads from it: x, z, radius
export const setQuiet = (loud, spread) => { IDS.forEach((id, i) => { coves.value[i].w = 1 - loud[id]; }); calm.value.z = spread; };
// How quiet a spot is, 0 to 1. The same sum runs in the shader below.
export const quietAt = (x, z) => coves.value.reduce((k, v) => Math.max(k, v.w * smooth(v.z + 3, v.z - 4, Math.hypot(x - v.x, z - v.y))), smooth(calm.value.z, calm.value.z - 9, Math.hypot(x - calm.value.x, z - calm.value.y)));
const QUIET = `uniform vec4 uCoves[3];uniform vec3 uCalm;float quietAt(vec2 p){float k=1.-smoothstep(uCalm.z-9.,uCalm.z+.001,distance(p,uCalm.xy));for(int i=0;i<3;i++)k=max(k,uCoves[i].w*(1.-smoothstep(uCoves[i].z-4.,uCoves[i].z+3.,distance(p,uCoves[i].xy))));return k;}`;

// --- Notes as they look everywhere on the coast: low is wide and orange, high is thin and blue
export const NOTE = [{ colour: '#ff9a4d', wide: .75 }, { colour: '#ffe27a', wide: .4 }, { colour: '#8fe6ff', wide: .16 }, { colour: '#b28cff', wide: 1.15 }];
const RINGS = 10, FREE = 3, rings = { value: [...Array(RINGS)].map(() => new T.Vector4()) }, paints = { value: [...Array(RINGS)].map(() => new T.Vector4()) }, tone = new T.Color(), live = [...Array(RINGS)].map(() => null); let next = FREE;
// GLSL that adds up the rings at a spot. The first three belong to the horns, for the call that travels to the stones.
export const RING = `uniform vec4 uRings[${RINGS}],uPaints[${RINGS}];vec3 ringsAt(vec2 p){vec3 c=vec3(0.);for(int i=0;i<${RINGS};i++)if(uRings[i].w>0.)c+=uPaints[i].rgb*uRings[i].w*smoothstep(uPaints[i].w,uPaints[i].w*.35,abs(distance(p,uRings[i].xy)-uRings[i].z));return c;}`;
export const ringUniforms = { uRings: rings, uPaints: paints };
export function sendRing(x, z, { note = null, far = 6, speed = 4.5, power = 1, wide, colour = '#ffffff' }) { live[next] = { x, z, r: .4, far, speed, power }; const n = NOTE[note]; tone.set(n ? n.colour : colour); paints.value[next].set(tone.r, tone.g, tone.b, wide ?? (n ? n.wide : .3)); next = next + 1 < RINGS ? next + 1 : FREE; }
export function holdRing(i, x, z, r, power) { rings.value[i].set(x, z, r, power); paints.value[i].set(.85, .95, 1, .22); }
export function stepRings(dt) { live.forEach((q, i) => { if (i < FREE) return; if (q && (q.r += q.speed * dt) < q.far) rings.value[i].set(q.x, q.z, q.r, q.power * (1 - q.r / q.far)); else { live[i] = null; rings.value[i].w = 0; } }); }

// shut: how much smaller while it is loud. shy: loses its colour then. bend: leans away from ERIS. ground: rings, and sand that is dark where it is wet.
export function hushed(color, o = {}, { shut = 0, shy = true, bend = false, ground = false } = {}) {
  const m = mat(color, { ...o, hushed: [shut, shy, bend, ground] }); if (m.userData.hushed) return m; m.userData.hushed = true; const inner = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = s => {
    inner(s); Object.assign(s.uniforms, { uFeet: feet, uCoves: coves, uCalm: calm, ...ringUniforms });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform vec3 uFeet;${QUIET}`).replace('#include <project_vertex>', `
      #ifdef USE_INSTANCING
      { vec3 root = instanceMatrix[3].xyz; float quiet = quietAt(root.xz), up = max(transformed.y, 0.);
        ${shut ? `transformed *= mix(${(1 - shut).toFixed(2)}, 1., quiet);` : ''}
        transformed.x += sin(uTime * 47. + root.x * 9.) * min(up, 1.2) * .011 * (1. - quiet);
        ${bend ? `vec3 away = root - uFeet; float near = smoothstep(.75, .1, length(away.xz)) * smoothstep(.8, .2, abs(away.y));
        vec3 dir = normalize(vec3(away.x + .001, 0., away.z)); float size = length(instanceMatrix[1].xyz);
        transformed += (inverse(mat3(instanceMatrix)) * dir) * up * near * .8 * size; transformed.y *= 1. - near * .45;` : ''} }
      #endif
      #include <project_vertex>`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${QUIET}${ground ? RING : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float quiet = quietAt(vW.xz), lum = dot(diffuseColor.rgb, vec3(.3, .6, .1)); ${shy ? `diffuseColor.rgb = mix(lum * vec3(.98, .98, .94) * .9 + diffuseColor.rgb * .12, diffuseColor.rgb, quiet);` : ''}
        ${ground ? 'diffuseColor.rgb *= mix(.66, 1., smoothstep(-.02, .24, vW.y));' : ''} }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${ground ? 'totalEmissiveRadiance += ringsAt(vW.xz) * .5;' : ''}`);
  };
  m.customProgramCacheKey = () => `${key}hushed${shut}${shy}${bend}${ground}`; return m;
}

const fan = (n, f) => [...Array(n)].map((_, i) => f(i, i * 2.4)), ball = (r, d = 1) => new T.IcosahedronGeometry(r, d);
const petals = (n, long, wide, y, open, x = 0, z = 0) => [...Array(n)].map((_, i) => { const a = i / n * Math.PI * 2; return [blade(long, wide), [x + Math.cos(a) * .035, y, z + Math.sin(a) * .035], [Math.sin(a) * open, 0, -Math.cos(a) * open]]; });
// The windbow's crown, and its blossoms on top of it
const CROWN = merge([[ball(.95), [.1, 2.95, 1.35], [0, .4, 0], [1.05, .42, 1.35]], [ball(.7), [-.72, 2.72, 1.05], [0, 1, 0], [1, .45, 1.2]], [ball(.62), [.78, 2.6, .75], [0, 2, 0], [1, .45, 1.1]], [ball(.5), [.05, 3.28, 1.85], [0, .2, 0], [1.1, .45, 1.3]]]);
// Each plant is a list of [geometry, colour, options, options while it is loud]
export const PLANTS = {
  windbow: [      // bent inland, toward +z, by a lifetime of wind
    [merge([[cyl(.13, .24, 1.5, 6), [0, .7, .1], [.16, 0, 0]], [cyl(.1, .14, 1.35, 6), [0, 1.95, .58], [.62, 0, 0]], [cyl(.05, .09, 1.2, 5), [.1, 2.65, 1.3], [1.15, 0, -.1]], [cyl(.04, .07, .9, 5), [-.4, 2.45, .95], [.8, 0, .8]]]), '#7c6a66', { rough: .9, rim: .15 }, { shy: false }],
    [CROWN, '#4f9c86', { sway: .003, rim: .2 }],
    [merge(fan(26, (i, a) => { const r = .35 + (i % 5) * .2; return [ball(.12, 0), onto(CROWN, Math.cos(a) * r * 1.05 + .05, 1.4 + Math.sin(a) * r * 1.2, [.1, 1.35])]; })), '#ffc4d6', { sway: .003, glow: .18, rim: .2 }, { shut: .75 }]],
  tidebloom: [
    [merge([[cyl(.014, .024, .7, 5), [0, .35, 0]], [cyl(.011, .018, .5, 5), [.13, .24, .07], [.12, 0, -.3]], ...fan(6, (i, a) => [blade(.4, .055), [Math.sin(a) * .04, 0, Math.cos(a) * .04], [.95 * Math.cos(a), 0, -.95 * Math.sin(a)]])]), '#5f9c74', { sway: .09, rim: .2 }],
    [merge([...petals(7, .27, .085, .68, 1.05), ...petals(6, .17, .06, .47, 1, .2, .1)]), '#ff86ac', { sway: .09, glow: .16, rim: .25 }, { shut: .62 }],
    [merge([[ball(.06, 0), [0, .74, 0]], [ball(.042, 0), [.2, .51, .1]]]), '#ffe08a', { sway: .09, glow: .45 }]],
  saltpillow: [
    [merge([[ball(.3), [0, .1, 0], [0, 0, 0], [1, .55, 1]], [ball(.2), [.3, .06, .1], [0, 1, 0], [1, .55, 1]], [ball(.17), [-.2, .06, .24], [0, 2, 0], [1, .55, 1]], ...fan(9, (i, a) => [blade(.14, .05), [Math.cos(a) * .15, .2, Math.sin(a) * .15], [Math.sin(a) * .6, 0, -Math.cos(a) * .6]])]), '#7fb7a6', { rough: .7, rim: .3 }],
    [merge(fan(8, (i, a) => [ball(.045, 0), [Math.cos(a) * (.12 + (i % 3) * .08), .27 - (i % 3) * .05, Math.sin(a) * (.12 + (i % 3) * .08)]])), '#e8574f', { rough: .3, glow: .2 }, { shy: false }]],
  whisperreed: [
    [merge(fan(9, (i, a) => [cyl(.02, .028, 1.1 + (i % 4) * .22, 5), [Math.sin(a) * (.05 + (i % 3) * .05), .55 + (i % 4) * .11, Math.cos(a) * (.05 + (i % 3) * .05)], [.1 * Math.cos(a), 0, -.1 * Math.sin(a)]])), '#b9a870', { sway: .05, rim: .2 }],
    [merge(fan(9, (i, a) => { const y = 1.12 + (i % 4) * .22, r = .16 + (i % 3) * .05; return [cyl(.045, .03, .16, 6), [Math.sin(a) * r, y, Math.cos(a) * r], [.1 * Math.cos(a), 0, -.1 * Math.sin(a)]]; })), '#efe0a4', { sway: .05, glow: .12 }]],
  seasilk: [
    [merge([[ball(.17, 0), [0, .04, 0], [0, 0, 0], [1.2, .6, 1]], ...fan(5, (i, a) => [ball(.06, 0), [Math.cos(a) * .16, .06, Math.sin(a) * .16]])]), '#4b5a63', { rough: .8, rim: .3 }, { shy: false }],
    [merge(fan(17, (i, a) => [blade(.5 + (i % 4) * .13, .02), [Math.sin(a) * .06, .08, Math.cos(a) * .06], [(.35 + (i % 3) * .3) * Math.cos(a), 0, -(.35 + (i % 3) * .3) * Math.sin(a)]])), '#e3b64c', { sway: .16, rough: .35, metal: .25, rim: .45, glow: .08 }]],
};
