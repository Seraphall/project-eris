// The coast's machines: call horns, answering stones, the sand mirror, the beacon, the barge and the rest. Also the base.
import * as T from 'three';
import ERIS from '../eris.js';
import { clamp, lerp, smooth } from '../level.js';
import { bake, condense, merge } from '../living.js';
import { podModel } from '../waterworks.js';
import { buildNiche } from '../listening.js';
import { drawGust } from '../gustview.js';
import { BARGE, BASE, BEACON, BLOWHOLES, COVES, EAR, MIRROR, RING, RUIN, SLAB, SLATE, STONES, SUNK, TALLY, dome, heightAt } from './level.js';
import { BEAT, DEEP } from './calls.js';
import { NOTE, holdRing, sendRing, stepRings } from './flora.js';

const { mat, shader, add, group, loft, box, cyl } = ERIS, PI = Math.PI, ADD = { side: T.DoubleSide, blending: T.AdditiveBlending };
const stone = () => mat('#6d767f', { rough: .9, rim: .2, pulse: true }), cap = () => mat('#a5adb0', { rough: .9, rim: .2, pulse: true }), green = () => mat('#5f9f93', { rough: .5, metal: .35, rim: .35 }), greenIn = () => mat('#3f7a74', { rough: .5, metal: .35, rim: .2, double: true }), glyph = () => mat('#ffd08a', { glow: 1.1 }), dark = () => mat('#30363d', { rough: 1, rim: 0 });
const lampOf = (note, id = '') => mat(NOTE[note].colour, { glow: 1.1, id: 'note' + id });
const BANDS = [.62, 1.12, 1.62], BOWLS = [[1.05, 1.35], [.74, 2.6], [.46, 3.65]];       // heights of a stone's bands, and radius and height of a horn's bowls: low notes at the bottom

