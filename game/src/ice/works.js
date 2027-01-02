// Hoarfell's machines: the ember well, hearths, chill stacks, the winter engine, the sun bowl and the rest. Also the fires, the cave and the base.
import * as T from 'three';
import ERIS from '../eris.js';
import { clamp, lerp, random, smooth } from '../level.js';
import { bake, condense, merge } from '../living.js';
import { podModel } from '../pod.js';
import { ARM, BASE, BOWL, CAGE, CAVE, GAP, EMBERS, ENGINE, RISERS, RUIN, SLATE, SLED, VALLEYS, dome, frost, ridge, risers, seal } from './level.js';
import { gust } from './heat.js';
import { mark } from '../lens.js';
import { rock } from '../areas/view.js';

const { mat, shader, add, group, loft, box, cyl } = ERIS, PI = Math.PI, IDS = Object.keys(VALLEYS), ball = (r, d = 1) => new T.IcosahedronGeometry(r, d);
const stone = () => mat('#5f6978', { rough: .9, rim: .25, pulse: true }), cap = () => mat('#aab4c2', { rough: .9, rim: .25, pulse: true }), copper = () => mat('#a8745a', { rough: .45, metal: .4, rim: .3 }), copperIn = () => mat('#7c5343', { rough: .5, metal: .4, rim: .2, double: true }), glyph = () => mat('#8fe6ff', { glow: 1 }), dark = () => mat('#2c333d', { rough: 1, rim: 0 }), white = () => mat('#f2f7ff', { rough: .9, rim: .25 });
const rime = () => mat('#cfeaff', { rough: .12, metal: .1, rim: .7, glow: .08 }), HOT = '#ff8a3c', SUN = '#ffe0a0';
const spikes = (n, r, y, long, seed = 3) => { const rnd = random(seed); return merge([...Array(n)].map((_, i) => { const a = i / n * PI * 2 + rnd() * .2, l = long * (.4 + rnd() * .8); return [new T.ConeGeometry(.05 + l * .05, l, 5), [Math.sin(a) * r, y - l / 2, Math.cos(a) * r], [PI, 0, 0]]; })); };

