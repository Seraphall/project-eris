// Everything you can see in the test area except ERIS. Shapes and collisions come from level.js.
import * as T from 'three';
import ERIS from './eris.js';
import { COURT, POND, hash, heightAt, noise, random, smooth, solids, terrain } from './level.js';

const { mat, shader, add, group, loft, box, cyl } = ERIS;
const C = { sky: '#7fb4bb', haze: '#eef2cf', fog: '#d3e3c2', ground: ['#a7c479', '#b9d089', '#93b468'], sand: '#dccf9c', leaf: '#4f9150', canopy: '#2f7d68', petal: '#fdf3e3', bark: '#6d5a57', stone: '#5d6b69', cap: '#93a39c', glyph: '#35d9b0', rock: '#8fa08a' };
const col = c => ({ value: new T.Color(c) });

function merge(list) {      // [geometry, position, rotation]
  const out = [], M = new T.Matrix4(), one = new T.Vector3(1, 1, 1);
  for (const [g0, p = [0, 0, 0], r = [0, 0, 0]] of list) {
    const g = g0.index ? g0.toNonIndexed() : g0.clone();
    g.applyMatrix4(M.compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), one)); out.push(...g.attributes.position.array);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(out, 3)); g.computeVertexNormals(); return g;
}
const blade = (h, w) => { const g = new T.ConeGeometry(w, h, 4); g.scale(1, 1, .4); g.translate(0, h / 2, 0); return g; };