// --- Models, shared with the collection log and the ecodome
function hornModel(g, lamp, { deep = false } = {}) {       // lamp(note) is the glow of one bowl. The band around a bowl follows its slope, a finger thicker, and is a solid piece so no gap shows from any side. Returns the bowls, lowest first.
  add(g, cyl(.75, .95, .7, 6), stone(), [0, .15, 0]); add(g, cyl(.16, .34, 4.2, 6), cap(), [0, 2.4, 0]); add(g, new T.OctahedronGeometry(.16, 0), glyph(), [0, 4.62, 0]);
  const all = BOWLS.map(([r, y], n) => { const b = group(g, [0, y, 0], 'bowl'); add(b, cyl(r, r * .3, r * .62, 10, true), greenIn(), [0, r * .1, 0]); add(b, new T.TorusGeometry(r, .055, 5, 18), green(), [0, r * .41, 0], [PI / 2, 0, 0]); add(b, cyl(r * .75, r * .48, r * .24, 10), lamp(n), [0, r * .05, 0]).castShadow = false; add(b, cyl(r * .84, r * .7, .05, 10), lamp(n), [0, r * .27, 0]).castShadow = false; return b; });
  if (deep) { const b = group(g, [0, .55, 0], 'bowl'); add(b, cyl(1.65, .9, .55, 12, true), greenIn(), [0, 0, 0]); add(b, new T.TorusGeometry(1.65, .08, 5, 22), green(), [0, .28, 0], [PI / 2, 0, 0]); add(b, cyl(1.54, 1.31, .17, 12), lamp(DEEP), [0, .08, 0]).castShadow = false; add(b, cyl(1.53, 1.3, .05, 12), lamp(DEEP), [0, .16, 0]).castShadow = false; all.push(b); } return all;
}
function stoneModel(g, lamp, crown) {
  add(g, merge([[cyl(.34, .42, 2.3, 6), [0, .85, 0]], [cyl(.2, .26, 1.5, 6), [.36, .3, .16], [.05, .4, -.06]], [cyl(.16, .22, 1.1, 6), [-.32, .2, .22], [.06, .2, .06]]]), stone()); add(g, cyl(.38, .36, .12, 6), cap(), [0, 2.02, 0]);
  BANDS.forEach((y, n) => { add(g, cyl(.405 - n * .012, .41 - n * .012, [.24, .16, .08][n], 6), lamp(n), [0, y, 0]).castShadow = false; }); add(g, new T.OctahedronGeometry(.13, 0), crown, [0, 2.24, 0]);
}
function mirrorModel(g) {       // a round plate of sand on a drum. Returns the figure the sand makes, and four marks for the four notes.
  add(g, cyl(.95, 1.05, .5, 14), stone(), [0, .2, 0]); add(g, new T.TorusGeometry(.93, .07, 5, 26), green(), [0, .5, 0], [PI / 2, 0, 0]); add(g, cyl(.9, .9, .06, 26), mat('#efdcb2', { rough: 1 }), [0, .46, 0]);
  const u = { r: { value: .5 }, wide: { value: .1 }, k: { value: 0 }, c: { value: new T.Color('#ffe27a') } }, plate = add(g, new T.CircleGeometry(.86, 36), shader('varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    'varying vec2 p;uniform float uTime,r,wide,k;uniform vec3 c;float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5);}void main(){float d=length(p)+sin(atan(p.y,p.x)*24.+uTime*30.)*.008,g=h(floor(p*70.)+floor(uTime*18.)*k*.13),e=smoothstep(wide,wide*.45,abs(d-r));vec3 s=mix(vec3(.72,.6,.42),vec3(.3,.23,.17),e*k)*(.86+g*.28);s=mix(s,c*1.05,e*k*(.55+.45*g));gl_FragColor=vec4(s,1.);\n#include <colorspace_fragment>\n}', u, { transparent: false, depthWrite: true }), [0, .5, 0], [-PI / 2, 0, 0]);
  const marks = [0, 1, 2, 3].map(i => { const m = mat('#ffd08a', { glow: .1, id: 'sandmark' + i }); add(g, box(.12 + i * .1, .1, .1, .02), m, [Math.sin((i - 1.5) * .55) * 1.02, .4, Math.cos((i - 1.5) * .55) * 1.02], [0, (i - 1.5) * .55, 0]); return m; }); return { u, plate, marks };
}
function beaconModel(g, lamp, sunny) {       // 15 metres tall, with a ring of six horns under the light
  add(g, cyl(2.3, 2.9, 1.2, 8), stone(), [0, .2, 0]); add(g, cyl(2.05, 2.25, .3, 8), cap(), [0, .95, 0]); add(g, cyl(1.05, 1.75, 9.4, 8), stone(), [0, 5.7, 0]); for (const y of [3.2, 5.8, 8.2]) add(g, cyl(1.68 - y * .058, 1.72 - y * .058, .22, 8), cap(), [0, y, 0]);
  for (let i = 0; i < 26; i++) { const a = i * .5, y = 1.7 + i * .29, r = 1.82 - y * .072; add(g, box(.3, .09, .08, .01), glyph(), [Math.sin(a) * r, y, Math.cos(a) * r], [0, a, .35]); }
  add(g, cyl(1.9, 1.15, .7, 8), cap(), [0, 10.6, 0]); add(g, cyl(1.95, 1.95, .14, 8), green(), [0, 11, 0]);
  const horns = [0, 1, 2, 3, 4, 5].map(i => { const a = i * PI / 3 + PI / 6, h = group(g, [Math.sin(a) * 1.25, 9.7, Math.cos(a) * 1.25], 'mouth'); h.rotation.y = a; add(h, cyl(.72, .22, 1.3, 10, true), greenIn(), [0, 0, .5], [PI / 2, 0, 0]); add(h, new T.TorusGeometry(.72, .06, 5, 16), green(), [0, 0, 1.15]); add(h, cyl(.5, .5, .04, 12), lamp, [0, 0, .62], [PI / 2, 0, 0]).castShadow = false; return h; });
  for (let i = 0; i < 8; i++) { const a = i * PI / 4; add(g, box(.12, 2.5, .12, .02), green(), [Math.sin(a) * 1.25, 12.3, Math.cos(a) * 1.25]); } add(g, cyl(.25, 1.6, 1, 8), green(), [0, 14.1, 0]); add(g, new T.OctahedronGeometry(.2, 0), glyph(), [0, 14.8, 0]);
  add(g, new T.IcosahedronGeometry(.72, 1), sunny, [0, 12.3, 0]).castShadow = false; return horns;
}
function slateModel(g) {
  add(g, box(.9, 1.15, .16, .05), stone(), [0, .75, 0], [-.25, 0, 0]); add(g, cyl(.5, .6, .3, 8), cap(), [0, .15, 0]); const q = glyph(), f = group(g, [0, .77, .1]); f.rotation.x = -.25;
  for (const [x, y, r] of [[0, .25, .045], [-.22, .02, .05], [.2, -.05, .085], [-.05, -.28, .05]]) add(f, new T.OctahedronGeometry(r, 0), q, [x, y, 0]); add(f, box(.4, .025, .02, .004), q, [-.01, -.015, 0], [0, 0, -.16]); add(f, box(.26, .025, .02, .004), q, [.08, -.17, 0], [0, 0, .75]);
  for (const r of [.13, .18]) add(f, new T.TorusGeometry(r, .012, 4, 12), q, [.2, -.05, 0]); for (const y of [-.37, -.42]) for (let i = -1; i < 2; i++) add(f, new T.TorusGeometry(.055, .01, 4, 6, PI), q, [-.05 + i * .11, y, 0]);       // two rings around the third world, waves under the fourth
}
function bargeModel(g) {
  const hull = mat('#7d7468', { rough: .9, rim: .15, pulse: true }), h = group(g, [0, .55, 0]); h.rotation.set(.1, 0, .06); h.rotation.order = 'YXZ'; add(h, loft([[-3.6, 1.5, .9, .3, .25], [-2.4, 2.5, 1.3, .35, 0], [2, 2.6, 1.3, .35, 0], [3.7, 1.1, 1, .3, .35]]), hull, [0, 0, 0], [0, PI / 2, 0]); add(h, box(6.2, .12, 2.75, .03), green(), [-.1, .66, 0]);
  for (const x of [-2, 0, 2]) { add(h, cyl(.85, .85, .8, 12, true), greenIn(), [x, .98, 0]); add(h, new T.TorusGeometry(.85, .07, 5, 18), green(), [x, 1.38, 0], [PI / 2, 0, 0]); add(h, cyl(.8, .8, .04, 12), dark(), [x, .74, 0]); add(h, new T.OctahedronGeometry(.13, 0), glyph(), [x, 1, .86], [0, 0, 0]).scale.set(1, 1.6, .4); }
  add(h, cyl(.07, .1, 2.1, 6), hull, [-3, 1.5, .3], [0, 0, .5]); for (let i = 0; i < 5; i++) add(h, box(.5, .1, .06, .01), dark(), [-2.2 + i * 1.1, -.05, 1.32]);
}
// A barge that never got there: down by the bow, with its load of glass bells spilled over the sand
function sunkModel(g) {
  const hull = mat('#5d6f6c', { rough: .95, rim: .2, pulse: true }), weed = mat('#6d9a5c', { rough: .9, rim: .3 }), bell = mat('#9fe0d8', { rough: .1, glow: .35, rim: .8 }), h = group(g, [0, .35, 0]); h.rotation.set(.16, 0, -.12); add(h, loft([[-2.7, 1.3, .8, .25, .2], [-1.8, 2.2, 1.1, .3], [1.6, 2.2, 1.1, .3], [2.7, .9, .8, .25, .3]]), hull, [0, 0, 0], [0, PI / 2, 0]); add(h, box(3.6, .06, 1.7, .02), dark(), [0, .56, 0]);
  for (const [x, z, k] of [[-1.1, -.3, 1], [-.1, .35, .8], [.9, -.2, 1.1]]) { add(h, new T.SphereGeometry(.4 * k, 9, 6, 0, PI * 2, 0, PI * .55), bell, [x, .62, z]); add(h, new T.TorusGeometry(.4 * k, .04, 4, 14), green(), [x, .6, z], [PI / 2, 0, 0]); } for (const [x, z, a] of [[1.9, 1.7, .9], [-.6, 1.9, 2]]) add(g, new T.SphereGeometry(.38, 9, 6, 0, PI * 2, 0, PI * .55), bell, [x, .25, z], [1.2, a, 0]);
  for (let i = 0; i < 9; i++) add(h, new T.IcosahedronGeometry(.13 + (i % 3) * .05, 0), weed, [-2 + i * .5, .45 - (i % 2) * .5, i % 2 ? 1.12 : -1.05]); const m = group(h, [0, .1, 1.14]); add(m, new T.TorusGeometry(.26, .035, 4, 22, PI * 1.6), glyph(), [0, 0, 0], [0, 0, .95]); for (const s of [-1, 1]) add(m, new T.SphereGeometry(.06, 7, 5), glyph(), [s * .1, .02, 0]);
}
function earModel(g) {       // a dish that only listens. Returns what turns toward the sky.
  add(g, cyl(.6, .8, .35, 8), stone(), [0, .15, 0]); add(g, cyl(.16, .24, 1.1, 6), cap(), [0, .8, 0]); add(g, new T.IcosahedronGeometry(.2, 1), green(), [0, 1.4, 0]); const d = group(g, [0, 1.45, 0], 'dish'); d.rotation.x = -.75;
  for (const [r1, r2, z] of [[1.25, .95, .42], [.95, .5, .17], [.5, .08, .03]]) add(d, cyl(r1, r2, [.3, .22, .08][[1.25, .95, .5].indexOf(r1)], 14, true), greenIn(), [0, 0, z], [PI / 2, 0, 0]); add(d, new T.TorusGeometry(1.25, .07, 5, 22), green(), [0, 0, .57], [0, 0, 0]);
  for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3 + .5; add(d, box(.04, .04, 1.25, .01), cap(), [Math.cos(a) * .55, Math.sin(a) * .55, .85], [Math.sin(a) * .85, -Math.cos(a) * .85, 0]); } add(d, new T.OctahedronGeometry(.13, 0), glyph(), [0, 0, 1.3]); return d;
}
function tallyModel(g) {       // rows of notches that get shorter
  add(g, box(1.3, 2, .14, .03), cap(), [0, 1.05, -.18]); const cuts = [], last = []; [9, 9, 8, 6, 5, 3, 2, 1].forEach((n, r) => { for (let i = 0; i < n; i++) (r === 7 ? last : cuts).push([new T.BoxGeometry(.045, .15, .04), [-.5 + i * .125, 1.85 - r * .22, -.1]]); }); add(g, merge(cuts), dark()); add(g, merge(last), glyph()); add(g, new T.TorusGeometry(.09, .016, 4, 12), glyph(), [.42, .31, -.1]);
}
function ringModel(g) {       // a hoop of stone tilted at the sky, cracked where something came through too fast
  add(g, cyl(.8, .98, .5, 8), stone(), [0, .1, 0]); add(g, cyl(.22, .4, .7, 6), cap(), [0, .6, 0]); const h = group(g, [0, 1.75, 0], 'hoop'); h.rotation.set(-.75, 0, 0); for (let i = 0; i < 12; i++) { if (i === 2) continue; const a = i * PI / 6 + (i === 3 ? .1 : i === 1 ? -.09 : 0); add(h, box(.58, .26, .34, .05), i % 2 ? cap() : stone(), [Math.cos(a) * 1.05, Math.sin(a) * 1.05, i === 1 || i === 3 ? -.07 : 0], [0, 0, a + PI / 2]); if (i !== 1 && i !== 3) add(h, box(.26, .04, .36, .008), glyph(), [Math.cos(a) * .92, Math.sin(a) * .92, 0], [0, 0, a + PI / 2]); }
}
const plain = (n, id = '') => lampOf(n, 'log' + id);
export const MACHINES = {
  horn(g) { hornModel(g, plain); }, stone(g) { stoneModel(g, n => n === 1 ? plain(1) : dark(), mat('#bfffd0', { glow: 1 })); }, sand(g) { const { u, plate } = mirrorModel(g); u.k.value = 1; plate.castShadow = false; }, beacon(g) { beaconModel(g, plain(1), mat('#ffe0a0', { glow: 1.4 })); },
  slate: slateModel, barge: bargeModel, sunk: sunkModel, ear(g) { earModel(g); }, catchring: ringModel, tally(g) { tallyModel(g); add(g, box(1.6, .3, .7, .04), stone(), [0, 0, 0]); },
};

