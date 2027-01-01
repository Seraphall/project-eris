// What the forest looks like, apart from its machines and animals: ground, ruins, plants, sky and light.
import * as T from 'three';
import ERIS from '../eris.js';
import { hash, noise, random, smooth } from '../level.js';
import { SHEDS, bake, feet, merge, scatter } from '../living.js';
import { bloom, buildCarpet, drifts, five, meadowGrass, tintOf } from '../carpet.js';
import { BASE, COURT, GROVES, LAMPS, MIRRORS, heightAt, nearPath, offDen, offRoute, open, solids, terrain } from './level.js';
import { offBay } from '../station/places.js';
import { PLANTS, dusky, lampAt } from './flora.js';
import { air, thicken } from '../nature/air.js';
import { uncut } from '../nature/worlds.js';

const { mat, shader, add, group, box, cyl } = ERIS;
export const MOON = new T.Vector3(-.42, .5, -.76).normalize();
const FOG = ['#1b2c3d', '#142c42'];       // washed out by the lamps, and truly dark

export function buildWorld(scene) {
  ERIS.uniforms.uRim.value.set('#7fb0e8'); scene.fog = new T.Fog(FOG[0], 16, 78); const rnd = random(8); let tint;
  {   // Ground, one flat colour per triangle
    const { lines, depths, grid } = terrain, v = [], c = [], cols = ['#2b4a50', '#31565a', '#264048'].map(x => new T.Color(x)), moss = new T.Color('#2f6a58'), stone = new T.Color('#56657a'), dirt = new T.Color('#3a3f52');
    const tri = (...p) => {
      const x = (p[0][0] + p[1][0] + p[2][0]) / 3, z = (p[0][2] + p[1][2] + p[2][2]) / 3, n = hash(x * 3.1, z * 2.3), k = cols[n < .5 ? 0 : n < .8 ? 1 : 2].clone();
      k.lerp(moss, smooth(.5, .66, noise(x * .13 + 80, z * .13)) * .6); k.lerp(dirt, smooth(1.6, .5, nearPath(x, z)[0] + n * .5) * .45); k.lerp(stone, smooth(1.5, -.5, Math.hypot(x - COURT.x, z - COURT.z) - COURT.r + n * 1.6) * .7);
      for (const q of p) { v.push(...q); c.push(k.r, k.g, k.b); }
    };
    const at = (i, j) => [lines[i], grid[i][j], depths[j]];
    for (let i = 0; i < lines.length - 1; i++) for (let j = 0; j < depths.length - 1; j++) { const a = at(i, j), b = at(i + 1, j), d = at(i, j + 1), e = at(i + 1, j + 1); if ((i + j) % 2) { tri(a, d, b); tri(e, b, d); } else { tri(a, e, b); tri(a, d, e); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
    const m = dusky('#ffffff', { rough: .95, rim: .05, pulse: true, id: 'forest-ground' }, { ground: true, glow: '#3fe0d0', power: 1 }); m.vertexColors = true; add(scene, g, m).castShadow = false; tint = tintOf(terrain, c);
  }

  // --- Ruins and standing stones
  const ruins = group(scene, [0, 0, 0], 'ruins'), stone = mat('#4b566c', { rough: .9, rim: .25 }), cap = mat('#76849c', { rough: .9, rim: .25 }), glyph = mat('#b9a2ff', { glow: 1.1 });
  for (const s of solids) {
    if (s.kind === 'block') {
      const g = group(ruins, [s.x, 0, s.z]), w = s.hx * 2, d = s.hz * 2, h = s.y1 - s.y0; g.rotation.y = s.yaw; add(g, box(w - .08, h - .14, d - .08, .05), s.climb ? cap : stone, [0, s.y0 + (h - .14) / 2, 0]);
      if (s.sheer) add(g, cyl((w / 2 - .05) * Math.SQRT2, (w / 2 + .12) * Math.SQRT2, .42, 4), cap, [0, s.y1 - .21, 0], [0, Math.PI / 4, 0]);       // a sloping top course: nothing for hands to hold
      else add(g, box(w, .16, d, .035), s.climb ? stone : cap, [0, s.y1 - .08, 0]);
      if (s.way) add(g, box(w + .03, .05, d + .03, .01), glyph, [0, s.y1 - .22, 0]);       // a line of light around each jump on the way up
      if (s.climb) {       // rows of notches: the sign of a wall that grips can hold
        const cuts = [], across = Math.round((w - .5) / .62), up = Math.floor((h - .7) / .5); for (let q = 0; q < 4; q++) for (let i = 0; i <= across; i++) for (let j = 0; j < up; j++) { const a = q * Math.PI / 2, u = (i / across - .5) * (w - .7) + (j % 2 ? .1 : -.1), k = w / 2 - .035; cuts.push([new T.BoxGeometry(.26, .1, .05), [Math.sin(a) * k + Math.cos(a) * u, s.y1 - .5 - j * .5, Math.cos(a) * k - Math.sin(a) * u], [0, a, 0]]); }
        add(g, merge(cuts), mat('#1a2032', { rough: 1, rim: 0 })); for (let q = 0; q < 4; q++) for (const e of [-1, 1]) { const a = q * Math.PI / 2, u = e * (w / 2 - .14), k = w / 2 - .03; add(g, box(.05, h - 1, .03, .005), glyph, [Math.sin(a) * k + Math.cos(a) * u, s.y0 + h / 2, Math.cos(a) * k - Math.sin(a) * u], [0, a, 0]); }
        continue;
      }
      for (const [x, z, r, len] of [[0, s.hz - .03, 0, w], [0, -s.hz + .03, Math.PI, w], [s.hx - .03, 0, Math.PI / 2, d], [-s.hx + .03, 0, -Math.PI / 2, d]]) { if (h < 1.6) continue; const f = group(g, [x, s.y1 - .6, z]), n = Math.max(1, Math.round(len / 1.5)); f.rotation.y = r; for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * 1.15; add(f, new T.TorusGeometry(.15, .03, 4, 8, Math.PI), glyph, [u, 0, 0]); add(f, box(.34, .06, .05, .01), glyph, [u, -.09, 0]); } }
    } else if (s.kind === 'stone') { const g = group(ruins, [s.x, s.y0, s.z]), h = s.y1 - s.y0; g.rotation.set(s.lean, hash(s.x, s.z) * 3, s.lean); add(g, box(1.25, h, .9, .12), stone, [0, h / 2, 0]); add(g, box(.12, h * .5, .95, .01), glyph, [0, h * .55, 0]); }
  }
  {   // half of a broken ring, over the way to the western grove
    const x = -34, z = 17, g = group(ruins, [x, heightAt(x, z) - 1.2, z]); g.rotation.set(-.1, .9, .1); for (let i = 0; i < 9; i++) { if (i === 5) continue; const k = i / 9 * Math.PI * 1.2 - .1, s = group(g, [Math.cos(k) * 5.6, Math.sin(k) * 5.6, 0]); s.rotation.z = k; add(s, box(1.1, 2.2, 1.2, .12), stone); add(s, box(.06, 1.2, .3, .01), glyph, [-.55, 0, 0]); }
  }
  bake(ruins);

  // --- Plants and rocks, drawn as instances
  const E = new T.Euler(), Q = new T.Quaternion(), V = new T.Vector3(), S = new T.Vector3(), found = [];
  function plant(parts, spots, { shadow = true, dark = {} } = {}) {       // spots: [x, y, z, size, turn, tilt]. dark: extra options for every part
    const ms = spots.map(([x, y, z, k, turn, tilt = 0]) => new T.Matrix4().compose(V.set(x, y, z), Q.setFromEuler(E.set(tilt, turn, tilt * .7)), S.setScalar(k)));
    const made = parts.map(([geo, color, o, d]) => scatter(scene, geo, dusky(color, o, { ...d, ...dark }), ms, shadow && o.rim !== 0));
    return { made, ms };
  }
  function spots(n, max, k0, k1, tilt, { from = 2, path = 1, near } = {}) {       // near: only around these places
    const out = []; let guard = 0; while (out.length < n && guard++ < n * 12) { const c = near ? near[guard % near.length] : { x: 0, z: 0 }, a = rnd() * 6.283, r = from + (max - from) * rnd() ** .7, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r; if (Math.hypot(x, z) < 47 && open(x, z, .1, path)) out.push([x, heightAt(x, z) - .03, z, k0 + rnd() * (k1 - k0), rnd() * 6.3, (rnd() - .5) * tilt]); } return out.filter(q => offBay(BASE, q[0], q[2]) && uncut('forest', q[0], q[2]) && offDen(q[0], q[2]) && offRoute(q[0], q[2]));
  }
  const trees = solids.filter(s => s.kind === 'tree').map(s => [s.x, s.ground - .1, s.z, s.size, s.turn]); plant(PLANTS.veilwood, trees); for (const t of trees) found.push({ id: 'veilwood', x: t[0], y: t[1] + 1.5, z: t[2] });
  const rock = new T.DodecahedronGeometry(1, 0); rock.applyQuaternion(Q.setFromUnitVectors(V.set(0, 1, 1.618034).normalize().clone(), new T.Vector3(0, 1, 0))); rock.computeBoundingBox();
  const flat = rock.boundingBox.max.y; plant([[rock, '#48586c', { rough: .95, rim: .3 }]], solids.filter(s => s.kind === 'rock').map(s => [s.x, s.y1 - flat * s.size, s.z, s.size, s.turn])); plant([[new T.DodecahedronGeometry(.16, 0), '#56667a', { rough: .95 }]], spots(70, 42, .4, 1.3, 2));
  const some = (id, list, y, o, gone) => { const { made, ms } = plant(PLANTS[id], list, o); list.forEach((q, i) => found.push({ id, x: q[0], y: q[1] + y, z: q[2], size: q[3], ...(gone && { pick: full => { for (const m of made.slice(gone.from)) { m.setMatrixAt(i, full ? ms[i] : ms[i].clone().scale(S.set(...gone.scale))); } } }) })); };
  some('hushcap', spots(96, 45, .8, 1.7, .15), .3, { dark: { shrink: .25 } }, { from: SHEDS.hushcap, scale: [.01, .01, .01] });       // only the white spots come off
  some('nightbell', [...spots(70, 11, .8, 1.35, .15, { near: GROVES }), ...spots(50, 44, .8, 1.3, .15)], .75, { dark: { shrink: .45, bend: true } }, { from: 2, scale: [.01, .01, .01] });
  some('starmoss', spots(130, 44, .7, 1.5, .1), .1, { shadow: false });
  some('glarevine', [...LAMPS.flatMap(l => spots(l.r > .4 ? 6 : 2, l.r > .4 ? 2.4 : 1.2, .8, 1.5, .3, { from: l.r + .25, path: .8, near: [l] })), ...[0, 1, 2, 3, 4].map(i => { const m = MIRRORS.m2, a = i * 1.256, x = m.x + Math.cos(a) * .62, z = m.z + Math.sin(a) * .62; return [x, heightAt(x, z), z, 1.35, a, .3]; })], .35, { shadow: false, dark: { weed: true, shrink: .55 } });
  plant(PLANTS.fern, spots(210, 45, .6, 1.5, .2), { shadow: false, dark: { bend: true } });
  const tuft = new T.BufferGeometry(); tuft.setAttribute('position', new T.Float32BufferAttribute([0, 1, 2, 3].flatMap(i => { const a = i * 1.7, c = Math.cos(a), s = Math.sin(a), w = .022, h = .2 + (i % 3) * .08, o = i ? .05 : 0, x = c * o, z = s * o; return [x - s * w, 0, z + c * w, x + s * w, 0, z - c * w, x + c * h * .4, h, z + s * h * .4]; }), 3)); tuft.computeVertexNormals();
  plant([[tuft, '#39707a', { lit: true, sway: .5, double: true, rim: 0, rough: .9 }, { glow: '#3fb8c8', power: .1, wake: .35 }]], spots(1500, 44, .7, 1.4, .2, { from: .3 }), { shadow: false, dark: { bend: true, shrink: .2 } });

  const free = (x, z) => open(x, z, .1, .9) && uncut('forest', x, z) && offDen(x, z) && offRoute(x, z), carpet = buildCarpet(scene, [
    { geo: five, step: .44, material: dusky('#ffffff', { sway: .5, double: true, rim: 0, rough: .9, carpet: true }, { bend: true, shrink: .3, glow: '#2f9fb0', power: .05, wake: .3 }), grow: meadowGrass({ heightAt, tint, ok: free, tip: '#4fb0b4', much: .3 }) },
    { geo: bloom, step: .9, material: dusky('#fffffe', { sway: .4, double: true, rim: .1, rough: .8, carpet: true }, { bend: true, shrink: .7, glow: '#6f8fe0', power: .7, wake: .5 }), grow: drifts({ heightAt, ok: free, colours: ['#8fd8ff', '#b8a0ff', '#8dffd0'], share: .5 }) },
  ]);

  // --- Sky: a moon that never moves, stars that come back as the lamps go out, and curtains of light once they are all dark
  const wildness = { value: 0 }, healed = { value: 0 };
  const sky = add(scene, new T.SphereGeometry(200, 32, 20), shader('varying vec3 d;void main(){d=normalize(position);gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}',
    `varying vec3 d;uniform vec3 m,f;uniform float uTime,wild,heal;
     float h(vec3 q){return fract(sin(dot(q,vec3(12.98,78.2,37.7)))*43758.5);}
     void main(){vec3 n=normalize(d);float y=n.y;
       vec3 c=mix(f,mix(vec3(.028,.05,.09),vec3(.008,.02,.05),wild),smoothstep(-.02,.5,y));
       c+=vec3(.16,.1,.03)*(1.-wild)*(1.-smoothstep(-.05,.42,y))*.55;
       vec3 g=n*95.,id=floor(g);float s=h(id),p=length(fract(g)-.5);c+=vec3(.75,.88,1.)*step(.985,s)*smoothstep(.42,.05,p)*(.55+.45*sin(uTime*(1.+s*3.)+s*90.))*mix(.18,1.,wild)*smoothstep(.02,.25,y);
       if(heal>.01){float a=atan(n.x,-n.z);for(int i=0;i<3;i++){float j=float(i),q=a+j*1.9,fold=sin(q*2.+uTime*.05+j)+.45*sin(q*5.-uTime*.08+j*2.),v=y-.17-j*.13-fold*.055;          // three curtains, bright along the hem
         float ray=.55+.3*sin(q*38.+fold*9.+uTime*.35)+.15*sin(q*97.-uTime*.6+fold*5.);
         c+=mix(vec3(.08,.85,.55),vec3(.42,.2,.85),smoothstep(.0,.26,v))*smoothstep(-.012,.02,v)*exp(-max(v,0.)*(7.-j))*ray*(.42-.09*j)*heal*(.35+.65*smoothstep(-.5,.7,sin(a*(1.+j)+j*2.4+uTime*.03)));}}
       float r=distance(n,m),disc=smoothstep(.135,.131,r),cr=0.;if(r<.14){vec3 s=n-m;for(int i=0;i<5;i++){float j=float(i);vec2 o=vec2(sin(j*2.4),cos(j*2.4))*(.03+.016*j);float e=length(vec2(s.x*1.12,s.y*1.15)-o),R=.012+.01*fract(j*.37+.2);cr=max(cr,smoothstep(R,R-.004,e)*.1);}}c+=vec3(.2,.32,.45)*exp(-r*5.)*.55;
       c=mix(c,vec3(.86,.92,.97)-cr-smoothstep(.02,.2,distance(n,m+vec3(.05,.06,0.)))*.24,disc);gl_FragColor=vec4(c,1.);
       #include <colorspace_fragment>
     }`, { m: { value: MOON }, f: { value: new T.Color() }, wild: wildness, heal: healed }, { side: T.BackSide, transparent: false })); sky.renderOrder = 9; sky.frustumCulled = false;
  // Spores that drift through the dark and vanish near a lamp
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute([...Array(130)].flatMap(() => [rnd() * 22, rnd() * 5, rnd() * 22]), 3)); const lampHere = { value: 0 };
  const motes = new T.Points(pg, shader(`uniform float uTime;uniform vec3 uFeet;varying float k;void main(){vec3 p=position;p.y=mod(p.y+uTime*.12,5.);p.x+=sin(uTime*.3+p.z)*.5;p.xz=mod(p.xz-uFeet.xz,22.)-11.+uFeet.xz;p.y+=uFeet.y-.3;k=.5+.5*sin(uTime*1.1+position.z*9.);vec4 m=viewMatrix*vec4(p,1.);gl_PointSize=min(13.,52./-m.z);gl_Position=projectionMatrix*m;}`,
    'varying float k;uniform float lamp;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;gl_FragColor=vec4(.45,.98,.92,(.15+k*.6)*smoothstep(.5,.1,r)*(1.-lamp));}', { uFeet: feet, lamp: lampHere }, { blending: T.AdditiveBlending })); motes.frustumCulled = false; scene.add(motes);

  // --- Light: the moon, a little from the sky, and the glare of each grove's lamps
  const HALF = 13, sun = new T.DirectionalLight('#a9cdff', 1.5); sun.castShadow = true; sun.shadow.normalBias = .03; sun.shadow.bias = -.0006; Object.assign(sun.shadow.camera, { left: -HALF, right: HALF, top: HALF, bottom: -HALF, near: 1, far: 60 });
  const fill = new T.HemisphereLight('#7fa4dc', '#2f5566', 1.35), glare = GROVES.map(g => { const l = new T.PointLight('#ffcf7a', 0, g.r * 1.8, .85); l.position.set(g.x, g.y + 6.5, g.z); scene.add(l); return l; });
  const lantern = new T.PointLight('#fff6e4', 4, 7, 1.6); scene.add(sun, sun.target, fill, lantern);       // ERIS's own light
  { const U = ERIS.uniforms; U.uSunAt.value.copy(MOON); U.uHaze.value.set('#0c1a2a'); U.uBlow.value.set(0, 0, .45); }       // moonlight in the haze, and a little wind
  const pale = new T.Color(FOG[0]), deep = new T.Color(FOG[1]);
  return {
    sun, found, lantern,
    // wild: how much of the forest is dark again. done: 1 once every lamp is out
    update(dt, { body, camera, yaw, lit, wild, done }) {
      feet.value.set(body.x, body.y, body.z); carpet.update(body, camera); sky.position.copy(camera.position); wildness.value = wild; healed.value += (done - healed.value) * Math.min(1, dt * .5);
      scene.fog.color.lerpColors(pale, deep, wild).lerp(air.tone, air.fog * .45); thicken(scene.fog, 16, 78); sky.material.uniforms.f.value.copy(scene.fog.color); GROVES.forEach((g, i) => { glare[i].intensity = lit[g.id] * 88; });
      const here = lampAt(body.x, body.z); lampHere.value += (here - lampHere.value) * Math.min(1, dt * 3); lantern.intensity = 4 * (1 - here * .8); lantern.position.set(body.x + Math.sin(yaw) * .9, body.y + 1.7, body.z + Math.cos(yaw) * .9);
      const s = HALF * 2 / sun.shadow.mapSize.x * 4, x = Math.round(body.x / s) * s, y = Math.round(body.y / s) * s, z = Math.round(body.z / s) * s; sun.target.position.set(x, y, z); sun.position.set(x, y, z).addScaledVector(MOON, 24);
    },
  };
}