// --- Models, shared with the collection log and the ecodome
function coals(g, r, y, m, n = 9) { add(g, merge([...Array(n)].map((_, i) => { const a = i * 2.4, d = r * Math.sqrt(i / n); return [new T.DodecahedronGeometry(r * .27, 0), [Math.sin(a) * d, y + (i % 3) * r * .05, Math.cos(a) * d], [i, i * 2, 0]]; })), m).castShadow = false; }
function wellModel(g, hot) {       // a ring of stones around a shaft that glows
  for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; add(g, box(.7, .8, .42, .07), i % 3 ? stone() : cap(), [Math.sin(a) * .92, .32 + (i % 2) * .05, Math.cos(a) * .92], [0, a, 0]); } add(g, new T.TorusGeometry(.8, .06, 5, 18), copper(), [0, .77, 0], [PI / 2, 0, 0]); add(g, cyl(.74, .74, .1, 14), dark(), [0, .42, 0]); coals(g, .66, .52, hot, 13);
  for (const a of [.5, 2.6, 4.7]) { add(g, box(.12, 1.5, .12, .02), copper(), [Math.sin(a) * 1.2, .7, Math.cos(a) * 1.2], [Math.cos(a) * -.22, 0, Math.sin(a) * .22]); add(g, new T.OctahedronGeometry(.1, 0), glyph(), [Math.sin(a) * 1.03, 1.52, Math.cos(a) * 1.03]); }
}
function hearthModel(g, coal) {       // a stone bowl between four copper fins that lean outward
  add(g, cyl(1.1, 1.25, .3, 8), stone(), [0, .1, 0]); add(g, cyl(.55, .85, .55, 8), cap(), [0, .5, 0]); add(g, cyl(.92, .5, .45, 10, true), copperIn(), [0, .95, 0]); add(g, new T.TorusGeometry(.92, .055, 5, 20), copper(), [0, 1.17, 0], [PI / 2, 0, 0]); add(g, cyl(.742, .668, .08, 10), dark(), [0, .95, 0]); coals(g, .62, 1.03, coal);
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4, f = group(g, [Math.sin(a) * 1.02, .2, Math.cos(a) * 1.02]); f.rotation.y = a; add(f, loft([[0, .34, .12, .03], [1, .26, .09, .025], [1.75, .08, .05, .015, .22]]), stone(), [0, 0, 0], [-PI / 2 + .1, 0, 0]); add(f, box(.05, .7, .03, .005), glyph(), [0, .7, .05], [.1, 0, 0]); }
}
function stackModel(g, light) {       // six metres tall. A wide mouth near the top blows toward +z. Returns the fan.
  add(g, cyl(1.7, 2, .6, 6), stone(), [0, .2, 0]); add(g, cyl(1, 1.5, 4.2, 6), cap(), [0, 2.4, 0]); for (const y of [1.2, 2.4, 3.5]) add(g, cyl(1.44 - y * .11, 1.48 - y * .11, .2, 6), copper(), [0, y, 0]);
  const h = group(g, [0, 4.6, 0], 'head'); add(h, cyl(1.45, .95, 2, 10, true), copperIn(), [0, 0, .55], [PI / 2, 0, 0]); add(h, new T.TorusGeometry(1.45, .1, 6, 20), copper(), [0, 0, 1.55]); add(h, cyl(1, 1, 1, 8), stone(), [0, 0, -.5], [PI / 2, 0, 0]); add(h, cyl(.7, 1, .5, 8), cap(), [0, 0, -1.2], [-PI / 2, 0, 0]); add(h, new T.TorusGeometry(1.18, .035, 4, 20), light, [0, 0, 1.28]).castShadow = false;
  for (let i = 0; i < 5; i++) add(h, new T.ConeGeometry(.07, .5 + (i % 2) * .35, 5), rime(), [(i - 2) * .42, -1.55 + Math.abs(i - 2) * .16, 1.5], [PI, 0, 0]); add(g, cyl(.9, 1.1, .3, 6), white(), [0, 5.75, -.3]);
  const fan = group(h, [0, 0, .75], 'fan'); add(fan, cyl(.22, .22, .3, 8), copper(), [0, 0, 0], [PI / 2, 0, 0]); for (let i = 0; i < 5; i++) { const b = group(fan); b.rotation.z = i * PI * .4; add(b, box(.36, .95, .05, .015), cap(), [0, .6, 0], [0, .5, 0]); } return fan;
}
function sunModel(g, r, m) { add(g, ball(r, 1), m).castShadow = false; add(g, new T.TorusGeometry(r * 1.28, r * .07, 4, 18), copper(), [0, 0, 0], [.5, 0, 0]); add(g, new T.TorusGeometry(r * 1.28, r * .07, 4, 18), copper(), [0, 0, 0], [PI / 2, .6, 0]); }
function engineModel(g, light) {       // a hall of ice and stone, open toward +z. Returns the needle and what turns.
  for (const s of [-1, 1]) { add(g, box(1.8, 5.2, 6, .1), stone(), [s * 2.6, 2.1, 0]); add(g, box(2.1, .3, 6.3, .06), cap(), [s * 2.6, 4.75, 0]); for (let i = 0; i < 4; i++) { add(g, box(.5, 4.4, .3, .05), cap(), [s * 3.55, 2.2, -2.2 + i * 1.45]); add(g, cyl(.16, .16, 5.6, 7), copper(), [s * 3.72, 3, -1.5 + i * 1.45]); } add(g, box(.4, 4.4, .3, .05), copper(), [s * 1.9, 2.1, 3.02]); }
  add(g, box(3.6, 5.2, 1.8, .1), stone(), [0, 2.1, -2.2]); add(g, box(5.4, .5, 5.2, .08), stone(), [0, 5, -.2]); add(g, box(3.7, 1, .9, .06), cap(), [0, 4.55, 2.55]);
  for (let i = 0; i < 5; i++) { add(g, box(4.6 - i * .3, .9 + (i % 2) * .5, .22, .04), cap(), [0, 5.65 + (i % 2) * .25, -2 + i * .95]); } add(g, spikes(16, 1.6, 0, 1.1, 5), rime(), [0, 4.78, 1.6]).scale.set(1, 1, .5); add(g, merge([-1, 1].map(s => [box(1.9, .2, 6, .08), [s * 2.6, 4.98, 0]])), white());
  // Coils along the walls, and the dial over the door: cold at the bottom left, hot at the bottom right
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) add(g, new T.TorusGeometry(.42, .07, 5, 12), copper(), [s * 1.645, .7 + i * .58, -.2], [0, PI / 2, 0]);
  const d = group(g, [0, 4.6, 3.02], 'dial'); add(d, cyl(.62, .66, .12, 20), copper(), [0, 0, 0], [PI / 2, 0, 0]); add(d, cyl(.54, .54, .04, 20), dark(), [0, 0, .06], [PI / 2, 0, 0]); for (let i = 0; i < 9; i++) { const a = -2.2 + i * .55; add(d, box(.03, .1, .02, .004), i < 2 ? glyph() : i > 6 ? mat(HOT, { glow: 1 }) : cap(), [Math.sin(a) * .44, Math.cos(a) * .44, .085], [0, 0, -a]); }
  const needle = group(d, [0, 0, .1], 'needle'); add(needle, pointer(.4), light); add(d, cyl(.07, .07, .06, 8), copper(), [0, 0, .1], [PI / 2, 0, 0]);
  const cage = group(g, [0, 1.25, -.9], 'cage'); for (let i = 0; i < 6; i++) { const a = i * PI / 3; add(cage, box(.06, 1.5, .06, .01), copper(), [Math.sin(a) * .52, 0, Math.cos(a) * .52]); } for (const y of [-.72, .72]) add(cage, new T.TorusGeometry(.52, .06, 5, 16), copper(), [0, y, 0], [PI / 2, 0, 0]); add(cage, cyl(.5, .8, .5, 8), stone(), [0, -1, 0]); add(cage, cyl(.05, .05, 2.9, 6), copper(), [0, 2.15, 0]); for (const a of [0, PI / 2]) add(cage, box(1.06, .07, .07, .015), copper(), [0, .72, 0], [0, a, 0]); add(cage, cyl(.05, .09, .46, 6), copper(), [0, -.53, 0]); add(cage, cyl(.17, .06, .1, 8), copper(), [0, -.32, 0]);       // it hangs from the ceiling, over a stand for the sun
  return { needle, cage };
}
const pointer = h => { const q = new T.ConeGeometry(.045, h, 4); q.translate(0, h / 2 - .04, 0); return q; };
function bowlModel(g) {       // a drum with a wide dish, and rays cut around it
  add(g, cyl(.95, 1.05, .45, 12), stone(), [0, .15, 0]); add(g, cyl(.95, .35, .4, 14, true), copperIn(), [0, .56, 0]); add(g, new T.TorusGeometry(.95, .055, 5, 24), copper(), [0, .76, 0], [PI / 2, 0, 0]); add(g, cyl(.4, .4, .08, 12), dark(), [0, .42, 0]);
  for (let i = 0; i < 12; i++) { const a = (i + .5) * PI / 6; add(g, box(.05, i % 2 ? .2 : .32, .04, .008), glyph(), [Math.sin(a) * .966, .15, Math.cos(a) * .966], [-.216, a, 0, 'YXZ']); }
}
function sledModel(g) {       // long runners and three round moulds. One has held a sun, the one marked with Gloamwold's closed eye; the other two still have their padding
  for (const s of [-1, 1]) { add(g, loft([[-2.2, .12, .14, .03], [1.6, .12, .14, .03], [2.4, .1, .12, .03, .5]]), copper(), [s * .8, .08, 0]); for (const z of [-1.5, 0, 1.4]) add(g, box(.1, .42, .1, .02), copper(), [s * .78, .34, z]); } add(g, box(1.8, .14, 4, .04), stone(), [0, .58, -.1]);
  const felt = mat('#c9b48e', { rough: 1, rim: .1 }); for (const z of [-1.4, 0, 1.4]) {
    const gone = z > 1; add(g, cyl(.62, .42, .42, 12, true), gone ? mat('#2a211e', { rough: 1, rim: 0, double: true }) : copperIn(), [0, .84, z]); add(g, new T.TorusGeometry(.62, .06, 5, 16), copper(), [0, 1.05, z], [PI / 2, 0, 0]); add(g, cyl(.46, .44, .05, 12), gone ? mat('#1d1816', { rough: 1, rim: 0 }) : felt, [0, .7, z]);
    if (gone) { add(g, new T.CircleGeometry(.66, 9), mat('#1d1816', { rough: 1, rim: 0 }), [0, .656, 1.24], [-PI / 2, 0, .2]); } else for (let i = 0; i < 6; i++) { const a = i * PI / 3; add(g, box(.24, .32, .07, .025), felt, [Math.sin(a) * .47, .88, z + Math.cos(a) * .47], [.44, a, 0]).rotation.order = 'YXZ'; }
    for (const s of [-1, 1]) { const p = group(g, [s * .91, .6, z]); p.rotation.y = s * PI / 2; add(p, box(.5, .3, .05, .02), copper()); if (gone) { add(p, new T.TorusGeometry(.12, .018, 4, 12, PI), glyph(), [0, .05, .035], [0, 0, PI]); for (const a of [-.6, 0, .6]) add(p, box(.018, .07, .02, .004), glyph(), [Math.sin(a) * .17, .05 - Math.cos(a) * .15, .035], [0, 0, a]); } }
  }
  add(g, box(1.6, .06, .5, .025), white(), [.05, .67, -.72]); add(g, loft([[-.35, .1, .1, .03], [0, .1, .1, .03], [1.6, .08, .08, .02, .3]]), copper(), [0, .5, 2.1]);
}
function slateModel(g) {       // four worlds and their lines, and a fifth mark that was cut later
  add(g, box(1.05, 1.2, .16, .05), stone(), [0, .77, 0], [-.25, 0, 0]); add(g, cyl(.55, .65, .3, 8), cap(), [0, .15, 0]); const q = glyph(), f = group(g, [0, .79, .085]); f.rotation.x = -.25;
  for (const [x, y, r] of [[-.1, .28, .045], [-.3, .05, .05], [.12, -.02, .055], [-.13, -.28, .045]]) add(f, new T.OctahedronGeometry(r, 0), q, [x, y, 0]); for (const [x, y, l, a] of [[-.2, .165, .22, .85], [-.09, .015, .32, -.16], [0, -.15, .27, .8]]) add(f, box(l, .022, .02, .004), q, [x, y, 0], [0, 0, a]);
  const late = mat(HOT, { glow: .8 }); add(f, new T.TorusGeometry(.06, .013, 4, 7), late, [.36, .3, 0]); for (let i = 0; i < 6; i++) { const a = i * 1.047 + .2; add(f, box(.05, .014, .02, .003), late, [.36 + Math.cos(a) * .115, .3 + Math.sin(a) * .115, 0], [0, 0, a + (i % 2) * .22]); }
}
function armModel(g, reach = 1) {       // a crane arm that ends in a hand: two fingers and a thumb. Points toward -x. Returns the hand and its fingers.
  const shell = mat('#d9dee6', { rough: .4, metal: .1, rim: .3 }), deep = mat('#76828f', { rough: .5, metal: .3 });
  add(g, cyl(.55, .75, .5, 8), stone(), [0, .15, 0]); add(g, cyl(.3, .42, 1.3, 8), copper(), [0, .95, 0]); add(g, ball(.36), deep, [0, 1.7, 0]);
  const up = group(g, [0, 1.7, 0]); up.rotation.z = .5; add(up, loft([[.2, .34, .34, .08], [.5, .44, .44, .1], [2.6 * reach, .3, .3, .07]]), shell, [0, 0, 0], [0, -PI / 2, 0]); add(up, ball(.28), deep, [-2.75 * reach, 0, 0]);
  const low = group(up, [-2.75 * reach, 0, 0]); low.rotation.z = .62; add(low, loft([[.18, .26, .26, .06], [.4, .34, .34, .08], [2.1 * reach, .24, .24, .05]]), shell, [0, 0, 0], [0, -PI / 2, 0]);
  const hand = group(low, [-2.3 * reach, 0, 0], 'palm'); hand.rotation.z = .5; add(hand, cyl(.24, .3, .3, 10), deep, [.05, 0, 0], [0, 0, PI / 2]); add(hand, ball(.27), shell, [-.2, 0, 0]).scale.set(1.15, .75, 1.1);
  const fingers = [[-.13, .1, 0], [.13, .1, 0], [0, -.2, PI]].map(([z, y, turn]) => { const f = group(hand, [-.38, y * .8, z]); f.rotation.set(turn, 0, .35); add(f, ball(.09, 0), deep); add(f, loft([[.02, .13, .13, .035], [.38, .1, .1, .03]]), shell, [0, 0, 0], [0, -PI / 2, 0]); const t = group(f, [-.42, 0, 0]); t.rotation.z = .75; add(t, ball(.07, 0), deep); add(t, loft([[.02, .11, .11, .03], [.3, .06, .06, .015], [.42, .02, .02, .004]]), shell, [0, 0, 0], [0, -PI / 2, 0]); return { f, t }; });
  add(up, merge([.8, 1.5, 2.1].map((x, i) => [new T.ConeGeometry(.05, .5 - i * .1, 5), [-x * reach, -.38 + i * .05, 0], [PI, 0, 0]])), rime()); return { hand, fingers };
}
function thawedModel(g) {       // a wall with a sun, and rows of writing under it
  add(g, box(1.3, 2.1, .14, .03), cap(), [0, 1.1, -.18]); const cuts = [], rnd = random(77); for (let r = 0; r < 5; r++) for (let x = -.5; x < (r === 4 ? .15 : .5); x += .11) { if (rnd() < .14) continue; const a = rnd(); if (a < .8) cuts.push([new T.BoxGeometry(.018, .1, .03), [x, 1.12 - r * .17, -.1]]); if (a > .25) cuts.push([new T.BoxGeometry(.065, .018, .03), [x, 1.12 - r * .17 + (rnd() - .5) * .08, -.1], [0, 0, (rnd() - .5) * .8]]); } add(g, merge(cuts), dark());
  const hot = mat(HOT, { glow: 1 }); add(g, new T.TorusGeometry(.17, .025, 4, 18), hot, [0, 1.62, -.1]); for (let i = 0; i < 8; i++) add(g, box(.09, .025, .03, .004), hot, [Math.cos(i * PI / 4) * .28, 1.62 + Math.sin(i * PI / 4) * .28, -.1], [0, 0, i * PI / 4]);
}
const hot = (k = 1.2, id = '') => mat(HOT, { glow: k, rough: .8, id: 'coal' + id });
export const MACHINES = {
  emberwell(g) { wellModel(g, hot()); }, hearth(g) { hearthModel(g, hot()); flameModel(g, 1.05, 1).k.value = 1; }, chillstack(g) { stackModel(g, glyph()); }, engine(g) { const { needle, cage } = engineModel(g, mat('#ffffff', { glow: .6 })); needle.rotation.z = -1.9; sunModel(group(cage), .3, mat(SUN, { glow: 1.5 })); },
  sunbowl: bowlModel, sunsled: sledModel, fifth: slateModel, liftarm(g) { const c = group(g, [1.6, 0, 0]); armModel(c, .8); }, thawed(g) { thawedModel(g); add(g, box(1.6, .3, .7, .04), stone(), [0, 0, 0]); },
};
// Flames: a few cones of light that lick upward. k: how high they burn
function flameModel(g, y, size) {
  const k = { value: 0 }, m = shader('attribute float up;varying float h;varying vec3 n,v;uniform float uTime,k;void main(){h=up;vec3 p=position;float id=floor(p.x*3.+p.z*5.);p.y*=k*(1.+.22*sin(uTime*9.+id*2.));p.x+=sin(uTime*7.+up*5.+id)*.09*up;p.z+=cos(uTime*6.+up*4.+id)*.09*up;vec4 m=modelViewMatrix*vec4(p,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
    'varying float h;varying vec3 n,v;uniform float k;void main(){float f=pow(abs(dot(normalize(n),v)),.8);vec3 c=mix(vec3(1.,.85,.45),vec3(1.,.36,.08),smoothstep(.1,.9,h));gl_FragColor=vec4(c,(1.-h*h)*f*.75*min(1.,k*2.));\n#include <colorspace_fragment>\n}', { k }, { side: T.DoubleSide, blending: T.AdditiveBlending });
  const geo = merge([[0, 0, .3, 1.25], [.24, .1, .2, .85], [-.2, .18, .2, .95], [.04, -.26, .19, .75]].map(([x, z, r, h]) => [new T.ConeGeometry(r * size, h * size, 7, 4, true), [x * size, h * size / 2, z * size]])), p = geo.attributes.position; geo.setAttribute('up', new T.Float32BufferAttribute([...Array(p.count)].map((_, i) => clamp(p.getY(i) / (1.2 * size))), 1));
  const q = add(g, geo, m, [0, y, 0]); q.frustumCulled = false; return { q, k };
}