export function buildWorks(scene, calls) {
  const found = [], still = group(scene, [0, 0, 0], 'masonry'), byNote = (id, n) => { const m = lampOf(n, id); m.emissiveIntensity = .1; return m; }, dim = new T.Color('#4a5256');
  const glow = (m, note, k) => { m.color.set(NOTE[note].colour).lerp(dim, .8 * (1 - Math.min(1, k))); m.emissive.set(NOTE[note].colour); m.emissiveIntensity = k * 1.7; };
  // --- Horns. The one on the flats is broken: it can be heard, but its bowls don't light. The sand mirror shows its notes instead.
  const horns = Object.fromEntries(Object.entries(COVES).map(([id, c]) => {
    const g = group(scene, [c.horn.x, c.horn.y, c.horn.z], 'horn'), lamps = [0, 1, 2, 3].map(n => byNote(id, n)), broken = id === 'flats', bowls = hornModel(g, n => broken ? dark() : lamps[n], { deep: c.code.includes(DEEP) }); condense(g); g.rotation.y = id === 'flats' ? .4 : 0; const target = { id: 'horn', key: id, x: c.horn.x, y: c.horn.y + 1.9, z: c.horn.z }; found.push(target);
    return [id, { g, lamps, broken, bowls: bowls.map(b => ({ b, y: b.position.y })), target, hush: 1 - calls.loud[id] }];
  }));
  // --- Stones
  const stones = STONES.map(s => { const g = group(scene, [s.x, s.y, s.z], 'stone'), key = s.cove + s.i, lamps = [0, 1, 2].map(n => byNote(key, n)), crown = mat('#bfffd0', { glow: .1, id: 'crown' + key }); g.rotation.y = s.x * 3; stoneModel(g, n => lamps[n], crown); bake(g); const target = { id: 'stone', key, cove: s.cove, i: s.i, x: s.x, y: s.y + 1.15, z: s.z }; found.push(target); return { ...s, lamps, crown, target, beat: 0 }; });
  const far = Object.fromEntries(Object.entries(COVES).map(([id, c]) => [id, [...c.stones, ...(c.code.length > c.stones.length ? [[SLAB.x, SLAB.z]] : [])].map(([x, z]) => Math.hypot(x - c.horn.x, z - c.horn.z))]));       // how far the call travels to each stone
  // --- The flat rock where the deep note belongs, with the horn's widest ring cut into it
  { const g = group(still, [SLAB.x, SLAB.y, SLAB.z], 'slab'); add(g, cyl(SLAB.r, SLAB.r + .25, 1, 9), stone(), [0, -.5, 0]); } const ring = lampOf(DEEP, 'slab'), rim = add(scene, new T.TorusGeometry(1.15, .05, 4, 28), ring, [SLAB.x, SLAB.y + .02, SLAB.z], [PI / 2, 0, 0]); rim.castShadow = false;
  // --- Sand mirror, tuned to the horn on the flats
  const mg = group(scene, [MIRROR.x, MIRROR.y, MIRROR.z], 'sand'), sand = mirrorModel(mg); mg.rotation.y = RUIN.yaw + .5; sand.plate.castShadow = false; found.push({ id: 'sand', x: MIRROR.x, y: MIRROR.y + .6, z: MIRROR.z }); let figure = 0;
  // --- Beacon
  const bg = group(scene, [BEACON.x, BEACON.y, BEACON.z], 'beacon'), mouth = mat('#ffd9a0', { glow: 1, id: 'mouth' }), sunny = mat('#ffe0a0', { glow: 1.6, id: 'small-sun' }); beaconModel(bg, mouth, sunny); bake(bg); const face = { id: 'beacon', x: BEACON.x - .4, y: BEACON.y + 1.4, z: BEACON.z + 2.1 }; found.push(face);
  const halo = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([BEACON.x, BEACON.y + 12.3, BEACON.z], 3)), shader('uniform float px;void main(){vec4 m=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(620.,9.*px/-m.z);}', 'uniform float k;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,.85,.55,pow(max(0.,1.-r),2.6)*k);\n#include <colorspace_fragment>\n}', { px: { value: 800 }, k: { value: .8 } }, { blending: T.AdditiveBlending })); halo.frustumCulled = false; scene.add(halo);
  const sweep = group(scene, [BEACON.x, BEACON.y + 12.3, BEACON.z], 'sweep'), rays = [0, 1].map(i => { const m = add(sweep, cyl(3.2, .5, 44, 14, true), shader('varying vec2 u;varying vec3 n,v;void main(){u=uv;vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}', 'varying vec2 u;varying vec3 n,v;uniform float k;void main(){float f=pow(abs(dot(normalize(n),v)),1.8);gl_FragColor=vec4(1.,.86,.6,f*k*(1.-u.y)*(1.-u.y));\n#include <colorspace_fragment>\n}', { k: { value: 0 } }, ADD), [i ? -22.4 : 22.4, 0, 0], [0, 0, i ? PI / 2 : -PI / 2]); m.frustumCulled = false; return m.material.uniforms.k; });
  { const g = group(still, [SLATE.x, SLATE.y, SLATE.z], 'slate'); slateModel(g); g.rotation.y = -.5; found.push({ id: 'slate', x: SLATE.x, y: SLATE.y + .8, z: SLATE.z }); }
  { const g = group(still, [BARGE.x, BARGE.y, BARGE.z], 'barge'); bargeModel(g); g.rotation.y = BARGE.yaw; found.push({ id: 'barge', x: BARGE.x, y: BARGE.y + 1.2, z: BARGE.z }); }
  { const g = group(still, [SUNK.x, SUNK.y, SUNK.z], 'sunk'); sunkModel(g); g.rotation.y = SUNK.yaw; found.push({ id: 'sunk', x: SUNK.x, y: SUNK.y + .9, z: SUNK.z }); }
  const eg = group(still, [EAR.x, EAR.y, EAR.z], 'ear'); earModel(eg); eg.rotation.y = 2.4; found.push({ id: 'ear', x: EAR.x, y: EAR.y + 1.4, z: EAR.z });
  { const g = group(still, [RING.x, RING.y, RING.z], 'catchring'); ringModel(g); g.rotation.y = .9; found.push({ id: 'catchring', x: RING.x, y: RING.y + 1.5, z: RING.z }); }
  for (const b of BLOWHOLES) { drawGust(scene, b); for (let i = 0; i < 9; i++) { const a = i * .7, r = .16 + (i * 7 % 5) * .035; add(still, new T.DodecahedronGeometry(r, 0), i % 3 ? stone() : cap(), [b.x + Math.cos(a) * (b.r * .62), b.y + r * .25, b.z + Math.sin(a) * (b.r * .62)], [a, a * 2, 0]); } add(still, cyl(b.r * .5, b.r * .5, .04, 9), dark(), [b.x, b.y + .02, b.z]); }
  bake(still);
  const niche = buildNiche(scene, TALLY, [stone(), cap(), '#ffd08a'], tallyModel), tally = { id: 'tally', x: TALLY.x + Math.sin(TALLY.yaw) * .1, y: TALLY.y + 1.2, z: TALLY.z + Math.cos(TALLY.yaw) * .1, on: false }; found.push(tally);

  // --- Base
  const pod = group(scene, [BASE.x, BASE.y, BASE.z], 'pod'), base = podModel(pod); let opened = 0, wait = 3, boom = 0, spin = 0;
  return {
    found, horns, stones, pod, lid: 0, door: false, boom: () => boom,
    // A stone was turned, or something sounded: rings show it
    tuned(cove, i, note) { const s = stones.find(q => q.cove === cove && q.i === i); s.beat = .6; sendRing(s.x, s.z, { note, far: 2.6, speed: 3.2, power: .8 }); },
    called(id, note) { const h = COVES[id].horn; sendRing(h.x, h.z, { ...(horns[id].broken ? { colour: '#dfe9ea', wide: .3 } : { note }), far: 8, power: .9 }); },
    answered(id, i, note) { const s = stones.find(q => q.cove === id && q.i === i); if (s) s.beat = 1; if (note !== null) sendRing(s ? s.x : SLAB.x, s ? s.z : SLAB.z, { note, far: 4.5, power: 1 }); },
    update(dt, clock, deployed, { h, pixels, night }) {
      stepRings(dt);
      Object.keys(COVES).forEach((id, n) => {
        const o = horns[id], { horn: at, code } = COVES[id], q = calls.now[id], loud = calls.loud[id]; o.hush += (1 - loud - o.hush) * Math.min(1, dt * 2);
        const on = q.call >= 0 ? code[q.call] : -1, k = q.call >= 0 ? smooth(0, .08, q.k) * smooth(1, .75, q.k) : 0; o.lamps.forEach((m, i) => glow(m, i, (i === on ? .12 + k * .6 : .1) * loud));
        o.bowls.forEach((b, i) => { b.b.position.y = b.y - smooth(0, 1, o.hush) * [.35, .8, 1.1, .1][i]; const s = 1 + (i === on ? k * .1 : 0); b.b.scale.setScalar(s * (1 - .18 * o.hush)); });       // bowls sink and fold in once the horn has its answer
        // The call on its way to the stones
        const d = far[id], f = q.front; let r = 0; if (f >= 0) { const i = Math.min(d.length - 1, Math.floor(f)); r = lerp(d[i], d[i + 1] ?? d[i] + 2.4, f - i); } else if (f > -1) r = d[0] * clamp(1 + f * BEAT / .7);
        holdRing(n, at.x, at.z, r, r > .3 && f < d.length ? .75 * smooth(d.length, d.length - .5, f) : 0);
      });
      for (const s of stones) { s.beat = Math.max(0, s.beat - dt / BEAT); const note = calls.notes[s.cove][s.i], still = calls.quiet[s.cove], ok = still || calls.right[s.cove][s.i]; s.lamps.forEach((m, n) => glow(m, n, n === note ? (still ? .45 : .55) + s.beat * .7 : .02)); s.crown.emissiveIntensity += ((ok ? 1.6 : .05) - s.crown.emissiveIntensity) * Math.min(1, dt * 10); }
      const sung = calls.now.cliffs, deep = sung.answer === 3 && calls.noteOf('cliffs', 3) === DEEP ? 1 - sung.k : 0; glow(ring, DEEP, calls.quiet.cliffs ? .5 : .3 + deep + (sung.call === 3 ? .5 : 0));
      // Sand dances only while the horn on the flats is calling
      const fl = calls.now.flats, n = fl.call >= 0 ? COVES.flats.code[fl.call] : -1; figure += ((n >= 0 ? 1 : 0) - figure) * Math.min(1, dt * (n >= 0 ? 16 : 3)); sand.u.k.value = figure; if (n >= 0) { sand.u.r.value += ([.66, .4, .15][n] - sand.u.r.value) * Math.min(1, dt * 18); sand.u.wide.value = [.2, .14, .12][n]; sand.u.c.value.set(NOTE[n].colour); } sand.marks.forEach((m, i) => { m.emissiveIntensity = i === fl.call ? 2 : .1; });
      // The beacon calls the whole coast until it has its answer. Its light stays on.
      boom = Math.max(0, boom - dt / 2.6); if (!calls.healed && (wait -= dt) < 0) { wait = calls.ready ? 5 : 8; boom = 1; sendRing(BEACON.x, BEACON.z, { colour: '#ffe2b0', wide: 1.6, far: 58, speed: 13, power: .8 }); this.onBoom?.(); }
      mouth.emissiveIntensity = calls.healed ? .12 : .3 + boom * 1.9; sunny.emissiveIntensity = 1.5 + Math.sin(clock * 1.3) * .12; halo.material.uniforms.px.value = h * (pixels || 1); halo.material.uniforms.k.value = .45 + night * .45;
      spin += dt * .32; sweep.rotation.y = spin; for (const k of rays) k.value = night * .34; sweep.visible = night > .02;
      niche.update(dt, clock, this.door); tally.on = this.door;
      opened += Math.sign(deployed - opened) * Math.min(Math.abs(deployed - opened), dt / 3.2); base(clamp(opened), clock, this.lid); dome.off = opened < .5;
    },
    built: () => opened >= 1, fold(k) { opened = k; }, settle() { opened = 1; niche.settle(this.door); },
  };
}
