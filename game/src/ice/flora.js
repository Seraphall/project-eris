// Hoarfell's plants, and the shader that lays snow and frost over everything that has no warmth near it.
import * as T from 'three';
import ERIS from '../eris.js';
import { smooth } from '../level.js';
import { blade, feet, merge, tip } from '../living.js';
import { EMBERS, VALLEYS } from './level.js';
import { MAP, makeTrail } from './trail.js';

const { mat, cyl } = ERIS, IDS = Object.keys(VALLEYS);
// Where it is warm: x, z, radius, how much. The well, the three valleys, and whatever warm thing ERIS carries.
const spots = { value: [new T.Vector4(EMBERS.x, EMBERS.z, EMBERS.warm, 1), ...IDS.map(id => new T.Vector4(VALLEYS[id].x, VALLEYS[id].z, VALLEYS[id].r, 0)), new T.Vector4(0, 0, 1, 0)] };
const spring = { value: new T.Vector3(0, 0, 0) };                       // once the sun is in its bowl, spring spreads from there: x, z, radius
export const setWarm = (warm, from, spread) => { IDS.forEach((id, i) => { spots.value[i + 1].w = warm[id]; }); spring.value.set(from.x, from.z, spread); };
export const carryWarm = (x, z, r) => spots.value[4].set(x, z, Math.max(.01, r), r > .02 ? 1 : 0);
// How thawed a spot is, 0 to 1. The same sum runs in the shader below. own: leave out what ERIS carries
export const warmAt = (x, z, own = false) => spots.value.reduce((k, v, i) => own && i === 4 ? k : Math.max(k, v.w * smooth(v.z * 1.12, v.z * .72, Math.hypot(x - v.x, z - v.y))), smooth(spring.value.z, spring.value.z - 9, Math.hypot(x - spring.value.x, z - spring.value.y)));
// How far the snow itself is gone. Hoarfell is a cold world, and waking it up doesn't change that: life comes back everywhere, but bare ground only
// shows close to a fire, around the sun in its bowl, and in thin patches in between. Same sum in the shader. ERIS's own warmth counts here.
const NEAR = .6, GLOW = 8.5;                                            // how much of a valley's circle melts, and how far the snow melts around the bowl
const thin = (x, z) => smooth(1.75, 2.3, Math.sin(x * .19 + 1.3) + Math.sin(z * .23 + x * .07) + Math.sin((x - z) * .13 + 4));
// What ERIS has melted on its way stays bare until it snows. The map is only sent to the graphics card when it has changed.
export const trail = makeTrail();
const map = new T.DataTexture(trail.cells, MAP.w, MAP.h, T.RedFormat); map.magFilter = map.minFilter = T.LinearFilter; const melted = { value: map };
export const drawTrail = () => { if (trail.fresh) { trail.fresh = false; map.needsUpdate = true; } };
const hotAt = (x, z) => {
  const s = spring.value, d = Math.hypot(x - s.x, z - s.y), on = smooth(s.z, s.z - 9, d), near = i => i && i < 4 ? NEAR : 1;
  return spots.value.reduce((k, v, i) => Math.max(k, v.w * smooth(v.z * near(i) * 1.12, v.z * near(i) * .72, Math.hypot(x - v.x, z - v.y))), on * Math.max(smooth(GLOW * 1.12, GLOW * .72, d), thin(x, z)));
};
export const bareAt = (x, z) => Math.max(hotAt(x, z), trail.at(x, z));
export const WARM = `uniform vec4 uWarm[5];uniform vec3 uSpring;uniform sampler2D uTrail;float warmAt(vec2 p){float k=1.-smoothstep(uSpring.z-9.,uSpring.z+.001,distance(p,uSpring.xy));for(int i=0;i<5;i++)k=max(k,uWarm[i].w*(1.-smoothstep(uWarm[i].z*.72,uWarm[i].z*1.12,distance(p,uWarm[i].xy))));return k;}
float hotAt(vec2 p){float d=distance(p,uSpring.xy),on=1.-smoothstep(uSpring.z-9.,uSpring.z+.001,d),thin=smoothstep(1.75,2.3,sin(p.x*.19+1.3)+sin(p.y*.23+p.x*.07)+sin((p.x-p.y)*.13+4.));
float k=on*max(1.-smoothstep(${(GLOW * .72).toFixed(2)},${(GLOW * 1.12).toFixed(2)},d),thin);for(int i=0;i<5;i++){float r=uWarm[i].z*(i>0&&i<4?${NEAR}:1.);k=max(k,uWarm[i].w*(1.-smoothstep(r*.72,r*1.12,distance(p,uWarm[i].xy))));}return k;}
float bareAt(vec2 p){return max(hotAt(p),texture2D(uTrail,(p-vec2(${MAP.x}.,${MAP.z}.))/vec2(${(MAP.w * MAP.cell).toFixed(1)},${(MAP.h * MAP.cell).toFixed(1)})).r);}`;
export const warmUniforms = { uWarm: spots, uSpring: spring, uTrail: melted };

