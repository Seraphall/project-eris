// The islands' plants, and the shader that lets go of them while an island has no weight: they lift off, turn slowly and lose their colour.
import * as T from 'three';
import ERIS from '../eris.js';
import { blade, feet, merge, onto } from '../living.js';
import { ISLES, LOOSE, hold, looseAt } from './level.js';

const { mat, cyl } = ERIS;
const isles = { value: LOOSE.map(id => new T.Vector4(ISLES[id].x, ISLES[id].z, ISLES[id].r, 0)) };       // x, z, radius, how firmly it is held
export const loose = { uIsles: isles };
export const setHold = values => LOOSE.forEach((id, i) => { hold[id] = isles.value[i].w = values[id]; });
export { looseAt };
// The same sum as looseAt() in level.js
export const LOOSE_GLSL = 'uniform vec4 uIsles[3];float looseAt(vec2 p){float k=0.;for(int i=0;i<3;i++)k=max(k,(1.-uIsles[i].w)*(1.-smoothstep(uIsles[i].z+8.,uIsles[i].z+11.,distance(p,uIsles[i].xy))));return k;}';

// lift: metres a plant floats up. tall: how much it stretches upward. bend: leans away from ERIS. pale: loses its colour
export function adrift(color, o = {}, { lift = 0, tall = 0, bend = false, pale = true } = {}) {
  const m = mat(color, { ...o, adrift: [lift, tall, bend, pale] }); if (m.userData.adrift) return m; m.userData.adrift = true; const inner = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = s => {
    inner(s); Object.assign(s.uniforms, { uFeet: feet, ...loose });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform vec3 uFeet;${LOOSE_GLSL}`).replace('#include <project_vertex>', `
      #ifdef USE_INSTANCING
      { vec3 root = instanceMatrix[3].xyz; float free = looseAt(root.xz), size = length(instanceMatrix[1].xyz), n = fract(sin(dot(root.xz, vec2(12.9, 78.2))) * 43758.5);
        ${tall ? `transformed.y *= 1. + free * ${tall.toFixed(2)}; transformed.xz *= 1. - free * ${(tall * .3).toFixed(2)};` : ''}
        ${lift ? `float up = free * ${lift.toFixed(2)} * (.35 + n * .9 + .16 * sin(uTime * .7 + n * 40.)), a = free * (n - .5) * .9 + free * sin(uTime * .4 + n * 20.) * .12; transformed.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * transformed.xy; transformed.y += up / size;` : ''}
        ${bend ? `vec3 away = root - uFeet; float near = smoothstep(.75, .1, length(away.xz)) * smoothstep(.8, .2, abs(away.y));
        vec3 dir = normalize(vec3(away.x + .001, 0., away.z)); transformed += (inverse(mat3(instanceMatrix)) * dir) * max(transformed.y, 0.) * near * .8 * size;` : ''} }
      #endif
      #include <project_vertex>`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${LOOSE_GLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${pale ? '{ float free = looseAt(vW.xz), lum = dot(diffuseColor.rgb, vec3(.3, .6, .1)); diffuseColor.rgb = mix(diffuseColor.rgb, lum * vec3(.94, .78, 1.3) + vec3(.02, .0, .05) + diffuseColor.rgb * .22, free * .82); }' : ''}`);
  };
  m.customProgramCacheKey = () => `${key}adrift${lift}${tall}${bend}${pale}`; return m;
}

