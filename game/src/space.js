// The ship in orbit from outside, the planets, and the camera moves between them. While ERIS walks around aboard (mode 'walk'), play.js has the camera
// and this file only keeps what is outside the windows moving. The rooms are in ship/.
import * as T from 'three';
import ERIS from './eris.js';
import { clamp, lerp, random, smooth } from './level.js';
import { podModel } from './waterworks.js';
import { makeFlight } from './flight.js';
import { buildObservatory } from './observatory.js';
import { FLOOR, domeAt, leanAt } from './ship/rooms.js';
import { makeCues, sound } from './sound.js';

const { mat, shader, add, group, loft, box, cyl, span } = ERIS, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const hash3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise3(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j), w = smooth(0, 1, z - k), h = (a, b, c) => hash3(i + a, j + b, k + c);
  return lerp(lerp(lerp(h(0, 0, 0), h(1, 0, 0), u), lerp(h(0, 1, 0), h(1, 1, 0), u), v), lerp(lerp(h(0, 0, 1), h(1, 0, 1), u), lerp(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
const SUN = V(.86, .42, -.36).normalize();        // direction toward the star

// `dry` and `lush` hold the colours for low ground, shore, plains (3) and heights. Worlds that can't be visited yet have no `lush`.
export const WORLDS = [
  { id: 'meadow', at: [-200, -66, 420], r: 150, seed: 3, rough: 1, sky: '#ffdf9e', lushSky: '#a6ecdc', dry: ['#8a5a3c', '#c79a62', '#dcb469', '#cb9d57', '#b98a4c', '#efdcae'], lush: ['#2b9da6', '#dccf9c', '#a7c479', '#8db75f', '#4f9150', '#d9e6bd'], lamps: '#ff8a4a' },
  { id: 'forest', at: [-800, 20, 470], r: 112, seed: 11, rough: 1.5, sky: '#5f8f86', dry: ['#122233', '#1a3444', '#1d434e', '#193a4a', '#2a4c62', '#466a80'], lamps: '#ffd27a', lushSky: '#7fd8e8', lush: ['#123a52', '#1f7f86', '#2a5f63', '#2f9c94', '#5b57a6', '#8fd6cf'], night: true },
  { id: 'coast', at: [-1470, -70, 560], r: 178, seed: 23, rough: .7, sky: '#9fb8c4', lushSky: '#8fdcf0', dry: ['#3d6476', '#b3ab96', '#8d9890', '#98a096', '#7f8d8a', '#b4b8b4'], lush: ['#1f94a8', '#f0dfb4', '#8cc490', '#f09ab4', '#6fb488', '#f2ece0'], lamps: '#ffd08a' },
  // The next two are not on the star tablets, so they lie off the line that joins the others
  { id: 'ice', at: [-2120, 210, 520], r: 134, seed: 53, rough: 1.3, sky: '#a9cfe6', dry: ['#5d7f9c', '#8fb0c6', '#c3d6e2', '#b3cadb', '#d6e4ec', '#f2f8fb'], lamps: '#8fe6ff' },
  { id: 'sky', at: [-2760, -250, 520], r: 118, seed: 71, rough: 2.3, sky: '#b9a3c9', dry: ['#4d4668', '#7a6a86', '#a08aa0', '#8f7a94', '#b59aa6', '#d9c6cc'], lamps: '#c9a2ff', lushSky: '#a8dcff', lush: ['#5fa6d8', '#d8c79c', '#8fcf86', '#9ed78f', '#5aa593', '#f4f1f6'] },
  { id: 'four', at: [-3350, 45, 480], r: 128, seed: 37, rough: 1.9, sky: '#a5827c', dry: ['#3a2a30', '#49343a', '#5c4245', '#6b4d4b', '#543c42', '#8b7470'], lamps: '#35d9b0' },
];

function buildWorld(scene, w) {
  const root = group(scene, w.at, w.id), spin = group(root), rnd = random(w.seed), tilt = .3; root.rotation.z = tilt;
  const geo = new T.IcosahedronGeometry(1, 17), p = geo.attributes.position, n = p.count, tall = new Float32Array(n), q = V();
  const rise = d => { const s = w.seed * 7.3, a = noise3(d.x * 1.7 + s, d.y * 1.7, d.z * 1.7), b = noise3(d.x * 4.1, d.y * 4.1 + s, d.z * 4.1), c = noise3(d.x * 9.7, d.y * 9.7, d.z * 9.7 + s); return a * .58 + b * .29 + c * .13; };
  for (let i = 0; i < n; i++) { q.fromBufferAttribute(p, i).normalize(); const h = tall[i] = rise(q), up = Math.max(h, .43) - .43; q.multiplyScalar(w.r * (1 + up * .2 * w.rough)); p.setXYZ(i, q.x, q.y, q.z); }
  geo.computeVertexNormals(); geo.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3), 3));
  const ground = mat('#ffffff', { rough: .95, rim: .12, id: `world-${w.id}` }); ground.vertexColors = true;
  const m = add(spin, geo, ground); m.castShadow = m.receiveShadow = false;
  function paint(health) {          // plains turn green in patches as a world recovers, and lakes fill last
    const c = geo.attributes.color, dry = w.dry.map(x => new T.Color(x)), lush = (w.lush || w.dry).map(x => new T.Color(x)), k = new T.Color();
    for (let i = 0; i < n; i += 3) {
      const h = (tall[i] + tall[i + 1] + tall[i + 2]) / 3; q.fromBufferAttribute(p, i).normalize(); const r = hash3(q.x * 9, q.y * 9, q.z * 9);
      const kind = h < .43 ? 0 : h < .458 ? 1 : h > .66 || Math.abs(q.y) > .9 ? 5 : r < .5 ? 2 : r < .8 ? 3 : 4, patch = noise3(q.x * 3 + 9, q.y * 3, q.z * 3) * .75 + r * .1;
      k.copy(dry[kind]).lerp(lush[kind], health >= 1 ? 1 : smooth(patch - .06, patch + .05, health * .95)).multiplyScalar(kind < 2 ? .9 + r * .2 : 1); for (let j = 0; j < 3; j++) c.setXYZ(i + j, k.r, k.g, k.b);
    }
    c.needsUpdate = true; air.uniforms.c.value.set(w.sky).lerp(new T.Color(w.lushSky || w.sky), health); clouds.count = Math.round(clouds.instanceMatrix.count * (w.night ? .5 : w.lush ? .35 + .65 * health : .8)); if (w.night) lamps.count = Math.round(L * (1 - health));
  }
  // Air: a thin glow that fades out away from the star
  const air = shader('varying vec3 n,v,w;void main(){vec4 m=modelMatrix*vec4(position,1.);w=normalize(mat3(modelMatrix)*normal);v=normalize(cameraPosition-m.xyz);n=w;gl_Position=projectionMatrix*viewMatrix*m;}',
    `varying vec3 n,v;uniform vec3 c,s;void main(){float f=dot(normalize(n),normalize(v)),e=pow(clamp(-f*2.35,0.,1.),2.2),l=smoothstep(-.35,.5,dot(normalize(n),s));gl_FragColor=vec4(c,e*l);
      #include <colorspace_fragment>
    }`, { c: { value: new T.Color(w.sky) }, s: { value: SUN } }, { side: T.BackSide, blending: T.AdditiveBlending }); add(root, new T.SphereGeometry(w.r * 1.105, 48, 32), air);
  // Clouds: flat puffs gathered in streaks
  const N = 130, clouds = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), mat(w.lush && !w.night ? '#fff8ea' : '#8fa3a0', { rough: 1, rim: .1, glow: w.lush && !w.night ? .22 : .04 }), N), o = new T.Object3D(); let lat = 0, lon = 0;
  for (let i = 0; i < N; i++) { if (i % 7 === 0) { lat = Math.asin(rnd() * 1.7 - .85); lon = rnd() * 6.283; } const a = lat + (rnd() - .5) * .13, b = lon + (i % 7) * .085 + rnd() * .05, s = w.r * (.028 + rnd() * .038); o.position.set(Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)); o.up.set(0, 1, 0); o.lookAt(0, 0, 0); o.position.multiplyScalar(w.r * 1.075); o.scale.set(s * 2.3, s * .85, s * .2); o.updateMatrix(); clouds.setMatrixAt(i, o.matrix); }
  clouds.frustumCulled = false; const sky = group(root); sky.add(clouds);
  // What the ancients left switched on: lines of lamps, just visible from orbit
  const L = 46, lamps = new T.InstancedMesh(box(1, 1, .5, .1), mat(w.lamps, { glow: 1.5, id: 'lamp-' + w.id }), L); let d = V(), step = V();
  for (let i = 0; i < L; i++) { if (i % 9 === 0) { d = V(rnd() - .5, (rnd() - .5) * .9, rnd() - .5).normalize(); step = V(rnd() - .5, rnd() - .5, rnd() - .5).cross(d).normalize().multiplyScalar(.042); } d.add(step).normalize(); o.position.set(0, 0, 0); o.lookAt(d); o.position.copy(d).multiplyScalar(w.r * (1 + Math.max(0, rise(d) - .43) * .2 * w.rough) + .4); o.scale.setScalar(w.r * .0125); o.updateMatrix(); lamps.setMatrixAt(i, o.matrix); }
  spin.add(lamps); lamps.frustumCulled = false;
  let moon = null;
  if (w.id === 'meadow') {        // the ringed moon that hangs over the valley
    moon = group(root, [0, 0, 0]); const b = group(moon, [w.r * 1.62, 44, -20]); b.rotation.set(.5, 0, -.35); add(b, new T.IcosahedronGeometry(17, 3), mat('#e8ece2', { rough: .95, rim: .2 })).castShadow = false;
    const ring = new T.RingGeometry(23, 31, 40, 1); add(b, ring, new T.MeshBasicMaterial({ color: '#d7dcc4', side: T.DoubleSide, transparent: true, opacity: .62 }), [0, 0, 0], [Math.PI / 2, 0, 0]).castShadow = false;
  }
  paint(0);
  return { ...w, root, paint, pos: V(...w.at), update(t) { spin.rotation.y = w.seed + t * .012; sky.rotation.y = t * .021; if (moon) moon.rotation.y = 2.62 + t * .01; } };
}

