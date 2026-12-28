// The forest's plants, and the shader that dulls them under a lamp and lets them glow in the dark.
import * as T from 'three';
import ERIS from '../eris.js';
import { smooth } from '../level.js';
import { blade, feet, merge } from '../living.js';
import { GROVES } from './level.js';

const { mat, cyl } = ERIS;
const zones = { value: GROVES.map(g => new T.Vector4(g.x, g.z, g.r, 1)) };        // x, z, radius, how brightly its lamps burn
const wild = { value: 0 };                                                         // how much of the forest is dark again, 0 to 1
export const setLight = (lit, share) => { GROVES.forEach((g, i) => { zones.value[i].w = lit[g.id]; }); wild.value = share; };
// How much lamplight falls on a spot, 0 to 1. The same sum runs in the shader below.
export const lampAt = (x, z) => zones.value.reduce((k, v) => Math.max(k, v.w * smooth(v.z + 1.5, v.z - 3.5, Math.hypot(x - v.x, z - v.y))), 0);
const LIT = `uniform vec4 uZones[3];uniform float uWild;float lampAt(vec2 p){float k=0.;for(int i=0;i<3;i++)k=max(k,uZones[i].w*(1.-smoothstep(uZones[i].z-3.5,uZones[i].z+1.5,distance(p,uZones[i].xy))));return k;}`;