export function buildWorks(scene, heat, lift) {
  const found = [], still = group(scene, [0, 0, 0], 'masonry'), seen = (id, p, up, o) => { const t = { id, x: p.x, y: p.y + up, z: p.z, ...o }; found.push(t); return t; };
  // --- The ember well, and a hearth and a stack for every valley
  const glow = hot(1.3, 'well'), wg = group(scene, [EMBERS.x, EMBERS.y, EMBERS.z], 'emberwell'); wellModel(wg, glow); bake(wg); seen('emberwell', EMBERS, .8);
  const valleys = Object.fromEntries(IDS.map(id => {
    const v = VALLEYS[id], s = v.stack, coal = hot(.03, id), light = mat('#8fe6ff', { glow: 1, id: 'stack' + id }), g = group(scene, [v.x, v.y, v.z], 'hearth'), t = group(scene, [s.x, s.y, s.z], 'chillstack'); hearthModel(g, coal); bake(g); const fire = flameModel(g, 1.05, 1); const fan = stackModel(t, light); condense(t); t.rotation.y = Math.atan2(...s.dir);
    return [id, { coal, light, fan, fire, spin: 0, v: 0, hearth: seen('hearth', v, 1.05, { key: id }), stack: seen('chillstack', s, 2.6, { key: id }), last: 0 }];
  }));
  // --- The winter engine, with the last sun in its cage and a sheet of ice over the door
  const eg = group(scene, [ENGINE.x, ENGINE.y, ENGINE.z], 'engine'), dial = mat('#ffffff', { glow: .7, id: 'dial' }), { needle, cage } = engineModel(eg, dial); condense(eg); const face = seen('engine', ENGINE, 2.1); face.z = ENGINE.z + 2.6; const sunny = mat(SUN, { glow: 1.7, id: 'last-sun' }), caged = group(cage), put = group(scene, [BOWL.x, BOWL.y + .98, BOWL.z], 'sun'); sunModel(caged, .3, sunny); sunModel(put, .42, sunny);
  const pane = mat('#a9d4f0', { rough: .08, metal: .05, rim: .8, glow: .1, id: 'seal' }); pane.transparent = true; pane.alphaToCoverage = false; pane.opacity = .82; const sheet = group(scene, [seal.x, ENGINE.y - .3, seal.z], 'seal'); add(sheet, loft([[0, 3.5, .8, .2], [1.6, 3.3, .6, .16, .05], [3.1, 3.4, .5, .14], [4.3, 3.5, .7, .2, .05]]), pane, [0, 0, 0], [-PI / 2, 0, 0]);
  const take = { x: CAGE.x, y: CAGE.y, z: CAGE.z + .5 };
  // --- The sun bowl, and light that streams from it
  const sg = group(still, [BOWL.x, BOWL.y, BOWL.z], 'sunbowl'); bowlModel(sg); sg.rotation.y = RUIN.yaw; seen('sunbowl', BOWL, .7);
  const halo = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([0, 0, 0], 3)), shader('uniform float px;void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(560.,5.*px/-m.z);}', 'uniform float k;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,.84,.5,pow(max(0.,1.-r),2.4)*k);\n#include <colorspace_fragment>\n}', { px: { value: 800 }, k: { value: 0 } }, { blending: T.AdditiveBlending })); halo.frustumCulled = false; scene.add(halo);
  // --- The rest
  const place = (id, p, model, turn, up) => { const g = group(still, [p.x, p.y, p.z], id); model(g); g.rotation.y = turn; return seen(id, p, up); };
  place('fifth', SLATE, slateModel, .15, .85); place('sunsled', SLED, sledModel, SLED.yaw, .8); bake(still);
  const ag = group(scene, [ARM.x, ARM.y, ARM.z], 'liftarm'), arm = armModel(ag); condense(ag); seen('liftarm', ARM, 1.4); let shake = 0;
  // --- A cave under a slab of old ice
  const cg = group(scene, [CAVE.x, CAVE.y, CAVE.z], 'cave'); cg.rotation.y = CAVE.yaw; { const q = group(cg), rock = mat('#7f8a9a', { rough: .95, rim: .2 }), b = (x, y, z, w, h, d, t) => add(q, loft([[-d / 2, w * .8, h * .85, .2], [-d * .1, w, h, .25], [d / 2, w * .9, h * .92, .2]]), rock, [x, y, z], [0, t, 0]); b(-1.35, 1.2, 0, 1.2, 3.2, 2.1, .1); b(1.35, 1.15, 0, 1.2, 3.1, 2.1, -.12); b(0, 1.3, -.85, 2.4, 3.2, .9, 0); b(0, 2.95, -.05, 3.7, 1, 2.3, .05); add(q, box(2.2, .3, 1.6, .05), stone(), [0, -.02, .1]); add(q, ball(1, 1), white(), [0, 3.4, -.1]).scale.set(1.9, .28, 1.1); bake(q); }
  const inner = group(cg, [0, .1, -.12]); thawedModel(inner); bake(inner); const old = pane.clone(); old.onBeforeCompile = pane.onBeforeCompile; old.customProgramCacheKey = pane.customProgramCacheKey; old.color.set('#7fb2dc'); old.opacity = .93; const lump = group(cg, [0, -.1, .95], 'oldice'); add(lump, loft([[0, 2.3, 1, .25], [1, 2, .85, .22, .04], [2, 1.9, .8, .22], [2.75, 2, .9, .25, -.05]]), old, [0, 0, 0], [-PI / 2, 0, 0]);
  const words = seen('thawed', { x: CAVE.x + Math.sin(CAVE.yaw) * .4, y: CAVE.y, z: CAVE.z + Math.cos(CAVE.yaw) * .4 }, 1.2, { on: false });
  // --- The ridge that shelters the high shelf, and the stepping stones in the gap: columns with a violet mark on top and on the side that faces the edge
  rock(scene, ridge, mat('#7f8a9a', { rough: .95, rim: .2 }), 5); for (const s of [-1, 1]) add(scene, ball(1, 1), white(), [ridge.x, ridge.y1 - .15, ridge.z + s * 1.4]).scale.set(.75, .3, 1.7);
  const columns = RISERS.map((p, i) => { const g = group(scene, [p.x, 0, p.z], 'riser'), q = group(g), h = p.y - GAP.y + 1.5; add(q, cyl(p.r * .8, p.r * .92, h, 8), stone(), [0, -h / 2 - .1, 0]); add(q, cyl(p.r, p.r * .86, .26, 8), cap(), [0, -.13, 0]); add(q, new T.TorusGeometry(p.r * .86, .05, 4, 8), copper(), [0, -.75, 0], [PI / 2, 0, 0]); bake(q); return { g, top: mark(g, [0, .015, 0], [-PI / 2, 0, 0], .8, 'riser' + i), side: mark(g, [-p.r * .86, -.48, 0], [0, -PI / 2, 0], .36, 'riserside' + i) }; });
  // --- Sparks over every fire
  const FIRES = [EMBERS, ...IDS.map(id => VALLEYS[id])], burn = { value: FIRES.map((_, i) => i ? 0 : 1) }, sp = new T.BufferGeometry(), rnd = random(12), at = [], which = []; FIRES.forEach((f, i) => { for (let n = 0; n < 22; n++) { at.push(f.x + (rnd() - .5) * 1.1, f.y + (i ? 1.1 : .6) + rnd() * 2.6, f.z + (rnd() - .5) * 1.1); which.push(i); } }); sp.setAttribute('position', new T.Float32BufferAttribute(at, 3)); sp.setAttribute('fire', new T.Float32BufferAttribute(which, 1));
  const base0 = FIRES.map((f, i) => f.y + (i ? 1.1 : .6)), sparks = new T.Points(sp, shader(`attribute float fire;uniform float uTime,burn[4],foot[4];varying float k;void main(){int i=int(fire+.5);vec3 p=position;float f=foot[i],u=mod(p.y-f+uTime*(.7+fract(p.x*9.)*.6),2.6)/2.6;p.y=f+u*2.6;p.x+=sin(uTime*1.7+position.z*9.+u*4.)*.3*u;p.z+=cos(uTime*1.4+position.x*9.+u*4.)*.3*u;k=burn[i]*(1.-u);vec4 m=viewMatrix*vec4(p,1.);gl_PointSize=min(9.,34./-m.z);gl_Position=projectionMatrix*m;}`, 'varying float k;void main(){vec2 p=abs(gl_PointCoord-.5);if(p.x+p.y>.5||k<.02)discard;gl_FragColor=vec4(1.,.62,.22,k);\n#include <colorspace_fragment>\n}', { burn, foot: { value: base0 } }, { blending: T.AdditiveBlending })); sparks.frustumCulled = false; scene.add(sparks);

  // --- Base
  const pod = group(scene, [BASE.x, BASE.y, BASE.z], 'pod'), base = podModel(pod); let opened = 0, open = 0, melted = 0, level = 1; const spot = new T.Vector3();
  const w = {
    found, valleys, pod, take, lid: 0, door: false, sunAt: spot, held: null,       // door: has the old ice in front of the cave been melted? held: the sun in ERIS's hand
    grasp() { shake = 3.4; }, hearth: id => valleys[id].hearth, stack: id => valleys[id].stack,
    update(dt, clock, deployed, { h, pixels, night }) {
      glow.emissiveIntensity = 1.2 + Math.sin(clock * 2.3) * .15 + Math.sin(clock * 5.1) * .08;
      IDS.forEach((id, i) => {
        const v = valleys[id], k = heat.warm[id], lit = heat.lit[id] ? 1 : 0, wind = heat.wind(id), breath = id === 'east' && !heat.healed && gust(heat.time) === 0 ? .25 : 1; v.last += (lit - v.last) * Math.min(1, dt * 1.5);
        v.coal.emissiveIntensity = .03 + v.last * (1.3 + Math.sin(clock * 3.1 + i) * .2); v.fire.k.value = v.last * (.9 + Math.sin(clock * 4.3 + i * 2) * .08); v.fire.q.visible = v.last > .02; burn.value[i + 1] = v.last;
        v.v += ((heat.healed ? 0 : 1 - k) * (.12 + .88 * wind) * 9 - v.v) * Math.min(1, dt * 2.2); v.spin += v.v * dt; v.fan.rotation.z = v.spin; v.light.emissiveIntensity = (heat.healed ? 0 : 1 - k) * (.25 + wind * breath * 1.4);
      });
      open += ((heat.open ? 1 : 0) - open) * Math.min(1, dt * .9); if (heat.open && open > .97) open = 1; sheet.scale.set(1, Math.max(.01, 1 - open), 1 - open * .5); sheet.visible = open < .98; seal.off = open > .6;
      const cold = heat.sun === 'in' ? 0 : 1; level += ((cold ? 0 : 1) - level) * Math.min(1, dt * .6); needle.rotation.z = lerp(2, -1.9, level) + Math.sin(clock * 11) * .02 * level; dial.color.set('#8fe6ff').lerp(new T.Color(HOT), level); dial.emissive.copy(dial.color);
      caged.visible = heat.sun === 'in'; put.visible = heat.healed; caged.rotation.y = put.rotation.y = clock * .5; put.position.y = BOWL.y + 1.02 + Math.sin(clock * 1.1) * .06; sunny.emissiveIntensity = 1.7 + Math.sin(clock * 1.3) * .15;
      if (heat.sun === 'in') spot.set(CAGE.x, CAGE.y, CAGE.z); else if (heat.healed) spot.copy(put.position); else if (w.held) w.held.getWorldPosition(spot); halo.position.copy(spot); halo.material.uniforms.px.value = h * (pixels || 1); halo.material.uniforms.k.value = (heat.sun === 'in' ? .25 + .3 * open : heat.healed ? .75 : .55) * (.7 + night * .4);
      columns.forEach((c, i) => { const s = lift.s[i], k = s.on ? .5 + .5 * Math.min(1, s.k * 2) : s.k * .4; c.g.position.y = risers[i].y1; c.top.set(k, clock + i); c.side.set(k, clock + i); });
      melted = clamp(melted + (w.door ? dt / 2.6 : -9)); lump.scale.set(1 - melted * .35, Math.max(.01, 1 - smooth(0, 1, melted)), 1 - melted * .5); lump.visible = melted < 1; frost.off = melted > .7; words.on = melted > .7;
      shake = Math.max(0, shake - dt); const grip = smooth(0, .8, shake) * smooth(3.4, 2.5, shake); arm.fingers.forEach(({ f, t }) => { f.rotation.z += (.35 + grip * .35 - f.rotation.z) * Math.min(1, dt * 5); t.rotation.z += (.75 + grip * .5 - t.rotation.z) * Math.min(1, dt * 5); });
      opened += Math.sign(deployed - opened) * Math.min(Math.abs(deployed - opened), dt / 3.2); base(clamp(opened), clock, w.lid); dome.off = opened < .5;
    },
    built: () => opened >= 1, fold(k) { opened = k; }, settle() { opened = 1; if (w.door) melted = 1; },
    ready() { open = heat.open ? 1 : 0; level = heat.sun === 'in' ? 1 : 0; for (const id of IDS) valleys[id].last = heat.lit[id] ? 1 : 0; seal.off = open > .6; if (w.door) melted = 1; },
  };
  return w;
}
// What ERIS carries in its hand: an ember, or the last sun
export function buildCarry(scene, eris) {
  const hand = eris.root.getObjectByName('hand'), core = mat('#ffb15c', { glow: 1.6, id: 'ember' }), ember = group(hand, [0, -.05, .055], 'ember'), sun = group(hand, [0, -.02, .19], 'held-sun'); add(ember, new T.DodecahedronGeometry(.062, 0), core).castShadow = false; sunModel(sun, .13, mat(SUN, { glow: 1.7, id: 'held-sun' }));
  const light = new T.PointLight('#ff9a4d', 0, 9, 1.5), hotC = new T.Color('#ffb15c'), cool = new T.Color('#8a2a16'), at = new T.Vector3(); scene.add(light); let k = 0;
  // An ember that ERIS let go of: it falls into the snow and goes out there
  const spent = mat('#ffb15c', { glow: 1.6, id: 'ember-spent' }), fallen = group(scene, [0, 0, 0], 'fallen-ember'), fall = { t: 9, v: 0, floor: 0, heat: 1 }, OUT = 1.6; add(fallen, new T.DodecahedronGeometry(.062, 0), spent).castShadow = false; fallen.visible = false;       // OUT: seconds until it is gone
  // Sparks the wind tears off an ember
  const N = 26, bits = [...Array(N)].map(() => ({ t: 1, p: new T.Vector3(), v: new T.Vector3() })), torn = new T.InstancedMesh(new T.OctahedronGeometry(.022, 0), new T.MeshBasicMaterial({ color: '#ffb05a' }), N), M = new T.Matrix4(); torn.frustumCulled = false; torn.visible = false; scene.add(torn); let due = 0;
  return {
    // heat: how hot it still was. floor: the height of the ground under it
    drop(heat, floor) { ember.getWorldPosition(fallen.position); Object.assign(fall, { t: 0, v: 0, floor: floor + .04, heat }); },
    sun, update(dt, clock, heat, shown = true, wind = 0, dir = [0, 1]) {       // wind: how much of it reaches the ember, blowing along dir
      const has = heat.ember > 0, held = heat.sun === 'held'; ember.visible = has && !held && shown; sun.visible = held; sun.rotation.y = clock; core.color.lerpColors(cool, hotC, heat.ember); core.emissive.copy(core.color); core.emissiveIntensity = .5 + heat.ember * 1.3 + Math.sin(clock * 9) * .1; const want = held ? 9 : has ? 1.2 + heat.ember * 4 : 0; k += (want - k) * Math.min(1, dt * 6);
      hand.getWorldPosition(at); light.position.copy(at); light.position.y += .25; light.intensity = k; light.color.set(held ? '#ffd9a0' : '#ff9a4d');
      if (has && wind > .1) { due += dt * 55 * wind; light.intensity *= .7 + .3 * Math.sin(clock * 31); } else due = 0;
      fallen.visible = fall.t < OUT; if (fallen.visible) {
        const p = fallen.position; fall.v -= 9.8 * dt; p.y = Math.max(fall.floor, p.y + fall.v * dt); if (p.y <= fall.floor) fall.t += dt; else fallen.rotation.x += dt * 5;       // it only cools once it lies in the snow
        const hot = fall.heat * clamp(1 - fall.t / OUT * 1.4); spent.color.lerpColors(cool, hotC, hot); spent.emissive.copy(spent.color); spent.emissiveIntensity = hot * 1.8; fallen.scale.setScalar(Math.max(.01, 1 - smooth(OUT * .6, OUT, fall.t)));
      }
      let any = false; bits.forEach((b, i) => {
        if (b.t >= 1 && due >= 1) { due--; b.t = 0; b.p.copy(at); b.v.set(dir[0] * 5 + Math.random() - .5, .3 + Math.random() * 1.2, dir[1] * 5 + Math.random() - .5); }
        if (b.t < 1) { any = true; b.t += dt * 2; b.p.addScaledVector(b.v, dt); } torn.setMatrixAt(i, M.makeScale(...Array(3).fill(Math.max(.0001, 1 - b.t))).setPosition(b.p));
      }); due = Math.min(due, 2); torn.visible = any; torn.instanceMatrix.needsUpdate = true;
    },
  };
}
