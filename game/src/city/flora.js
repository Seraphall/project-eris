// The city's plants, and the shader for everything the sea has stood over: wet and stained up to the old waterline, with light from the waves on what is below.
import * as T from 'three';
import ERIS from '../eris.js';
import { WEB } from '../dive.js';
import { tint } from '../daylight.js';
import { blade, feet, merge, onto, tip } from '../living.js';
import { WELL } from './level.js';
import { LEVELS } from './tide.js';

const { mat, cyl } = ERIS;
export const water = { uSea: { value: LEVELS[3] }, uTint: tint };
const f = v => v.toFixed(2), DRY = `step(${f(WELL.r + .55)},distance(vW.xz,vec2(${f(WELL.x)},${f(WELL.z)})))`;
// stain: how much weed and damp the old waterline leaves on it. limp: hangs down where there is no water to hold it up. bend: leans away from ERIS.
export function soaked(color, o = {}, { stain = 0, limp = false, bend = false } = {}) {
  const m = mat(color, { ...o, soaked: [stain, limp, bend] }); if (m.userData.soaked) return m; m.userData.soaked = true; const inner = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = s => {
    inner(s); Object.assign(s.uniforms, { uFeet: feet, ...water });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uFeet;uniform float uSea;').replace('#include <project_vertex>', `
      #ifdef USE_INSTANCING
      { vec3 root = instanceMatrix[3].xyz; float size = length(instanceMatrix[1].xyz);
        ${limp ? `float tall = transformed.y * size, room = max(uSea - root.y - .1, .3), over = max(0., tall - room), a = root.x * 3. + root.z * 5.; float wave = min(tall, room); transformed.x += (sin(uTime * .7 + root.x + tall * .5) * wave * .09) / size;
        transformed.y = (min(tall, room) + over * .06 + sin(over * 2.) * .04) / size; transformed.xz += vec2(cos(a), sin(a)) * over * .8 / size;` : ''}
        ${bend ? `vec3 away = root - uFeet; float near = smoothstep(.75, .1, length(away.xz)) * smoothstep(.8, .2, abs(away.y));
        vec3 dir = normalize(vec3(away.x + .001, 0., away.z)); transformed += (inverse(mat3(instanceMatrix)) * dir) * max(transformed.y, 0.) * near * .8 * size;` : ''} }
      #endif
      #include <project_vertex>`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uTime,uSea;uniform vec3 uTint;${WEB}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float wet = ${DRY}, deep = (uSea - vW.y) * wet;
        ${stain ? `float line = ${f(LEVELS[3])} + sin(vW.x * 1.7 + vW.z * 1.3) * .12, old = smoothstep(line + .1, line - .5, vW.y) * wet, n = .5 + .5 * sin(vW.x * 2.3 + sin(vW.y * 3.1) + vW.z * 1.9);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * mix(vec3(.62, .78, .66), vec3(.5, .74, .72), n), old * ${f(stain)}); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93, .95, .86), (smoothstep(.09, .02, abs(vW.y - ${f(LEVELS[3])})) + smoothstep(.06, .02, abs(vW.y - ${f(LEVELS[2])})) * .6) * .5 * ${f(stain)} * wet);
        diffuseColor.rgb *= 1. - .25 * smoothstep(.35, .0, vW.y - uSea) * step(uSea, vW.y) * wet;` : ''}
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.55, .9, .95), smoothstep(0., 2.5, deep) * .7); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{ float deep = (uSea - vW.y) * ${DRY}; if (deep > 0.) totalEmissiveRadiance += web(vW.xz * 1.15 + vW.y * .5, uTime) * vec3(.32, .5, .42) * uTint * smoothstep(0., .4, deep) * smoothstep(13., 2., deep); }`);
  };
  m.customProgramCacheKey = () => `${key}soaked${stain}${limp}${bend}`; return m;
}

const fan = (n, make) => [...Array(n)].map((_, i) => make(i, i * 2.4)), ball = (r, d = 1) => new T.IcosahedronGeometry(r, d);
const strap = (h, w) => { const g = new T.PlaneGeometry(w, h, 1, 5); g.translate(0, h / 2, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = p.getY(i) / h; p.setX(i, p.getX(i) * Math.sin(Math.PI * (.12 + k * .85))); p.setZ(i, Math.sin(k * 7) * w * .3); } g.computeVertexNormals(); return g; };
// Where something sits on a lantern kelp's stems at height y: on the short one beside it, or on the tall one
const stem = (short, y, x, z) => [x + (short ? .3 + (y - 1.6) * .08 : 0), y, z + (short ? .15 : 0)];
const CUSHION = merge([[ball(.22), [0, .02, 0], [0, 0, 0], [1.2, .42, 1]], [ball(.16), [.24, .01, .08], [0, 1, 0], [1.2, .42, 1]], [ball(.13), [-.14, .01, .2], [0, 2, 0], [1.2, .42, 1]]]);       // stairmoss, without its dots
// Each plant is a list of [geometry, colour, options, options of soaked()]
export const PLANTS = {
  lanternkelp: [
    [merge([[cyl(.05, .09, 4.6, 5), [0, 2.3, 0]], [cyl(.035, .06, 3.2, 5), [.3, 1.6, .15], [0, 0, -.08]], [ball(.28, 0), [0, .02, 0], [0, 0, 0], [1.3, .5, 1.3]]]), '#4d6b3f', { rough: .7, rim: .3 }, { limp: true }],
    [merge(fan(15, (i, a) => [strap(1 + (i % 3) * .22, .26), stem(i % 4 === 3, .5 + i * .28 * (i % 4 === 3 ? .7 : 1), Math.cos(a) * .06, Math.sin(a) * .06), [.75, a, .2]])), '#8fa83f', { rough: .5, rim: .35, double: true }, { limp: true }],
    [merge(fan(9, (i, a) => { const k = .14 - (i % 3) * .02; return [ball(k, 0), stem(i === 3, 1.1 + i * .4, Math.cos(a + 1) * (k + .02), Math.sin(a + 1) * (k + .02)), [0, 0, 0], [1, 1.25, 1]]; })), '#ffd27a', { rough: .3, glow: .75 }, { limp: true }]],
  sillbloom: [
    [merge([...fan(9, (i, a) => [blade(.42, .05), [Math.sin(a) * .06, 0, Math.cos(a) * .06], [(.5 + (i % 3) * .3) * Math.cos(a), 0, -(.5 + (i % 3) * .3) * Math.sin(a)]]), ...fan(5, (i, a) => [cyl(.012, .018, .42 + (i % 3) * .1, 5), [Math.sin(a) * .09, .22, Math.cos(a) * .09], [.3 * Math.cos(a), 0, -.3 * Math.sin(a)]])]), '#5fa884', { sway: .06, rim: .25 }, { bend: true }],
    [merge(fan(5, (i, a) => { return [new T.ConeGeometry(.11, .13, 6, 1, true), tip(.255 + (i % 3) * .05, [Math.sin(a) * .09, .22, Math.cos(a) * .09], [.3 * Math.cos(a), 0, -.3 * Math.sin(a)]), [Math.PI + .5 * Math.cos(a), 0, -.5 * Math.sin(a)]]; })), '#fff0f4', { sway: .06, glow: .18, rim: .3, double: true }, { bend: true }],
    [merge(fan(8, (i, a) => [ball(.045, 0), tip(.2 + (i % 4) * .06, [Math.sin(a) * .06, 0, Math.cos(a) * .06], [(.5 + (i % 3) * .3) * Math.cos(a), 0, -(.5 + (i % 3) * .3) * Math.sin(a)])])), '#4f6fe0', { sway: .06, rough: .25, glow: .28 }, { bend: true }]],
  tileweed: [
    [merge(fan(9, (i, a) => [strap(.45 + (i % 3) * .12, .2), [Math.sin(a) * .1, 0, Math.cos(a) * .1], [.7 + (i % 3) * .2, a, 0]])), '#a4476a', { rough: .45, rim: .4, double: true, sway: .05 }, { bend: true }],
    [merge(fan(6, (i, a) => [new T.BoxGeometry(.2, .035, .15), [Math.sin(a) * .22, .03 + (i % 2) * .02, Math.cos(a) * .22], [.1 * i, a, .12]])), '#c97b5a', { rough: .85, rim: .15 }]],
  cupcoral: [
    [merge(fan(7, (i, a) => { const r = .09 + (i % 3) * .07, h = .22 + (i % 4) * .1; return [cyl(.08, .05, h, 7), [Math.sin(a) * r * 1.4, h / 2, Math.cos(a) * r * 1.4], [.22 * Math.cos(a), 0, -.22 * Math.sin(a)]]; })), '#ff9a76', { rough: .7, rim: .35 }],
    [merge(fan(7, (i, a) => { const r = .09 + (i % 3) * .07, h = .22 + (i % 4) * .1; return [new T.TorusGeometry(.075, .024, 4, 7), [Math.sin(a) * (r * 1.4 + h * .11), h + .01, Math.cos(a) * (r * 1.4 + h * .11)], [Math.PI / 2 + .22 * Math.cos(a), -.22 * Math.sin(a), 0]]; })), '#ffe3b8', { rough: .5, glow: .3 }]],
  stairmoss: [
    [CUSHION, '#6fae6a', { rough: 1, rim: .4 }],
    [merge(fan(6, (i, a) => [ball(.02, 0), onto(CUSHION, Math.cos(a) * (.05 + (i % 4) * .055), Math.sin(a) * (.05 + (i % 4) * .055))])), '#c8f08a', { glow: .5 }]],
};