// wake: how much smaller while it is frozen (1 hides it). snow: this is snow, and melts. rime: turns pale in the frost. bend: leans away from ERIS.
// turf: only grows where the snow is gone, not in the snow. grow: how many times larger it gets once it is awake.
// ground: the land itself, whose snow lies where the `lie` attribute says it can.
export function frosted(color, o = {}, { wake = 0, snow = false, rime = true, bend = false, ground = false, turf = false, grow = 1 } = {}) {
  const m = mat(color, { ...o, frosted: [wake, snow, rime, bend, ground, turf, grow] }); if (m.userData.frosted) return m; m.userData.frosted = true; const inner = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = s => {
    inner(s); Object.assign(s.uniforms, { uFeet: feet, ...warmUniforms });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform vec3 uFeet;${WARM}${ground ? 'attribute float lie;varying float vLie;' : ''}`).replace('#include <project_vertex>', `
      ${ground ? 'vLie = lie;' : ''}
      #ifdef USE_INSTANCING
      { vec3 root = instanceMatrix[3].xyz; float warm = ${snow || turf ? 'bareAt' : 'warmAt'}(root.xz), up = max(transformed.y, 0.);
        ${snow ? 'transformed *= 1. - smoothstep(.15, .85, warm);' : wake ? `transformed *= mix(${(1 - wake).toFixed(2)}, 1., smoothstep(.2, 1., warm));` : ''}
        ${grow !== 1 ? `transformed *= mix(1., ${grow.toFixed(2)}, smoothstep(.2, 1., warm));` : ''}
        ${bend ? `vec3 away = root - uFeet; float near = smoothstep(.75, .1, length(away.xz)) * smoothstep(.8, .2, abs(away.y));
        vec3 dir = normalize(vec3(away.x + .001, 0., away.z)); float size = length(instanceMatrix[1].xyz);
        transformed += (inverse(mat3(instanceMatrix)) * dir) * up * near * .8 * size; transformed.y *= 1. - near * .45;` : ''} }
      #endif
      #include <project_vertex>`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${WARM}${ground ? `varying float vLie;
      float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
      float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+vec2(1.,1.)),f.x),f.y);}` : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float warm = ${ground ? 'bareAt' : 'warmAt'}(vW.xz);
        ${ground ? `float n = ns(vW.xz * 1.7) * .65 + ns(vW.xz * 5.3) * .35, k = (1. - warm) * 1.35 + (n - .5) * .7, cover = smoothstep(.42, .56, k) * vLie, damp = smoothstep(.1, .45, k) * (1. - cover);
        vec3 white = mix(vec3(.70, .80, .93), vec3(.93, .96, 1.), .45 + .55 * ns(vW.xz * .35 + 7.)); white += step(.985, hs(floor(vW.xz * 22.))) * .12;
        diffuseColor.rgb = mix(diffuseColor.rgb * (1. - .38 * damp), white, cover);`
    : rime ? 'float lum = dot(diffuseColor.rgb, vec3(.3, .6, .1)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb, vec3(.62, .76, .92), .62) * .7 + lum * .3, 1. - warm);' : ''} }`);
  };
  m.customProgramCacheKey = () => `${key}frosted${wake}${snow}${rime}${bend}${ground}${turf}${grow}`; return m;
}