const fan = (n, f) => [...Array(n)].map((_, i) => f(i, i * 2.4)), ball = (r, d = 1) => new T.IcosahedronGeometry(r, d);
const CUSHION = merge([[ball(.24), [0, .04, 0], [0, 0, 0], [1.2, .5, 1]], [ball(.17), [.26, .03, .12], [0, 1, 0], [1.1, .5, 1]], [ball(.14), [-.2, .03, .18], [0, 2, 0], [1.1, .55, 1]]]);       // cloudmoss, without its drops
// Each plant is a list of [geometry, colour, options, options while it has no weight]
export const PLANTS = {
  driftpine: [      // flat plates of needles, with roots that hold a stone each
    [merge([[cyl(.12, .24, 4, 6), [0, 2, 0]], ...fan(5, (i, a) => [cyl(.05, .1, .95, 5), [Math.cos(a) * .32, .16, Math.sin(a) * .32], [Math.sin(a) * 1.05, 0, -Math.cos(a) * -1.05]])]), '#8a6652', { rough: .9, rim: .15 }, { pale: false }],
    [merge([[new T.ConeGeometry(1.5, .5, 8), [0, 3, 0]], [new T.ConeGeometry(1.25, .5, 8), [.1, 3.65, 0], [0, .4, .05]], [new T.ConeGeometry(.92, .48, 7), [-.05, 4.25, .05], [0, .9, -.05]], [new T.ConeGeometry(.55, .7, 6), [0, 4.8, 0]]]), '#3f8f86', { sway: .002, rim: .2 }, { tall: .16 }],
    [merge(fan(9, (i, a) => [ball(.11, 0), [Math.cos(a) * (.6 + (i % 3) * .28), 2.78 + (i % 3) * .1, Math.sin(a) * (.6 + (i % 3) * .28)], [0, a, 0], [1, 1.4, 1]])), '#f2b56a', { glow: .15, rim: .2 }, { lift: .9 }]],
  tetherbloom: [
    [merge([[cyl(.012, .016, .9, 4), [0, .45, 0]], ...fan(5, (i, a) => [blade(.32, .05), [Math.sin(a) * .03, 0, Math.cos(a) * .03], [1.05 * Math.cos(a), 0, -1.05 * Math.sin(a)]])]), '#6fae7c', { sway: .1, rim: .2 }, { tall: .5, bend: true }],
    [merge([[ball(.2, 1), [0, 1.06, 0], [0, 0, 0], [1, .95, 1]], ...fan(14, (i, a) => { const y = 1 - (i + .5) / 7, r = Math.sqrt(1 - y * y); return [ball(.075, 0), [Math.cos(a) * r * .22, 1.06 + y * .21, Math.sin(a) * r * .22]]; })]), '#fff3da', { sway: .1, glow: .22, rim: .5 }, { lift: .5 }]],
  skyplum: [       // a bush whose fruit hangs upward, on threads
    [merge([[ball(.38), [0, .3, 0], [0, 0, 0], [1.1, .8, 1]], [ball(.27), [.36, .22, .12], [0, 1, 0], [1, .8, 1]], [ball(.24), [-.3, .2, .2], [0, 2, 0], [1, .8, 1]]]), '#5c8f6a', { rough: .85, rim: .25 }, { tall: .15 }],
    [merge(fan(6, (i, a) => [cyl(.006, .006, .65, 3), [Math.cos(a) * (.12 + (i % 3) * .1), .605, Math.sin(a) * (.12 + (i % 3) * .1)]])), '#c7d8a0', { rim: .1 }, { tall: .2 }],
    [merge(fan(6, (i, a) => [ball(.085, 1), [Math.cos(a) * (.12 + (i % 3) * .1), .97, Math.sin(a) * (.12 + (i % 3) * .1)], [0, 0, 0], [1, 1.15, 1]])), '#a566d6', { rough: .3, glow: .25, rim: .4 }, { lift: .25, pale: false }]],
  cloudmoss: [
    [CUSHION, '#9fd0b4', { rough: 1, rim: .5 }, { lift: .55 }],
    [merge(fan(9, (i, a) => [ball(.022, 0), onto(CUSHION, Math.cos(a) * (.08 + (i % 4) * .06), Math.sin(a) * (.08 + (i % 4) * .06))])), '#e6fbff', { rough: .1, glow: .4 }, { lift: .55 }]],
  raincup: [
    [merge([[cyl(.014, .022, .6, 5), [0, .3, 0]], [cyl(.01, .016, .42, 5), [.12, .2, .05], [0, 0, -.35]], ...fan(5, (i, a) => [blade(.3, .07), [Math.sin(a) * .03, 0, Math.cos(a) * .03], [1.1 * Math.cos(a), 0, -1.1 * Math.sin(a)]])]), '#4d9a78', { sway: .07, rim: .2 }],
    [merge([[cyl(.19, .012, .17, 7, true), [0, .67, 0]], [cyl(.13, .01, .12, 7, true), [.2, .43, .05], [0, 0, -.2]]]), '#5aa7f0', { sway: .07, glow: .2, rim: .4, double: true }],
    [merge([[cyl(.147, .147, .01, 7), [0, .72, 0]], [cyl(.09, .09, .01, 7), [.206, .4594, .05], [0, 0, -.2]]]), '#d8f6ff', { sway: .07, glow: .5, rough: .1 }]],
};