// The launch deck, at the stern of the ship and at y = 0. The rest of the ship, toward the bow at -z, is in ship/hull.js.
function buildShip(scene) {
  const g = group(scene, [0, 0, 0], 'ship'), shell = mat('#e2e7f0', { rough: .35, metal: .1, rim: .2 }), deep = mat('#a3abb8', { rough: .4, metal: .25 }), dark = mat('#23262b', { rough: .85, rim: .25 }), glow = mat('#80c0ff', { glow: 1.1 }), cell = mat('#1c4a50', { rough: .3, metal: .4, rim: .5 }), warm = mat('#ffcf86', { glow: 1 });
  add(g, loft([[-7, 5.2, .5, .2, -.26], [4.6, 5.2, .5, .2, -.26], [6.6, 3.4, .42, .2, -.22]]), deep); add(g, loft([[-11, 3.4, 2.2, .6, -1.7], [-8, 5, 2.6, .7, -1.8], [3.6, 4.6, 2.3, .7, -1.66], [6.2, 2, .8, .3, -.85]]), shell);
  for (let i = 0; i < 4; i++) add(g, box(4.4, .03, .05, .01), dark, [0, .005, 4.4 - i * 2.4]);
  for (const s of [-1, 1]) { add(g, box(.09, .06, 10.6, .02), glow, [s * 2.52, -.02, -1.6]); for (let i = 0; i < 6; i++) add(g, box(.05, .28, .62, .02), warm, [s * 2.36, -1.55, 2.2 - i * 1.3]); }
  // Landing ring round the pod
  add(g, cyl(1.95, 2.1, .1, 20), dark, [0, .05, 0]); add(g, cyl(1.62, 1.62, .03, 20), deep, [0, .105, 0]); const clamps = [0, 1, 2, 3].map(i => { const c = group(g); c.rotation.y = i * Math.PI / 2 + .78; const a = group(c, [0, .1, 2.05]); add(a, box(.34, .5, .2, .05), shell, [0, .22, 0]); add(a, box(.22, .12, .5, .03), dark, [0, .42, -.2]); return a; });
  // Cabin, solar panels and dish
  add(g, loft([[-10.4, 2.6, 1.6, .4, .8], [-9, 3.7, 2.6, .6, 1.2], [-6, 3.6, 2.4, .6, 1.1], [-4.7, 2.7, 1, .3, .5]]), shell); add(g, loft([[-6.1, 2.7, .7, .2, 1.65], [-5.15, 2.35, .62, .2, 1.18]]), mat('#0d1a20', { rough: .15, rim: .8 })); for (const s of [-1, 1]) add(g, box(.05, .3, 1.9, .02), warm, [s * 1.86, 1.35, -7.6]);
  for (const s of [-1, 1]) { const w = group(g, [s * 2.4, -1.5, -7]); add(w, box(2, .2, .3, .05), dark, [s * .9, 0, 0]); for (let i = 0; i < 3; i++) { const q = group(w, [s * (2.9 + i * 2.35), 0, 0]); add(q, box(2.2, .07, 3.4, .03), deep); add(q, box(2, .03, 3.2, .01), cell, [0, .045, 0]); } }
  const mast = group(g, [1.35, 1.2, -4.2]); mast.scale.setScalar(.8); add(mast, cyl(.05, .08, 1.3, 6), deep, [0, .5, 0]); const dish = group(mast, [0, 1.2, 0]); add(dish, cyl(.95, .2, .35, 12, true), mat('#e2e7f0', { rough: .3, double: true }), [0, .1, .1], [.8, 0, 0]); add(dish, new T.IcosahedronGeometry(.1, 0), glow, [0, .45, .45]);
  return { g, update(t, free) { dish.rotation.y = t * .25; for (const c of clamps) c.rotation.x = free * .9; } };
}

