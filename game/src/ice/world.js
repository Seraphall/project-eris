// What Hoarfell looks like, apart from its machines and animals: snow, the lake, ruins, plants, falling snow, wind and sky.
import * as T from 'three';
import ERIS from '../eris.js';
import { hash, noise, random, smooth } from '../level.js';
import { bake, feet, scatter } from '../living.js';
import { buildDaylight, tint } from '../daylight.js';
import { WATER, waterUniforms } from '../waterlook.js';
import { BASE, EMBERS, ENGINE, ICE, LAKE, RUIN, VALLEYS, heightAt, open, solids, terrain, windOf } from './level.js';
import { offBay } from '../station/places.js';
import { offLocks } from '../areas/locks.js';
import { bloom, buildCarpet, drifts, five, meadowGrass, tintOf } from '../carpet.js';
import { thicken } from '../nature/air.js';
import { uncut } from '../nature/worlds.js';
import { CRYSTAL, PLANTS, WARM, frosted, tuft, warmAt, warmUniforms } from './flora.js';

const { mat, shader, add, group, box } = ERIS, IDS = Object.keys(VALLEYS);
// [frozen, thawed]
export const ICE_SKY = {
  day: { top: ['#86a4c6', '#3b8fdd'], haze: ['#dde8f2', '#e4f2fc'], fog: ['#cfdeeb', '#cfe3f4'], sky: '#e6f0ff', ground: '#8b96a6', fill: 1.5, rim: '#e2f0ff', tint: '#ffffff' },
  gold: { top: ['#8499bb', '#76a0c2'], haze: ['#f3cfc0', '#ffd2ba'], fog: ['#dcc6cc', '#eccdc8'], sky: '#f0dce4', ground: '#8f7f8f', fill: 1.35, rim: '#ffdccb', tint: '#f2d3c6' },
  dusk: { top: ['#3f4c80', '#40529a'], haze: ['#c79bb8', '#f3a0a4'], fog: ['#8d8fb4', '#a98eb0'], sky: '#b4ace8', ground: '#585474', fill: 1.2, rim: '#d2aadc', tint: '#8c86b4' },
  night: { top: ['#0b1734', '#0a1c40'], haze: ['#2a4a70', '#2c5c7c'], fog: ['#24405f', '#24495f'], sky: '#86aee6', ground: '#334a66', fill: 1.05, rim: '#74a6dc', tint: '#456c96' },
  seed: 33, birds: { colour: '#4a5568', seed: 8, count: 8 },
  sun: '#fff4e6', low: '#ff9c78', moon: '#bcd8ff', sunPower: 2.1, moonPower: 1.35,
};

