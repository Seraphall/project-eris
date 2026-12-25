// Being under water, on any planet with a sea: thick blue fog, light from above, bubbles, and a softer sound. Diving itself is in physics.js.
import * as T from 'three';
import ERIS from './eris.js';
import { random, smooth } from './level.js';
import { tint } from './daylight.js';
import { sound } from './sound.js';

const { shader, add } = ERIS;
// The moving web of light that a wavy surface throws on whatever is below it. GLSL: web(position, time), 0 to 1.
export const WEB = 'float web(vec2 p,float t){float c=0.;mat2 m=mat2(.8,.6,-.6,.8);for(int i=0;i<3;i++){p=m*p*1.25+vec2(t*.23,-t*.17);c+=abs(sin(p.x+sin(p.y*1.3+t*.6))+sin(p.y+sin(p.x*1.1-t*.5)))*.5;}c=1.-c/3.;return smoothstep(.62,.95,c);}';

// colours: [just below the surface, deep down]. see: how far ERIS sees down there, in metres. surface(x, z): height of the water.
export function buildDeep(scene, { colours = ['#2f8f98', '#0b2f45'], see = 30, surface }) {
  const near = new T.Color(colours[0]), deep = new T.Color(colours[1]), now = new T.Color(), rnd = random(5), u = { c: { value: now }, up: { value: new T.Color() }, k: { value: 0 } };
  // All round the camera: the colour of the fog, brighter overhead
  const round = add(scene, new T.SphereGeometry(1, 20, 14), shader('varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', 'varying vec3 d;uniform vec3 c,up;void main(){gl_FragColor=vec4(mix(c,up,pow(max(normalize(d).y,0.),1.6)*.8),1.);\n#include <colorspace_fragment>\n}', u, { side: T.BackSide, transparent: false })); round.frustumCulled = false; round.castShadow = round.receiveShadow = false; round.visible = false; round.renderOrder = -1;
  // Specks and bubbles that drift past
  const N = 130, g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([...Array(N * 3)].map(() => rnd() * 16), 3)); const at = { value: new T.Vector3() }, top = { value: 0 };
  const specks = new T.Points(g, shader('uniform float uTime,top;uniform vec3 at;varying float k;void main(){vec3 p=position;float b=step(.72,fract(p.x*7.3));p.y+=uTime*mix(.05,.9,b);p.x+=sin(uTime*.5+p.z*3.)*.2;p=mod(p-at,16.)-8.+at;k=smoothstep(8.,4.,distance(p,at))*step(p.y,top-.05)*mix(.4,.85,b);vec4 m=viewMatrix*vec4(p,1.);gl_PointSize=min(10.,mix(22.,46.,b)/-m.z);gl_Position=projectionMatrix*m;}', 'varying float k;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;gl_FragColor=vec4(.8,1.,.97,k*(.35+.65*smoothstep(.5,1.,r)));}', { at, top })); specks.frustumCulled = false; specks.visible = false; scene.add(specks);
  let under = false, k = 0;
  return {
    get under() { return under; },
    // Call it once the camera is in place and the daylight has set the fog
    update(dt, cam) {
      const c = cam.position, y = surface(c.x, c.z), was = under; under = c.y < y + .02; round.visible = specks.visible = under; k += ((under ? 1 : 0) - k) * Math.min(1, dt * 8); sound.under(k); if (under !== was) sound.play('dip', { out: !under });
      if (!under) return; const down = smooth(0, 13, y - c.y); now.copy(near).lerp(deep, down).multiply(tint.value).lerp(deep, .12); u.up.value.copy(near).multiplyScalar(1.5 - down * .7).multiply(tint.value);
      scene.fog.color.copy(now); scene.fog.near = 1.5; scene.fog.far = see; round.position.copy(c); round.scale.setScalar(see * 1.25); at.value.copy(c); top.value = y;
    },
  };
}
