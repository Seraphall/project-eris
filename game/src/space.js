// The space around the ship, the planets, and the camera moves between them. While ERIS walks around aboard (mode 'walk'), play.js has the camera
// and this file only keeps what is outside the windows moving. The rooms are in ship/.
import * as T from 'three';
import ERIS from './eris.js';
import { clamp, lerp, random, smooth } from './level.js';
import { RAMP, podModel } from './waterworks.js';
import { makeFlight } from './flight.js';
import { condense } from './living.js';
import { buildObservatory } from './observatory.js';
import { leaning } from './moves.js';
import { FLOOR, SPOTS, START, domeAt, leanAt } from './ship/rooms.js';
import { buildRooms } from './ship/parts.js';
import { buildHatch } from './ship/hull.js';
import { makeCues, sound } from './sound.js';
import * as intro from './intro.js';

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
  { id: 'ice', at: [-2120, 210, 520], r: 134, seed: 53, rough: 1.3, sky: '#a9cfe6', dry: ['#5d7f9c', '#8fb0c6', '#c3d6e2', '#b3cadb', '#d6e4ec', '#f2f8fb'], lushSky: '#a8dcff', lush: ['#2a8fc4', '#a9dcea', '#eef6ff', '#bcdcec', '#d6e9fb', '#ffffff'], lamps: '#8fe6ff' },
  { id: 'sky', at: [-2760, -250, 520], r: 118, seed: 71, rough: 2.3, sky: '#b9a3c9', dry: ['#4d4668', '#7a6a86', '#a08aa0', '#8f7a94', '#b59aa6', '#d9c6cc'], lamps: '#c9a2ff', lushSky: '#a8dcff', lush: ['#5fa6d8', '#d8c79c', '#8fcf86', '#9ed78f', '#5aa593', '#f4f1f6'] },
  { id: 'city', at: [-3350, 45, 480], r: 128, seed: 37, rough: 1.4, sky: '#7f9aa0', dry: ['#0f2b38', '#143a46', '#1c4c55', '#285c60', '#5d6d66', '#8d8f7e'], lushSky: '#8fe6e0', lush: ['#127c92', '#2fb0a8', '#8fd0a4', '#7fc48a', '#b8674c', '#efe6d0'], lamps: '#35d9b0' },
];
const LAP = 3950;        // the planet select goes round, and this is how far apart a world and its next copy are: the row of worlds, and a gap wide enough that the last stays out of sight beside the first

