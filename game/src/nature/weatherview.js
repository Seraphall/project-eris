// What the weather looks like: rain, dust, snow and everything else that falls or drifts around ERIS, mist, rings where drops land, rainbows and falling stars.
import * as T from 'three';
import ERIS from '../eris.js';
import { clamp, random, smooth } from '../level.js';
import { tint } from '../daylight.js';

const { shader } = ERIS, VOID = -40, WHITE = new T.Color('#ffffff');
// n: how many. box: the space around ERIS they fill, in metres. go: metres a second. long: length of a streak. size: width. stir: how far they wander from their path.
// form: 0 a streak, lying along its path from every side, 1 a soft dot, 2 a petal that turns over, 3 a glint. lit: shines by itself, so night doesn't darken it.
const LOOKS = {
  rain: { n: 1500, box: [15, 9, 15], go: [.7, -11, 1.3], long: 0.6, size: 0.012, colour: '#d6ebf4', alpha: 0.62 },
  slant: { n: 1500, box: [15, 9, 15], go: [3.2, -10.5, 5.2], long: 0.65, size: 0.012, colour: '#d3e3ea', alpha: 0.6 },
  lifted: { n: 700, box: [15, 9, 15], go: [.3, 2.4, .2], long: .1, size: .034, colour: '#d9dcff', alpha: 0.85 },       // rain without weight falls up, in no hurry
  dust: { n: 420, box: [20, 5, 20], go: [8.5, .12, 3], long: 1.2, size: 0.022, colour: '#f1dcaa', alpha: 0.42, stir: .4 },
  leaves: { n: 110, box: [20, 5, 20], go: [5.4, -.1, 2], size: .075, colour: '#c08a4c', alpha: .95, form: 2, stir: .7 },
  snow: { n: 1700, box: [17, 9, 17], go: [.35, -1.25, .2], size: 0.034, colour: '#ffffff', alpha: .9, form: 1, stir: .35 },
  glitter: { n: 1100, box: [14, 6, 14], go: [.05, -.14, .05], size: .045, colour: '#ffffff', alpha: 1, form: 3, stir: .3, lit: true },
  spores: { n: 520, box: [17, 7, 17], go: [.12, -.4, .08], size: .05, colour: '#8ff7e6', alpha: .8, form: 1, stir: .5, lit: true },
  glimmer: { n: 300, box: [18, 7, 18], go: [.1, .42, .06], size: .042, colour: '#ffdf9a', alpha: .85, form: 1, stir: .5, lit: true },       // lights that rise out of the water
  petals: { n: 360, box: [18, 6, 18], go: [1.3, -.35, 3], size: .07, colour: '#ffb9cb', alpha: .95, form: 2, stir: .6 },
  fluff: { n: 330, box: [18, 7, 18], go: [2.6, .12, 1], size: .06, colour: '#fff8e2', alpha: .8, form: 1, stir: .6 },
};
const SHEETS = 26, SPLASHES = 34, METEORS = 3;

