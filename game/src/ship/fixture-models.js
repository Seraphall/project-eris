// What the listening horn, the glass tank and the planter look like. The frost window is in frost.js. What they are for is in fixtures.js.
import * as T from 'three';
import ERIS from '../eris.js';
import { bake } from '../living.js';
import { right, thrives } from '../station/climate.js';
import { plantOf, tallOf } from '../station/tend.js';
import { FISH } from './fixtures.js';
import { deep, dark, glow, shell } from './parts.js';

const { mat, add, group, loft, box, cyl } = ERIS, PI = Math.PI;
const green = () => mat('#5f9f93', { rough: .45, metal: .35, rim: .3 }), bronze = () => mat('#b98a4e', { rough: .45, metal: .35, rim: .3 }), near = (a, b, d) => a + Math.sign(b - a) * Math.min(Math.abs(b - a), d);

// All of them stand on y = 0 and face +z
export function buildHorn(g) {
  const still = group(g); add(still, cyl(.5, .6, .16, 12), deep(), [0, .08, 0]); add(still, new T.TorusGeometry(.5, .022, 4, 24), bronze(), [0, .165, 0], [PI / 2, 0, 0]); add(still, cyl(.07, .12, .95, 8), green(), [0, .62, -.12]); for (const s of [-1, 1]) add(still, box(.07, .5, .1, .02), bronze(), [s * .17, 1.12, -.12], [0, 0, s * -.3]); add(still, box(.5, .07, .1, .02), bronze(), [0, 1.32, -.12]);       // the fork that carries the bowl
  // A bowl wide enough to put a head in, with a neck that curls down behind it
  const pts = [[.09, 0], [.12, .14], [.19, .3], [.32, .44], [.52, .54], [.62, .57]].map(([r, y]) => new T.Vector2(r, y)), bell = add(still, new T.LatheGeometry(pts, 16), mat('#5f9f93', { rough: .45, metal: .35, rim: .3, double: true }), [0, 1.45, -.2], [PI / 2 - .12, 0, 0]); bell.castShadow = true; add(still, new T.TorusGeometry(.62, .03, 5, 24), bronze(), [0, 1.518, .366], [-.12, 0, 0]);
  add(still, new T.TubeGeometry(new T.CatmullRomCurve3([[0, 1.45, -.18], [0, 1.43, -.42], [0, 1.2, -.6], [0, .85, -.5], [0, .62, -.3]].map(p => new T.Vector3(...p))), 16, .085, 7), green()); for (const [y, z] of [[1.2, -.6], [.85, -.5]]) add(still, new T.TorusGeometry(.1, .025, 5, 12), bronze(), [0, y, z], [PI / 2 + (y > 1 ? .3 : -.6), 0, 0]);
  bake(still); const hook = group(g, [0, 1.74, .2], 'tongue'); add(hook, cyl(.012, .012, .16, 5), bronze(), [0, 0, 0]); const tongue = group(hook, [0, -.06, 0]);       // the peg hangs from the top of the bowl, where it is wide enough for the tongue to swing clear
  add(tongue, loft([[0, .035, .02, .005], [.2, .075, .03, .01], [.27, .03, .02, .005]]), mat('#d59a4c', { rough: .3, metal: .4, glow: .25, rim: .4 }), [0, 0, 0], [PI / 2, 0, 0]);
  const waves = [0, 1, 2].map(() => { const m = add(g, new T.TorusGeometry(1, .012, 4, 30), mat('#ffd9a0', { glow: 1.2, id: 'hornwave' }), [0, 1.5, .4]); m.castShadow = m.visible = false; return m; });
  // done: does it work. on: is it playing something
  return { update(dt, t, done, on) { tongue.visible = done; tongue.rotation.x = done ? Math.sin(t * (on ? 7 : 1.4)) * (on ? .28 : .06) : 0; waves.forEach((m, i) => { const k = (t * .55 + i / 3) % 1; m.visible = done && on; m.position.z = .42 + k * .75; m.scale.setScalar((.5 - k * .32) * Math.sin(k * PI) ** .4); }); } };
}

