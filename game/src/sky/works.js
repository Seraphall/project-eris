// The islands' machines: gravity engines, loading floors with their ballast, call posts, bridges, the harbour and what is left around it. Also the base.
import * as T from 'three';
import ERIS from '../eris.js';
import { clamp, hash, lerp, smooth } from '../level.js';
import { bake, condense, merge } from '../living.js';
import { podModel } from '../pod.js';
import { curve, ink, line, lit, onStone, stele, words } from '../hollow/view.js';
import { BASE, BOARDS, CHART, DOCK, CRANE, ENGINES, LEDGER, LOOSE, MOORING, POND, POSTS, QUAY, WHEEL, bridges, cellAt, dome, heightAt, solids, stones } from './level.js';
import { CELL } from './ballast.js';
import { buildLifts } from './lifts.js';

const { mat, shader, add, group, loft, box, cyl } = ERIS, PI = Math.PI;
const stone = () => mat('#756f8a', { rough: .9, rim: .2, pulse: true }), cap = () => mat('#b3abbd', { rough: .9, rim: .2, pulse: true }), brass = () => mat('#c79a5b', { rough: .45, metal: .35, rim: .3 }), dark = () => mat('#35314a', { rough: 1, rim: 0 }), heavy = () => mat('#4a4560', { rough: .7, metal: .15, rim: .45, pulse: true });
const LOST = '#b58aff', KEPT = '#ffd08a', lamp = id => mat(KEPT, { glow: 1.1, id: 'sky-' + id });
const blend = (m, k, power = 1.1) => { m.color.set(LOST).lerp(new T.Color(KEPT), k); m.emissive.copy(m.color); m.emissiveIntensity = power; };