function layer(look, few) {
  const n = Math.round(look.n * (few ? .65 : 1)), g = new T.InstancedBufferGeometry(), rnd = random(look.n + 7), [lx, ly, lz] = look.box; g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('seed', new T.InstancedBufferAttribute(Float32Array.from({ length: n * 3 }, rnd), 3)); g.instanceCount = 0;
  const u = { at: { value: new T.Vector3() }, flow: { value: new T.Vector3() }, k: { value: 0 }, uTint: tint, colour: { value: new T.Color(look.colour) } }, dir = new T.Vector3(...look.go).normalize(), f = v => v.toFixed(3), form = look.form || 0;
  const m = new T.Mesh(g, shader(`attribute vec3 seed;uniform float uTime;uniform vec3 at,flow;varying vec2 q;varying float a,s;
    void main(){vec3 box=vec3(${f(lx)},${f(ly)},${f(lz)}),p=seed*box+flow*(.8+.4*seed.y);s=fract(seed.x*7.3+seed.z*3.1);q=position.xy;
      p+=vec3(sin(uTime*(.6+s)+s*40.),sin(uTime*.8+s*70.)*.4,cos(uTime*(.5+s*.7)+s*90.))*${f(look.stir || 0)};
      vec3 o=vec3(at.x,at.y+${f(ly * .36)},at.z);p=mod(p-o+box*.5,box)-box*.5;a=smoothstep(${f(lx * .5)},${f(lx * .36)},length(p.xz))*smoothstep(${f(ly * .5)},${f(ly * .4)},abs(p.y));p+=o;
      vec4 c=viewMatrix*vec4(p,1.);a*=smoothstep(.5,1.6,-c.z);
      ${form === 0 ? `vec3 v=(viewMatrix*vec4(${dir.toArray().map(f).join(',')},0.)).xyz;vec2 d=normalize(c.xy*v.z-v.xy*c.z+1e-4);c.xyz+=v*position.y*${f(look.long / 2)};c.xy+=vec2(-d.y,d.x)*position.x*max(${f(look.size)},-c.z*.0011);`
      : form === 2 ? `float w=uTime*(2.+s*3.)+s*60.,e=s*30.+uTime*(s-.5)*2.;vec2 r=position.xy*vec2(1.,.55*(.25+.75*abs(sin(w))));c.xy+=mat2(cos(e),sin(e),-sin(e),cos(e))*r*${f(look.size)}*(.7+.6*s);` : `c.xy+=position.xy*${f(look.size)}*(.6+.8*s);`}
      gl_Position=projectionMatrix*c;}`,
  `varying vec2 q;varying float a,s;uniform float k,uTime;uniform vec3 colour,uTint;void main(){float r=length(q),e=1.;
      ${form === 0 ? 'e=(1.-abs(q.x))*smoothstep(-1.,.6,q.y);' : form === 1 ? 'e=smoothstep(1.,.25,r);' : form === 2 ? 'if(r>1.)discard;' : 'vec2 b=abs(q);e=smoothstep(1.,0.,(b.x+b.y)+4.*b.x*b.y)*pow(.5+.5*sin(uTime*(2.+s*5.)+s*80.),9.)*1.6;'}
      gl_FragColor=vec4(colour${look.lit ? '' : '*(.12+.88*uTint)'}${form === 2 ? '*(.8+.35*s)' : ''},min(1.,e)*a*k*${f(look.alpha)});\n#include <colorspace_fragment>\n}`, u, { side: T.DoubleSide, ...(look.lit && { blending: T.AdditiveBlending }) }));
  m.frustumCulled = false; m.visible = false; m.renderOrder = 4; m.castShadow = m.receiveShadow = false;
  return { m, now: 0, update(dt, want, x, y, z) {
    this.now += clamp(want - this.now, -dt / 2, dt / 2); m.visible = this.now > .01; if (!m.visible) return; g.instanceCount = Math.ceil(n * Math.min(1, this.now * 1.2)); u.k.value = Math.min(1, this.now * 2); u.at.value.set(x, y, z);
    const v = u.flow.value; for (const [i, c] of ['x', 'y', 'z'].entries()) v[c] = v[c] + look.go[i] * dt;
  } };
}

