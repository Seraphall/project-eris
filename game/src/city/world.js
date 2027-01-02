// What the flooded city looks like, apart from its machines and animals: ground and paving, houses, the sea, plants and sky.
import * as T from 'three';
import ERIS from '../eris.js';
import { clamp, hash, noise, random, smooth } from '../level.js';
import { bake, feet, scatter } from '../living.js';
import { buildDaylight, tint } from '../daylight.js';
import { buildDeep } from '../dive.js';
import { WATER, waterUniforms } from '../waterlook.js';
import { drawGust } from '../gustview.js';
import { BASE, GUSTS, HOUSES, WELL, drop, heightAt, inWell, offRamp, open, sea, seaAt, solids, terrain, vents } from './level.js';
import { offBay } from '../station/places.js';
import { LEVELS } from './tide.js';
import { PLANTS, soaked, water } from './flora.js';
import { bloom, buildCarpet, drifts, five, meadowGrass, tintOf } from '../carpet.js';
import { thicken } from '../nature/air.js';
import { uncut } from '../nature/worlds.js';
import { CITY, ruin } from '../ruins.js';

const { mat, shader, add, group, box, cyl } = ERIS;
// [while the sea still comes in, once it has stopped]
export const CITY_SKY = {
  day: { top: ['#7a9396', '#2f98d4'], haze: ['#c9d3c4', '#e4f4e6'], fog: ['#b4c4bb', '#cdebe6'], sky: '#eff8ff', ground: '#7f8f88', fill: 1.55, rim: '#e6fbff', tint: '#ffffff' },
  gold: { top: ['#7d8d9a', '#6c97c2'], haze: ['#e6c39a', '#ffd694'], fog: ['#d3b594', '#f2cfa0'], sky: '#f6e0d2', ground: '#8f7a68', fill: 1.4, rim: '#ffdcb0', tint: '#f3d2ae' },
  dusk: { top: ['#3f4a72', '#38508f'], haze: ['#c68c8a', '#f8a08c'], fog: ['#877c92', '#a58a9c'], sky: '#b6a9e0', ground: '#54506a', fill: 1.2, rim: '#eab0b4', tint: '#8f80a4' },
  night: { top: ['#0e1c30', '#081a36'], haze: ['#274a58', '#1f5a72'], fog: ['#203c4a', '#1b4659'], sky: '#7fabd8', ground: '#28464e', fill: 1, rim: '#66a4c8', tint: '#38667e' },
  seed: 44, birds: { colour: '#f0f4ee', seed: 4, count: 13 },
  sun: '#fff8e6', low: '#ffa060', moon: '#b0dcff', sunPower: 2.45, moonPower: 1.3,
};