export function buildWorld(scene) {
  const daylight = buildDaylight(scene, ICE_SKY), rnd = random(29), found = []; let ground;
  {   // Ground, one flat colour per triangle, as it looks without snow. `lie` says where snow can stay: not on steep rock.
    const { lines, depths, grid } = terrain, v = [], c = [], lie = [], C = x => new T.Color(x), grass = ['#86ab98', '#9bbaa4', '#74998c'].map(C), rock = C('#7f8a9a'), dark = C('#67717f'), stone = C('#a3acb4'), silt = C('#8d8a74'), ash = C('#5d5350'), bloom = C('#b98a72');
    const tri = (...p) => {
      const x = (p[0][0] + p[1][0] + p[2][0]) / 3, z = (p[0][2] + p[1][2] + p[2][2]) / 3, n = hash(x * 3.1, z * 2.3), i = n < .5 ? 0 : n < .8 ? 1 : 2, steep = smooth(.8, 1.35, Math.hypot(heightAt(x + 1, z) - heightAt(x - 1, z), heightAt(x, z + 1) - heightAt(x, z - 1)) / 2);
      const k = grass[i].clone(); k.lerp(bloom, smooth(.62, .74, noise(x * .15 + 60, z * .15)) * .4); k.lerp(silt, smooth(LAKE.r + 1.5, LAKE.r - 1, Math.hypot(x - LAKE.x, z - LAKE.z) + n)); k.lerp(i ? rock : dark, steep);
      k.lerp(stone, Math.max(smooth(1.2, -.5, Math.hypot(x - RUIN.x, z - RUIN.z) - RUIN.r + n * 1.4), smooth(1, -1, Math.hypot(x - ENGINE.x, z - ENGINE.z) - ENGINE.r + n)) * .75); for (const f of [EMBERS, ...Object.values(VALLEYS)]) k.lerp(ash, smooth(3.4, 1.2, Math.hypot(x - f.x, z - f.z) + n * .8) * .8);
      for (const q of p) { v.push(...q); c.push(k.r, k.g, k.b); lie.push(1 - steep * .8); }
    };
    const at = (i, j) => [lines[i], grid[i][j], depths[j]];
    for (let i = 0; i < lines.length - 1; i++) for (let j = 0; j < depths.length - 1; j++) { const a = at(i, j), b = at(i + 1, j), d = at(i, j + 1), e = at(i + 1, j + 1); if ((i + j) % 2) { tri(a, d, b); tri(e, b, d); } else { tri(a, e, b); tri(a, d, e); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setAttribute('lie', new T.Float32BufferAttribute(lie, 1)); g.computeVertexNormals();
    const m = frosted('#ffffff', { rough: .92, rim: .08, pulse: true, id: 'ice-ground' }, { ground: true }); m.vertexColors = true; add(scene, g, m).castShadow = false; ground = tintOf(terrain, c);
  }
  // --- The lake: a sheet of ice with old cracks in it, which turns to water
  const thaw = { value: 0 }, wake = { value: 0 }, fog = { fogNear: { value: 20 }, fogFar: { value: 90 } };
  { const g = new T.CircleGeometry(LAKE.r + 2, 48); g.rotateX(-Math.PI / 2); const q = add(scene, g, shader('varying vec3 w;varying float fd;void main(){w=(modelMatrix*vec4(position,1.)).xyz;vec4 m=viewMatrix*vec4(w,1.);fd=-m.z;gl_Position=projectionMatrix*m;}',
      `varying vec3 w;varying float fd;uniform float uTime,thaw,wake,fogNear,fogFar;uniform vec3 uTint,f,uFeet;${WARM}${WATER}
       vec2 h2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5);}
       vec2 cell(vec2 p,float t){vec2 i=floor(p),q=fract(p);float a=8.,b=8.;vec2 id=vec2(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),o=.5+.42*sin(t+6.28*h2(i+g));float e=length(g+o-q);if(e<a){b=a;a=e;id=i+g;}else if(e<b)b=e;}return vec2(b-a,h2(id).x);}
       void main(){float dx=distance(w.xz,vec2(${LAKE.x}.,${LAKE.z}.)),edge=smoothstep(${(LAKE.r - 1).toFixed(1)},${(LAKE.r + 1.6).toFixed(1)},dx);
         vec2 big=cell(w.xz*.33,1.),small=cell(w.xz*1.1+4.,2.);
         vec2 raft=cell(w.xz*.62+vec2(uTime*.012,0.),uTime*.07);float near=1.-smoothstep(.7,1.5,distance(w.xz,uFeet.xz));
         vec3 ice=mix(vec3(.38,.62,.80),vec3(.55,.76,.90),big.y);ice=mix(ice,vec3(.93,.98,1.),smoothstep(.05,.0,big.x)*.75+smoothstep(.05,.0,small.x)*.22+edge*.7);ice+=smoothstep(.8,1.,sin(w.x*.35+w.z*.6+big.y*3.))*.07;
         float net=web(w.xz*.8,uTime)*smoothstep(50.,12.,fd);
         vec3 sea=mix(vec3(.10,.42,.52),vec3(.36,.74,.74),edge)+net*.16;float d=distance(w.xz,uFeet.xz);sea+=smoothstep(.07,.0,abs(fract(d*1.6-uTime*1.3)-.5))*smoothstep(1.7,.2,d)*wake*.45;
         float melted=smoothstep(.35,.65,thaw*1.3-.15+(small.y-.5)*.5);
         float floe=step(.72-edge*.5-smoothstep(4.,11.,dx)*.22,raft.y)*smoothstep(.10,.17,raft.x)*(1.-near);ice=mix(ice,vec3(.90,.96,1.),floe*melted*.7);melted*=1.-floe;       // ice still drifts on the open water, and makes way for ERIS
         vec3 c=mix(ice,sea,melted);float rim_=melted*(1.-melted)*4.;c+=rim_*.25;
         c*=uTint;c=mix(mix(c,shine(c,w,fd,1.),.35),shine(c,w,fd,.6),melted);c=mix(c,f,smoothstep(fogNear,fogFar,fd));gl_FragColor=vec4(c,mix(.93,.8,melted));
         #include <colorspace_fragment>
       }`, { ...warmUniforms, ...waterUniforms, uTint: tint, uFeet: feet, f: { value: scene.fog.color }, thaw, wake, ...fog }), [LAKE.x, ICE + .012, LAKE.z]); q.renderOrder = 1; q.receiveShadow = false; scene.userData.lake = q; }

  // --- Ruins and old walls
  const ruins = group(scene, [0, 0, 0], 'ruins'), stone = mat('#5f6978', { rough: .9, rim: .25 }), cap = mat('#aab4c2', { rough: .9, rim: .25 }), glyph = mat('#8fe6ff', { glow: 1 }), cut = mat('#2c333d', { rough: 1, rim: 0 }), white = mat('#f2f7ff', { rough: .9, rim: .25 });
  for (const s of solids) if (s.kind === 'block' || s.kind === 'lee') {
    const g = group(ruins, [s.x, 0, s.z]), w = s.hx * 2, d = s.hz * 2, h = s.y1 - s.y0; g.rotation.y = s.yaw; add(g, box(w - .08, h - .14, d - .08, .05), s.climb ? cap : stone, [0, s.y0 + (h - .14) / 2, 0]); add(g, box(w, .16, d, .035), s.climb ? stone : cap, [0, s.y1 - .08, 0]);
    if (s.kind === 'lee') { add(g, box(w - .1, .14, d - .1, .06), white, [0, s.y1 + .05, 0]); for (let i = 0; i < Math.round(w / 1.2); i++) add(g, new T.TorusGeometry(.17, .02, 4, 6), glyph, [(i + .5) / Math.round(w / 1.2) * w - w / 2, s.y1 - .7, d / 2 - .02]); continue; }
    for (let q = 0; q < 4; q++) {
      const a = q * Math.PI / 2, side = (u, y, out) => [Math.sin(a) * (w / 2 - out) + Math.cos(a) * u, y, Math.cos(a) * (w / 2 - out) - Math.sin(a) * u];
      if (s.climb) {       // rows of notches: the sign of a wall that grips can hold
        const across = Math.round((w - .5) / .62), up = Math.floor((h - .7) / .5); for (let i = 0; i <= across; i++) for (let j = 0; j < up; j++) add(g, new T.BoxGeometry(.26, .1, .05), cut, side((i / across - .5) * (w - .7) + (j % 2 ? .1 : -.1), s.y1 - .5 - j * .5, .035), [0, a, 0]); for (const e of [-1, 1]) add(g, box(.05, h - 1, .03, .005), glyph, side(e * (w / 2 - .14), s.y0 + h / 2, .03), [0, a, 0]);
      } else if (h > 1.6) for (const u of w > 3 ? [-1.2, 0, 1.2] : [0]) for (let i = 0; i < 3; i++) add(g, box(.5, .035, .03, .005), glyph, side(u, s.y1 - .75, .03), [0, a, i * Math.PI / 3]);       // a flake with six points
    }
  }
  bake(ruins);

  // --- Plants and rocks, drawn as instances
  const E = new T.Euler(), Q = new T.Quaternion(), V = new T.Vector3(), S = new T.Vector3();
  function plant(parts, spots, { shadow = true, bend = false } = {}) {       // spots: [x, y, z, size, turn, tilt]
    const ms = spots.map(([x, y, z, k, turn, tilt = 0]) => new T.Matrix4().compose(V.set(x, y, z), Q.setFromEuler(E.set(tilt, turn, tilt * .7)), S.setScalar(k)));
    const made = parts.map(([geo, color, o, d]) => scatter(scene, geo, frosted(color, o, { ...d, bend }), ms, shadow)); return { made, ms };
  }
  // near: circles to pick from, or anywhere on the map
  function spots(n, k0, k1, tilt, where, near) { const out = []; let guard = 0; while (out.length < n && guard++ < n * 30) { const c = near ? near[guard % near.length] : { x: 0, z: 0, r: 46 }, a = rnd() * 6.283, r = 1 + (c.r - 1) * rnd() ** .6, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r, y = heightAt(x, z); if (Math.hypot(x, z) < 47 && where(x, z, y) && open(x, z)) out.push([x, y - .03, z, k0 + rnd() * (k1 - k0), rnd() * 6.3, (rnd() - .5) * tilt]); } return out.filter(q => offBay(BASE, q[0], q[2]) && uncut('ice', q[0], q[2])); }
  const some = (id, list, y, o, gone) => { const { made, ms } = plant(PLANTS[id], list, o); list.forEach((q, i) => found.push({ id, x: q[0], y: q[1] + y, z: q[2], size: q[3], ...(gone && { pick: full => { for (const m of made.slice(gone.from)) { m.setMatrixAt(i, full ? ms[i] : ms[i].clone().scale(S.setScalar(.01))); } } }) })); };
  const dry = (x, z) => Math.hypot(x - LAKE.x, z - LAKE.z) > LAKE.r + .8, valleys = IDS.map(id => VALLEYS[id]), warm = [{ ...EMBERS, r: EMBERS.warm }];
  const trees = solids.filter(s => s.kind === 'tree').map(s => [s.x, s.ground - .1, s.z, s.size, s.turn]); plant(PLANTS.rimepine, trees); for (const t of trees) found.push({ id: 'rimepine', x: t[0], y: t[1] + 1.4, z: t[2] });
  const boulder = new T.DodecahedronGeometry(1, 0); boulder.applyQuaternion(Q.setFromUnitVectors(V.set(0, 1, 1.618034).normalize().clone(), new T.Vector3(0, 1, 0))); boulder.computeBoundingBox(); const flat = boulder.boundingBox.max.y, rocks = solids.filter(s => s.kind === 'rock').map(s => [s.x, s.y1 - flat * s.size, s.z, s.size, s.turn]);
  const snowcap = new T.IcosahedronGeometry(.78, 1); snowcap.scale(1, .3, 1); snowcap.translate(0, .72, 0);
  plant([[boulder, '#7f8a9a', { rough: .95, rim: .2 }, { rime: false }], [snowcap, '#f2f7ff', { rough: .9, rim: .25 }, { snow: true }]], rocks); plant([[new T.DodecahedronGeometry(.14, 0), '#97a1ae', { rough: .95 }, { rime: false }]], spots(90, .4, 1.4, 2, dry), { shadow: false });
  some('emberbud', [...spots(12, .9, 1.3, .15, dry, [{ ...EMBERS, r: 9 }]), ...spots(34, .85, 1.35, .15, (x, z) => dry(x, z) && x < 14), ...spots(14, .85, 1.3, .15, dry)], .3, { bend: true }, { from: 1 });
  some('frostlace', [...spots(70, .8, 1.4, .15, (x, z) => dry(x, z) && Math.hypot(x - EMBERS.x, z - EMBERS.z) > 9), ...spots(18, .9, 1.4, .15, dry, [{ x: LAKE.x, z: LAKE.z, r: LAKE.r + 5 }])], .3, { bend: true }, { from: 1 });
  some('wakebloom', [...spots(8, .9, 1.3, .15, dry, warm), ...spots(110, .9, 1.4, .15, dry, valleys), ...spots(110, .8, 1.4, .15, dry)], .3, { bend: true });
  some('hearthmoss', [...spots(16, .8, 1.5, .1, dry, warm), ...spots(36, .8, 1.5, .1, dry, valleys.map(v => ({ ...v, r: 8 })))], .1, { shadow: false });
  plant([[tuft, '#8fb7a2', { lit: true, sway: .4, double: true, rim: 0, rough: .9 }, { wake: 1, rime: false, turf: true }]], spots(1200, .7, 1.7, .2, dry), { shadow: false, bend: true });
  // Ice crystals that come up once the world is awake: small ones around the valleys, and tall ones up on the slopes, where nobody walks
  plant(CRYSTAL, spots(46, .3, .6, .3, (x, z) => dry(x, z) && Math.hypot(x - EMBERS.x, z - EMBERS.z) > 10 && valleys.every(v => Math.hypot(x - v.x, z - v.z) > 9)));
  plant(CRYSTAL, [...Array(70)].map((_, i) => { const a = i / 70 * 6.283 + rnd() * .06, r = 51 + rnd() * 8, x = Math.cos(a) * r, z = Math.sin(a) * r, k = 1.3 + rnd() * 1.9, low = Math.min(...[0, 1, 2, 3, 4, 5].map(q => heightAt(x + Math.sin(q) * k * .4, z + Math.cos(q) * k * .4))); return [x, low - .1, z, k, rnd() * 6.3, (rnd() - .5) * .5]; }).filter(([x, y, z, k]) => heightAt(x, z) - y < k * .7 && offLocks(x, z) && Object.values(VALLEYS).every(({ stack: s }) => Math.hypot(x - s.x, z - s.z) > 6)), { shadow: false });
  const free = (x, z) => dry(x, z) && open(x, z) && uncut('ice', x, z), carpet = buildCarpet(scene, [
    { geo: five, step: .44, material: frosted('#ffffff', { sway: .5, double: true, rim: 0, rough: .9, carpet: true }, { wake: 1, rime: false, bend: true, turf: true }), grow: meadowGrass({ heightAt, tint: ground, ok: free, tip: '#e2f4ee' }) },
    { geo: bloom, step: .75, material: frosted('#fffffe', { sway: .4, double: true, rim: .1, rough: .8, carpet: true, glow: .12 }, { wake: 1, rime: false, bend: true }), grow: drifts({ heightAt, ok: free, colours: ['#6f9dff', '#ffb84f', '#a98bff', '#ff86a4'], share: .5 }) },
  ]);

  // --- Snow in the air, thinner where it is warm
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute([...Array(420)].flatMap(() => [rnd() * 26, rnd() * 11, rnd() * 26]), 3)); const cold = { value: 1 }, blow = { value: new T.Vector2() }, flakes = new T.Points(pg, shader(`uniform float uTime,cold;uniform vec3 uFeet;uniform vec2 blow;varying float k;${WARM}void main(){vec3 p=position;float s=.6+fract(position.x*7.3)*.7;p.y=mod(p.y-uTime*s,11.);p.xz+=vec2(sin(uTime*.6+position.y),cos(uTime*.5+position.x))*.5+blow*(.6+s*.5);p.xz=mod(p.xz-uFeet.xz,26.)-13.+uFeet.xz;p.y+=uFeet.y-1.5;k=min(1.,cold*2.5)*(1.-hotAt(p.xz))*step(fract(position.z*3.1),cold);vec4 m=viewMatrix*vec4(p,1.);gl_PointSize=min(9.,(26.+20.*fract(position.z*5.))/-m.z);gl_Position=projectionMatrix*m;}`,
    'varying float k;uniform vec3 uTint;void main(){float r=length(gl_PointCoord-.5);if(r>.5||k<.02)discard;gl_FragColor=vec4(uTint,.85*k*smoothstep(.5,.3,r));\n#include <colorspace_fragment>\n}', { ...warmUniforms, uFeet: feet, cold, blow, uTint: tint })); flakes.frustumCulled = false; scene.add(flakes);

  // --- Wind, drawn as streaks that a stack blows across its valley. They stop where something stands in the way.
  const N = 150, streaks = new T.InstancedMesh(new T.PlaneGeometry(1, .035), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .62, depthWrite: false, side: T.DoubleSide }), N), list = [...Array(N)].map(() => ({ life: 0 })), M = new T.Matrix4(), hid = new T.Matrix4().makeScale(0, 0, 0); streaks.frustumCulled = false; scene.add(streaks); for (let i = 0; i < N; i++) streaks.setMatrixAt(i, hid);
  function gusts(dt, body, force) {
    const id = IDS.map(k => { const { stack: s } = VALLEYS[k], dx = body.x - s.x, dz = body.z - s.z, u = Math.max(0, Math.min(s.len, dx * s.dir[0] + dz * s.dir[1])), v = Math.max(-s.half, Math.min(s.half, dx * s.dir[1] - dz * s.dir[0])); return [k, Math.hypot(dx - u * s.dir[0] - v * s.dir[1], dz - u * s.dir[1] + v * s.dir[0])]; }).sort((a, b) => a[1] - b[1])[0]; let any = false;
    const s = VALLEYS[id[0]].stack, power = id[1] < 30 ? force(id[0]) : 0;
    list.forEach((p, i) => {
      if (p.life <= 0) { if (power < .25 || Math.random() > power * .5) return; p.id = id[0]; for (let n = 0; n < 5; n++) { p.x = body.x + (Math.random() - .5) * 34; p.z = body.z + (Math.random() - .5) * 34; if (windOf(p.id, p.x, p.z) > .3) break; } p.up = .25 + Math.random() ** 1.6 * 2.6; p.life = .35 + Math.random() * .5; p.age = 0; p.long = 1.1 + Math.random() * 1.6; p.v = 11 + Math.random() * 6; }
      const d = VALLEYS[p.id].stack.dir; p.life -= dt; p.age += dt; p.x += d[0] * p.v * dt; p.z += d[1] * p.v * dt; const k = p.life > 0 ? windOf(p.id, p.x, p.z) : 0; if (k < .1) { p.life = 0; streaks.setMatrixAt(i, hid); any = true; return; }
      any = true; M.compose(V.set(p.x, Math.max(0, heightAt(p.x, p.z)) + p.up, p.z), Q.setFromEuler(E.set(p.up * 9 % 1.2 - .6, Math.atan2(-d[1], d[0]), 0, 'YXZ')), S.set(p.long * Math.min(1, p.age * 6), Math.min(1, p.life * 6) * k * 1.3, 1)); streaks.setMatrixAt(i, M);
    });
    if (any) streaks.instanceMatrix.needsUpdate = true; streaks.material.color.copy(tint.value).lerp(new T.Color('#ffffff'), .35); return [s.dir, power * windOf(id[0], body.x, body.z)];
  }

  // --- Northern lights, over the engine
  const veil = { value: 0 }, lights = add(scene, new T.CylinderGeometry(150, 150, 70, 60, 1, true, Math.PI * .62, Math.PI * .8), shader('varying vec2 u;varying vec3 p;void main(){u=uv;p=position;p.xz*=1.+.12*sin(uv.x*11.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
    'varying vec2 u;uniform float uTime,veil;void main(){float x=u.x*22.,fold=sin(x+uTime*.21+sin(x*.43-uTime*.13)*2.2),ray=.6+.4*sin(x*9.+uTime*.7+fold*3.),foot=.12+.07*sin(x*.7+uTime*.17);float h=smoothstep(foot,foot+.06,u.y)*pow(max(0.,1.-(u.y-foot)*1.15),2.4);vec3 c=mix(vec3(.25,1.,.65),vec3(.6,.35,1.),smoothstep(.2,.8,u.y));float a=h*(.35+.65*smoothstep(-.3,1.,fold))*ray*smoothstep(0.,.12,u.x)*smoothstep(1.,.88,u.x);gl_FragColor=vec4(c,a*veil*.55);\n#include <colorspace_fragment>\n}', { veil }, { side: T.DoubleSide, blending: T.AdditiveBlending })); lights.frustumCulled = false; lights.renderOrder = -1;
  const drift = new T.Vector2(); let still = 0;
  return {
    sun: daylight.sun, daylight, found,
    // health: how much of the world has thawed. force(id): how hard a stack is blowing. lake: how far the ice has melted
    update(dt, { time, body, camera, health, yaw, pixels, wake: w, force, lake }) {
      feet.value.set(body.x, body.y, body.z); carpet.update(body, camera); daylight.update({ time, body, camera, health, yaw, pixels }); thicken(scene.fog, 13 + 15 * health, 66 + 36 * health); fog.fogNear.value = scene.fog.near; fog.fogFar.value = scene.fog.far; thaw.value = lake; wake.value = w * smooth(.6, 1, lake); scene.userData.lake.position.y = ICE + .012 - .05 * lake;
      const [dir, k] = gusts(dt, body, force); still += (k - still) * Math.min(1, dt * 4); drift.x += dir[0] * still * dt * 9; drift.y += dir[1] * still * dt * 9; blow.value.copy(drift); cold.value = 1 - health * .72; flakes.visible = cold.value > .1;
      const { night } = daylight.state; veil.value = night * (1 + .8 * health); lights.visible = night > .02; lights.position.set(camera.position.x, 38, camera.position.z);
      return still;
    },
  };
}