const LOW = .58, HIGH = 1.92, IN = .5;       // the water in the tank, and how far from the middle the fish go
// How much room a fish takes up while it swims, since some of the models are whole schools that move about
function reach(body, pose) { const all = new T.Box3(); for (let i = 0; i < 8; i++) { pose?.(i * .9, .6, { walked: i * .45, treat: '', hop: 0 }); body.updateMatrixWorld(true); all.union(new T.Box3().setFromObject(body)); } return all; }
// models(kind): a model of one of the fish. kinds: those in the log
export function buildTank(g, kinds, models) {
  const still = group(g); add(still, cyl(.58, .62, .5, 16), deep(), [0, .25, 0]); add(still, cyl(.6, .6, .06, 20), shell(), [0, .52, 0]); add(still, new T.TorusGeometry(.585, .018, 4, 28), glow(), [0, .47, 0], [PI / 2, 0, 0]); add(still, cyl(.6, .56, .12, 20), shell(), [0, 2.03, 0]); for (let i = 0; i < 3; i++) add(still, cyl(.018, .018, 1.45, 5), deep(), [Math.sin(i * 2.1 + .9) * .575, 1.27, Math.cos(i * 2.1 + .9) * .575]);
  add(still, box(.3, .16, .06, .02), dark(), [0, .26, .59]); add(still, cyl(.5, .53, .05, 16), mat('#d9c79a', { rough: 1 }), [0, .57, 0]); for (const [x, z, r] of [[.2, .1, .1], [-.24, -.12, .13], [-.05, .27, .06], [.1, -.28, .08]]) add(still, new T.DodecahedronGeometry(r, 0), mat('#6d7c80', { rough: .95 }), [x, .6, z]); bake(still);
  const ring = add(g, new T.TorusGeometry(.565, .02, 5, 28), mat('#c08a5a', { rough: .8 }), [0, .57, 0], [PI / 2, 0, 0]), water = add(g, cyl(.54, .54, 1, 24), ERIS.shader('varying vec3 vN,vV;varying float y;void main(){vec4 m=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-m.xyz);y=position.y+.5;gl_Position=projectionMatrix*m;}', 'varying vec3 vN,vV;varying float y;void main(){float f=pow(1.-abs(dot(normalize(vN),vV)),1.6);gl_FragColor=vec4(mix(vec3(.05,.34,.42),vec3(.35,.8,.85),y*.6+f*.4),.1+f*.35);\n#include <colorspace_fragment>\n}', {}, { transparent: true })); water.castShadow = false; water.renderOrder = 2;
  // Without water they lie across the sand, toward the middle, so that they stay inside the glass
  const weeds = group(g, [0, .58, 0]); for (let i = 0; i < 5; i++) { const w = group(weeds, [Math.cos(i * 2.4) * .3, 0, Math.sin(i * 2.4) * .3]); w.rotation.order = 'YXZ'; add(w, new T.ConeGeometry(.03, .5 + (i % 3) * .16, 4).translate(0, .25 + (i % 3) * .08, 0), mat(i % 2 ? '#7f9c46' : '#4c9f86', { rough: .6, rim: .3 })); }
  const glass = add(g, cyl(.57, .57, 1.42, 28, true), ERIS.glass('#bff3ee'), [0, 1.26, 0]); glass.renderOrder = 3; const lamp = mat('#e8fbff', { glow: .2, id: 'tanklamp' }); add(g, cyl(.42, .42, .03, 18), lamp, [0, 1.965, 0]).castShadow = false;
  const N = 14, bubbles = new T.InstancedMesh(new T.IcosahedronGeometry(.012, 0), mat('#dffcff', { glow: .6 }), N), o = new T.Object3D(); bubbles.frustumCulled = false; bubbles.castShadow = false; g.add(bubbles);
  let fish = null; const make = () => { fish = kinds.flatMap((id, k) => Array.from({ length: FISH[id][1] }, (_, i) => { let { g: body, pose } = models(id); if (FISH[id][3]) { pose?.(0, .6, { walked: 0 }); const one = body.children[0]; one.position.set(0, 0, 0); one.rotation.set(0, 0, 0); one.visible = true; body = group(new T.Group()); body.add(one); pose = null; } const b = reach(body, pose), size = b.getSize(new T.Vector3()), s = FISH[id][2] / Math.max(size.x, size.y, size.z), q = group(g, [0, 0, 0], id), mid = b.getCenter(new T.Vector3()); body.position.sub(mid); const tilt = group(q); tilt.scale.setScalar(s); tilt.add(body); body.traverse(m => { m.castShadow = false; }); return { id, q, pose, way: k % 2 ? -1 : 1, r: Math.min(IN - FISH[id][2] * .42, .2 + ((k * 3 + i * 2) % 5) * .06), at: .2 + ((k * .37 + i * .11) % 1) * .62, seed: k * 2 + i * 2 * PI / FISH[id][1] + i * .3, speed: (.5 + (k % 3) * .13) * (id === 'drifteel' ? .7 : 1) }; })); };
  let level = null;
  return {
    get level() { return level; }, get fish() { return fish?.length || 0; },
    // show: is ERIS close enough for the fish to matter
    update(dt, t, done, show) {
      level = level === null ? done ? 1 : 0 : near(level, done ? 1 : 0, dt / 5); ring.visible = done; const high = (HIGH - LOW) * level; water.visible = level > .01; water.scale.y = Math.max(.01, high); water.position.y = LOW + high / 2; lamp.emissiveIntensity = .15 + level * 1.1; weeds.children.forEach((w, i) => { const up = level > .3 ? 1 : level / .3; w.rotation.set(1.35 * (1 - up) + Math.sin(t * .9 + i) * .1 * up, Math.atan2(-w.position.x, -w.position.z) + (i % 2 ? .25 : -.25), Math.sin(t * .7 + i * 2) * .1 * up); });
      const live = show && level > .8; if (live && !fish) make(); bubbles.visible = show && level > .05;
      if (bubbles.visible) { for (let i = 0; i < N; i++) { const k = (t * (.16 + i % 3 * .03) + i / N) % 1; o.position.set(.2 + Math.sin(t * 2 + i) * .02, LOW + k * high, .1 + Math.cos(t * 1.7 + i * 2) * .02); o.scale.setScalar(.6 + (i % 4) * .3); o.updateMatrix(); bubbles.setMatrixAt(i, o.matrix); } bubbles.instanceMatrix.needsUpdate = true; }
      for (const f of fish || []) { f.q.visible = live; if (!live) continue; const a = f.seed + t * f.speed * f.way, r = f.r * (1 + Math.sin(t * .4 + f.seed) * .12); f.q.position.set(Math.cos(a) * r, LOW + .08 + (HIGH - LOW - .16) * Math.min(.95, Math.max(.05, f.at + Math.sin(t * .33 + f.seed * 3) * .08)), Math.sin(a) * r); f.q.rotation.y = (f.way > 0 ? -a : PI - a) + (f.pose ? 0 : Math.sin(t * 9 + f.seed * 5) * .16); f.pose?.(t + f.seed, .6, { walked: t * .5, treat: '', hop: 0 }); }
    },
  };
}

