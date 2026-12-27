// How a low battery shows on ERIS: scuffed paint (uHurt, see concepts/eris/kit.js), sparks, a face that flickers, and a limp. The numbers are in battery.js.
import * as T from 'three';
import ERIS from './eris.js';
import { sound } from './sound.js';

const N = 28, FROM = ['elbow', 'knee', 'chest', 'ear_mount', 'forearm'];
export function makeHurt(scene, eris) {
  const at = new Float32Array(N * 3), life = new Float32Array(N), bits = [...Array(N)].map(() => ({ vx: 0, vy: 0, vz: 0 })), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(at, 3)); g.setAttribute('life', new T.BufferAttribute(life, 1));
  const m = new T.Points(g, ERIS.shader('attribute float life;varying float k;void main(){k=life;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=life>0.?min(16.,34.*(.4+life*.6)/-m.z):0.;gl_Position=projectionMatrix*m;}', 'varying float k;void main(){float r=length(gl_PointCoord-.5)*2.;if(k<=0.||r>1.)discard;gl_FragColor=vec4(mix(vec3(1.,.55,.15),vec3(1.,.97,.8),k),(1.-r)*(1.-r)*min(1.,k*3.));\n#include <colorspace_fragment>\n}', {}, { blending: T.AdditiveBlending })); m.frustumCulled = false; scene.add(m);
  const spots = []; eris.root.traverse(o => { if (FROM.includes(o.name)) spots.push(o); }); const p = new T.Vector3(); let next = 0, wait = 2, shown = 0, blink = 0;
  function burst(n = 7) { const o = spots[Math.floor(Math.random() * spots.length)]; if (!o) return; o.getWorldPosition(p); for (let i = 0; i < n; i++) { const j = next++ % N, a = Math.random() * 6.283, v = .5 + Math.random() * 1.1; at.set([p.x, p.y, p.z], j * 3); life[j] = 1; Object.assign(bits[j], { vx: Math.cos(a) * v, vy: .6 + Math.random() * 1.4, vz: Math.sin(a) * v }); } }
  return {
    burst, get blink() { return blink > 0; },
    // battery and temper: see battery.js. wet: under water, where nothing sparks
    update(dt, battery, wet, temper = 0) {
      ERIS.uniforms.uTemper.value = temper;
      shown += (1 - battery.share - shown) * Math.min(1, dt * 4); ERIS.uniforms.uHurt.value = shown < .01 ? 0 : shown; blink -= dt;
      if (battery.stage > 1 && !battery.empty && (wait -= dt) < 0) { wait = (battery.stage > 2 ? 1.6 : 4) + Math.random() * 3; blink = .16; if (!wet) { burst(battery.stage > 2 ? 9 : 6); sound.play('spark'); } }
      let any = false; for (let i = 0; i < N; i++) if (life[i] > 0) { any = true; const b = bits[i]; b.vy -= 7 * dt; at[i * 3] += b.vx * dt; at[i * 3 + 1] += b.vy * dt; at[i * 3 + 2] += b.vz * dt; life[i] = Math.max(0, life[i] - dt * 1.9); }
      m.visible = any; if (any) g.attributes.position.needsUpdate = g.attributes.life.needsUpdate = true;
    },
  };
}
