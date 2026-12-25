// The sky and the light on a planet: sun, ringed moon, stars, fog, and the lamp ERIS carries after dark.
// A planet keeps its own clock (clock.js) and passes the time in every frame.
import * as T from 'three';
import ERIS from './eris.js';
import { random, smooth } from './level.js';
import { skyAt } from './clock.js';
import { air } from './nature/air.js';

const { shader, add } = ERIS, HALF = 13;                          // half the width of the area with shadows, in metres
export const tint = { value: new T.Color('#ffffff') };            // how bright it is, for shaders that ignore the lights, such as water
const cover = { value: 0 }, grey = new T.Color();                 // how much of the sky is behind clouds
export const dark = { value: 0 };                                 // 0 by day, 1 at night

// Colours for each part of the day. top, haze and fog can be a pair, [dry, lush], mixed by how healthy the planet is.
export const MEADOW_SKY = {
  day: { top: ['#a9bfae', '#7fb4bb'], haze: '#eef2cf', fog: ['#e6dcb4', '#d3e3c2'], sky: '#eef3ff', ground: '#7b8580', fill: 1.6, rim: '#e4ecff', tint: '#ffffff' },
  gold: { top: ['#94a3a8', '#74a0b0'], haze: '#ffd79a', fog: ['#eec08c', '#e6c7a0'], sky: '#f2dcd6', ground: '#94786a', fill: 1.4, rim: '#ffd9ac', tint: '#f0cfae' },
  dusk: { top: ['#444a7c', '#3b5288'], haze: '#f0977f', fog: ['#a5788c', '#947e98'], sky: '#b9a5e0', ground: '#5c4d66', fill: 1.2, rim: '#e8a0b4', tint: '#94799c' },
  night: { top: '#0b1d38', haze: '#2f5f74', fog: '#24495c', sky: '#7fa9dc', ground: '#2a4650', fill: .95, rim: '#5f8fc4', tint: '#3b6684' },
  sun: '#fff8ea', low: '#ff9a5c', moon: '#a9cdff', sunPower: 2.4, moonPower: 1.25,
};
const PARTS = ['day', 'gold', 'dusk', 'night'], KEYS = ['top', 'haze', 'fog', 'sky', 'ground', 'rim', 'tint'], MOON = new T.Vector3(.5, .34, -.8).normalize();