const fan = (n, f) => [...Array(n)].map((_, i) => f(i, i * 2.4)), ball = (r, d = 1) => new T.IcosahedronGeometry(r, d), cone = (r, h, n = 7) => new T.ConeGeometry(r, h, n);
const ring = (n, long, wide, y, open, r = .035) => [...Array(n)].map((_, i) => { const a = i / n * Math.PI * 2; return [blade(long, wide), [Math.cos(a) * r, y, Math.sin(a) * r], [Math.sin(a) * open, 0, -Math.cos(a) * open]]; });
const TIERS = [[1.55, 1.5, 1.75, 0], [1.2, 1.35, 2.75, .5], [.85, 1.2, 3.7, .2], [.48, .95, 4.6, .7]];
// A plant's frond of ice: a stem with shorter and shorter needles to both sides
const frond = (a, lean, long) => [[blade(long + .1, .013).translate(0, -.08, 0), [0, .04, 0], [Math.cos(a) * lean, 0, -Math.sin(a) * lean]]].concat(fan(6, i => i).flatMap(i => { const k = i / 6, p = tip(k * long, [0, .04, 0], [Math.cos(a) * lean, 0, -Math.sin(a) * lean]), len = (1 - k * .8) * .2; return [-1, 1].map(s => [blade(len, .018), p, [Math.cos(a) * lean + s * .9 * Math.sin(a), 0, -Math.sin(a) * lean + s * .9 * Math.cos(a)]]); }));
const LOBES = [[0, 0, .2], [.24, .08, .15], [-.17, .16, .14], [.05, -.21, .13]];
// Each plant is a list of [geometry, colour, options, options while it is frozen]
export const PLANTS = {
  rimepine: [
    [cyl(.12, .24, 1.9, 6).translate(0, .8, 0), '#6b5548', { rough: .95 }],
    [merge(TIERS.map(([r, h, y, a]) => [cone(r, h), [0, y, 0], [0, a, 0]])), '#2f6f62', { sway: .002, rim: .15 }],
    [merge(TIERS.map(([r, h, y, a]) => [cone(r * .8, h * .72), [0, y + h * .2, 0], [0, a, 0]])), '#f2f7ff', { sway: .002, rough: .9, rim: .25 }, { snow: true }]],
  emberbud: [
    [merge([...fan(7, (i, a) => [blade(.3, .055), [Math.sin(a) * .05, 0, Math.cos(a) * .05], [1.05 * Math.cos(a), 0, -1.05 * Math.sin(a)]]), [cyl(.018, .026, .34, 5), [0, .17, 0]], [cyl(.014, .02, .24, 5), [.11, .11, .05], [.1, 0, -.35]]]), '#8a4a4a', { rim: .25 }, { rime: false }],
    [merge([[ball(.105), [0, .4, 0], [0, 0, 0], [1, 1.25, 1]], [ball(.07), [.16, .25, .08], [0, 0, -.3], [1, 1.25, 1]], [cone(.05, .1, 5), [0, .54, 0]], [cone(.035, .07, 5), [.185, .34, .09]]]), '#ff8a3c', { glow: .95, rough: .4 }, { rime: false }]],
  frostlace: [
    [merge(fan(5, (i, a) => a).flatMap((a, i) => frond(a, .45 + (i % 2) * .25, .68 - (i % 3) * .08))), '#cfeaff', { rough: .12, metal: .2, rim: .7, glow: .1 }, { rime: false, grow: 1.5 }],
    [merge(fan(5, (i, a) => { const l = .45 + (i % 2) * .25, d = .68 - (i % 3) * .08; return [new T.OctahedronGeometry(.034, 0), tip(d + .02, [0, .04, 0], [Math.cos(a) * l, 0, -Math.sin(a) * l])]; })), '#7fd2ff', { glow: .7, rough: .1 }, { rime: false, grow: 1.5 }]],
  wakebloom: [
    [merge([[ball(.12), [0, .07, 0], [0, 0, 0], [1, .85, 1]], ...ring(5, .16, .05, .1, .25, .05)]), '#7a6250', { rough: .8, rim: .3 }],
    [merge([[cyl(.02, .03, .8, 5), [0, .45, 0]], ...fan(4, (i, a) => [blade(.42, .07), [Math.sin(a) * .04, .1, Math.cos(a) * .04], [.75 * Math.cos(a), 0, -.75 * Math.sin(a)]])]), '#5f9f5c', { sway: .08, rim: .2 }, { wake: .99 }],
    [merge([...ring(8, .36, .1, .84, 1.1, .05), ...ring(6, .24, .075, .87, .55, .03)]), '#ff6f8b', { sway: .08, glow: .2, rim: .25 }, { wake: .99 }],
    [ball(.075, 1).translate(0, .93, 0), '#ffe08a', { sway: .08, glow: .6 }, { wake: .99 }]],
  hearthmoss: [
    [merge(LOBES.map(([x, z, r]) => [ball(r), [x, r * .25, z], [0, x * 9, 0], [1, .55, 1]])), '#c9713f', { rough: .95, rim: .35 }, { wake: .97, rime: false }],
    [merge(LOBES.flatMap(([x, z, r], q) => fan(4, (i, a) => [cyl(.007, .009, .1, 4), [x + Math.sin(a + q) * r * .55, r * .7 + .05, z + Math.cos(a + q) * r * .55]]).concat(fan(4, (i, a) => [ball(.02, 0), [x + Math.sin(a + q) * r * .55, r * .7 + .11, z + Math.cos(a + q) * r * .55]])))), '#ffcf6a', { glow: .55 }, { wake: .97, rime: false }]],
};
// Ice that nobody cooled: it grows by itself in the still air once the engine is off
export const CRYSTAL = [
  [merge([[0, 0, .2, 1.5, 0, 0], [.2, .1, .13, 1, .1, -.38], [-.2, .06, .14, 1.1, -.1, .34], [.04, -.22, .12, .8, -.42, 0], [-.05, .23, .11, .7, .45, .08]].map(([x, z, r, h, a, b]) => [cyl(r * .75, r, h, 6), [x, h * .4, z], [a, 0, b]]).concat([[0, 0, .2, 1.5, 0, 0], [.2, .1, .13, 1, .1, -.38], [-.2, .06, .14, 1.1, -.1, .34], [.04, -.22, .12, .8, -.42, 0], [-.05, .23, .11, .7, .45, .08]].map(([x, z, r, h, a, b]) => { const t = new T.Vector3(0, h / 2 + r * .6, 0).applyEuler(new T.Euler(a, 0, b)); return [cone(r * .75, r * 1.2, 6), [x + t.x, h * .4 + t.y, z + t.z], [a, 0, b]]; }))), '#a5dcf7', { rough: .1, metal: .15, rim: .8, glow: .14 }, { wake: .99, rime: false }]];
// Grass, five blades at a time
export const tuft = (() => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 1, 2, 3, 4].flatMap(i => { const a = i * 1.7, c = Math.cos(a), s = Math.sin(a), w = .02, h = .24 + (i % 3) * .1, o = i ? .05 : 0, x = c * o, z = s * o; return [x - s * w, 0, z + c * w, x + s * w, 0, z - c * w, x + c * h * .45, h, z + s * h * .45]; }), 3)); g.computeVertexNormals(); return g; })();