// --- Models, shared with the collection log and the ecodome
function engineModel(g, glow) {       // two arms hold a core that nothing touches. Returns the rings that spin around it, and the core.
  add(g, cyl(1.02, 1.15, .7, 8), stone(), [0, .1, 0]); add(g, cyl(.9, 1, .22, 8), cap(), [0, .56, 0]); add(g, cyl(.34, .6, .8, 8), stone(), [0, 1, 0]); add(g, cyl(.42, .36, .1, 8), brass(), [0, 1.42, 0]);
  for (const s of [-1, 1]) { const arc = [[.72, .6], [1.02, 1.3], [1.08, 2.2], [.9, 3.1], [.5, 3.85]]; arc.slice(1).forEach(([x, y], i) => { const [px, py] = arc[i], d = Math.hypot(x - px, y - py); add(g, box(.34 - i * .04, d + .12, .5 - i * .06, .06), i % 2 ? cap() : stone(), [s * (x + px) / 2, (y + py) / 2, 0], [0, 0, -s * Math.atan2(x - px, y - py)]); }); add(g, new T.OctahedronGeometry(.13, 0), glow, [s * .43, 3.97, 0]); for (let i = 0; i < 4; i++) add(g, box(.05, .22, .54, .01), glow, [s * (.98 + (i === 0 ? -.08 : i === 3 ? .02 : .07)), 1 + i * .5, 0]); }
  const core = group(g, [0, 2.45, 0], 'core'); add(core, new T.IcosahedronGeometry(.42, 0), glow).castShadow = false; const rings = [.66, .82].map((r, i) => { const q = group(core, [0, 0, 0], 'ring'); add(q, new T.TorusGeometry(r, .05, 5, 24), i ? cap() : brass()); for (const s of [-1, 1]) add(q, box(.14, .16, .16, .03), brass(), [s * r, 0, 0]); return q; }); return { core, rings };
}
function ballastModel(g, glow) {       // a stone far too heavy for its size, with a grip worn smooth on every side
  add(g, box(1.12, 1.08, 1.12, .12), heavy(), [0, .56, 0]); add(g, box(.7, .1, .7, .03), cap(), [0, 1.12, 0]); add(g, new T.OctahedronGeometry(.15, 0), glow, [0, 1.2, 0]).scale.y = .6; add(g, box(.62, .08, .62, .02), dark(), [0, 0, 0]);
  for (let q = 0; q < 4; q++) { const a = q * PI / 2, s = Math.sin(a), c = Math.cos(a); add(g, box(.56, .13, .06, .02), dark(), [s * .545, .72, c * .545], [0, a, 0]); add(g, merge([[box(.05, .34, .03, .005), [0, .32, 0]], [box(.26, .05, .03, .005), [0, .2, 0]], [box(.16, .05, .03, .005), [0, .1, 0]]]), glow, [s * .56, 0, c * .56], [0, a, 0]); }
}
function postModel(g, glow) { add(g, cyl(.3, .38, .4, 6), stone(), [0, .1, 0]); add(g, cyl(.15, .22, 1, 6), cap(), [0, .7, 0]); const b = group(g, [0, 1.32, 0], 'bell'); add(b, cyl(.1, .3, .3, 8, true), mat('#c79a5b', { rough: .45, metal: .35, rim: .3, double: true })); add(b, new T.TorusGeometry(.3, .035, 5, 14), brass(), [0, -.14, 0], [PI / 2, 0, 0]); add(b, new T.OctahedronGeometry(.09, 0), glow, [0, -.18, 0]); add(b, cyl(.06, .105, .06, 8), brass(), [0, .16, 0]); add(g, cyl(.03, .05, .36, 6), cap(), [0, 1.34, 0]); add(g, new T.OctahedronGeometry(.08, 0), glow, [0, 1.57, 0]); return b; }
function wheelModel(g, glow) {
  add(g, cyl(1.15, 1.4, .8, 10), stone(), [0, .15, 0]); add(g, cyl(1, 1.1, .16, 10), cap(), [0, .62, 0]); add(g, cyl(.2, .34, 1.1, 8), brass(), [0, 1.2, 0]); for (let i = 0; i < 10; i++) { const a = i * PI / 5; add(g, box(.09, .28, .04, .01), glow, [Math.sin(a) * 1.24, .3, Math.cos(a) * 1.24], [-.2, a, 0]); }
  const w = group(g, [0, 1.55, 0], 'wheel'); add(w, new T.TorusGeometry(1.22, .09, 6, 30), brass(), [0, 0, 0], [PI / 2, 0, 0]); add(w, cyl(.36, .36, .2, 8), cap()); for (let i = 0; i < 6; i++) { const a = i * PI / 3; add(w, box(.09, .09, 1.15, .02), cap(), [Math.sin(a) * .7, 0, Math.cos(a) * .7], [0, a, 0]); add(w, cyl(.055, .045, .34, 6), dark(), [Math.sin(a) * 1.22, .2, Math.cos(a) * 1.22]); } add(g, new T.OctahedronGeometry(.2, 0), glow, [0, 1.9, 0]); return w;
}
function chartModel(g) {       // a hole in the middle, and a line thrown from it to every world on the star tablets
  add(g, cyl(1.12, 1.25, .6, 12), stone(), [0, .15, 0]); add(g, cyl(1.18, 1.14, .12, 12), cap(), [0, .5, 0]); const q = mat(KEPT, { glow: 1.1 }), top = .575; add(g, cyl(.15, .15, .03, 10), dark(), [0, top - .005, 0]); add(g, new T.TorusGeometry(.17, .016, 4, 16), brass(), [0, top, 0], [PI / 2, 0, 0]);
  [[.5, .78, .06], [1.9, .62, .05], [3.3, .84, .085], [4.9, .7, .05]].forEach(([a, d, r]) => { add(g, new T.OctahedronGeometry(r, 0), q, [Math.sin(a) * d, top + .02, Math.cos(a) * d]); for (let i = 0; i < 7; i++) { const k = .25 + i / 7 * .68, bow = Math.sin(k * PI) * .13; add(g, box(.024, .016, .07, .003), q, [Math.sin(a) * d * k + Math.cos(a) * bow, top - .008, Math.cos(a) * d * k - Math.sin(a) * bow], [0, a - Math.cos(k * PI) * .5, 0]); } });
  for (const r of [.13]) add(g, new T.TorusGeometry(r, .01, 4, 12), q, [Math.sin(3.3) * .84, top - .01, Math.cos(3.3) * .84], [PI / 2, 0, 0]);
}
function tallyModel(g) {       // a rod with a weight for every load, larger towards the top
  add(g, cyl(.24, .3, .2, 8), stone(), [0, .08, 0]); add(g, cyl(.04, .04, 1.1, 6), brass(), [0, .6, 0]); for (let i = 0; i < 7; i++) add(g, cyl(.11 + i * .02, .11 + i * .02, .085, 8), i % 2 ? cap() : heavy(), [0, .25 + i * .115, 0]); add(g, new T.OctahedronGeometry(.08, 0), mat(KEPT, { glow: 1.1 }), [0, 1.2, 0]);
}
function mooringModel(g, glow) {       // four claws around an empty place
  add(g, cyl(2.1, 2.3, .16, 12), stone(), [0, .02, 0]); add(g, cyl(1.5, 1.5, .05, 12), cap(), [0, .12, 0]); add(g, new T.TorusGeometry(1.1, .05, 4, 24), glow, [0, .15, 0], [PI / 2, 0, 0]);
  for (let k = 0; k < 4; k++) { const a = k * PI / 2 + .6, c = group(g, [Math.cos(a) * 3, 0, Math.sin(a) * 3]); c.rotation.y = -a - PI / 2; add(c, box(.7, .6, .7, .08), stone(), [0, .2, 0]); add(c, loft([[0, .5, .5, .08], [1, .42, .42, .07, 0], [1.7, .36, .4, .06, -.22], [2.3, .24, .3, .05, -.62]]), cap(), [0, .3, 0], [-PI / 2, 0, 0]); add(c, box(.28, .5, .1, .03), brass(), [0, 2.38, .66], [.5, 0, 0]); for (let i = 0; i < 3; i++) add(c, box(.24, .05, .03, .005), glow, [0, .8 + i * .22, .23 - i * .009]); }
}
// The writing by the quay: loads leaving on an arc, first one, then many
const LETTER = () => merge([...words(141, 4, .84), ...line(curve(12, k => [-.36 + k * .72, .36 + Math.sin(k * PI) * .3]), .022), ...[.16, .34, .5, .64, .75, .84, .91].map((k, i) => [new T.CircleGeometry(.02 + i * .006, 6), [-.36 + k * .72, .36 + Math.sin(k * PI) * .3, 0]])]);
const plain = () => mat(KEPT, { glow: 1.1, id: 'sky-log' });
export const MACHINES = {
  lifter(g) { engineModel(g, plain()); }, ballast(g) { ballastModel(g, plain()); }, callpost(g) { postModel(g, plain()); }, slingwheel(g) { wheelModel(g, plain()); }, loadchart: chartModel, loadtally: tallyModel, mooring(g) { mooringModel(g, plain()); },
  quaynote(g) { stele(g, 'quaynote'); add(g, LETTER(), mat('#c9b2ff', { glow: 1, double: true }), ...onStone(.86)); },
};