export function buildDaylight(scene, colours = MEADOW_SKY) {
  const pair = c => (Array.isArray(c) ? c : [c, c]).map(x => new T.Color(x)), table = PARTS.map(p => Object.fromEntries(KEYS.map(k => [k, pair(colours[p][k])])));
  const now = Object.fromEntries(KEYS.map(k => [k, new T.Color()])), mixed = new T.Color(), sunCol = new T.Color(colours.sun), lowCol = new T.Color(colours.low), moonCol = new T.Color(colours.moon), sunAt = { value: new T.Vector3() }, part = { value: new T.Vector3() };
  scene.fog = new T.Fog('#ffffff', 24, 92);

  const sky = add(scene, new T.SphereGeometry(200, 24, 16), shader('varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    `varying vec3 d;uniform vec3 a,b,sunAt,part,low,moonAt;uniform float uTime,cover;
     float h(vec3 q){return fract(sin(dot(q,vec3(12.98,78.2,37.7)))*43758.5);}
     void main(){vec3 n=normalize(d),m=moonAt;vec3 c=mix(b,a,smoothstep(-.02,.62,n.y)),clear=c;
       float near=max(dot(n,sunAt),0.),flat_=1.-smoothstep(0.,.5,n.y);
       c=mix(c,low,(part.x+part.y)*(pow(near,5.)*.75*flat_+pow(near,40.)*.25));
       c+=vec3(1.,.9,.7)*pow(near,90.)*.25*(1.-part.z);
       c=mix(c,mix(vec3(1.,.98,.9),vec3(1.,.82,.5),part.x+part.y),smoothstep(.056,.051,distance(n,sunAt)));
       vec3 p=mix(vec3(1.),vec3(.93,.95,.86),part.z);float r=distance(n,m);
       c+=vec3(.16,.27,.36)*part.z*exp(-r*3.6)*.5;
       float disc=smoothstep(.205,.2,r),lit=smoothstep(.02,.24,distance(n,m+vec3(-.09,-.06,.12))),cr=step(.62,h(floor(n*22.)))*.12;
       c=mix(c,mix(mix(b,a,.45),p,lit*.85-cr*lit),disc*mix(.8,.97,part.z));
       vec3 u=normalize(vec3(.85,.3,.42)-m*dot(vec3(.85,.3,.42),m));vec2 q=vec2(dot(n-m,u),dot(n-m,cross(m,u)));float e=length(q/vec2(1.,.24));      // the ring passes in front of the moon below and behind it above
       float ring=smoothstep(.27,.274,e)*smoothstep(.4,.396,e)*(1.-.75*smoothstep(.006,.003,abs(e-.345)))*step(0.,dot(n,m));if(q.y<0.)ring*=1.-disc;
       c=mix(c,p*mix(1.,.86,step(.345,e)),ring*mix(.5,.7,part.z));
       gl_FragColor=vec4(mix(c,clear,cover),1.);
       #include <colorspace_fragment>
     }`, { cover, a: { value: now.top }, b: { value: now.haze }, sunAt, part, low: { value: lowCol }, moonAt: { value: MOON } }, { side: T.BackSide, transparent: false }));
  sky.renderOrder = -1; sky.frustumCulled = false;

  // Stars, thicker along one band. They turn slowly and stay out of the way of the moon.
  const rnd = random(41), at = [], size = [], v = new T.Vector3(), band = new T.Vector3(.35, .55, .76).normalize();
  while (size.length < 900) { const y = rnd(), a = rnd() * 6.283, r = Math.sqrt(1 - y * y); v.set(Math.cos(a) * r, y, Math.sin(a) * r); if (v.distanceTo(MOON) < .22 || rnd() > .35 + .65 * Math.exp(-(v.dot(band) ** 2) * 14)) continue; at.push(v.x * 190, v.y * 190, v.z * 190); size.push(1.7 + rnd() ** 5 * 3.4); }
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(at, 3)); sg.setAttribute('size', new T.Float32BufferAttribute(size, 1));
  const px = { value: 1 }, stars = new T.Points(sg, shader('attribute float size;uniform float uTime,px,uDark,cover;varying float k;void main(){k=(.6+.4*sin(uTime*(.5+size*.4)+position.x))*uDark*(1.-cover)*smoothstep(8.,60.,position.y);vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=size*px*1.35;gl_Position=projectionMatrix*m;}',
    'varying float k;void main(){vec2 p=abs(gl_PointCoord-.5);if(p.x+p.y>.5)discard;gl_FragColor=vec4(.88,.96,1.,k);}', { px, cover, uDark: dark })); stars.frustumCulled = false; stars.renderOrder = -1; scene.add(stars);

  // One light plays the sun and the moon. It changes over at dusk, when neither shines.
  const sun = new T.DirectionalLight('#ffffff', 1); sun.castShadow = true; sun.shadow.normalBias = .03; sun.shadow.bias = -.0006;
  Object.assign(sun.shadow.camera, { left: -HALF, right: HALF, top: HALF, bottom: -HALF, near: 1, far: 60 });
  const fill = new T.HemisphereLight('#ffffff', '#ffffff', 1), lamp = new T.PointLight('#ffffff', 0, 11, 1.5); scene.add(sun, sun.target, fill, lamp);

  return {
    sun, lamp, state: null,
    // body: what the shadows follow. health: 0 dry to 1 lush. yaw: which way ERIS faces.
    update({ time, body, camera, health = 1, yaw = 0, pixels = 1 }) {
      const s = this.state = skyAt(time), share = PARTS.map(p => s[p]);
      for (const k of KEYS) { now[k].setRGB(0, 0, 0); table.forEach((p, i) => { if (share[i]) now[k].add(mixed.lerpColors(p[k][0], p[k][1], health).multiplyScalar(share[i])); }); }
      // Weather: the sky greys over, the air thickens, and lightning lights up all of it
      cover.value = Math.min(1, air.cloud * 1.15); if (air.cloud || air.fog) { grey.copy(air.tone).multiply(now.tint); now.haze.lerp(grey, air.cloud * .85); now.fog.lerp(grey, Math.max(air.cloud, air.fog) * .8); now.top.lerp(grey.multiplyScalar(.82), air.cloud * .85); } if (air.flash) for (const k of ['top', 'haze', 'fog']) now[k].lerp(grey.set('#dfe9ff'), air.flash * .4);
      scene.fog.color.copy(now.fog); fill.color.copy(now.sky); fill.groundColor.copy(now.ground); fill.intensity = PARTS.reduce((n, p, i) => n + colours[p].fill * share[i], 0) * (1 - air.cloud * .1) + air.flash * 1.4;
      tint.value.copy(now.tint); dark.value = s.night; ERIS.uniforms.uRim.value.copy(now.rim); part.value.set(s.gold, s.dusk, s.night); px.value = pixels;
      sky.position.copy(camera.position); stars.position.copy(camera.position); stars.rotation.y = time * .7; stars.visible = s.night > 0;
      sunAt.value.set(...s.dir).normalize();
      // The light never drops all the way to the horizon, so shadows stay a sensible length
      if (s.up > -.07) { v.copy(sunAt.value); v.y = Math.max(v.y, .24); sun.color.lerpColors(lowCol, sunCol, smooth(.05, .6, s.up)); sun.intensity = colours.sunPower * s.sun; } else { v.copy(MOON); v.y = .5; sun.color.copy(moonCol); sun.intensity = colours.moonPower * s.moon; }
      sun.intensity *= 1 - air.cloud * .68; v.normalize().multiplyScalar(26);
      // Move the shadow area in whole texels so shadow edges stay still
      const q = HALF * 2 / sun.shadow.mapSize.x * 4, x = Math.round(body.x / q) * q, y = Math.round(body.y / q) * q, z = Math.round(body.z / q) * q;
      sun.target.position.set(x, y, z); sun.position.set(x, y, z).add(v);
      lamp.position.set(body.x + Math.sin(yaw) * .9, body.y + 1.7, body.z + Math.cos(yaw) * .9); lamp.intensity = 5 * smooth(.25, 1, s.night);
    },
  };
}