// glow: colour that shines in the dark. power: how strongly. shrink: how much smaller under a lamp. weed: the other way round, it only thrives
// under one. bend: leans away from ERIS. wake: brighter close to ERIS. ground: adds glowing threads in the soil.
export function dusky(color, o = {}, { glow = '#000000', power = 0, shrink = 0, weed = false, bend = false, wake = 0, ground = false } = {}) {
  const m = mat(color, { ...o, dusky: [glow, power, shrink, weed, bend, wake, ground] }); if (m.userData.dusky) return m; m.userData.dusky = true;
  const inner = m.onBeforeCompile, key = m.customProgramCacheKey(), light = { value: new T.Color(glow) };
  m.onBeforeCompile = s => {
    inner(s); Object.assign(s.uniforms, { uFeet: feet, uZones: zones, uWild: wild, uGlow: light });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform vec3 uFeet;${LIT}`).replace('#include <project_vertex>', `
      #ifdef USE_INSTANCING
      { vec3 root = instanceMatrix[3].xyz;
        ${shrink ? `transformed *= mix(${weed ? `${(1 - shrink).toFixed(2)}, 1.` : `1., ${(1 - shrink).toFixed(2)}`}, lampAt(root.xz));` : ''}
        ${bend ? `vec3 away = root - uFeet; float near = smoothstep(.75, .1, length(away.xz)) * smoothstep(.8, .2, abs(away.y));
        vec3 dir = normalize(vec3(away.x + .001, 0., away.z)); float size = length(instanceMatrix[1].xyz), up = max(transformed.y, 0.);
        transformed += (inverse(mat3(instanceMatrix)) * dir) * up * near * .8 * size; transformed.y *= 1. - near * .45;` : ''} }
      #endif
      #include <project_vertex>`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec3 uGlow,uFeet;${LIT}
      ${ground ? `uniform float uTime;vec2 h22(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5);}
      float thread(vec2 p){vec2 i=floor(p),q=fract(p);float a=8.,b=8.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y);float d=length(g+h22(i+g)*.8+.1-q);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}` : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float lamp = lampAt(vW.xz); ${weed ? 'diffuseColor.rgb = mix(diffuseColor.rgb * vec3(.32, .28, .26), diffuseColor.rgb, lamp);' : 'diffuseColor.rgb = mix(diffuseColor.rgb, dot(diffuseColor.rgb, vec3(.3, .6, .1)) * vec3(1.5, 1.32, 1.02) + .03, lamp * .75);'}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float shade = (1. - lamp) * (.5 + .5 * uWild), close = smoothstep(2.8, .3, distance(vW, uFeet)) * (1. - lamp);
        ${ground ? `vec2 q = vW.xz + vec2(sin(vW.z * 1.7) + .5 * sin(vW.z * 4.1), sin(vW.x * 1.5) + .5 * sin(vW.x * 3.7)) * .16; float vein = smoothstep(.05, .0, thread(q * .55)) * smoothstep(.42, .7, sin(vW.x * .31 + 1.3) * sin(vW.z * .27 + .4) * .5 + .5);
        float ring = smoothstep(.35, .0, abs(fract(distance(vW.xz, uFeet.xz) * .55 - uTime * .35) - .5));
        totalEmissiveRadiance += uGlow * (vein * (.4 + .3 * sin(uTime * .8 - length(vW.xz) * .5)) * shade * ${power.toFixed(2)} + close * (.035 + .06 * ring));`
        : `totalEmissiveRadiance += uGlow * (${power.toFixed(2)} * shade + ${wake.toFixed(2)} * close);`} }`);
  };
  m.customProgramCacheKey = () => `${key}dusky${power}|${shrink}${weed}${bend}${wake}${ground}`; return m;
}

const fan = (n, f) => [...Array(n)].map((_, i) => f(i, i * 2.4)), ball = (r, d = 1) => new T.IcosahedronGeometry(r, d);
const TEAL = '#5ff0e0', VIOLET = '#a98bff', GREEN = '#8dffa0';
// Each plant is a list of [geometry, colour, options, options for the dark]
// Glarevine's loops, and the spots on them where its leaves sit, highest first
const LOOPS = [...Array(7)].map((_, i) => ({ r: .2 + (i % 3) * .07, at: [Math.cos(i * 2.4) * .25, .14 + (i % 2) * .1, Math.sin(i * 2.4) * .25], turn: [i, i * 2.4, i * .7] }));
const leafAt = k => { const { r, at, turn } = LOOPS[k % 7], e = new T.Euler(...turn); return [...Array(9)].map((_, i) => new T.Vector3(Math.cos(i * .5 + .1) * r, Math.sin(i * .5 + .1) * r, 0).applyEuler(e).add(new T.Vector3(...at))).sort((p, q) => q.y - p.y)[Math.floor(k / 7) * 2]; };
const cap = (r, h) => { const g = new T.SphereGeometry(r, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, h / r, 1); return g; };
export const PLANTS = {
  veilwood: [
    [merge([[cyl(.12, .3, 3.9, 6), [0, 1.95, 0]], [cyl(.06, .1, 1.5, 5), [-.55, 3.3, .1], [0, 0, .75]], [cyl(.05, .09, 1.3, 5), [.5, 3.6, -.2], [.2, 0, -.8]], ...fan(4, i => [new T.ConeGeometry(.12, .9, 4), [Math.cos(i * 1.57) * .26, .25, Math.sin(i * 1.57) * .26], [Math.sin(i * 1.57) * .5, 0, -Math.cos(i * 1.57) * -.5]])]), '#4a4460', { rough: .9, rim: .3 }],
    [merge([[cap(2.05, 1.15), [.05, 4.15, 0]], [cap(1.35, .95), [.2, 5, 0], [0, .5, 0]], [cap(1.05, .7), [-1.15, 3.55, .15], [0, .2, .1]], [cap(.85, .6), [1.1, 3.9, -.35], [0, 1, -.1]]]), '#235a66', { sway: .002, rim: .35, double: true }, { glow: '#1f7f9a', power: .1 }],
    [merge([...fan(13, (i, a) => { const l = .7 + (i % 4) * .32, r = 1.1 + (i % 3) * .35; return [new T.BoxGeometry(.018, l, .018), [Math.cos(a) * r, 4.15 - l / 2, Math.sin(a) * r]]; }), ...fan(13, (i, a) => { const l = .7 + (i % 4) * .32, r = 1.1 + (i % 3) * .35; return [new T.OctahedronGeometry(.055, 0), [Math.cos(a) * r, 4.12 - l, Math.sin(a) * r], [0, 0, 0], [1, 1.7, 1]]; })]), '#7fa9a8', { sway: .003, rim: 0 }, { glow: TEAL, power: 1.05 }]],
  hushcap: [
    [merge([[cyl(.05, .075, .5, 6), [0, .25, 0]], [cyl(.035, .055, .3, 5), [.22, .15, .1], [0, 0, -.15]], [cyl(.03, .045, .2, 5), [-.15, .1, .18], [.15, 0, .1]]]), '#cfd6e4', { rough: .7, rim: .3 }],
    [merge([[cap(.27, .2), [0, .47, 0]], [cap(.17, .13), [.245, .28, .1], [0, 0, -.15]], [cap(.12, .1), [-.16, .19, .2], [.15, 0, .1]]]), '#3d8fa0', { rough: .5, double: true, rim: .4 }, { glow: '#38c8d8', power: .75, wake: .35 }],
    [merge(fan(7, (i, a) => [ball(.026, 0), [Math.cos(a) * (.09 + (i % 3) * .05), .655 - (i % 3) * .035, Math.sin(a) * (.09 + (i % 3) * .05)]])), '#e8fbff', {}, { glow: '#d8ffff', power: .9 }]],
  nightbell: [
    [merge([[cyl(.014, .024, .8, 5), [0, .4, 0]], ...fan(5, (i, a) => [blade(.42, .06), [Math.sin(a) * .04, 0, Math.cos(a) * .04], [.75 * Math.cos(a), 0, -.75 * Math.sin(a)]])]), '#2f5f62', { sway: .08, rim: .3 }],
    [merge(fan(6, i => [blade(.3, .085), [Math.cos(i * 1.047) * .03, .78, Math.sin(i * 1.047) * .03], [Math.sin(i * 1.047) * .85, 0, -Math.cos(i * 1.047) * .85]])), '#7d63c9', { sway: .08, rim: .3 }, { glow: VIOLET, power: .75, wake: .3 }],
    [ball(.06, 0).translate(0, .84, 0), '#fff0c0', { sway: .08 }, { glow: '#ffe9a8', power: 1.1 }]],
  starmoss: [
    [merge([[ball(.3), [0, 0, 0], [0, 0, 0], [1, .42, 1]], [ball(.2), [.3, 0, .12], [0, 1, 0], [1, .45, 1]], [ball(.16), [-.18, 0, .28], [0, 2, 0], [1, .5, 1]]]), '#2f6b55', { rough: .95, rim: .25 }, { glow: '#2f9a6a', power: .12, wake: .3 }],
    [merge(fan(12, (i, a) => [new T.OctahedronGeometry(.02, 0), [Math.cos(a) * (.05 + i * .02), .135 - i * .006, Math.sin(a) * (.05 + i * .02)]])), '#c9f5d0', {}, { glow: GREEN, power: .7, wake: 2.2 }]],
  glarevine: [
    [merge([...LOOPS.map(l => [new T.TorusGeometry(l.r, .022, 4, 9, 4.2), l.at, l.turn]), [new T.TorusGeometry(.16, .025, 4, 8, 5), [0, .5, 0], [.4, .3, 0]]]), '#7d7a2e', { rough: .8 }],
    [merge(fan(15, i => { const p = leafAt(i), a = Math.atan2(p.z, p.x); return [blade(.2, .07), p.toArray(), [Math.sin(a) * 1.1, a, -Math.cos(a) * 1.1]]; })), '#e0c23e', { rough: .6, rim: .3 }]],
  // Undergrowth that isn't in the log
  fern: [[merge(fan(9, (i, a) => { const t = i % 2 ? 1.05 : .65; return [blade(.72, .085), [Math.sin(a) * .05, 0, Math.cos(a) * .05], [t * Math.cos(a), 0, -t * Math.sin(a)]]; })), '#2a6070', { sway: .06, rim: .4 }, { glow: '#2f8fb0', power: .1 }]],
};