export function buildWorld(scene) {
  ERIS.uniforms.uRim.value.set('#e4ecff');
  scene.fog = new T.Fog(C.fog, 24, 92);
  const feet = { value: new T.Vector3() }, rnd = random(5);

  // --- Ground, one flat colour per triangle
  {
    const { lines, grid } = terrain, v = [], c = [], cols = C.ground.map(x => new T.Color(x)), leaf = new T.Color(C.leaf), sand = new T.Color(C.sand), stone = new T.Color('#a9b49a');
    const tri = (...p) => {
      const x = (p[0][0] + p[1][0] + p[2][0]) / 3, z = (p[0][2] + p[1][2] + p[2][2]) / 3, n = hash(x * 3.1, z * 2.3), k = cols[n < .5 ? 0 : n < .8 ? 1 : 2].clone();
      k.lerp(leaf, smooth(.6, .7, noise(x * .13 + 80, z * .13)) * .22);
      k.lerp(sand, smooth(1.4, -1.2, Math.hypot(x - POND.x, z - POND.z) - POND.r) * .85);
      k.lerp(stone, smooth(1.5, -.5, Math.hypot(x - COURT.x, z - COURT.z) - COURT.r + n * 1.6) * .7);
      for (const q of p) { v.push(...q); c.push(k.r, k.g, k.b); }
    };
    const at = (i, j) => [lines[i], grid[i][j], lines[j]];
    for (let i = 0; i < lines.length - 1; i++) for (let j = 0; j < lines.length - 1; j++) {
      const a = at(i, j), b = at(i + 1, j), d = at(i, j + 1), e = at(i + 1, j + 1);
      if ((i + j) % 2) { tri(a, d, b); tri(e, b, d); } else { tri(a, e, b); tri(a, d, e); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
    const m = mat('#ffffff', { rough: .95, rim: .06, id: 'ground' }); m.vertexColors = true; add(scene, g, m).castShadow = false;
  }

  // --- Ruins
  const stone = mat(C.stone, { rough: .9, rim: .15 }), cap = mat(C.cap, { rough: .9, rim: .15 }), glyph = mat(C.glyph, { glow: 1.1 });
  for (const s of solids) {
    const h = s.y1 - s.y0;
    if (s.kind === 'block') {
      const g = group(scene, [s.x, 0, s.z], 'block'), w = s.hx * 2, d = s.hz * 2; g.rotation.y = s.yaw;
      if (s.low != null) {
        const [a, b, q] = [s.low, s.y1, s.y0], X = s.hx, Z = s.hz, geo = new T.BufferGeometry(), v = [];
        const quad = (p, i, j, k) => v.push(...p, ...i, ...j, ...p, ...j, ...k), slab = (t, lo, z) => { quad([-X, a - lo, z], [X, b - lo, z], [X, b, z], [-X, a, z]); quad([X, b - lo, -z], [-X, a - lo, -z], [-X, a, -z], [X, b, -z]); };
        quad([-X, a, Z], [X, b, Z], [X, b, -Z], [-X, a, -Z]); slab(0, .12, Z); geo.setAttribute('position', new T.Float32BufferAttribute(v, 3)); geo.computeVertexNormals(); add(g, geo, cap);
        const body = new T.BufferGeometry(), u = v.length; quad([-X, q, Z], [X, q, Z], [X, b - .12, Z], [-X, a - .12, Z]); quad([X, q, -Z], [-X, q, -Z], [-X, a - .12, -Z], [X, b - .12, -Z]); quad([-X, q, -Z], [-X, q, Z], [-X, a, Z], [-X, a, -Z]);
        body.setAttribute('position', new T.Float32BufferAttribute(v.slice(u), 3)); body.computeVertexNormals(); add(g, body, stone); continue;
      }
      add(g, box(w - .08, h - .14, d - .08, .05), stone, [0, s.y0 + (h - .14) / 2, 0]); add(g, box(w, .16, d, .035), cap, [0, s.y1 - .08, 0]);
      if (h > 2.2) for (const [x, z, r, len] of [[0, s.hz - .03, 0, w], [0, -s.hz + .03, Math.PI, w], [s.hx - .03, 0, Math.PI / 2, d], [-s.hx + .03, 0, -Math.PI / 2, d]]) {
        const n = Math.max(1, Math.round(len / 1.3)), f = group(g, [x, s.y1 - .62, z]); f.rotation.y = r;
        for (let i = 0; i < n; i++) if (hash(s.x + i * 7, z + x) > .3) { const u = (i - (n - 1) / 2) * 1.1; add(f, box(.34, .1, .05, .01), glyph, [u, 0, 0]); add(f, box(.1, .34, .05, .01), glyph, [u + (i % 2 ? .12 : -.12), -.28, 0]); }
      }
    } else if (s.kind === 'pylon') {
      const g = group(scene, [s.x, s.y0, s.z], 'pylon'), w = s.r * 1.75; g.rotation.set(s.lean, -s.lean * 9, s.lean * .5);
      add(g, loft([[0, w, w, w * .2], [h * .72, w * .74, w * .74, w * .16], [h, w * .5, w * .32, .05, w * .12]]), stone, [0, 0, 0], [-Math.PI / 2, 0, 0]);
      for (let i = 0; i < 5; i++) for (const q of [-1, 1]) add(g, box(w * (.34 - i * .04), h * .05, .06, .01), glyph, [0, h * (.24 + i * .1), q * (w * (.5 - (.24 + i * .1) * .18))]);
    }
  }
  {   // broken ring standing over the far hill path
    const g = group(scene, [-24, heightAt(-24, -20) - 1, -20], 'ring'); g.rotation.set(.1, .7, .12);
    for (let i = 0; i < 10; i++) { if (i === 7) continue; const k = i / 10 * Math.PI * 1.3 - .1, s = group(g, [Math.cos(k) * 6.5, Math.sin(k) * 6.5, 0]); s.rotation.z = k; add(s, box(1.2, 2.4, 1.3, .12), stone); add(s, box(.06, 1.4, .34, .01), glyph, [-.6, 0, 0]); }
  }

  // --- Plants and rocks, drawn as instances. Low greenery bends away from ERIS.
  const bendy = (color, o) => {
    const m = mat(color, { ...o, bendy: 1 }); if (m.userData.bendy) return m; m.userData.bendy = true;
    const inner = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.onBeforeCompile = s => { inner(s); s.uniforms.uFeet = feet;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uFeet;').replace('#include <project_vertex>', `
        #ifdef USE_INSTANCING
        { vec3 root = instanceMatrix[3].xyz, away = root - uFeet; float near = smoothstep(.75, .1, length(away.xz)) * smoothstep(.8, .2, abs(away.y));
          vec3 dir = normalize(vec3(away.x + .001, 0., away.z)); float size = length(instanceMatrix[1].xyz), up = max(transformed.y, 0.);
          transformed += (inverse(mat3(instanceMatrix)) * dir) * up * near * .8 * size; transformed.y *= 1. - near * .45; }
        #endif
        #include <project_vertex>`); };
    m.customProgramCacheKey = () => key + 'bendy'; return m;
  };
  const E = new T.Euler(), Q = new T.Quaternion(), V = new T.Vector3(), S = new T.Vector3();
  function plant(parts, spots, { shadow = true, grass = false } = {}) {       // spots: [x, y, z, size, turn, tilt]
    const ms = spots.map(([x, y, z, k, turn, tilt = 0]) => new T.Matrix4().compose(V.set(x, y, z), Q.setFromEuler(E.set(tilt, turn, tilt * .7)), S.setScalar(k)));
    for (const [geo, color, o] of parts) {
      const m = new T.InstancedMesh(geo, grass ? bendy(color, o) : mat(color, o), ms.length); ms.forEach((q, i) => m.setMatrixAt(i, q));
      m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
    }
  }
  const dry = (x, z) => Math.hypot(x - POND.x, z - POND.z) > POND.r + .6 && Math.hypot(x - COURT.x, z - COURT.z) > COURT.r - .5 && solids.every(s => s.kind === 'block' || Math.hypot(x - s.x, z - s.z) > s.r + .1);
  function spots(n, max, k0, k1, tilt, from = 1.2) { const out = []; let guard = 0; while (out.length < n && guard++ < n * 9) { const a = rnd() * 6.283, r = from + (max - from) * rnd() ** .75, x = Math.cos(a) * r, z = Math.sin(a) * r; if (dry(x, z)) out.push([x, heightAt(x, z) - .03, z, k0 + rnd() * (k1 - k0), rnd() * 6.3, (rnd() - .5) * tilt]); } return out; }

  const trees = solids.filter(s => s.kind === 'tree').map(s => [s.x, s.ground - .1, s.z, s.size, s.turn]);
  plant([
    [merge([[cyl(.13, .27, 3.4, 6), [0, 1.7, 0]], [cyl(.07, .12, 1.4, 5), [.12, 4, 0], [0, 0, -.16]], [cyl(.05, .08, 1.5, 5), [-.55, 3, .1], [0, 0, .8]]]), C.bark, { rough: .9 }],
    [merge([[new T.ConeGeometry(1.9, 1.35, 7), [.2, 4.75, 0]], [new T.ConeGeometry(1.25, 1.1, 7), [.25, 5.5, 0], [0, .5, 0]], [new T.ConeGeometry(.95, .75, 6), [-1.1, 3.65, .1], [0, .2, .1]]]), C.canopy, { sway: .002, rim: .12 }],
    [merge([0, 1, 2, 3, 4, 5].map(i => [cyl(.03, .1, .2, 5), [.2 + Math.cos(i * 1.05) * 1.45, 3.98, Math.sin(i * 1.05) * 1.45]])), C.petal, { sway: .002, glow: .35 }],
  ], trees);
  const face = new T.DodecahedronGeometry(1, 0); face.applyQuaternion(Q.setFromUnitVectors(V.set(0, 1.618034, 1).normalize().clone(), new T.Vector3(0, 1, 0)));   // a flat side up, to stand on
  if (Math.abs(top(face) - .7947) > .01) { face.copy(new T.DodecahedronGeometry(1, 0)); face.applyQuaternion(Q.setFromUnitVectors(V.set(0, 1, 1.618034).normalize().clone(), new T.Vector3(0, 1, 0))); }
  plant([[face, C.rock, { rough: .95, rim: .2 }]], solids.filter(s => s.kind === 'rock').map(s => [s.x, s.y1 - top(face) * s.size, s.z, s.size, s.turn]));
  plant([[new T.DodecahedronGeometry(.16, 0), C.rock, { rough: .95 }]], spots(90, 40, .4, 1.3, 2));

  // Bellferns, from the ERIS viewer
  plant([
    [merge([...Array(8)].map((_, i) => { const a = i * 2.4, t = i % 2 ? .95 : .55; return [blade(.62, .075), [Math.sin(a) * .05, 0, Math.cos(a) * .05], [t * Math.cos(a), 0, -t * Math.sin(a)]]; }).concat([[cyl(.012, .02, .8, 5), [0, .4, 0]], [cyl(.01, .014, .55, 5), [.14, .28, .06], [0, 0, -.2]]])), C.leaf, { sway: .06, rim: .25 }],
    [merge([[cyl(.05, .13, .15, 6), [0, .8, 0]], [cyl(.035, .1, .12, 6), [.2, .54, .06], [0, 0, -.2]]]), C.petal, { sway: .06, glow: .2 }],
  ], spots(170, 42, .5, 1.3, .15, 2.4), { grass: true });
  const tuft = new T.BufferGeometry(); tuft.setAttribute('position', new T.Float32BufferAttribute([0, 1, 2, 3].flatMap(i => { const a = i * 1.7, c = Math.cos(a), s = Math.sin(a), w = .022, h = .2 + (i % 3) * .07, o = i ? .05 : 0, x = c * o, z = s * o; return [x - s * w, 0, z + c * w, x + s * w, 0, z - c * w, x + c * h * .4, h, z + s * h * .4]; }), 3)); tuft.computeVertexNormals();
  plant([[tuft, '#86bb62', { sway: .5, double: true, rim: 0, rough: .9 }]], spots(5200, 38, .5, 1.15, .2, .3), { shadow: false, grass: true });

  // --- Pond
  const pond = new T.CircleGeometry(POND.r + 3, 40); pond.rotateX(-Math.PI / 2);
  const water = add(scene, pond, shader(`varying vec3 w,v;varying float fd;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;v=cameraPosition-w;vec4 m=viewMatrix*p;fd=-m.z;gl_Position=projectionMatrix*m;}`,
    `varying vec3 w,v;varying float fd;uniform vec3 a,b,f,uFeet;uniform float uTime,wake;
     vec2 h2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5);}
     float cell(vec2 p){vec2 i=floor(p),q=fract(p);float a=8.,b=8.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),o=.5+.5*sin(uTime*.7+6.28*h2(i+g));float d=length(g+o-q);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}
     void main(){float fr=pow(1.-max(normalize(v).y,0.),2.5),foam=smoothstep(.09,.03,cell(w.xz*.85));
       float d=distance(w.xz,uFeet.xz),ring=smoothstep(.82,.97,sin(d*13.-uTime*8.))*smoothstep(1.7,.25,d)*wake;
       vec3 c=mix(a,b,fr)+foam*.22+ring*.45;c=mix(c,f,smoothstep(24.,92.,fd));
       gl_FragColor=vec4(c,min(1.,.5+fr*.4+foam*.15+ring*.4));
       #include <colorspace_fragment>
     }`, { a: col('#2fa9ad'), b: col('#a9e2dc'), f: col(C.fog), uFeet: feet, wake: { value: 0 } }), [POND.x, POND.level, POND.z], [0, 0, 0], 'water');

  // --- Sky, motes and light
  const sky = add(scene, new T.SphereGeometry(200, 24, 16), shader('varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    `varying vec3 d;uniform vec3 a,b,p;uniform float uTime;
     float h(vec3 q){return fract(sin(dot(q,vec3(12.98,78.2,37.7)))*43758.5);}
     void main(){vec3 n=normalize(d);vec3 c=mix(b,a,smoothstep(-.02,.62,n.y));vec3 m=normalize(vec3(.62,.36,.4));float r=distance(n,m);
       float disc=smoothstep(.205,.2,r),lit=smoothstep(.02,.24,distance(n,m+vec3(-.09,-.06,.12))),cr=step(.62,h(floor(n*22.)))*.12;
       c=mix(c,mix(mix(b,a,.45),p,lit*.85-cr*lit),disc*.8);
       float w=abs(dot(n-m,normalize(vec3(.25,.9,-.2)))),e=length(n-m);c=mix(c,p,smoothstep(.02,.012,w)*smoothstep(.36,.34,e)*smoothstep(.24,.25,e)*.55);
       gl_FragColor=vec4(c,1.);
       #include <colorspace_fragment>
     }`, { a: col(C.sky), b: col(C.haze), p: col('#ffffff') }, { side: T.BackSide, transparent: false }));
  sky.renderOrder = -1; sky.frustumCulled = false;
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute([...Array(80)].flatMap(() => [rnd() * 20, rnd() * 5, rnd() * 20]), 3));
  const motes = new T.Points(pg, shader(`uniform float uTime;uniform vec3 uFeet;varying float k;void main(){vec3 p=position;p.y+=sin(uTime*.5+p.x*3.)*.3;p.x+=sin(uTime*.3+p.z)*.4;
      p.xz=mod(p.xz-uFeet.xz,20.)-10.+uFeet.xz;p.y+=uFeet.y;k=.5+.5*sin(uTime*1.3+position.z*9.);vec4 m=viewMatrix*vec4(p,1.);gl_PointSize=min(12.,46./-m.z);gl_Position=projectionMatrix*m;}`,
    `varying float k;void main(){if(length(gl_PointCoord-.5)>.5)discard;gl_FragColor=vec4(1.,1.,1.,.25+k*.5);}`, { uFeet: feet })); motes.frustumCulled = false; scene.add(motes);
  const sun = new T.DirectionalLight('#fff8ea', 2.4); sun.castShadow = true; sun.shadow.normalBias = .03; sun.shadow.bias = -.0006;
  const HALF = 13; Object.assign(sun.shadow.camera, { left: -HALF, right: HALF, top: HALF, bottom: -HALF, near: 1, far: 60 });
  scene.add(sun, sun.target, new T.HemisphereLight('#eef3ff', '#7b8580', 1.6));

  return {
    sun, water,
    update(body, camera, wake) {
      feet.value.set(body.x, body.y, body.z); water.material.uniforms.wake.value = wake; sky.position.copy(camera.position);
      // Move the shadow area in whole texels so shadow edges stay still
      const s = HALF * 2 / sun.shadow.mapSize.x * 4, x = Math.round(body.x / s) * s, y = Math.round(body.y / s) * s, z = Math.round(body.z / s) * s;
      sun.target.position.set(x, y, z); sun.position.set(x - 13, y + 18, z - 3);
    },
  };
}
function top(g) { g.computeBoundingBox(); return g.boundingBox.max.y; }

// Puffs of dust from running and landing
export function buildDust(scene) {
  const N = 48, m = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), mat('#e9ecd0', { rough: 1, rim: .1 }), N), P = [...Array(N)].map(() => ({ life: 0 })), M = new T.Matrix4(); let next = 0;
  m.frustumCulled = false; m.count = N; scene.add(m);
  return {
    puff(x, y, z, n, power) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = power * (.5 + Math.random() * .6); Object.assign(P[next++ % N], { x, y: y + .04, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: power * .5 * Math.random(), life: 1, size: .035 + Math.random() * .04 * (1 + power * .4) }); } },
    update(dt) {
      P.forEach((p, i) => { if (p.life > 0) { p.life -= dt * 2.2; const k = Math.exp(-dt * 5); p.vx *= k; p.vz *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; } const s = p.life > 0 ? p.size * Math.sin(Math.min(1, p.life * 1.05) * Math.PI) * 1.4 : 0; M.makeScale(s, s, s).setPosition(p.x || 0, p.y || 0, p.z || 0); m.setMatrixAt(i, M); });
      m.instanceMatrix.needsUpdate = true;
    },
  };
}
