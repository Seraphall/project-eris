// What drifts across a planet's sky: low-poly clouds, and flocks of birds once a world has recovered. Both are one draw call each, and move in their shaders.
import * as T from 'three';
import ERIS from './eris.js';
import { random } from './level.js';

const { shader } = ERIS;

// shared: uniforms of the sky: top, haze, low, sunAt, part (gold, dusk, night), cover. health is how far the world has recovered.
export function buildClouds(scene, shared, seed = 9) {
  const rnd = random(seed), list = [], M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(), E = new T.Euler();
  for (let n = 0; n < 15; n++) {       // every cloud is a heap of a few lumps on a flat base, larger in the middle
    const a = n * 2.399 + rnd() * .7, low = n % 3, up = [.14, .24, .42][low] + rnd() * .07, big = (low ? 15 : 11) + rnd() * 9, lumps = 5 + Math.floor(rnd() * 3), show = (n * 7 % 15) / 15;
    for (let i = 0; i < lumps; i++) { const u = lumps === 1 ? 0 : i / (lumps - 1) - .5, r = big * (.62 - Math.abs(u) * .75 + rnd() * .16); list.push({ a: a + u * big * .017, up: up + r * .0016, r, wide: 1.35 + rnd() * .5, turn: rnd() * 6, show }); }
  }
  const g = new T.IcosahedronGeometry(1, 1), show = new Float32Array(list.length), m = new T.InstancedMesh(g, shader(
    `attribute float show;uniform float uTime,health,cover;uniform vec3 eye;varying vec3 p,l;varying float y,k;
     void main(){float t=uTime*.0016,c=cos(t),s=sin(t);vec3 q=position;q.y=max(q.y,-.28+.06*sin(q.x*3.));
       float there=smoothstep(show-.12,show+.12,mix(.42,1.1,health)+cover);vec4 w=instanceMatrix*vec4(q*there,1.);y=q.y;k=normalize(instanceMatrix[3].xyz).y;
       w.xz=mat2(c,-s,s,c)*w.xz;p=w.xyz+eye;l=normalize(w.xyz);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    `varying vec3 p,l;varying float y,k;uniform vec3 top,haze,low,sunAt,part,uTint;uniform float cover;
     void main(){vec3 n=normalize(cross(dFdx(p),dFdy(p)));float sun=max(dot(n,sunAt),0.),near=max(dot(normalize(l),sunAt),0.),warm=part.x+part.y;
       vec3 lit=mix(mix(vec3(1.),low*1.15+.12,warm*.75),haze*2.1+.02,part.z),dim=mix(mix(haze,top,.55),haze*.9,part.z);
       vec3 c=mix(dim,lit,(.42+.58*smoothstep(-.35,.75,y))*(.55+.45*sun))+low*pow(near,6.)*.35*(1.-part.z);
       c=mix(c,haze,smoothstep(.3,.06,normalize(l).y)*.62);c=mix(c,mix(haze,top,.5),cover*.75);gl_FragColor=vec4(c,1.);
       #include <colorspace_fragment>
     }`, shared, { transparent: false, depthWrite: true }), list.length);
  list.forEach((q, i) => { const r = 172, h = Math.sqrt(1 - q.up * q.up); P.set(Math.cos(q.a) * h * r, q.up * r, Math.sin(q.a) * h * r); M.compose(P, Q.setFromEuler(E.set(0, -q.a + Math.PI / 2 + Math.sin(q.turn) * .3, 0)), S.set(q.r * q.wide, q.r * .74, q.r * .8)); m.setMatrixAt(i, M); show[i] = q.show; });
  g.setAttribute('show', new T.InstancedBufferAttribute(show, 1)); m.frustumCulled = false; m.renderOrder = 8; scene.add(m); return m;       // after everything solid, just before the sky
}

// Birds that circle high above, far enough away to be only wings
export function buildFlock(scene, fog, { colour = '#3b4650', seed = 3, count = 11 } = {}) {
  const rnd = random(seed), at = [], which = [], g = new T.BufferGeometry(), tone = new T.Color(colour), seen = { value: 0 };
  for (let n = 0; n < count; n++) { const q = [n < count * .6 ? 0 : 1, rnd(), rnd()]; for (const v of [[0, 0, .34], [0, 0, -.2], [1, 1, -.06], [0, 0, .34], [-1, 1, -.06], [0, 0, -.2]]) { at.push(...v); which.push(...q); } }
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3)); g.setAttribute('which', new T.Float32BufferAttribute(which, 3));
  const m = new T.Mesh(g, shader(
    `attribute vec3 which;uniform float uTime,seen;varying float fd;void main(){float f=which.x,t=uTime*(.085+.02*f)+f*2.4-which.y*.42,r=30.+14.*f+which.z*7.,b=uTime*(6.+which.y*2.)+which.z*20.,rest=smoothstep(-.2,.5,sin(uTime*.37+f*3.+which.y*1.5));
       vec3 c=vec3(cos(t)*r,17.+f*7.+which.z*4.+sin(uTime*.4+which.y*9.)*1.2,sin(t)*r*.8),fwd=normalize(vec3(-sin(t),0.,cos(t)*.8)),side=vec3(fwd.z,0.,-fwd.x);
       float flap=sin(b)*.75*rest+.18;vec3 p=c+(fwd*position.z*1.5+side*position.x*(1.-abs(flap)*.25)+vec3(0.,position.y*flap,0.))*1.05*seen;vec4 v=viewMatrix*vec4(p,1.);fd=-v.z;gl_Position=projectionMatrix*v;}`,
    `varying float fd;uniform vec3 tone,f,uTint;void main(){gl_FragColor=vec4(mix(tone*uTint,f,smoothstep(20.,120.,fd)*.75),1.);
       #include <colorspace_fragment>
     }`, { tone: { value: tone }, f: fog, seen, uTint: { value: new T.Color('#fff') } }, { side: T.DoubleSide, transparent: false, depthWrite: true })); m.frustumCulled = false; scene.add(m);
  return { set(k) { seen.value = k; m.visible = k > .01; } };
}
