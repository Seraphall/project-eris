// Thruster flames and re-entry heat for the landing pod, used on the way out of orbit and on the way down.
import * as T from 'three';
import ERIS from './eris.js';
import { sound } from './sound.js';

const { shader, add, group } = ERIS, ADD = { side: T.DoubleSide, blending: T.AdditiveBlending };
const VERT = 'varying vec2 u;varying vec3 n,v;void main(){u=uv;vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}';

const MIDDLE = 1.2;       // half the pod's height

export function makeFlight(pod) {
  const g = group(pod, [0, 0, 0], 'flight'), flame = { value: 0 }, heat = { value: 0 };
  // Flames: a pale core inside a wider blue one, broken into steps so they look faceted
  const fire = (r, len, a, b) => {
    const m = add(g, new T.CylinderGeometry(r, r * .12, len, 8, 1, true), shader(VERT, `varying vec2 u;uniform vec3 a,b;uniform float uTime,k;void main(){float l=1.-u.y,w=sin(uTime*47.+u.x*25.)*.06;float e=step(l+w,k);float s=floor((1.-l)*6.)/6.;gl_FragColor=vec4(mix(b,a,s),e*(.25+s*.75));
      #include <colorspace_fragment>
    }`, { a: { value: new T.Color(a) }, b: { value: new T.Color(b) }, k: flame }, ADD), [0, .42 - len / 2, 0]); return m;
  };
  const jets = [fire(.52, 3.4, '#8fd0ff', '#2a6cff'), fire(.28, 2.3, '#ffffff', '#9fdcff')];
  // Heat: a glowing cap on the side that meets the air, and streaks blown back past the pod. Drawn for the way down; climbing turns it over.
  const air = group(g, [0, MIDDLE, 0], 'air');
  const col = { a: { value: new T.Color('#fff0c4') }, b: { value: new T.Color('#ff7a2e') }, k: heat };
  const cap = add(air, new T.SphereGeometry(2.1, 12, 6, 0, Math.PI * 2, Math.PI * .52, Math.PI * .48), shader(VERT, `varying vec3 n,v;varying vec2 u;uniform vec3 a,b;uniform float k,uTime;void main(){float f=abs(dot(n,v));gl_FragColor=vec4(mix(b,a,f*k),k*(.35+.5*f)*(1.-smoothstep(.2,.5,u.y)*.8)*(.9+.1*sin(uTime*40.)));
      #include <colorspace_fragment>
    }`, col, ADD), [0, 1.9 - MIDDLE, 0]);
  const trail = add(air, new T.CylinderGeometry(.5, 2.05, 15, 12, 1, true), shader(VERT, `varying vec2 u;uniform vec3 a,b;uniform float k,uTime;float h(float x){return fract(sin(x*91.7)*4375.);}void main(){float c=floor(u.x*36.),l=1.-u.y;float s=step(.45,fract(u.y*2.-uTime*(3.+h(c)*3.)+h(c+7.)));gl_FragColor=vec4(mix(b,a,u.y<.12?.8:.15),k*pow(1.-u.y,1.7)*(.25+.55*s*h(c+3.)));
      #include <colorspace_fragment>
    }`, col, ADD), [0, 9 - MIDDLE, 0]);
  for (const m of [...jets, cap, trail]) m.frustumCulled = false;
  return {
    // f: flames, h: heat, both 0 to 1. climbing: the pod flies up, so the heat is on its nose and streams down
    set(f, h, climbing = false) { air.rotation.x = climbing ? Math.PI : 0; sound.loop('thrust', f); sound.loop('heat', h); flame.value = f; heat.value = h; for (const j of jets) j.visible = f > .01; cap.visible = trail.visible = h > .01; },
  };
}