export function buildWorld(scene) {
  const daylight = buildDaylight(scene, CITY_SKY), rnd = random(53), found = [], { lines, depths, grid } = terrain; let colours;
  {   // Ground: paving along the streets, silt and sand where the city ends, bare rock in the drop
    const v = [], c = [], C = x => new T.Color(x), pave = ['#c9c2ad', '#bdb7a4', '#d4ccb6'].map(C), joint = C('#8d9384'), grass = ['#8fbf80', '#9ccb8a', '#7fb176'].map(C), silt = ['#b9ab86', '#aea07c', '#c4b792'].map(C), rock = ['#5f7378', '#6b7f82', '#566a70'].map(C), inner = ['#8d8a86', '#97948f', '#83807c'].map(C);
    const tri = (...p) => {
      const x = (p[0][0] + p[1][0] + p[2][0]) / 3, z = (p[0][2] + p[1][2] + p[2][2]) / 3, y = (p[0][1] + p[1][1] + p[2][1]) / 3, d = Math.hypot(x, z), n = hash(x * 3.1, z * 2.3), i = n < .5 ? 0 : n < .8 ? 1 : 2, a = Math.atan2(x, z);
      const near = [[8.6, .5], [19.5, .7], [30.1, .7]].reduce((k, [r, w]) => Math.max(k, smooth(w + .8, w, Math.abs(d - r))), 0), k = pave[i].clone(); k.lerp(joint, near * .7 + (Math.abs(a / .3491 - Math.round(a / .3491)) * d * .3491 < .5 ? .45 : 0)); k.lerp(silt[i], smooth(.5, .7, noise(x * .13 + 8, z * .13 + 30)) * .75);
      k.lerp(silt[i], smooth(38, 43, d)); k.lerp(grass[i], smooth(1.9, 2.8, y + (noise(x * .2, z * .2) - .5) * 1.2)); if (Math.abs(x) > 3.2) k.lerp(rock[i], smooth(.12, .55, drop(x, z))); if (inWell(x, z)) k.copy(inner[i]);
      for (const q of p) { v.push(...q); c.push(k.r, k.g, k.b); }
    };
    const at = (i, j) => [lines[i], grid[i][j], depths[j]]; for (let i = 0; i < lines.length - 1; i++) for (let j = 0; j < depths.length - 1; j++) { const a = at(i, j), b = at(i + 1, j), d = at(i, j + 1), e = at(i + 1, j + 1); if ((i + j) % 2) { tri(a, d, b); tri(e, b, d); } else { tri(a, e, b); tri(a, d, e); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); const m = soaked('#ffffff', { rough: .95, rim: .06, pulse: true, id: 'city-ground' }, { stain: .7 }); m.vertexColors = true; add(scene, g, m).castShadow = false; colours = tintOf(terrain, c);
  }
  // --- The sea. One flat sheet that knows the ground below it, and leaves out the well.
  const v = [], ground = [], far = Math.max(...LEVELS); for (let i = 0; i < lines.length - 1; i++) for (let j = 0; j < depths.length - 1; j++) { const q = [[i, j], [i, j + 1], [i + 1, j], [i + 1, j + 1]]; if (Math.min(...q.map(([a, b]) => grid[a][b])) > far + .2) continue; for (const k of [0, 1, 2, 3, 2, 1]) { const [a, b] = q[k]; v.push(lines[a], 0, depths[b]); ground.push(grid[a][b]); } }
  for (const [x0, x1, z0, z1] of [[-420, 420, -420, -120], [-420, -120, -120, 120], [120, 420, -120, 120]]) for (const [x, z] of [[x0, z0], [x0, z1], [x1, z0], [x1, z1], [x1, z0], [x0, z1]]) { v.push(x, 0, z); ground.push(-14); }
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(v, 3)); sg.setAttribute('ground', new T.Float32BufferAttribute(ground, 1));
  const su = { ...waterUniforms, uTint: tint, f: { value: scene.fog.color }, uFeet: feet, wake: { value: 0 }, fogNear: { value: 24 }, fogFar: { value: 100 }, uSea: water.uSea, clear: { value: 0 }, below: { value: 0 }, sunAt: { value: new T.Vector3(0, 1, 0) } }, sheet = add(scene, sg, shader('attribute float ground;uniform float uTime,uSea;varying float d,fd;varying vec3 w;void main(){w=position;d=uSea-ground;w.y=uSea+(sin(w.x*.55+uTime*.9)+sin(w.z*.7-uTime*1.1))*.03*smoothstep(0.,1.5,d);vec4 m=viewMatrix*vec4(w,1.);fd=-m.z;gl_Position=projectionMatrix*m;}',
    `varying float d,fd;varying vec3 w;uniform float uTime,fogNear,fogFar,wake,clear,below;uniform vec3 uTint,f,uFeet,sunAt;${WATER}
     void main(){if(distance(w.xz,vec2(${WELL.x.toFixed(1)},${WELL.z.toFixed(1)}))<${(WELL.r + .5).toFixed(2)})discard;float tide=.05+.045*sin(uTime*.55+w.x*.11),deep=d+tide;if(deep<0.)discard;
       float net=web(w.xz*.8,uTime)*smoothstep(50.,10.,fd);
       if(below>.5){vec3 v=normalize(w-cameraPosition);float hole=smoothstep(.45,.8,v.y+net*.12);gl_FragColor=vec4(mix(f*1.25,vec3(.75,.97,.95)*uTint,hole)+net*.12*uTint,mix(.97,.72,hole)*smoothstep(fogFar,fogFar*.5,fd));
       #include <colorspace_fragment>
       return;}
       vec3 c=mix(mix(vec3(.42,.62,.5),vec3(.36,.82,.76),clear),mix(vec3(.12,.34,.33),vec3(.03,.42,.52),clear),smoothstep(.05,2.4,deep));c=mix(c,mix(vec3(.05,.2,.24),vec3(.01,.2,.36),clear),smoothstep(2.,8.,deep));c+=net*.14*smoothstep(6.,.5,deep);
       float line=smoothstep(.09,.0,deep-.015*sin(w.x*3.+uTime)),surf=smoothstep(.05,0.,abs(fract(deep*1.5+uTime*.16+sin(w.x*.6)*.12)-.5)-.02)*smoothstep(.75,.1,deep)*smoothstep(.04,.16,deep);c=mix(c,vec3(.95,1.,.96),max(line*.85,surf*.4));
       float step_=distance(w.xz,uFeet.xz);c+=smoothstep(.07,.0,abs(fract(step_*1.6-uTime*1.3)-.5))*smoothstep(1.7,.2,step_)*wake*.45;
       c=shine(c*uTint,w,fd,0.);c=mix(c,f,smoothstep(fogNear,fogFar,fd));float edge=1.-abs(normalize(cameraPosition-w).y);gl_FragColor=vec4(c,mix(mix(.38,.8,edge*edge*edge*edge),mix(.93,.8,clear),smoothstep(0.,3.4,deep)));
       #include <colorspace_fragment>
     }`, su, { side: T.DoubleSide })); sheet.frustumCulled = false; sheet.renderOrder = 1; sheet.castShadow = sheet.receiveShadow = false;
  const deep = buildDeep(scene, { colours: ['#2f938f', '#0a2c40'], see: 34, surface: seaAt });

  // --- Houses. Stacked storeys with rows of windows, some with their top gone. A few still have a light on.
  const still = group(scene, [0, 0, 0], 'houses'), WALLS = ['#d9cdb4', '#cbbfa8', '#c9b7a2', '#bfc3b2'], wall = i => soaked(WALLS[i % 4], { rough: .92, rim: .12, pulse: true }, { stain: 1 }), roof = soaked('#b8674c', { rough: .85, rim: .15 }, { stain: .8 }), tiles = soaked('#a95c43', { rough: .85, rim: .15 }, { stain: .8 }), trim = soaked('#efe6d0', { rough: .9, rim: .15 }, { stain: .8 }), hole = mat('#22363b', { rough: 1, rim: 0 }), lampM = mat('#ffd08a', { glow: 1, id: 'city-windows' });
  const old = ruin(still, { ...CITY, wear: (c, o) => soaked(c, o, { stain: .8 }) }, 81);
  HOUSES.forEach((h, n) => {
    const floors = [], holes = [];
    const g = group(still, [h.x, 0, h.z]), w = h.hx * 2, d = h.hz * 2; g.rotation.y = h.yaw; let y = h.ground - .8, i = 0; const top = h.y1;
    while (y < top - .4) { const tall = Math.min(2.5, top - y), in_ = i * .1; floors.push([y, tall, w - in_, d - in_]); add(g, box(w - in_, tall, d - in_, .05), wall(n), [0, y + tall / 2, 0]); add(g, box(w - in_ + .16, .14, d - in_ + .16, .03), trim, [0, y + tall - .02, 0]); if (tall > 1.7) for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2, wide = q % 2 ? d : w, out = (q % 2 ? w : d) / 2 - in_ / 2, cnt = Math.max(1, Math.round(wide / 1.25)); for (let k = 0; k < cnt; k++) { const u = (k - (cnt - 1) / 2) * 1.05, lit = hash(n * 7 + k, i * 3 + q) > .87 && y + 1 > .6; holes.push([i, q, u, y + 1.65]); add(g, box(.5, .95, .06, .01), lit ? lampM : hole, [Math.sin(a) * (out + .005) + Math.cos(a) * u, y + 1.15, Math.cos(a) * (out + .005) - Math.sin(a) * u], [0, a, 0]); add(g, box(.62, .08, .16, .01), trim, [Math.sin(a) * (out + .05) + Math.cos(a) * u, y + .62, Math.cos(a) * (out + .05) - Math.sin(a) * u], [0, a, 0]); } } y += tall; i++; }
    old.front(g, floors, holes);
    if (h.whole > .42) { const r = Math.hypot(w, d) / 2 + .06, tall = 1 + h.whole, N = 5; for (let k = 0; k < N; k++) add(g, new T.CylinderGeometry(r * (1 - (k + 1) / N) * 1.03 + .01, r * (1 - k / N) * 1.03, tall / N + .05, 4, 1).rotateY(Math.PI / 4).scale(w / (r * 1.32), 1, d / (r * 1.32)), k % 2 ? tiles : roof, [0, top + tall * (k + .5) / N, 0]); }       // rows of tiles else for (let k = 0; k < 4; k++) add(g, box(.5 + hash(n, k) * .6, .5 + hash(k, n) * .9, .4, .06), wall(n), [(k % 2 ? 1 : -1) * w * .32, top + .15, (k > 1 ? 1 : -1) * d * .36], [0, k, 0]);
  });
  for (const s of solids) if (s.kind === 'column') old.column(s.x, s.z, .46, s.y0, s.y1);
  for (let z = -11; z > -29; z -= .9) for (const [x, w] of hash(z, 3) > .5 ? [[-1.9, 2.58], [1.32, 3.78]] : [[-1.32, 3.78], [1.9, 2.58]]) add(still, box(w, .3, .8, .04), trim, [x, heightAt(0, z) - .06, z]);       // the long stair
  bake(still);

  // --- Plants and rocks, drawn as instances
  const E = new T.Euler(), Q = new T.Quaternion(), V = new T.Vector3(), S = new T.Vector3();
  function plant(parts, spots, { shadow = true } = {}) { const ms = spots.map(([x, y, z, k, turn, tilt = 0]) => new T.Matrix4().compose(V.set(x, y, z), Q.setFromEuler(E.set(tilt, turn, tilt * .7)), S.setScalar(k))), made = parts.map(([geo, color, o, d]) => scatter(scene, geo, soaked(color, o, d), ms, shadow)); return { made, ms }; }
  function spots(n, max, k0, k1, tilt, ok) { const out = []; let guard = 0; while (out.length < n && guard++ < n * 40) { const a = rnd() * 6.283, r = max * Math.sqrt(rnd()), x = Math.cos(a) * r, z = Math.sin(a) * r, y = heightAt(x, z); if (ok(y, x, z) && open(x, z) && uncut('city', x, z)) out.push([x, y - .03, z, k0 + rnd() * (k1 - k0), rnd() * 6.3, (rnd() - .5) * tilt]); } return out.filter(q => offBay(BASE, q[0], q[2]) && offRamp(q[0], q[2])); }
  const some = (id, list, y, o, gone) => { const { made, ms } = plant(PLANTS[id], list, o); list.forEach((q, i) => found.push({ id, x: q[0], y: q[1] + y, z: q[2], size: q[3], ...(gone && { pick: full => { for (const m of made.slice(gone)) { m.setMatrixAt(i, full ? ms[i] : ms[i].clone().scale(S.setScalar(.01))); } } }) })); };
  const rooted = solids.filter(s => s.kind === 'kelp').map(s => [s.x, s.ground - .1, s.z, s.size, s.turn]); some('lanternkelp', [...rooted, ...spots(26, 50, .5, .75, 0, (y, x, z) => y < -2 && y > -5 && !(Math.abs(x) < 3 && z < -6))], .9, {}, 2);
  plant([[strapForest(), '#5f8f4a', { rough: .6, rim: .3, double: true }, { limp: true }]], spots(70, 60, .8, 1.5, 0, (y, x, z) => y < -7 && Math.abs(x) > 3.4), { shadow: false });
  const boulder = new T.DodecahedronGeometry(1, 0); boulder.computeBoundingBox(); plant([[boulder, '#8c9a94', { rough: .95, rim: .2 }, { stain: .7 }]], solids.filter(s => s.kind === 'rock').map(s => [s.x, s.y1 - .92 * s.size, s.z, s.size, s.turn])); plant([[new T.BoxGeometry(.3, .1, .2), '#c08068', { rough: .9 }, { stain: .5 }]], spots(140, 50, .5, 1.5, .8, (y, x, z) => y < 2 && y > -6), { shadow: false });
  some('sillbloom', [...spots(26, 46, .9, 1.4, .15, (y, x, z) => y > 2.4 && z > 28), ...spots(60, 47, .8, 1.35, .15, y => y > .9)], .45, {}, 2);
  some('tileweed', spots(70, 34, .8, 1.5, .15, y => y > -2.6 && y < .2), .25, { shadow: false }); some('cupcoral', spots(60, 48, .8, 1.7, .1, y => y < -1.9), .25, {}); some('stairmoss', spots(110, 46, .7, 1.5, .1, y => y > -.7), .1, { shadow: false });
  const tuft = new T.BufferGeometry(); tuft.setAttribute('position', new T.Float32BufferAttribute([0, 1, 2, 3, 4].flatMap(i => { const a = i * 1.7, c = Math.cos(a), s = Math.sin(a), w = .02, h = .26 + (i % 3) * .1, o = i ? .05 : 0, x = c * o, z = s * o; return [x - s * w, 0, z + c * w, x + s * w, 0, z - c * w, x + c * h * .45, h, z + s * h * .45]; }), 3)); tuft.computeVertexNormals();
  plant([[tuft, '#9acb84', { lit: true, sway: .5, double: true, rim: 0, rough: .9 }, { bend: true }]], spots(600, 50, .7, 1.6, .2, y => y > 2.2 && y < 7), { shadow: false });
  const free = (x, z) => { const y = heightAt(x, z); return y > 2.2 && y < 7 && open(x, z) && uncut('city', x, z); }, carpet = buildCarpet(scene, [
    { geo: five, step: .46, material: soaked('#ffffff', { sway: .5, double: true, rim: 0, rough: .9, carpet: true }, { bend: true }), grow: meadowGrass({ heightAt, tint: colours, ok: free, tip: '#dcec9c' }) },
    { geo: bloom, step: .9, material: soaked('#fffffe', { sway: .4, double: true, rim: .1, rough: .8, carpet: true, glow: .12 }, { bend: true }), grow: drifts({ heightAt, ok: free, colours: ['#ffffff', '#ffc9a0', '#a8c8ff'], share: .5 }) },
  ]);
  const streaks = GUSTS.map(g => drawGust(scene, g));

  return {
    sun: daylight.sun, daylight, found, deep,
    // health: how far the city has recovered. calm: 0 to 1, how much the water has cleared since the sea stopped coming in.
    update(dt, { time, body, camera, health, yaw, pixels, wake, calm }) {
      feet.value.set(body.x, body.y, body.z); carpet.update(body, camera); for (const l of streaks) l.visible = vents.on; water.uSea.value = sea.y; daylight.update({ time, body, camera, health, yaw, pixels }); thicken(scene.fog, 20 + 14 * health, 92 + 40 * health); lampM.emissiveIntensity = .5 + daylight.state.night * .9;
      su.wake.value = wake; su.clear.value += (clamp(calm * .8 + health * .2) - su.clear.value) * Math.min(1, dt); deep.update(dt, camera); su.below.value = deep.under ? 1 : 0; su.fogNear.value = scene.fog.near; su.fogFar.value = scene.fog.far;
    },
  };
}
// Long weed for the walls of the drop, without lights
function strapForest() { const v = []; for (let n = 0; n < 6; n++) { const a = n * 2.4, r = .1 + n * .06, h = 3 + (n % 3) * 1.1, w = .13, x = Math.cos(a) * r, z = Math.sin(a) * r, c = Math.cos(a * 1.7), s = Math.sin(a * 1.7); for (let i = 0; i < 5; i++) { const y0 = h * i / 5, y1 = h * (i + 1) / 5, w0 = w * Math.sin(Math.PI * (.15 + i * .16)), w1 = i === 4 ? 0 : w * Math.sin(Math.PI * (.31 + i * .16)); v.push(x - c * w0, y0, z - s * w0, x + c * w0, y0, z + s * w0, x + c * w1, y1, z + s * w1, x - c * w0, y0, z - s * w0, x + c * w1, y1, z + s * w1, x - c * w1, y1, z - s * w1); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; }
