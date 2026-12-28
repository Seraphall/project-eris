// What the coast looks like, apart from its machines and animals: sand, sea, cliffs, ruins, plants and sky.
import * as T from 'three';
import ERIS from '../eris.js';
import { hash, noise, random, smooth } from '../level.js';
import { bake, feet, scatter } from '../living.js';
import { buildDaylight, tint } from '../daylight.js';
import { buildDeep } from '../dive.js';
import { WATER, waterUniforms } from '../waterlook.js';
import { BASE, BEACON, COVES, RUIN, SEA, heightAt, nearSpit, open, shore, solids, terrain } from './level.js';
import { offBay } from '../station/places.js';
import { bloom, buildCarpet, drifts, five, meadowGrass, tintOf } from '../carpet.js';
import { thicken } from '../nature/air.js';
import { uncut } from '../nature/worlds.js';
import { PLANTS, RING, hushed, quietAt, ringUniforms } from './flora.js';

const { mat, shader, add, group, box } = ERIS;
// [while the horns are loud, once the coast is quiet]
export const COAST_SKY = {
  day: { top: ['#8b9ca5', '#2f9ad6'], haze: ['#cbd1cf', '#dcf4ee'], fog: ['#c0c8c7', '#c9ebea'], sky: '#eef6ff', ground: '#8d8a80', fill: 1.6, rim: '#e6f3ff', tint: '#ffffff' },
  gold: { top: ['#8593a3', '#6f9cc4'], haze: ['#e3c4a4', '#ffd0a0'], fog: ['#d6b9a0', '#f1c9a6'], sky: '#f4dcd8', ground: '#957a6c', fill: 1.4, rim: '#ffd9b8', tint: '#f3cfb4' },
  dusk: { top: ['#454f77', '#414f92'], haze: ['#c98f94', '#f79a98'], fog: ['#94839a', '#b288a4'], sky: '#b9a8e4', ground: '#5c5066', fill: 1.2, rim: '#eaa6bc', tint: '#957fa4' },
  night: { top: ['#111f35', '#0b1c3c'], haze: ['#2f4a5e', '#2c5a7c'], fog: ['#283f52', '#23475f'], sky: '#84a9dc', ground: '#2c4452', fill: 1, rim: '#6a98cc', tint: '#3d6286' },
  seed: 21, birds: { colour: '#f4f6f4', seed: 5 },
  sun: '#fff7e8', low: '#ff9a66', moon: '#b2d2ff', sunPower: 2.4, moonPower: 1.3,
};