// kinds: this planet's weather. few: draw less, for phones
export function buildWeather(scene, kinds, few) {
  const uses = new Set(Object.values(kinds).flatMap(k => k.layers)), layers = Object.fromEntries([...uses].map(id => [id, layer(LOOKS[id], few)])), has = key => Object.values(kinds).some(k => k[key]); for (const l of Object.values(layers)) scene.add(l.m);
  const M = new T.Matrix4(), P = new T.Vector3(), S = new T.Vector3(), Q = new T.Quaternion(), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(); let mist = 0, wet = 0, bow = 0;

  // --- Mist: soft sheets that lie over the ground and drift past
  let sheets = null; if (has('mist')) {
    const g = new T.InstancedBufferGeometry(), at = new T.InstancedBufferAttribute(new Float32Array(SHEETS * 4), 4); at.setUsage(T.DynamicDrawUsage); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('at', at); g.instanceCount = SHEETS;
    const u = { k: { value: 0 }, colour: { value: new T.Color() } }, m = new T.Mesh(g, shader('attribute vec4 at;varying vec2 q;varying float a,s;void main(){q=position.xy;s=at.w;vec4 c=viewMatrix*vec4(at.xyz,1.);a=smoothstep(4.,9.,-c.z)*smoothstep(19.,13.,length(c.xyz));c.x+=position.x*(5.5+3.*s);c.xyz+=(viewMatrix*vec4(0.,position.y*(1.5+s*.9)-.3,0.,0.)).xyz;gl_Position=projectionMatrix*c;}',
      'varying vec2 q;varying float a,s;uniform float uTime,k;uniform vec3 colour;void main(){float x=1.-q.x*q.x,y=smoothstep(0.,.3,q.y)*smoothstep(1.,.7,q.y)*smoothstep(1.,.35,q.y+.16*sin(q.x*4.+s*30.+uTime*.25)+.1*sin(q.x*9.-uTime*.3+s*9.));gl_FragColor=vec4(colour,x*x*y*a*k*.8);\n#include <colorspace_fragment>\n}', u)); m.frustumCulled = false; m.visible = false; m.renderOrder = 3; scene.add(m);
    const list = [...Array(SHEETS)].map((_, i) => ({ x: (i * 7.7) % 34, z: (i * 12.3) % 34, s: (i * .37) % 1, y: 0, px: 1e9 })); sheets = { m, u, list, at };
  }
  // --- Rings where drops land
  let splashes = null; if (has('splash')) { const m = new T.InstancedMesh(new T.RingGeometry(.72, 1, 9).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#e8f4fa', transparent: true, opacity: .42, depthWrite: false }), SPLASHES); m.frustumCulled = false; m.visible = false; scene.add(m); splashes = { m, list: [...Array(SPLASHES)].map((_, i) => ({ t: i / SPLASHES })) }; }
  // --- A rainbow, opposite the sun
  let arch = null; if (has('bow')) { arch = new T.Mesh(new T.RingGeometry(112, 134, 72, 1, 0, Math.PI), shader('varying float r;void main(){r=(length(position.xy)-112.)/22.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', 'varying float r;uniform float k;uniform vec3 uTint;void main(){vec3 c=clamp(abs(mod((1.-r)*4.6+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);c=mix(vec3(1.),c,.72);gl_FragColor=vec4(c*uTint,smoothstep(0.,.22,r)*smoothstep(1.,.78,r)*k*.34);\n#include <colorspace_fragment>\n}', { k: { value: 0 }, uTint: tint }, { side: T.DoubleSide })); arch.frustumCulled = false; arch.renderOrder = -1; arch.visible = false; scene.add(arch); }
  // --- Falling stars
  let stars = null; if (has('meteors')) { const g = new T.PlaneGeometry(1, 1), m = new T.InstancedMesh(g, shader('varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}', 'varying vec2 q;void main(){float y=1.-abs(q.y-.5)*2.;gl_FragColor=vec4(mix(vec3(.55,.85,1.),vec3(1.),q.x),pow(q.x,2.2)*y);}', {}, { side: T.DoubleSide, blending: T.AdditiveBlending }), METEORS); m.frustumCulled = false; m.renderOrder = -1; m.visible = false; scene.add(m); stars = { m, list: [...Array(METEORS)].map((_, i) => ({ t: -i * 1.3 })) }; }

  return {
    // kind and k: the weather and its strength. share(id): how much of a layer is seen where ERIS stands. sun: which way the sun is. colour: of the mist
    update(dt, { kind, k, body, camera, height, surface, share = () => 1, sun, bow: arc, tone, brightness }) {
      const eye = camera.position; if (eye.y < surface(eye.x, eye.z)) k = 0;       // none of it reaches under the sea
      const now = kinds[kind]; for (const id in layers) layers[id].update(dt, now?.layers.includes(id) ? k * share(id) : 0, body.x, body.y, body.z);
      if (sheets) {
        mist += ((now?.mist || 0) * k - mist) * Math.min(1, dt * 2); sheets.m.visible = mist > .01;
        if (sheets.m.visible) { sheets.u.k.value = mist; sheets.u.colour.value.copy(tone).lerp(WHITE, .4).multiplyScalar(brightness); sheets.list.forEach((q, i) => { q.x += dt * (.35 + q.s * .4); q.z += dt * .16; const x = body.x + ((q.x - body.x) % 34 + 51) % 34 - 17, z = body.z + ((q.z - body.z) % 34 + 51) % 34 - 17; if (Math.hypot(x - q.px, z - q.pz) > .6 || q.px === 1e9) { q.px = x; q.pz = z; const y = Math.max(height(x, z), surface(x, z)); q.fit = y; } if (Math.abs(q.fit - q.y) > 4) q.y = q.fit; q.y += (q.fit - q.y) * Math.min(1, dt * 2); sheets.at.setXYZW(i, x, q.y, z, q.s); }); sheets.at.needsUpdate = true; }
      }
      if (splashes) {
        wet += ((now?.splash ? k * share('rain') : 0) - wet) * Math.min(1, dt * 2); splashes.m.visible = wet > .05;
        if (splashes.m.visible) { splashes.list.forEach((q, i) => { q.t += dt * 2.6; if (q.t >= 1 || q.y === undefined) { q.t %= 1; const a = Math.random() * 6.283, r = 1 + 8 * Math.sqrt(Math.random()); q.x = body.x + Math.cos(a) * r; q.z = body.z + Math.sin(a) * r; q.y = Math.random() < wet ? Math.max(height(q.x, q.z), surface(q.x, q.z)) : VOID; } const s = q.y > VOID ? .02 + q.t * .13 * (1 - q.t * .3) : 0; splashes.m.setMatrixAt(i, M.compose(P.set(q.x, q.y + .035, q.z), Q.identity(), S.setScalar(s * (q.t > .8 ? (1 - q.t) * 5 : 1)))); }); splashes.m.instanceMatrix.needsUpdate = true; }
      }
      if (arch) { bow += ((arc || 0) - bow) * Math.min(1, dt * .5); arch.visible = bow > .02; if (arch.visible) { const l = Math.hypot(sun[0], sun[2]) || 1; arch.position.set(camera.position.x - sun[0] / l * 150, -46, camera.position.z - sun[2] / l * 150); arch.rotation.y = Math.atan2(sun[0], sun[2]); arch.material.uniforms.k.value = bow; } }
      if (stars) {
        const on = now?.meteors ? k : 0; stars.m.visible = on > .05 || stars.list.some(q => q.t > 0 && q.t < 1);
        if (stars.m.visible) { stars.list.forEach((q, i) => {
          q.t += dt * (q.t < 0 ? 1 : 1.15); if (q.t > 1) { q.t = -.4 - Math.random() * 3.2; q.a = undefined; } if (q.t > 0 && q.a === undefined) { if (on < .3) { q.t = -1; } else { const f = camera.getWorldDirection(Z); q.a = Math.atan2(f.x, f.z) + (Math.random() - .5) * 1.7; q.up = .35 + Math.random() * .45; q.turn = Math.random() < .5 ? -1 : 1; } }
          if (q.t <= 0 || q.a === undefined) { stars.m.setMatrixAt(i, M.makeScale(0, 0, 0)); return; }
          const at = s => { const a = q.a + q.turn * s * .34, e = q.up - s * .26; return new T.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(180); }, head = at(q.t), tail = at(Math.max(0, q.t - .3)); X.subVectors(head, tail); const long = Math.max(.1, X.length()); X.normalize(); Z.copy(head).normalize(); Y.crossVectors(Z, X).normalize(); const w = 1.1 * smooth(0, .15, q.t) * smooth(1, .6, q.t);
          M.makeBasis(X.clone().multiplyScalar(long), Y.clone().multiplyScalar(w), Z).setPosition(head.add(tail).multiplyScalar(.5).add(camera.position)); stars.m.setMatrixAt(i, M);
        }); stars.m.instanceMatrix.needsUpdate = true; }
      }
    },
  };
}
