// What rising air looks like: thin streaks that spiral up
import * as T from 'three';
import ERIS from './eris.js';
import { random } from './level.js';
import { tint } from './daylight.js';

export function drawGust(scene, g) {
  const rnd = random(g.up * 7 + Math.round(g.r * 10)), v = []; for (let i = 0; i < 90; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * g.r, s = rnd(); v.push(a, s, r, a, s + .055, r); }
  const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(v, 3));       // angle, how far along, distance from the middle
  const l = new T.LineSegments(q, ERIS.shader(`uniform float uTime;varying float k;void main(){float y=fract(position.y+uTime*.32),a=position.x+y*2.4;k=smoothstep(0.,.12,y)*smoothstep(1.,.6,y);vec3 p=vec3(cos(a)*position.z*(1.+y*.35),y*${g.up.toFixed(1)}-.4,sin(a)*position.z*(1.+y*.35));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    'varying float k;uniform vec3 uTint;void main(){gl_FragColor=vec4(vec3(1.)*(.5+.5*uTint),k*.75);}', { uTint: tint })); l.position.set(g.x, g.y, g.z); l.frustumCulled = false; scene.add(l); return l;
}