export function buildWorld(scene) {
  const daylight = buildDaylight(scene, COAST_SKY), rnd = random(17), found = []; let ground;
  {   // Ground, one flat colour per triangle: sand by the water, grass behind the dunes, rock where it is steep
    const { lines, depths, grid } = terrain, v = [], c = [], C = x => new T.Color(x), sand = ['#efdcb2', '#e8d2a4', '#f4e4c0'].map(C), grass = ['#9cc48a', '#a9cd92', '#8cb880'].map(C), rock = C('#8b8f96'), dark = C('#74797f'), stone = C('#a8aca6'), blush = C('#f2a9bd');
    const tri = (...p) => {
      const x = (p[0][0] + p[1][0] + p[2][0]) / 3, z = (p[0][2] + p[1][2] + p[2][2]) / 3, n = hash(x * 3.1, z * 2.3), i = n < .5 ? 0 : n < .8 ? 1 : 2, high = Math.max(p[0][1], p[1][1], p[2][1]) - Math.min(p[0][1], p[1][1], p[2][1]), wide = Math.max(Math.abs(p[0][0] - p[1][0]), Math.abs(p[0][2] - p[1][2]), Math.abs(p[0][0] - p[2][0]), Math.abs(p[0][2] - p[2][2])), d = shore(x, z);
      const k = sand[i].clone().lerp(grass[i], smooth(7, 13, d + (noise(x * .2, z * .2 + 40) - .5) * 9)); k.lerp(blush, smooth(.62, .74, noise(x * .15 + 60, z * .15)) * .45 * smooth(6, 12, d)); k.lerp(i ? rock : dark, Math.max(smooth(.7, 1.25, high / wide), smooth(4.4, 2.6, nearSpit(x, z)[0] + n) * .85));
      k.lerp(stone, Math.max(smooth(1.2, -.5, Math.hypot(x - RUIN.x, z - RUIN.z) - RUIN.r + n * 1.4), smooth(.5, -1, Math.hypot(x - BEACON.x, z - BEACON.z) - BEACON.r + n)) * .75); for (const q of p) { v.push(...q); c.push(k.r, k.g, k.b); }
    };
    const at = (i, j) => [lines[i], grid[i][j], depths[j]];
    for (let i = 0; i < lines.length - 1; i++) for (let j = 0; j < depths.length - 1; j++) { const a = at(i, j), b = at(i + 1, j), d = at(i, j + 1), e = at(i + 1, j + 1); if ((i + j) % 2) { tri(a, d, b); tri(e, b, d); } else { tri(a, e, b); tri(a, d, e); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
    const m = hushed('#ffffff', { rough: .95, rim: .06, pulse: true, id: 'coast-ground' }, { ground: true }); m.vertexColors = true; add(scene, g, m).castShadow = false; ground = tintOf(terrain, c);
  }
  {   // Sea. It knows how deep it is everywhere, for the colour and the foam along the shore.
    const { lines, depths, grid } = terrain, v = [], depth = []; for (let i = 0; i < lines.length - 1; i++) for (let j = 0; j < depths.length - 1; j++) { const q = [[i, j], [i, j + 1], [i + 1, j], [i + 1, j + 1]]; if (Math.min(...q.map(([a, b]) => grid[a][b])) > .2) continue; for (const k of [0, 1, 2, 3, 2, 1]) { const [a, b] = q[k]; v.push(lines[a], 0, depths[b]); depth.push(-grid[a][b]); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('depth', new T.Float32BufferAttribute(depth, 1));
    const sea = add(scene, g, shader('attribute float depth;uniform float uTime;varying float d,fd;varying vec3 w;void main(){w=position;d=depth;w.y+=(sin(w.x*.55+uTime*.9)+sin(w.z*.7-uTime*1.1))*.03*smoothstep(0.,1.5,depth);vec4 m=viewMatrix*vec4(w,1.);fd=-m.z;gl_Position=projectionMatrix*m;}',
      `varying float d,fd;varying vec3 w;uniform float uTime,fogNear,fogFar,wake;uniform vec3 uTint,f,uFeet;${RING}${WATER}
       void main(){float tide=.05+.045*sin(uTime*.55+w.x*.11),deep=d+tide;if(deep<0.)discard;
         vec3 c=mix(vec3(.36,.78,.76),vec3(.05,.4,.5),smoothstep(.05,1.6,deep));c=mix(c,vec3(.02,.24,.36),smoothstep(1.4,4.5,deep));
         c+=web(w.xz*.8,uTime)*smoothstep(50.,10.,fd)*smoothstep(3.5,.3,deep)*.2;
         float line=smoothstep(.09,.0,deep-.015*sin(w.x*3.+uTime)),surf=smoothstep(.05,0.,abs(fract(deep*1.5+uTime*.16+sin(w.x*.6)*.12)-.5)-.02)*smoothstep(.75,.1,deep)*smoothstep(.04,.16,deep);c=mix(c,vec3(.95,1.,.98),max(line*.9,surf*.5));
         float step_=distance(w.xz,uFeet.xz);c+=smoothstep(.07,.0,abs(fract(step_*1.6-uTime*1.3)-.5))*smoothstep(1.7,.2,step_)*wake*.45;
         c=shine(c*uTint,w,fd,0.);c+=ringsAt(w.xz)*.55;c=mix(c,f,smoothstep(fogNear,fogFar,fd));gl_FragColor=vec4(c,mix(.5,.93,smoothstep(0.,1.3,deep)));
         #include <colorspace_fragment>
       }`, { ...ringUniforms, ...waterUniforms, uTint: tint, f: { value: scene.fog.color }, uFeet: feet, wake: { value: 0 }, fogNear: { value: 20 }, fogFar: { value: 90 } })); sea.frustumCulled = false; scene.userData.sea = sea.material.uniforms;
  }
  // --- Ruins
  const ruins = group(scene, [0, 0, 0], 'ruins'), stone = mat('#6d767f', { rough: .9, rim: .2 }), cap = mat('#a5adb0', { rough: .9, rim: .2 }), glyph = mat('#ffd08a', { glow: 1.1 }), cut = mat('#30363d', { rough: 1, rim: 0 });
  for (const s of solids) if (s.kind === 'block') {
    const g = group(ruins, [s.x, 0, s.z]), w = s.hx * 2, d = s.hz * 2, h = s.y1 - s.y0; g.rotation.y = s.yaw; add(g, box(w - .08, h - .14, d - .08, .05), s.climb ? cap : stone, [0, s.y0 + (h - .14) / 2, 0]); add(g, box(w, .16, d, .035), s.climb ? stone : cap, [0, s.y1 - .08, 0]);
    for (let q = 0; q < 4; q++) {
      const a = q * Math.PI / 2, side = (u, y, out) => [Math.sin(a) * (w / 2 - out) + Math.cos(a) * u, y, Math.cos(a) * (w / 2 - out) - Math.sin(a) * u];
      if (s.climb) {       // rows of notches: the sign of a wall that grips can hold
        const across = Math.round((w - .5) / .62), up = Math.floor((h - .7) / .5); for (let i = 0; i <= across; i++) for (let j = 0; j < up; j++) add(g, new T.BoxGeometry(.26, .1, .05), cut, side((i / across - .5) * (w - .7) + (j % 2 ? .1 : -.1), s.y1 - .5 - j * .5, .035), [0, a, 0]); for (const e of [-1, 1]) add(g, box(.05, h - 1, .03, .005), glyph, side(e * (w / 2 - .14), s.y0 + h / 2, .03), [0, a, 0]);
      } else if (h > 1.6) for (const u of w > 3 ? [-1.2, 0, 1.2] : [0]) for (const r of [.1, .2, .3]) add(g, new T.TorusGeometry(r, .02, 4, 10, Math.PI), glyph, side(u, s.y1 - .75, .03), [0, a, 0]);       // rings spreading from a point, half under a line
    }
  }
  bake(ruins);

  // --- Plants and rocks, drawn as instances
  const E = new T.Euler(), Q = new T.Quaternion(), V = new T.Vector3(), S = new T.Vector3();
  function plant(parts, spots, { shadow = true, bend = false } = {}) {       // spots: [x, y, z, size, turn, tilt]
    const ms = spots.map(([x, y, z, k, turn, tilt = 0]) => new T.Matrix4().compose(V.set(x, y, z), Q.setFromEuler(E.set(tilt, turn, tilt * .7)), S.setScalar(k)));
    const made = parts.map(([geo, color, o, d]) => scatter(scene, geo, hushed(color, o, { ...d, bend }), ms, shadow)); return { made, ms };
  }
  // where: how good a spot is, from its distance to the sea and its height
  function spots(n, max, k0, k1, tilt, where, near) { const out = []; let guard = 0; while (out.length < n && guard++ < n * 30) { const c = near ? near[guard % near.length] : { x: 0, z: 0, r: max }, a = rnd() * 6.283, r = 1 + (c.r - 1) * rnd() ** .6, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r, y = heightAt(x, z); if (Math.hypot(x, z) < 47 && where(shore(x, z), y, x, z) && open(x, z)) out.push([x, y - .03, z, k0 + rnd() * (k1 - k0), rnd() * 6.3, (rnd() - .5) * tilt]); } return out.filter(q => offBay(BASE, q[0], q[2]) && uncut('coast', q[0], q[2])); }
  const some = (id, list, y, o, gone) => { const { made, ms } = plant(PLANTS[id], list, o); list.forEach((q, i) => found.push({ id, x: q[0], y: q[1] + y, z: q[2], size: q[3], ...(gone && { pick: full => { for (const m of made.slice(gone.from)) { m.setMatrixAt(i, full ? ms[i] : ms[i].clone().scale(S.set(...gone.scale))); } } }) })); };
  const trees = solids.filter(s => s.kind === 'tree').map(s => [s.x, s.ground - .1, s.z, s.size, s.turn]); plant(PLANTS.windbow, trees); for (const t of trees) found.push({ id: 'windbow', x: t[0], y: t[1] + 1.4, z: t[2] });
  const boulder = new T.DodecahedronGeometry(1, 0); boulder.applyQuaternion(Q.setFromUnitVectors(V.set(0, 1, 1.618034).normalize().clone(), new T.Vector3(0, 1, 0))); boulder.computeBoundingBox(); const flat = boulder.boundingBox.max.y;
  plant([[boulder, '#828a92', { rough: .95, rim: .2 }, { shy: false }]], solids.filter(s => s.kind === 'rock').map(s => [s.x, s.y1 - flat * s.size, s.z, s.size, s.turn])); plant([[new T.DodecahedronGeometry(.14, 0), '#b9b3a6', { rough: .95 }, { shy: false }]], spots(110, 46, .4, 1.4, 2, d => d > -4 && d < 9), { shadow: false });
  const rings = Object.values(COVES).map(c => ({ x: c.x, z: c.z + 1, r: c.r }));
  some('tidebloom', [...spots(120, 0, .8, 1.35, .2, (d, y) => y > .3, rings), ...spots(150, 46, .8, 1.4, .2, d => d > 6)], .62, { bend: true });
  some('saltpillow', [...spots(50, 0, .8, 1.4, .1, (d, y) => y > .22, rings), ...spots(50, 45, .8, 1.5, .1, d => d > 2.5 && d < 20)], .2, {}, { from: 1, scale: [.01, .01, .01] });
  some('whisperreed', [...spots(34, 0, .8, 1.25, .12, (d, y) => y > -.35 && y < .3, [{ x: -31, z: -10, r: 13 }]), ...spots(26, 45, .8, 1.2, .12, (d, y) => d > -3 && y < .4)], .9, { bend: true }, { from: 1, scale: [.01, .01, .01] });
  some('seasilk', spots(60, 46, .9, 1.6, .2, (d, y) => y > -.3 && y < .12), .22, { shadow: false, bend: true });
  const tuft = new T.BufferGeometry(); tuft.setAttribute('position', new T.Float32BufferAttribute([0, 1, 2, 3, 4].flatMap(i => { const a = i * 1.7, c = Math.cos(a), s = Math.sin(a), w = .02, h = .26 + (i % 3) * .1, o = i ? .05 : 0, x = c * o, z = s * o; return [x - s * w, 0, z + c * w, x + s * w, 0, z - c * w, x + c * h * .45, h, z + s * h * .45]; }), 3)); tuft.computeVertexNormals();
  plant([[tuft, '#a5cf88', { lit: true, sway: .5, double: true, rim: 0, rough: .9 }]], spots(1300, 46, .7, 1.7, .2, (d, y, x, z) => d > 4 + noise(x * .2, z * .2 + 40) * 6), { shadow: false, bend: true });
  const free = (x, z) => open(x, z) && uncut('coast', x, z), carpet = buildCarpet(scene, [
    { geo: five, step: .44, material: hushed('#ffffff', { sway: .5, double: true, rim: 0, rough: .9, carpet: true }, { bend: true }), grow: meadowGrass({ heightAt, tint: ground, ok: free, lush: (x, z) => smooth(4, 12, shore(x, z) - noise(x * .2, z * .2 + 40) * 4), tip: '#e0f09c' }) },
    { geo: bloom, step: .8, material: hushed('#fffffe', { sway: .4, double: true, rim: .1, rough: .8, carpet: true, glow: .12 }, { bend: true, shut: .9 }), grow: drifts({ heightAt, ok: (x, z) => shore(x, z) > 6 && free(x, z), colours: ['#ffffff', '#ffb0c8', '#fff0a0', '#a8d8ff'], share: .56 }) },
  ]);

  // Petals on the wind, only where it is quiet
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute([...Array(90)].flatMap(() => [rnd() * 24, rnd() * 5, rnd() * 24]), 3)); const here = { value: 0 }, petals = new T.Points(pg, shader('uniform float uTime;uniform vec3 uFeet;varying float k;void main(){vec3 p=position;p.y=mod(p.y-uTime*.22+sin(uTime+p.x)*.2,5.);p.x+=uTime*.25;p.z+=uTime*.7+sin(uTime*.8+position.x)*.6;p.xz=mod(p.xz-uFeet.xz,24.)-12.+uFeet.xz;p.y+=uFeet.y;k=sin(uTime*3.+position.z*9.);vec4 m=viewMatrix*vec4(p,1.);gl_PointSize=min(12.,70./-m.z);gl_Position=projectionMatrix*m;}',
    'varying float k;uniform float here;uniform vec3 uTint;void main(){vec2 p=gl_PointCoord-.5;p.y*=1.4+abs(k)*2.;if(length(p)>.45)discard;gl_FragColor=vec4(vec3(1.,.7,.8)*uTint,.85*here);\n#include <colorspace_fragment>\n}', { uFeet: feet, here, uTint: tint })); petals.frustumCulled = false; scene.add(petals);
  const deep = buildDeep(scene, { colours: ['#3aa6b0', '#0d3a50'], see: 26, surface: () => SEA });
  return {
    sun: daylight.sun, daylight, found, deep,
    // health: how much of the coast is quiet
    update(dt, { time, body, camera, health, yaw, pixels, wake }) {
      feet.value.set(body.x, body.y, body.z); carpet.update(body, camera); daylight.update({ time, body, camera, health, yaw, pixels }); thicken(scene.fog, 14 + 14 * health, 70 + 32 * health); const u = scene.userData.sea; u.fogNear.value = scene.fog.near; u.fogFar.value = scene.fog.far; u.wake.value = wake;
      const q = quietAt(body.x, body.z); here.value += (q - here.value) * Math.min(1, dt * 2); petals.visible = here.value > .02; deep.update(dt, camera);
    },
  };
}