function buildWorld(scene, w) {
  const root = group(scene, w.at, w.id), spin = group(root), rnd = random(w.seed), tilt = .3; root.rotation.z = tilt;
  const geo = new T.IcosahedronGeometry(1, 17), p = geo.attributes.position, n = p.count, tall = new Float32Array(n), q = V();
  const rise = d => { const s = w.seed * 7.3, a = noise3(d.x * 1.7 + s, d.y * 1.7, d.z * 1.7), b = noise3(d.x * 4.1, d.y * 4.1 + s, d.z * 4.1), c = noise3(d.x * 9.7, d.y * 9.7, d.z * 9.7 + s); return a * .58 + b * .29 + c * .13; };
  for (let i = 0; i < n; i++) { q.fromBufferAttribute(p, i).normalize(); const h = tall[i] = rise(q), up = Math.max(h, .43) - .43; q.multiplyScalar(w.r * (1 + up * .2 * w.rough)); p.setXYZ(i, q.x, q.y, q.z); }
  geo.computeVertexNormals(); geo.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3), 3));
  const ground = mat('#ffffff', { rough: .95, rim: .12, id: `world-${w.id}` }); ground.vertexColors = true; const wet = new Float32Array(n), haze = { value: new T.Color(w.sky) }, base = ground.onBeforeCompile;
  geo.setAttribute('wet', new T.BufferAttribute(wet, 1));
  // From orbit: air in front of the ground too, thicker toward the edge, and the star's light on open water
  ground.onBeforeCompile = (s, gl) => {
    base(s, gl); s.uniforms.uAir = haze; s.uniforms.uStar = { value: SUN }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float wet;varying float vWet;varying vec3 vOut;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWet = wet; vOut = mat3(modelMatrix) * position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uAir,uStar;varying float vWet;varying vec3 vOut;').replace('#include <opaque_fragment>', `
      vec3 o = normalize(vOut), e = normalize(cameraPosition - vW); float day = smoothstep(-.2, .45, dot(o, uStar)), edge = 1. - max(dot(o, e), 0.), shine = max(dot(o, normalize(uStar + e)), 0.);
      outgoingLight = mix(outgoingLight, uAir * 1.05, day * (pow(edge, 3.) * .75 + .04)) + vWet * day * vec3(1., .92, .75) * (pow(shine, 60.) * .5 + pow(shine, 9.) * .1);
      #include <opaque_fragment>`);
  }; const key = ground.customProgramCacheKey(); ground.customProgramCacheKey = () => key + '|orbit';
  const m = add(spin, geo, ground); m.castShadow = m.receiveShadow = false;
  function paint(health) {          // plains turn green in patches as a world recovers, and lakes fill last
    const c = geo.attributes.color, dry = w.dry.map(x => new T.Color(x)), lush = (w.lush || w.dry).map(x => new T.Color(x)), k = new T.Color();
    for (let i = 0; i < n; i += 3) {
      const h = (tall[i] + tall[i + 1] + tall[i + 2]) / 3; q.fromBufferAttribute(p, i).normalize(); const r = hash3(q.x * 9, q.y * 9, q.z * 9);
      const kind = h < .43 ? 0 : h < .458 ? 1 : h > .66 || Math.abs(q.y) > .9 ? 5 : r < .5 ? 2 : r < .8 ? 3 : 4, patch = noise3(q.x * 3 + 9, q.y * 3, q.z * 3) * .75 + r * .1;
      k.copy(dry[kind]).lerp(lush[kind], health >= 1 ? 1 : smooth(patch - .06, patch + .05, health * .95)).multiplyScalar(kind < 2 ? .9 + r * .2 : 1); for (let j = 0; j < 3; j++) { c.setXYZ(i + j, k.r, k.g, k.b); wet[i + j] = kind ? 0 : .3 + .7 * health; }
    }
    c.needsUpdate = geo.attributes.wet.needsUpdate = true; haze.value.set(w.sky).lerp(new T.Color(w.lushSky || w.sky), health); air.uniforms.c.value.set(w.sky).lerp(new T.Color(w.lushSky || w.sky), health); clouds.count = Math.round(clouds.instanceMatrix.count * (w.night ? .5 : w.lush ? .35 + .65 * health : .8)); if (w.night) lamps.count = Math.round(L * (1 - health));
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
  return { ...w, root, paint,
    // For the film before a new game: many more lines of lamps on the side that is turned toward `from`, all of them off. Returns { lit(k), end() }.
    wire(from) {
      const N = 14, M = 13, more = new T.InstancedMesh(lamps.geometry, lamps.material, N * M), r = random(5), c = spin.worldToLocal(from.clone()).normalize(), side = V(0, 1, 0).cross(c).normalize(), top = c.clone().cross(side), q = V(), way = V(); more.frustumCulled = lamps.visible = false; more.count = 0; spin.add(more);
      for (let i = 0; i < N; i++) { const a = i * 2.4, far = .16 + .7 * Math.sqrt((i + .5) / N), b = a + 1.2 + r() * 1.4; q.copy(c).addScaledVector(side, Math.cos(a) * far).addScaledVector(top, Math.sin(a) * far).normalize(); way.copy(side).multiplyScalar(Math.cos(b)).addScaledVector(top, Math.sin(b)).multiplyScalar(.036); for (let k = 0; k < M; k++) { q.add(way).normalize(); o.position.set(0, 0, 0); o.lookAt(q); o.position.copy(q).multiplyScalar(w.r * (1 + Math.max(0, rise(q) - .43) * .2 * w.rough) + .5); o.scale.setScalar(w.r * .014); o.updateMatrix(); more.setMatrixAt(i * M + k, o.matrix); } }
      return { lit(k) { more.count = Math.round(N * M * k); }, end() { more.removeFromParent(); more.dispose(); lamps.visible = true; } };
    }, pos: V(...w.at), update(t) { spin.rotation.y = w.seed + t * .012; sky.rotation.y = t * .021; if (moon) moon.rotation.y = 2.62 + t * .01; } };
}