export function buildWorks(scene, ballast, balloon, found_) {
  const found = [], still = group(scene, [0, 0, 0], 'masonry'), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), S = new T.Vector3(), M = new T.Matrix4(), below = new T.Matrix4().makeTranslation(0, -.22, 0); let turned = ballast.healed ? 1 : 0, spin = 0;
  const lamps = Object.fromEntries(LOOSE.map(id => [id, lamp(id)])); lamps.home = lamp('home');
  // --- Gravity engines. One without ballast pulls at everything around it, straight up.
  const column = () => shader('varying vec2 u;varying vec3 n,v;void main(){u=uv;vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}', 'varying vec2 u;varying vec3 n,v;uniform float uTime,k;void main(){float f=pow(abs(dot(normalize(n),v)),1.6),s=.65+.35*sin(u.y*46.-uTime*5.+sin(u.x*12.566)*1.4);gl_FragColor=vec4(.42,.22,.85,f*s*k*(1.-u.y)*smoothstep(0.,.06,u.y)*.75);\n#include <colorspace_fragment>\n}', { k: { value: 1 } }, { side: T.DoubleSide, blending: T.AdditiveBlending });
  const engines = Object.fromEntries(Object.entries(ENGINES).map(([id, p]) => {
    const g = group(scene, [p.x, p.y, p.z], 'engine'), parts = engineModel(g, lamps[id]); condense(g); g.rotation.y = id === 'home' ? .5 : id === 'basin' ? -.6 : .2; const beam = id === 'home' ? null : add(scene, cyl(1.5, .5, 26, 16, true), column(), [p.x, p.y + 15.6, p.z]); if (beam) { beam.castShadow = beam.receiveShadow = false; beam.frustumCulled = false; }
    found.push({ id: 'lifter', key: id, x: p.x, y: p.y + 2.1, z: p.z }); return [id, { ...parts, beam, a: hash(p.x, p.z) * 6 }];
  }));
  // --- Loading floors. The stones float a hand above them, and the sockets are the round ones.
  // A row of studs from a place to an engine
  const studs = (id, b, w, d) => { const e = ENGINES[id], ux = e.x - b.x, uz = e.z - b.z, L = Math.hypot(ux, uz), edge = Math.min(Math.abs(ux) > .01 ? (w / 2 + .4) / Math.abs(ux) : 9, Math.abs(uz) > .01 ? (d / 2 + .4) / Math.abs(uz) : 9) * L, parts = []; for (let s = edge; s < L - 1.35; s += .42) { const x = b.x + ux / L * s, z = b.z + uz / L * s; parts.push([new T.OctahedronGeometry(.085, 0), [x, heightAt(x, z) + .03, z], [0, 0, 0], [1, .6, 1]]); } if (parts.length) add(scene, merge(parts), lamps[id]).castShadow = false; };
  studs('basin', POND, POND.r * 1.8, POND.r * 1.8);
  const sockets = [], tileG = new T.BoxGeometry(CELL - .08, .5, CELL - .08), halls = [];
  const paved = { ...BOARDS, harbour: DOCK }; for (const id in paved) {
    const b = paved[id], g = group(still, [0, b.y, 0]), w = b.cols * CELL, d = b.rows * CELL; add(g, box(w + .3, .5, d + .3, .04), stone(), [b.x, -.23, b.z]);
    for (let c = 0; c < b.cols; c++) for (let r = 0; r < b.rows; r++) { const p = cellAt(b, c, r), n = b.sockets.findIndex(q => q[0] === c && q[1] === r); if (n < 0) { add(g, tileG, cap(), [p.x, -.17 + hash(c, r + b.cols) * .006, p.z]); continue; } add(g, tileG, dark(), [p.x, -.2, p.z]); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) add(g, box(.26, .06, .26, .02), cap(), [p.x + x * .56, .06, p.z + z * .56]); const m = lamp(`socket-${id}${n}`); add(scene, new T.TorusGeometry(.58, .055, 5, 28), m, [p.x, b.y + .08, p.z], [PI / 2, 0, 0]).castShadow = false; sockets.push({ id, n, m }); }
    for (const [c, r] of b.posts) { const p = cellAt(b, c, r); add(g, cyl(.34, .42, 1.3, 6), stone(), [p.x, .65, p.z]); add(g, cyl(.42, .38, .14, 6), cap(), [p.x, 1.3, p.z]); add(g, cyl(.405, .41, .07, 6), brass(), [p.x, .75, p.z]); }
    studs(id, b, w, d);
  }
  const lifts = buildLifts(scene, ballast, balloon, (g, m) => { ballastModel(g, m); condense(g); }, lamp); found.push(lifts.target);
  const rocks = Object.keys(BOARDS).flatMap(id => ballast.stones[id].map((s, i) => { const g = group(scene, [0, 0, 0], 'ballast'), m = lamp(`stone-${id}${i}`); ballastModel(g, m); condense(g); const t = { id: 'ballast', key: id + i, board: id, i, x: 0, y: 0, z: 0 }; found.push(t); return { id, i, g, m, target: t, solid: stones[id][i], in: s.set >= 0 ? 1 : 0, seed: i * 2 + id.length }; }));
  // At home the ballast is where it belongs, sunk into its socket beside the engine
  { const x = ENGINES.home.x - 2.7, z = ENGINES.home.z + 1.4, y = heightAt(x, z), g = group(scene, [x, y - .98, z]); ballastModel(g, lamps.home); bake(g); add(still, cyl(1.02, 1.1, .12, 8), stone(), [x, y + .02, z]); const ring = add(scene, new T.TorusGeometry(.92, .05, 4, 28), lamps.home, [x, y + .08, z], [PI / 2, 0, 0]); ring.castShadow = false; found.push({ id: 'ballast', key: 'home', x, y: y + .3, z }); }
  // The way a push would send a stone, drawn on the floor
  const path = add(scene, new T.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(.5, 0, 0), shader('varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', 'varying vec2 u;uniform float uTime,k,len;uniform vec3 c;void main(){float x=u.x*len,y=abs(u.y-.5)*2.,a=fract((x+y*.32)*1.7-uTime*1.6),e=smoothstep(.0,.08,a)*smoothstep(.5,.42,a)*smoothstep(1.,.86,y),rim=smoothstep(.86,.93,y);float o=(e*.8+rim*.55)*k*smoothstep(0.,.25,x)*smoothstep(0.,.12,len-x);gl_FragColor=vec4(c,o);\n#include <colorspace_fragment>\n}', { k: { value: 0 }, len: { value: 1 }, c: { value: new T.Color() } })); path.castShadow = path.receiveShadow = false; path.renderOrder = 1;

  // --- Call posts
  const posts = Object.fromEntries(Object.keys(POSTS).map(id => { const p = POSTS[id], g = group(scene, [p.x, p.y, p.z], 'callpost'), bell = postModel(g, lamps[id]); condense(g); found.push({ id: 'callpost', key: id, x: p.x, y: p.y + 1.2, z: p.z }); return [id, { bell, swing: 0 }]; }));
  // --- Bridges: slabs that hang about in the air until there is a weight to pull them into line
  const slabs = bridges.flatMap((b, n) => { const m = Math.round(b.len / 1.12); return [...Array(m)].map((_, i) => ({ b, k: (i + .5) / m, w: b.len / m, n: hash(n * 7 + 1, i), q: hash(i, n * 5 + 3) })); }), top = new T.InstancedMesh(box(1, .3, 2.1, .05), cap(), slabs.length), under = new T.InstancedMesh(box(.8, .2, 1.5, .04), stone(), slabs.length); for (const m of [top, under]) { m.frustumCulled = false; m.castShadow = m.receiveShadow = true; scene.add(m); }
  function lay(clock) {
    slabs.forEach((s, i) => {
      const { a, b, by } = s.b, k = smooth(0, 1, clamp(ballast.hold[by] * 1.7 - s.k * .7)), l = 1 - k, wave = Math.sin(clock * .35 + s.n * 20), tx = lerp(a.x, b.x, s.k), ty = lerp(a.y, b.y, s.k) - .15, tz = lerp(a.z, b.z, s.k), yaw = Math.atan2(-(b.z - a.z), b.x - a.x), slope = Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z));
      M.compose(V.set(tx + (s.n - .5) * 5 * l, ty + ((s.q - .35) * 5 + wave * .3) * l, tz + (s.q - .5) * 5 * l), Q.setFromEuler(E.set((s.n - .5) * 2.4 * l + wave * .1 * l, yaw + (s.q - .5) * 2 * l, slope * k + (s.q - .5) * 1.8 * l, 'YXZ')), S.set(s.w - .05, 1, 1)); top.setMatrixAt(i, M); M.multiply(below); under.setMatrixAt(i, M);
    }); top.instanceMatrix.needsUpdate = under.instanceMatrix.needsUpdate = true;
  }
  // --- The harbour: its wheel, a crane with notched walls, and the great ring the loads were thrown through
  const wg = group(scene, [WHEEL.x, WHEEL.y, WHEEL.z], 'slingwheel'), sling = lamp('sling'), wheel = wheelModel(wg, sling); condense(wg); found.push({ id: 'slingwheel', x: WHEEL.x, y: WHEEL.y + 1.5, z: WHEEL.z });
  const hoop = group(scene, [WHEEL.x, WHEEL.y + 5.5, WHEEL.z - 12.5], 'hoop'); { const n = 20, R = 6.2; for (let i = 0; i < n; i++) { if (i === 6 || i === 7) continue; const a = i / n * PI * 2; add(hoop, box(1.92, .8, 1.1, .1), i % 2 ? cap() : stone(), [Math.cos(a) * R, Math.sin(a) * R, 0], [0, 0, a + PI / 2]); add(hoop, box(.9, .1, 1.16, .02), sling, [Math.cos(a) * (R - .3), Math.sin(a) * (R - .3), 0], [0, 0, a + PI / 2]); } bake(hoop); }
  const cut = dark(), glyph = mat(KEPT, { glow: 1.1 });
  for (const s of solids) if (s.kind === 'block') {
    const g = group(still, [s.x, 0, s.z]), w = s.hx * 2, d = s.hz * 2, h = s.y1 - s.y0; g.rotation.y = s.yaw; add(g, box(w - .08, h - .14, d - .08, .05), cap(), [0, s.y0 + (h - .14) / 2, 0]); add(g, box(w, .16, d, .035), stone(), [0, s.y1 - .08, 0]);
    for (let q = 0; q < 4; q++) { const a = q * PI / 2, side = (u, y, out) => [Math.sin(a) * (w / 2 - out) + Math.cos(a) * u, y, Math.cos(a) * (w / 2 - out) - Math.sin(a) * u], across = Math.max(1, Math.round((w - .5) / .62)), up = Math.floor((h - .7) / .5); for (let i = 0; i <= across; i++) for (let j = 0; j < up; j++) add(g, new T.BoxGeometry(.26, .1, .05), cut, side((i / across - .5) * (w - .7) + (j % 2 ? .1 : -.1), s.y1 - .5 - j * .5, .035), [0, a, 0]); for (const e of [-1, 1]) add(g, box(.05, h - 1, .03, .005), glyph, side(e * (w / 2 - .14), s.y0 + h / 2, .03), [0, a, 0]); }
  }
  { const g = group(still, [CRANE.x, CRANE.y + CRANE.tiers[1][3], CRANE.z]); g.rotation.y = CRANE.yaw - .5; add(g, cyl(.13, .2, 2.6, 6), brass(), [.9, 1.2, .5]); add(g, box(5.6, .24, .24, .04), brass(), [2.9, 2.75, .5], [0, 0, .16]); add(g, box(.07, 2.5, .07, .01), brass(), [2.2, 2.05, .5], [0, 0, -.95]); for (let i = 0; i < 5; i++) add(g, new T.TorusGeometry(.12, .035, 4, 8), cap(), [5.45, 2.95 - i * .22, .5], [0, i % 2 * 1.57, 0]); add(g, box(.7, .5, .7, .08), heavy(), [5.45, 1.75, .5], [.05, .4, .1]); }
  { const g = group(still, [LEDGER.x, LEDGER.y, LEDGER.z]); tallyModel(g); found.push({ id: 'loadtally', x: LEDGER.x, y: LEDGER.y + .8, z: LEDGER.z }); }
  { const g = group(still, [CHART.x, CHART.y, CHART.z]); chartModel(g); found.push({ id: 'loadchart', x: CHART.x, y: CHART.y + .6, z: CHART.z }); }
  const claws = lamp('mooring'); { const g = group(scene, [MOORING.x, MOORING.y, MOORING.z], 'mooring'); mooringModel(g, claws); bake(g); found.push({ id: 'mooring', x: MOORING.x, y: MOORING.y + .7, z: MOORING.z }); }
  // --- A blank stone by the quay. The light scanner brings out what is on it.
  const read = { value: found_.has('quaynote') ? 1 : 0 }, note = { id: 'quaynote', x: QUAY.x, y: QUAY.y + 1.05, z: QUAY.z, on: false }; { const g = group(still, [QUAY.x, QUAY.y, QUAY.z]); g.rotation.y = -1.9; stele(g, 'quaynote'); g.updateMatrixWorld(true); const m = add(g, LETTER(), ink(read), ...onStone(.86)); m.castShadow = false; m.renderOrder = 2; scene.attach(m); found.push(note); }
  bake(still);

  // --- Base
  const pod = group(scene, [BASE.x, BASE.y, BASE.z], 'pod'), base = podModel(pod); let opened = 0;
  return {
    found, rocks, lifts, pod, lid: 0, aim: null,       // aim: { id, i, dir } while ERIS stands ready to push
    ring(id) { posts[id].swing = 1; },
    update(dt, clock, deployed, { scanner, log }) {
      for (const id in engines) {
        const e = engines[id], k = id === 'home' ? 1 : ballast.hold[id]; blend(lamps[id], k, id === 'home' || k === 1 ? 1.1 : 1.15 + Math.sin(clock * 5 + e.a) * .3); e.a += dt * lerp(3.4, .5, k); const l = 1 - k; e.rings[0].rotation.set(e.a * 1.1, e.a * .5 * l, 0); e.rings[1].rotation.set(PI / 2 + Math.sin(e.a * .9) * .7 * l, 0, e.a * .7);
        e.core.position.y = 2.45 + Math.sin(clock * 1.2 + e.a * .1) * .06 + l * Math.sin(clock * 13) * .025; if (e.beam) { e.beam.visible = l > .01; e.beam.material.uniforms.k.value = l; }
      }
      for (const r of rocks) {
        const s = ballast.stones[r.id][r.i], b = BOARDS[r.id], [c, w] = ballast.spot(r.id, r.i), p = cellAt(b, c, w); r.in = clamp(r.in + (s.set >= 0 ? dt * 1.6 : -dt * 4)); const k = r.in * r.in * (3 - 2 * r.in), y = b.y + lerp(.24 + Math.sin(clock * 1.3 + r.seed) * .05 + smooth(0, 1, s.lift) * 3.4, -.9, k);
        r.g.position.set(p.x, y, p.z); r.g.rotation.set(Math.sin(clock * .9 + r.seed) * .025 * (1 - k), 0, Math.cos(clock * .8 + r.seed) * .025 * (1 - k)); Object.assign(r.solid, { x: p.x, z: p.z, y0: y - .05, y1: y + 1.18 }); Object.assign(r.target, { x: p.x, y: y + .7, z: p.z }); blend(r.m, k, 1 + (s.go ? .7 : 0));
      }
      for (const s of sockets) { const full = BOARDS[s.id] ? ballast.stones[s.id].some(q => q.set === s.n) : ballast.done(s.id); blend(s.m, full ? 1 : .55, full ? 1.4 : .55 + Math.sin(clock * 2.4) * .3); }
      { const { aim } = this, p = aim && ballast.plan(aim.id, aim.i, aim.dir), u = path.material.uniforms; u.k.value += ((p ? .95 : 0) - u.k.value) * Math.min(1, dt * (p ? 10 : 16)); path.visible = u.k.value > .02; if (p) { const b = BOARDS[aim.id], at = cellAt(b, ...ballast.spot(aim.id, aim.i)), len = p.n * CELL + (p.out ? -.4 : .1); path.position.set(at.x, b.y + .1, at.z); path.rotation.y = Math.atan2(-aim.dir[1], aim.dir[0]); path.scale.set(len + .5, 1, .95); u.len.value = len + .5; u.c.value.set(p.out ? '#ff9fb4' : p.socket >= 0 ? '#ffd76a' : '#d9ecff'); } }
      lifts.update(dt, clock); for (const id in posts) { const p = posts[id]; p.swing = Math.max(0, p.swing - dt * .5); p.bell.rotation.x = Math.sin(clock * 9) * .5 * p.swing; }
      for (const b of bridges) b.solid.off = ballast.hold[b.by] < .9; if (LOOSE.some(id => ballast.hold[id] < 1) || !lay.once) { lay(clock); lay.once = LOOSE.every(id => ballast.hold[id] === 1); }
      turned = clamp(turned + (ballast.healed ? dt / 3 : 0)); spin += dt * (ballast.healed ? .25 * turned : 0) + (ballast.healed && turned < 1 ? dt * 2.4 : 0); wheel.rotation.y = spin; blend(sling, turned, ballast.ready ? 1.2 + Math.sin(clock * 4) * .5 : 1); blend(claws, 1, .9); hoop.rotation.z = Math.sin(clock * .11) * .12 * (1 - turned) + 1.1 * (1 - smooth(0, 1, turned)); hoop.rotation.y = .45 * (1 - turned) + Math.sin(clock * .17) * .08 * (1 - turned);
      note.on = scanner; lit.value += ((scanner ? 1 : 0) - lit.value) * (1 - Math.exp(-dt * 2)); read.value += ((log.has('quaynote') ? 1 : 0) - read.value) * Math.min(1, dt * 1.5);
      opened += Math.sign(deployed - opened) * Math.min(Math.abs(deployed - opened), dt / 3.2); base(clamp(opened), clock, this.lid); dome.off = opened < .5;
    },
    get gathered() { return turned; }, built: () => opened >= 1, fold(k) { opened = k; }, settle() { opened = 1; lifts.settle(); },
  };
}