// grounds: the planets that can be landed on, by id. Their ecodomes are shown in the observatory.
export function buildSpace(eris, grounds) {
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(40, 1, .1, 7000), rnd = random(77);
  const sky = add(scene, new T.SphereGeometry(5200, 24, 16), shader('varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    `varying vec3 d;float h(vec3 q){return fract(sin(dot(q,vec3(12.98,78.2,37.7)))*43758.5);}float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
     void main(){vec3 n=normalize(d);float b=dot(n,normalize(vec3(.35,.9,.25))),band=exp(-b*b*7.);float c=ns(n*3.+4.)*.6+ns(n*7.)*.3+ns(n*15.)*.1;float k=band*smoothstep(.3,.75,c);k=(floor(k*6.)+smoothstep(.0,.25,fract(k*6.)))/6.;
       vec3 col=mix(vec3(.0025,.007,.009),vec3(.005,.03,.031),band*.6+.1);col+=vec3(.012,.055,.05)*k*.8;gl_FragColor=vec4(col,1.);
       #include <colorspace_fragment>
     }`, {}, { side: T.BackSide, transparent: false })); sky.renderOrder = -2; sky.frustumCulled = false;
  const sp = [], ss = []; for (let i = 0; i < 1700; i++) { const y = rnd() * 2 - 1, a = rnd() * 6.283, r = Math.sqrt(1 - y * y); sp.push(Math.cos(a) * r * 5000, y * 5000, Math.sin(a) * r * 5000); ss.push(1.1 + rnd() ** 6 * 4); }
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3)); sg.setAttribute('size', new T.Float32BufferAttribute(ss, 1));
  const px = { value: 1 }, stars = new T.Points(sg, shader('attribute float size;uniform float uTime,px;varying float k;void main(){k=.55+.45*sin(uTime*(.6+size*.3)+position.x);vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=size*px;gl_Position=projectionMatrix*m;}', 'varying float k;void main(){vec2 p=abs(gl_PointCoord-.5);if(p.x+p.y>.5)discard;gl_FragColor=vec4(.86,.97,.94,k);}', { px })); stars.frustumCulled = false; stars.renderOrder = -1; scene.add(stars);
  const sun = new T.DirectionalLight('#fff3dc', 3); sun.position.copy(SUN).multiplyScalar(30); sun.castShadow = true; sun.shadow.mapSize.setScalar(1024); sun.shadow.normalBias = .03; sun.shadow.bias = -.0006; Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 70 });
  scene.add(sun, sun.target, new T.HemisphereLight('#bfe6e0', '#3b5a55', .62));

  const worlds = WORLDS.map(w => buildWorld(scene, w)), ship = buildShip(scene), rooms = buildObservatory(ship.g, worlds, grounds);
  {     // thin lines between the worlds, like the map on the star tablet
    const v = [], chain = worlds.filter(w => w.id !== 'ice' && w.id !== 'sky'); for (let i = 0; i < chain.length - 1; i++) { const a = chain[i].pos, b = chain[i + 1].pos, d = b.clone().sub(a), len = d.length(); d.normalize(); for (let s = chain[i].r * 1.35; s < len - chain[i + 1].r * 1.35; s += 15) v.push(...a.clone().addScaledVector(d, s).toArray(), ...a.clone().addScaledVector(d, s + 6).toArray()); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); scene.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: '#7fe3c8', transparent: true, opacity: .55 })));
  }
  const pod = group(scene, [0, .12, 0], 'pod'), pose = podModel(pod), flight = makeFlight(pod), home = pod.position.clone(); flight.set(0, 0);
  scene.add(eris.root); const head = eris.root.getObjectByName('head');

  const eye = V(), look = V(), wantEye = V(), wantLook = V(), up = V(0, 1, 0), DIR = V(), TURN = new T.Quaternion(); let goal = worlds[0];       // goal: the planet the pod or the signal is heading for
  const s = { mode: 'title', t: 0, pick: 0, shift: [0, 0], w: 1, h: 1, fresh: true, face: '', faceFor: 0 }; let inside = null;       // inside: the rooms, once ERIS has been aboard
  const act = { act: 'sit', face: 'neutral', view: null }, walk = { x: 0, z: 0, yaw: 0, dist: 0, go: 0, at: 0, r: 1.5, bend: 0 };
  const place = (x, y, z, yaw) => { eris.root.position.set(x, y, z); eris.root.rotation.set(0, yaw, 0); eris.root.visible = true; };
  const cut = (a, b) => { eye.set(...a); look.set(...b); };
  const tall = () => s.w / s.h < .8, wide = () => clamp((s.w / s.h - .8) / .8);

  // The launch, in seconds. ERIS hops in, the pod lifts off, then it falls toward the planet.
  const HOP = .7, AIR = .95, SHUT = 2, LIFT = 2.75, FALL = 5.5, END = 9.1;
  const launchCues = quick => makeCues(quick ? [[FALL, 'swoosh', { pitch: .6, gain: 1.4 }]] : [[.05, 'lid'], [HOP - .1, 'chirp', 'happy'], [HOP, 'jump'], [HOP + AIR, 'land', { ground: 'stone', hard: .7 }], [SHUT, 'lid'], [LIFT - .8, 'clamps'], [LIFT - .4, 'ignite'], [FALL, 'swoosh', { pitch: .6, gain: 1.4 }]]); let cue = null;
  function launch(t, clock) {
    cue(t);
    const jump = clamp((t - HOP) / AIR), hopping = t > HOP && jump < 1, TOP = 2.95, IN = 1.12;
    // Up and over the rim, then straight down onto the pod's floor, where ERIS sits so the lid can close
    const y = jump < .55 ? lerp(.02, TOP, 1 - (1 - jump / .55) ** 2) : lerp(TOP, IN, ((jump - .55) / .45) ** 2); place(0, y - smooth(SHUT, SHUT + .3, t) * .2, lerp(3.7, 0, Math.min(1, jump / .88)), Math.PI); if (t > SHUT + .4) eris.root.visible = false;
    act.act = hopping ? (jump < .5 ? 'jump' : 'fall') : jump === 1 ? 'sit' : 'rest'; act.face = t < HOP ? 'happy' : 'alert'; act.crouch = t < HOP ? span(t, HOP - .3, HOP) * .13 : 0;
    pose(0, clock, t < SHUT ? span(t, .05, .5) : 1 - span(t, SHUT, SHUT + .4));
    const rise = Math.max(0, t - LIFT), away = clamp((t - FALL) / (END - FALL)), lift = rise ** 2 * .75 + smooth(0, .8, rise) * .35;
    pod.position.copy(home); pod.quaternion.identity(); let f = smooth(LIFT - .45, LIFT, t) * .75, h = 0;
    if (t < FALL) { pod.position.y += lift; pod.position.z += Math.max(0, rise - 1) ** 2 * 1.1; pod.rotation.x = smooth(1, 2.4, rise) * .5; }
    else { const d = lerp(45, goal.pos.length() - goal.r * 1.03, away ** 1.5); pod.position.copy(DIR).multiplyScalar(d); pod.quaternion.copy(TURN); f = .5 * (1 - smooth(0, .25, away)); h = smooth(.3, .85, away); }
    flight.set(f, h);
    const jit = h * .05 + (t < FALL ? f * .012 : 0), j = k => Math.sin(clock * 61 * k + k) * jit;
    if (t < LIFT - .3) tall() ? cut([8.8, 2.7, 6.6], [0, 1.45, 2.15]) : cut([5.9, 2.1, 6.6], [-.2, 1.65, 1.3]);
    else if (t < FALL) {       // close to the pod at first, then back, until the whole ship is in view
      const k = smooth(.35, FALL - LIFT - .15, rise) ** 1.4; cut([lerp(6.5, 7.6, rise / 3), .9, 8.5], pod.position.clone().add(V(0, 1.2, 0)).toArray()); eye.lerp(tall() ? V(34, 58, 52) : V(52, 25, 9), k); look.lerp(V(0, 3, tall() ? -17 : -20), k * .95);
    }
    else { const side = V(1, 0, 0).cross(DIR).normalize(), p = pod.position; eye.copy(p).addScaledVector(DIR, lerp(-9, -6.4, away)).addScaledVector(side, tall() ? 1.2 : 2.6).add(V(tall() ? 1.2 : 3.1, .6, 0)); look.copy(p).addScaledVector(DIR, 5); }
    eye.x += j(1); eye.y += j(1.3); cam.fov = (tall() ? 54 : 40) + (t >= FALL ? away * 16 : 0);
  }
  // Going back to ERIS, who is already down there: only the signal travels
  function dive(t) { const k = smooth(0, 1.9, t); cam.fov = (tall() ? 54 : 40) + k * 22; eye.lerpVectors(s.from, goal.pos, k ** 2.2 * .62); look.copy(goal.pos); }

  // Leaning in to an ecodome: ERIS walks round it, on the side of the room, to where it is out of the way, then bends down to the glass
  function lean(dt) {
    const { x, z } = domeAt(s.pick), to = leanAt(s.pick), a = domeAt(s.pick).a + Math.PI, d = to.turn - walk.at, step = s.calm ? Math.abs(d) : Math.min(Math.abs(d), Math.min(1.5, Math.abs(d) * 4 + .1) / walk.r * dt), far = Math.abs(d) > .03;
    walk.at += Math.sign(d) * step; walk.r += (1.5 - walk.r) * (s.calm ? 1 : 1 - Math.exp(-dt * 5)); walk.dist += step * walk.r * eris.pace(0); walk.go += ((far ? 1 : 0) - walk.go) * (1 - Math.exp(-dt * 10)); if (walk.go < .004) walk.go = 0;
    walk.x = x + Math.sin(a + walk.at) * walk.r; walk.z = z + Math.cos(a + walk.at) * walk.r; const want = a + walk.at + (far && Math.abs(d) > .15 ? Math.sign(d) * Math.PI / 2 : Math.PI), q = want - walk.yaw; walk.yaw += Math.atan2(Math.sin(q), Math.cos(q)) * (s.calm ? 1 : 1 - Math.exp(-dt * 7)); walk.bend += ((far ? 0 : .16) - walk.bend) * (1 - Math.exp(-dt * 4));
    place(walk.x, FLOOR, walk.z, walk.yaw); eris.root.rotation.set(walk.bend, walk.yaw, 0, 'YXZ'); act.act = walk.go > .1 ? 'go' : 'rest'; act.crouch = walk.bend * .4; act.face = s.faceFor > 0 ? s.face : clock17(6) ? 'happy' : 'neutral';
  }
  let beat = 0; const clock17 = len => beat % 17 > 17 - len;       // now and then ERIS smiles

  return {
    scene, cam, state: s, worlds, sun, rooms,
    size(w, h, pixels) { s.w = w; s.h = h; px.value = pixels; cam.aspect = w / h; },
    setHealth: (i, k) => worlds[i].paint(k),
    board(rooms) { inside = rooms; },
    // from: the camera that is in use now, when that is not this one. quick: leaves out the first half of the launch.
    go(mode, { from, quick } = {}) {
      const room = mode === 'dome'; if (inside) inside.visible = mode === 'walk' || mode === 'launch' || room; pod.visible = mode !== 'walk' && !room; if (from) { eye.copy(from.position); from.getWorldDirection(look).multiplyScalar(room ? 3 : 6).add(eye); cam.position.copy(eye); cam.fov = from.fov; s.shift = [0, 0]; s.fresh = false; }
      if (room) { const r = eris.root, d = domeAt(s.pick), at = Math.atan2(r.position.x - d.x, r.position.z - d.z) - d.a - Math.PI; Object.assign(walk, { at: Math.atan2(Math.sin(at), Math.cos(at)), r: Math.hypot(r.position.x - d.x, r.position.z - d.z), yaw: r.rotation.y, go: 0, bend: 0 }); } else eris.root.rotation.x = 0;
      if (mode !== 'walk' && !room) { sun.target.position.set(0, 0, 0); sun.position.copy(SUN).multiplyScalar(30); } s.mode = mode; s.t = quick ? FALL : 0; goal = worlds[s.pick]; DIR.copy(goal.pos).normalize(); TURN.setFromUnitVectors(up, DIR.clone().negate()); if (mode === 'launch') cue = launchCues(quick); if (mode === 'dive') sound.play('dive'); s.from = cam.position.clone(); if (mode === 'title') { pod.position.copy(home); pod.quaternion.identity(); flight.set(0, 0); }
    },
    // Where ERIS stands beside the ecodome, and the way the camera looks at it, for when it steps back
    beside: () => s.mode === 'dome' ? { x: walk.x, z: walk.z, yaw: walk.yaw, aim: leanAt(s.pick).aim } : null,
    react(face, sec = 1.4) { s.face = face; s.faceFor = sec; },
    ends: () => s.mode === 'launch' ? END : 1.9,
    // How white the screen is, from 0 to 1
    flash: () => s.mode === 'launch' ? smooth(END - .75, END - .05, s.t) : s.mode === 'dive' ? smooth(1.2, 1.85, s.t) : 0,
    worldAt(x, y) { const r = new T.Raycaster(); r.setFromCamera(new T.Vector2(x / s.w * 2 - 1, 1 - y / s.h * 2), cam); let best = -1, low = 1e9; worlds.forEach((w, i) => { const at = r.ray.intersectSphere(new T.Sphere(w.pos, w.r * 1.08), V()); if (at && at.distanceTo(cam.position) < low) { low = at.distanceTo(cam.position); best = i; } }); return best; },
    update(dt, clock, watcher) {       // watcher: the camera in use while ERIS walks around
      if (s.mode === 'walk') { s.t += dt; rooms.around(dt, clock); worlds.forEach(w => w.update(clock)); ship.update(clock, 0); sky.position.copy(watcher.position); stars.position.copy(watcher.position); sun.position.copy(SUN).multiplyScalar(30).add(sun.target.position); return; }
      s.t += dt; s.faceFor -= dt; beat = clock; let sx = 0, sy = 0; const still = s.calm;
      if (s.mode === 'title' || s.mode === 'planets') {
        pose(0, clock, 0); place(-.55, .02, 4.9, 2.45); act.act = 'sit'; act.crouch = 0; act.face = s.faceFor > 0 ? s.face : clock17(3.5) ? 'happy' : 'neutral';
        if (s.mode === 'title') {
          const a = still ? 0 : Math.sin(clock * .13) * .12, w = wide(); cam.fov = lerp(55, 36, w);
          if (tall()) { wantEye.set(1.15 + a, 1.25, 1.75); wantLook.set(-.62, .62, 4.9); sy = -.075; } else { wantEye.set(1.15 + a, 1.15 + a * .3, 2); wantLook.set(-.55, .66, 4.9); sx = -lerp(.1, .235, w); }
        } else { const w = worlds[s.pick]; cam.fov = tall() ? 54 : 40; const far = w.r * (tall() ? 4.3 : 3.7); wantEye.copy(w.pos).add(V(far * .16, far * .1, -far)); wantLook.copy(w.pos); if (tall()) sy = .17; else sx = -.17; }
        if (s.mode === 'title' && !s.fresh) { const far = Math.hypot(eye.x - wantEye.x, eye.z - wantEye.z); wantEye.y += Math.min(60, far * .7); wantEye.x += Math.min(60, far * .5); }       // come back over the ship, not through it
        const f = s.fresh ? 1 : 1 - Math.exp(-dt * (s.mode === 'title' ? 3 : 2.6)); eye.lerp(wantEye, f); look.lerp(wantLook, f); s.shift[0] += (sx - s.shift[0]) * f; s.shift[1] += (sy - s.shift[1]) * f; s.fresh = false;
      } else if (s.mode === 'dome') {
        const upright = s.h >= s.w, fov = upright ? 54 : 40, f = still ? 1 : 1 - Math.exp(-dt * 4); lean(dt); rooms.update(dt, clock, { pick: s.pick, tall: upright, aspect: s.w / s.h, fov, eye: wantEye, look: wantLook });
        if (upright) sy = s.h < 700 ? .235 : lerp(.2, .16, clamp((s.h - 740) / 110)); else sx = -.13 * wide() - .02; cam.fov += (fov - cam.fov) * f; eye.lerp(wantEye, f); look.lerp(wantLook, f); s.shift[0] += (sx - s.shift[0]) * f; s.shift[1] += (sy - s.shift[1]) * f;
      } else { s.shift = [0, 0]; if (s.mode === 'launch') launch(Math.min(s.t, END), clock); else dive(Math.min(s.t, 1.9)); }
      cam.position.copy(eye); cam.up.copy(up); cam.lookAt(look); cam.setViewOffset(s.w, s.h, s.shift[0] * s.w, s.shift[1] * s.h, s.w, s.h); cam.updateMatrixWorld();
      sky.position.copy(eye); stars.position.copy(eye); act.view = s.mode === 'dome' && !(s.faceFor > 0) ? wantLook : eye;
      worlds.forEach(w => w.update(clock)); ship.update(clock, s.mode === 'launch' ? smooth(LIFT - .8, LIFT - .3, s.t) : 0);
      eris.root.updateMatrixWorld(); eris.update(clock, { ...act, dt, rate: 9, go: s.mode === 'dome' ? walk.go : 0, dist: walk.dist }); if (act.act === 'sit') head.rotation.x -= .42;       // looks up at the player instead of at its feet
    },
    dispose() { scene.remove(eris.root); scene.traverse(o => { o.geometry?.dispose(); }); sun.shadow.map?.dispose(); },
  };
}