// grounds: the planets that can be landed on, by id. Their ecodomes are shown in the observatory.
export function buildSpace(eris, grounds) {
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(40, 1, .1, 7000), rnd = random(77);
  const sky = add(scene, new T.SphereGeometry(5200, 24, 16), shader('varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    `varying vec3 d;float h(vec3 q){return fract(sin(dot(q,vec3(12.98,78.2,37.7)))*43758.5);}float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
     uniform vec3 s;void main(){vec3 n=normalize(d);float b=dot(n,normalize(vec3(.35,.9,.25))),band=exp(-b*b*7.);
       // A river of gas, teal at its edges and rose at its heart, with lanes of dust across it
       vec3 q=n*3.+4.;float c=ns(q)*.6+ns(n*7.)*.3+ns(n*15.)*.1,w=ns(n*2.2+11.+c*1.4),dust=smoothstep(.42,.75,ns(n*5.+c*2.+20.)*.7+ns(n*17.)*.3)*exp(-b*b*30.);float k=band*smoothstep(.28,.85,c);
       vec3 col=mix(vec3(.0025,.007,.011),vec3(.005,.028,.033),band*.6+.1);col+=mix(vec3(.010,.050,.052),vec3(.052,.024,.050),smoothstep(.42,.72,w)*band)*k;col*=1.-dust*.6;
       // The star that lights it all
       float m=max(dot(n,s),0.);col+=vec3(1.,.86,.62)*(smoothstep(.99965,.9999,m)*2.+pow(m,900.)*.5+pow(m,60.)*.07+pow(m,8.)*.012);
       col+=(h(vec3(gl_FragCoord.xy,1.))-.5)*.0016;gl_FragColor=vec4(col,1.);
       #include <colorspace_fragment>
     }`, { s: { value: SUN } }, { side: T.BackSide, transparent: false })); sky.renderOrder = -2; sky.frustumCulled = false;
  const sp = [], ss = [], sc = [], tints = ['#dbf7f0', '#dbf7f0', '#cfe0ff', '#fff0d2', '#ffd9bd'].map(c => new T.Color(c)); for (let i = 0; i < 1700; i++) { const y = rnd() * 2 - 1, a = rnd() * 6.283, r = Math.sqrt(1 - y * y); sp.push(Math.cos(a) * r * 5000, y * 5000, Math.sin(a) * r * 5000); ss.push(1.1 + rnd() ** 6 * 4 + (i % 85 ? 0 : 7)); sc.push(...tints[i % 5].toArray()); }
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3)); sg.setAttribute('size', new T.Float32BufferAttribute(ss, 1)); sg.setAttribute('tint', new T.Float32BufferAttribute(sc, 3));
  const px = { value: 1 }, stars = new T.Points(sg, shader('attribute float size;attribute vec3 tint;uniform float uTime,px;varying float k,big;varying vec3 c;void main(){c=tint;big=step(7.,size);k=.6+.4*sin(uTime*(.6+min(size,5.)*.3)+position.x);vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=size*px;gl_Position=projectionMatrix*m;}',
    // The brightest have four thin rays
    'varying float k,big;varying vec3 c;void main(){vec2 p=abs(gl_PointCoord-.5);float a=k;if(big>.5){float r=length(p);a=(smoothstep(.16,.06,r)+smoothstep(.5,.0,r)*smoothstep(.06,.0,min(p.x,p.y))*.7)*(.6+.4*k);if(a<.02)discard;}else if(p.x+p.y>.5)discard;gl_FragColor=vec4(c,min(a,1.));}', { px })); stars.frustumCulled = false; stars.renderOrder = -1; scene.add(stars);
  const sun = new T.DirectionalLight('#fff3dc', 3); sun.position.copy(SUN).multiplyScalar(30); sun.castShadow = true; sun.shadow.mapSize.setScalar(1024); sun.shadow.normalBias = .03; sun.shadow.bias = -.0006; Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 70 });
  scene.add(sun, sun.target, new T.HemisphereLight('#bfe6e0', '#3b5a55', .62));

  const worlds = WORLDS.map(w => buildWorld(scene, w)), deck = group(scene, [0, 0, 0], 'ship'), rooms = buildObservatory(deck, worlds, grounds);
  const inside = group(scene, [0, 0, 0], 'inside'), hull = group(scene, [0, 0, 0], 'outside'), lamps = buildRooms(inside, hull), hatch = buildHatch(hull); inside.visible = false; hatch(0);       // inside: what only shows from within the rooms
  {     // dust that drifts through the lamplight in the rooms
    const v = []; for (let i = 0; i < 220; i++) v.push(rnd() * 30 - 15, FLOOR + .2 + rnd() * 3, -37 + rnd() * 20); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
    const motes = new T.Points(g, shader('uniform float uTime,px;varying float k;void main(){vec3 p=position+vec3(sin(uTime*.13+position.z*3.),sin(uTime*.17+position.x*5.)*.5,cos(uTime*.11+position.y*7.))*.4;vec4 m=modelViewMatrix*vec4(p,1.);k=(.35+.35*sin(uTime*.5+position.x*9.))*smoothstep(.6,1.6,-m.z)*smoothstep(9.,4.,-m.z);gl_PointSize=clamp(9./-m.z,1.,4.)*px;gl_Position=projectionMatrix*m;}', 'varying float k;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;gl_FragColor=vec4(1.,.96,.86,k*(1.-r*2.));}', { px })); motes.frustumCulled = false; inside.add(motes);
  }
  const trail = group(scene, [0, 0, 0], 'trail');
  {     // thin lines between the worlds, like the map on the star tablet
    const v = [], chain = worlds.filter(w => w.id !== 'ice' && w.id !== 'sky'); for (let i = 0; i < chain.length - 1; i++) { const a = chain[i].pos, b = chain[i + 1].pos, d = b.clone().sub(a), len = d.length(); d.normalize(); for (let s = chain[i].r * 1.35; s < len - chain[i + 1].r * 1.35; s += 15) v.push(...a.clone().addScaledVector(d, s).toArray(), ...a.clone().addScaledVector(d, s + 6).toArray()); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); const m = new T.LineBasicMaterial({ color: '#7fe3c8', transparent: true, opacity: .55 }); for (const k of [0, -1, 1]) { const l = new T.LineSegments(g, m); l.position.x = k * LAP; l.visible = !k; trail.add(l); }
  }
  // The drop pod stands in the pod bay with its ramp toward the door. It is the one that flies.
  const pod = group(scene, [SPOTS.droppod.x, FLOOR + .05, SPOTS.droppod.z], 'pod'), pose = podModel(pod), flight = (condense(pod), makeFlight(pod)), home = pod.position.clone(), AFT = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), -Math.PI / 2), park = () => { pod.position.copy(home); pod.quaternion.copy(AFT); pose(0, 0, 0); flight.set(0, 0); hatch(0); bulb.intensity = 0; }, bulb = new T.PointLight('#dcefff', 0, 16, 1.3); scene.add(bulb); park();
  scene.add(eris.root); const head = eris.root.getObjectByName('head');

  const eye = V(), look = V(), wantEye = V(), wantLook = V(), up = V(0, 1, 0), DIR = V(), TURN = new T.Quaternion(), LEAN = new T.Quaternion(), SIDE = V(1, 0, 0), ZERO = V(); let goal = worlds[0];       // goal: the planet the pod or the signal is heading for
  const SEAT = V(-2.9, 8.1, -33.6), VIEW = .7, round = (x, y, z) => V(x, y, z).applyAxisAngle(up, VIEW).add(SEAT);       // the title screen: ERIS sits on the edge of the roof over the charging bay. The camera looks that way because nothing but stars is behind it: no planets, and no other part of the ship.
  const shine = at => { sun.target.position.copy(at); sun.position.copy(SUN).multiplyScalar(30).add(at); };       // shadows are only drawn round this place
  const s = { mode: 'title', t: 0, pick: 0, shift: [0, 0], w: 1, h: 1, fresh: true, face: '', faceFor: 0 };
  const act = { act: 'sit', face: 'neutral', view: null }, walk = { x: 0, z: 0, yaw: 0, dist: 0, go: 0, at: 0, r: 1.5, bend: 0 };
  const place = (x, y, z, yaw) => { eris.root.position.set(x, y, z); eris.root.rotation.set(0, yaw, 0); eris.root.visible = true; };
  const cut = (a, b) => { eye.set(...a); look.set(...b); };
  const tall = () => s.w / s.h < .8, wide = () => clamp((s.w / s.h - .8) / .8);

  // The launch, in seconds. The pod opens and lets its ramp down, ERIS walks up and turns round, the pod closes, leaves through the roof of the bay and falls toward the planet.
  const OPEN = .35, WALK = 1.15, IN = 3.95, SHUT = 4.7, DOORS = 5.1, LIFT = 6, OUT = 7.35, FALL = 9.7, END = 13.3, FROM = 3.9;       // FROM: how far from the pod ERIS starts
  const launchCues = quick => makeCues(quick ? [[FALL, 'swoosh', { pitch: .6, gain: 1.4 }]] : [[OPEN, 'lid'], [WALK - .1, 'land', { ground: 'stone', hard: .4 }], [WALK, 'chirp', 'happy'], ...[...Array(8)].map((_, i) => [WALK + .3 + i * .33, 'step', { ground: 'stone', hard: i < 2 ? .5 : .8 }]), [SHUT, 'lid'], [DOORS, 'clamps'], [LIFT - .4, 'ignite'], [FALL, 'swoosh', { pitch: .6, gain: 1.4 }]]); let cue = null;
  function launch(t, clock) {
    cue(t);
    const k = clamp((t - WALK) / (IN - WALK)), far = FROM * (1 - k), shut = smooth(SHUT, SHUT + .55, t), up = smooth(DOORS, LIFT + .3, t);
    // Along the deck, up the ramp and onto the pod's floor. Once inside, ERIS turns to face the door and sits, so the lid can close.
    const step = RAMP.floor * clamp((RAMP.foot - far) / (RAMP.foot - RAMP.top)); place(home.x - far, home.y + step - .05 * (far > RAMP.foot) - smooth(SHUT - .15, SHUT + .2, t) * .2, home.z, Math.PI * (.5 - smooth(IN, IN + .5, t))); if (t > SHUT + .6) eris.root.visible = false;
    walk.go = smooth(WALK, WALK + .25, t) * (1 - smooth(IN - .2, IN + .05, t)); walk.dist = (FROM - far) * eris.pace(0); act.act = walk.go > .1 ? 'go' : t > SHUT - .25 ? 'sit' : 'rest'; act.face = t < IN ? 'happy' : 'alert'; act.pose = undefined; act.crouch = 0;
    pose(0, clock, span(t, OPEN, OPEN + .5) - shut, span(t, OPEN + .1, WALK) - span(t, SHUT - .1, SHUT + .5)); hatch(smooth(DOORS, LIFT - .1, t)); bulb.position.set(home.x - 3.2, FLOOR + 2.5, home.z + 2.2); bulb.intensity = t < FALL ? 17 - up * 10 : 0;
    const rise = Math.max(0, t - LIFT), away = clamp((t - FALL) / (END - FALL)), p = pod.position; p.copy(home); pod.quaternion.copy(AFT); let f = smooth(LIFT - .4, LIFT + .05, t) * .75, h = 0;
    if (t < FALL) { p.y += rise ** 2 * 1.75 + smooth(0, .8, rise) * .3; p.z += Math.max(0, rise - 2.1) ** 2 * 2.4; pod.quaternion.premultiply(LEAN.setFromAxisAngle(SIDE, smooth(2.1, 3.6, rise) * .5)); }       // straight up until it is clear of the ship
    else { const d = lerp(45, goal.pos.length() - goal.r * 1.03, away ** 1.5); p.copy(DIR).multiplyScalar(d); pod.quaternion.copy(TURN); f = .5 * (1 - smooth(0, .25, away)); h = smooth(.3, .85, away); }
    flight.set(f, h); shine(t < FALL ? home : ZERO);
    const jit = h * .05 + (t < FALL ? f * .012 : 0), j = k => Math.sin(clock * 61 * k + k) * jit, q = smooth(WALK, IN, t);
    if (t < OUT) {       // in the bay: behind ERIS on the way in, then looking up after the pod
      if (tall()) cut([lerp(4.7, 6.5, q), FLOOR + 2.2, lerp(-20.75, -20.2, q)], [lerp(9.2, 11.2, q), FLOOR + lerp(1, 1.5, q), home.z]); else cut([6.4, FLOOR + 2.1, lerp(-19.5, -19.8, q)], [lerp(8.9, 11, q), FLOOR + lerp(1.05, 1.5, q), home.z]);
      eye.y -= up * 1.35; look.y = lerp(look.y, p.y + 1.9, up);
    } else if (t < FALL) {       // outside: the pod comes up out of the roof, and the camera backs off until the whole ship is in view
      const b = smooth(OUT + .3, FALL - .1, t); cut(tall() ? [9.5, 17.5, -7] : [10, 15, -8], [p.x, Math.max(FLOOR + 5.2, p.y + 1), p.z]); eye.lerp(tall() ? V(34, 58, 52) : V(52, 25, 9), b); look.lerp(V(0, 3, tall() ? -17 : -20), b * .95);
    }
    else { const side = V(1, 0, 0).cross(DIR).normalize(); eye.copy(p).addScaledVector(DIR, lerp(-9, -6.4, away)).addScaledVector(side, tall() ? 1.2 : 2.6).add(V(tall() ? 1.2 : 3.1, .6, 0)); look.copy(p).addScaledVector(DIR, 5); }
    eye.x += j(1); eye.y += j(1.3); cam.fov = (tall() ? 54 : 40) + (t >= FALL ? away * 16 : 0);
  }

  // Docking, in seconds: until when it is seen from outside, touching down, the ramp, and everything shut again
  const DOCK = { SEEN: 1.9, TOUCH: 3.7, OPEN: 3.9, DONE: 7.6 };

  // The film before a new game, see intro.js. to: the camera that takes over at the end, already where it starts.
  // The ship is out of the picture until its turn. Its rooms are moved away rather than hidden, so that their lamps count from the start: more lamps later would mean new shaders, and a hitch.
  const showShip = on => { deck.visible = hull.visible = pod.visible = on; inside.position.y = on ? 0 : -9000; };
  let end = null, shown = null, wires = null;
  function open(t) {
    cue(t); const [first] = worlds, health = Math.round(intro.health(t) * 30) / 30; if (health !== shown) first.paint(shown = health); const p = intro.shot(t, { world: { at: first.at, r: first.r }, tall: tall(), to: end }); cut(p.eye, p.look); cam.fov = p.fov; wires.lit(intro.lit(t)); showShip(t >= intro.SHIP);
    place(SPOTS.cradle.x, FLOOR + .18, SPOTS.cradle.z, 0); eris.root.visible = t >= intro.SHIP; act.act = 'sit'; act.face = 'speechless'; act.still = true; act.pose = undefined; act.crouch = 0; sound.loop('ship', intro.hum(t));
  }
  // Leaning in to an ecodome: ERIS walks round it, on the side of the room, to where it is out of the way, then bends down to the glass
  function lean(dt) {
    const { x, z } = domeAt(s.pick), to = leanAt(s.pick), a = domeAt(s.pick).a + Math.PI, d = to.turn - walk.at, step = s.calm ? Math.abs(d) : Math.min(Math.abs(d), Math.min(1.5, Math.abs(d) * 4 + .1) / walk.r * dt), far = Math.abs(d) > .03;
    walk.at += Math.sign(d) * step; walk.r += (1.5 - walk.r) * (s.calm ? 1 : 1 - Math.exp(-dt * 5)); walk.dist += step * walk.r * eris.pace(0); walk.go += ((far ? 1 : 0) - walk.go) * (1 - Math.exp(-dt * 10)); if (walk.go < .004) walk.go = 0;
    walk.x = x + Math.sin(a + walk.at) * walk.r; walk.z = z + Math.cos(a + walk.at) * walk.r; const want = a + walk.at + (far && Math.abs(d) > .15 ? Math.sign(d) * Math.PI / 2 : Math.PI), q = want - walk.yaw; walk.yaw += Math.atan2(Math.sin(q), Math.cos(q)) * (s.calm ? 1 : 1 - Math.exp(-dt * 7)); walk.bend += ((far ? 0 : .16) - walk.bend) * (1 - Math.exp(-dt * 4));
    place(walk.x, FLOOR, walk.z, walk.yaw); act.act = walk.go > .1 ? 'go' : 'rest'; act.pose = walk.bend > .01 ? leaning(walk.bend / .16) : undefined; act.crouch = 0; act.face = s.faceFor > 0 ? s.face : clock17(6) ? 'happy' : 'neutral';
  }
  // Once the planet select has gone past an end, every world, and the ship beside the first, is drawn at whichever of its places along the endless row is nearest to the view. Until then, and in every other mode, they are where they belong.
  let looped = false; const lapOf = x => looped ? Math.round((look.x - x) / LAP) : 0, line = () => { worlds.forEach(w => { w.root.position.x = w.pos.x + LAP * lapOf(w.pos.x); }); hull.position.x = deck.position.x = LAP * lapOf(0); const mid = (worlds[0].pos.x + worlds.at(-1).pos.x) / 2; trail.position.x = LAP * lapOf(mid); trail.children.forEach((l, i) => { l.visible = !i || looped; }); };
  let beat = 0; const clock17 = len => beat % 17 > 17 - len;       // now and then ERIS smiles

  return {
    scene, cam, state: s, worlds, sun, rooms,
    size(w, h, pixels) { s.w = w; s.h = h; px.value = pixels; cam.aspect = w / h; },
    setHealth: (i, k) => worlds[i].paint(k),
    aboard: { root: inside, lamps },
    // Past the last world (1) or the first (-1): the camera moves a whole lap along the row, which looks the same, so that it flies on in the same direction
    lap(way) { looped = true; eye.x += way * LAP; look.x += way * LAP; line(); },
    // from: the camera that is in use now, when that is not this one. quick: leaves out the first half of the launch. to: the camera that the film before a new game ends on.
    go(mode, { from, quick, to } = {}) {
      looped = false; line(); if (s.mode === 'intro') { worlds[0].paint(0); wires.end(); act.still = false; showShip(true); eris.root.visible = true; } trail.visible = mode !== 'intro';       // the film leaves out the lines between the worlds
      if (mode === 'intro') { const e = to.position; to.getWorldDirection(look).multiplyScalar(e.distanceTo(DIR.set(...intro.FACE))).add(e); end = { eye: e.toArray(), look: look.toArray(), fov: to.fov }; shown = null; cue = makeCues(intro.CUES); const [first] = worlds; first.root.updateWorldMatrix(true, true); wires = first.wire(V(...intro.shot(8, { world: { at: first.at, r: first.r }, tall: tall(), to: end }).eye)); }
      const room = mode === 'dome'; inside.visible = mode !== 'title' && mode !== 'planets'; park(); if (mode === 'launch') { lamps.bay.color.copy(lamps.bay.emissive.set('#dcefff')); lamps.bay.emissiveIntensity = 1.1; } if (from) { eye.copy(from.position); from.getWorldDirection(look).multiplyScalar(room ? 3 : 6).add(eye); cam.position.copy(eye); cam.fov = from.fov; s.shift = [0, 0]; s.fresh = false; }
      if (room) { const r = eris.root, d = domeAt(s.pick), at = Math.atan2(r.position.x - d.x, r.position.z - d.z) - d.a - Math.PI; Object.assign(walk, { at: Math.atan2(Math.sin(at), Math.cos(at)), r: Math.hypot(r.position.x - d.x, r.position.z - d.z), yaw: r.rotation.y, go: 0, bend: 0 }); } else eris.root.rotation.x = 0;
      if (mode !== 'walk' && !room) shine(mode === 'title' || mode === 'planets' ? SEAT : ZERO); s.mode = mode; s.t = quick ? FALL : 0; goal = worlds[s.pick]; DIR.copy(goal.pos).normalize(); TURN.setFromUnitVectors(up, DIR.clone().negate()); if (mode === 'launch') cue = launchCues(quick); if (mode === 'intro') shine(V(START.wake.x, FLOOR, START.wake.z));
    },
    // Where ERIS stands beside the ecodome, and the way the camera looks at it, for when it steps back
    beside: () => s.mode === 'dome' ? { x: walk.x, z: walk.z, yaw: walk.yaw, aim: leanAt(s.pick).aim } : null,
    react(face, sec = 1.4) { s.face = face; s.faceFor = sec; },
    ends: () => END,
    // How white the screen is, from 0 to 1
    flash: () => s.mode === 'launch' ? smooth(END - .75, END - .05, s.t) : 0,
    // Which world is at this place on the screen, or null. One that is seen past an end of the row counts on from there, as front.move takes it.
    worldAt(x, y) { const r = new T.Raycaster(); r.setFromCamera(new T.Vector2(x / s.w * 2 - 1, 1 - y / s.h * 2), cam); let best = null, low = 1e9; worlds.forEach((w, i) => { const at = r.ray.intersectSphere(new T.Sphere(w.root.position, w.r * 1.08), V()); if (at && at.distanceTo(cam.position) < low) { low = at.distanceTo(cam.position); best = i - lapOf(w.pos.x) * worlds.length; } }); return best; },
    update(dt, clock, watcher) {       // watcher: the camera in use while ERIS walks around
      if (s.mode === 'walk') { s.t += dt; rooms.around(dt, clock); worlds.forEach(w => w.update(clock)); sky.position.copy(watcher.position); stars.position.copy(watcher.position); sun.position.copy(SUN).multiplyScalar(30).add(sun.target.position); return; }
      s.t += dt; s.faceFor -= dt; beat = clock; let sx = 0, sy = 0; const still = s.calm;
      if (s.mode === 'title' || s.mode === 'planets') {
        place(SEAT.x, SEAT.y, SEAT.z, VIEW - .2); act.act = 'sit'; act.pose = undefined; act.crouch = 0; act.face = s.faceFor > 0 ? s.face : clock17(3.5) ? 'happy' : 'neutral';
        if (s.mode === 'title') {
          const a = still ? 0 : Math.sin(clock * .13) * .12, w = wide(); cam.fov = lerp(55, 36, w);
          if (tall()) { wantEye.copy(round(a, 1.23, 3.58)); wantLook.copy(round(.06, .6, 0)); sy = -.075; } else { wantEye.copy(round(a, 1.13 + a * .3, 3.36)); wantLook.copy(round(0, .64, 0)); sx = -lerp(.1, .235, w); }
        } else { const w = worlds[s.pick]; cam.fov = tall() ? 54 : 40; const far = w.r * (tall() ? 4.3 : 3.7); wantEye.copy(w.pos).add(V(far * .16, far * .1, -far)); wantLook.copy(w.pos); if (tall()) sy = .17; else sx = -.17; }
        if (s.mode === 'title' && !s.fresh) { const far = Math.hypot(eye.x - wantEye.x, eye.z - wantEye.z); wantEye.y += Math.min(60, far * .7); wantEye.x += Math.min(60, far * .5); }       // come back over the ship, not through it
        const f = s.fresh ? 1 : 1 - Math.exp(-dt * (s.mode === 'title' ? 3 : 2.6)); eye.lerp(wantEye, f); look.lerp(wantLook, f); s.shift[0] += (sx - s.shift[0]) * f; s.shift[1] += (sy - s.shift[1]) * f; s.fresh = false; if (looped) line();
      } else if (s.mode === 'dome') {
        const upright = s.h >= s.w, fov = upright ? 54 : 40, f = still ? 1 : 1 - Math.exp(-dt * 4); lean(dt); rooms.update(dt, clock, { pick: s.pick, tall: upright, aspect: s.w / s.h, fov, eye: wantEye, look: wantLook });
        if (upright) sy = s.h < 700 ? .235 : lerp(.2, .16, clamp((s.h - 740) / 110)); else sx = -.13 * wide() - .02; cam.fov += (fov - cam.fov) * f; eye.lerp(wantEye, f); look.lerp(wantLook, f); s.shift[0] += (sx - s.shift[0]) * f; s.shift[1] += (sy - s.shift[1]) * f;
      } else if (s.mode === 'intro') { s.shift = [0, 0]; open(Math.min(s.t, intro.END)); }
      else { s.shift = [0, 0]; launch(Math.min(s.t, END), clock); }
      cam.position.copy(eye); cam.up.copy(up); cam.lookAt(look); cam.setViewOffset(s.w, s.h, s.shift[0] * s.w, s.shift[1] * s.h, s.w, s.h); cam.updateMatrixWorld();
      sky.position.copy(eye); stars.position.copy(eye); act.view = s.mode === 'dome' && !(s.faceFor > 0) ? wantLook : eye;
      worlds.forEach(w => w.update(clock));
      eris.root.updateMatrixWorld(); eris.update(s.mode === 'intro' ? s.t - intro.END : clock, { ...act, dt, rate: 9, go: s.mode === 'dome' || s.mode === 'launch' ? walk.go : 0, dist: walk.dist }); if (act.act === 'sit' && s.mode !== 'intro') head.rotation.x -= .42;       // looks up at the player instead of at its feet. The film runs ERIS's clock up to 0, where play.js starts it.
    },
    // Coming home, t seconds after the pod has come into view. view: whether to move the camera, which is then the one in use. who: ERIS, for the camera to follow.
    DOCK, dock(t, clock, view, who) {
      const { SEEN, TOUCH, OPEN, DONE } = DOCK, p = pod.position, k = clamp(t / TOUCH), up = 25 * (1 - k) ** 2.1, open = span(t, OPEN, OPEN + .5) * (1 - span(t, DONE - .7, DONE - .2)); park(); if (t >= DONE) return; p.y += up; p.z += (1 - smooth(0, .42, k)) * 9; pod.quaternion.premultiply(LEAN.setFromAxisAngle(SIDE, (1 - smooth(0, .5, k)) * .3));
      pose(0, clock, open, open); hatch(smooth(0, .7, t) * (1 - smooth(TOUCH + .2, TOUCH + 1.1, t))); flight.set((t < TOUCH ? .65 + .15 * Math.sin(clock * 31) : 1 - smooth(TOUCH, TOUCH + .25, t)) * .8, 0); bulb.position.set(home.x - 3.2, FLOOR + 2.5, home.z + 2.2); bulb.intensity = 14 * (1 - smooth(DONE - .9, DONE, t));
      if (!view) return; const tall = view.aspect < .8, shake = t < TOUCH ? .008 : .06 * Math.exp(-(t - TOUCH) * 7), e = smooth(TOUCH - .9, TOUCH, t);
      if (t < SEEN) { const b = smooth(0, SEEN, t); view.position.lerpVectors(tall ? V(30, 44, 34) : V(44, 25, 12), tall ? V(17, 24, 2) : V(20, 17, -4), b); look.set(lerp(3, p.x, b), lerp(6, FLOOR + 5, b), lerp(-14, p.z, b)); if (tall) look.y += 4 * (1 - b); }
      else { const w = smooth(OPEN + .5, OPEN + 1.9, t) * (tall ? 1 : .55); view.position.set(tall ? 7 : 6.4, FLOOR + lerp(.95, 2, e), tall ? -23.9 : -18.6); look.set(home.x - .8, lerp(p.y + 1.7, FLOOR + 1.35, e), home.z + .3).lerp(SIDE.clone().set(who.x, FLOOR + 1, who.z), w); }
      view.position.x += Math.sin(clock * 57) * shake; view.position.y += Math.sin(clock * 71) * shake; view.lookAt(look); view.updateMatrixWorld();
    },
    dispose() { scene.remove(eris.root); scene.traverse(o => { o.geometry?.dispose(); }); sun.shadow.map?.dispose(); },
  };
}