const LIGHTS = { light: '#ffe27a', water: '#5cc4ff', warmth: '#ff8a4a' }, OFF = new T.Color('#3a414b');
// station: the planter's rules, one bed of the kind the greenhouses have
export function buildPlanter(g, station) {
  const still = group(g); add(still, cyl(.5, .6, .52, 10), deep(), [0, .26, 0]); add(still, box(.72, .17, .14, .02), dark(), [0, .37, .48], [.14, 0, 0]); add(still, new T.CylinderGeometry(.6, .5, .3, 16, 1, true), shell(), [0, .62, 0]); add(still, new T.TorusGeometry(.6, .035, 5, 24), shell(), [0, .77, 0], [PI / 2, 0, 0]); add(still, cyl(.57, .5, .1, 16), mat('#5b4535', { rough: 1 }), [0, .7, 0]);
  add(still, box(.12, 1.5, .1, .03), shell(), [0, 1.3, -.6]); add(still, box(.1, .08, .62, .02), shell(), [0, 2.05, -.34]); add(still, cyl(.12, .26, .12, 12), shell(), [0, 2, 0]); add(still, cyl(.02, .02, .62, 5), bronze(), [.16, 1.05, -.56]); bake(still);
  const lamp = mat('#fff2c4', { glow: 0, id: 'planterlamp' }), coil = mat('#59616c', { glow: 0, id: 'plantercoil' }); add(g, cyl(.22, .22, .02, 14), lamp, [0, 1.93, 0]).castShadow = false; add(g, new T.TorusGeometry(.545, .02, 4, 24), coil, [0, .765, 0], [PI / 2, 0, 0]);
  const pips = Object.keys(LIGHTS).map((d, i) => [0, 1, 2].map(k => { const m = mat(LIGHTS[d], { glow: 1, id: `pip${d}${k}` }); add(g, box(.05, .045 + k * .02, .02, .005), m, [(i - 1) * .22 + (k - 1) * .06, .36 + k * .01, .552 - k * .0014], [.14, 0, 0]).castShadow = false; return [d, k, m, new T.Color(LIGHTS[d])]; })).flat();
  const bed = group(g, [0, .74, 0], 'bed'), mark = add(g, new T.OctahedronGeometry(.1, 0), mat('#ffcf6a', { glow: 1.3 }), [0, 2.4, 0]); mark.castShadow = false; let shown = '', size = 0;
  return { update(dt, t, on) {
    const [b] = station.beds, [dials] = station.dials, id = b?.crop || '', ripe = on && station.grown(0) >= 1; lamp.emissiveIntensity = on ? [.05, .8, 2][dials.light] : 0; coil.color.set(on ? ['#8fd8ff', '#59616c', '#ff7a3a'][dials.warmth] : '#59616c'); coil.emissive.copy(coil.color); coil.emissiveIntensity = on ? [.8, 0, 1.4][dials.warmth] : 0;
    for (const [d, k, m, c] of pips) { const lit = on && k <= dials[d]; m.color.copy(lit ? c : OFF); m.emissive.copy(m.color); m.emissiveIntensity = lit ? 1.1 : 0; }
    mark.visible = ripe; mark.rotation.y = t * 1.6; mark.position.y = 2.4 + Math.sin(t * 2.4) * .05;
    if (id !== shown) { bed.clear(); shown = id; size = 0; if (id) for (const [x, z] of [[-.2, -.14], [.2, -.1], [0, .22]]) { const p = plantOf(id); p.position.set(x, 0, z); p.rotation.y = x * 20 + z * 9; bed.add(p); } }
    if (!id) return; const n = right(id, dials).length, want = (.14 + .56 * station.grown(0)) * (thrives(id, dials) ? 1.12 : .82 + n * .06), k = size ? 1 - Math.exp(-dt * 2) : 1; size += (want - size) * k; for (const p of bed.children) { p.scale.setScalar(tallOf(id) * size); p.rotation.x = (3 - n) * .08; }
  } };
}
