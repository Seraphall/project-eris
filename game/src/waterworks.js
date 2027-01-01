// The channels, gates, pumps, turbine, ponds and the base: every machine in the valley and the water that moves through it.
import * as T from 'three';
import ERIS from './eris.js';
import { BASE, CHANNELS, DECK, GATES, PONDS, SPRING, TURBINE, along, clamp, dome, heightAt, lerp, pondLevel, smooth } from './level.js';
import { PLANTS, col, bake, feet, merge } from './living.js';
import { tint } from './daylight.js';
import { WATER, waterUniforms } from './waterlook.js';
import { podModel } from './pod.js';
import { buildSprings } from './springs.js';

const { mat, shader, add, group, loft, box, cyl, span } = ERIS;
const turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const fog = { value: new T.Color('#d3e3c2') };
const COLOURS = { a: col('#25b2b8'), b: col('#a9e2dc'), uTint: tint, ...waterUniforms };
// Running water. uv.x crosses the stream, uv.y is metres along it; only the stretch between tail and head is wet.
const stream = () => shader('varying vec2 u;varying float fd;varying vec3 w;void main(){u=uv;w=(modelMatrix*vec4(position,1.)).xyz;vec4 m=modelViewMatrix*vec4(position,1.);fd=-m.z;gl_Position=projectionMatrix*m;}', `varying vec2 u;varying float fd;varying vec3 w;uniform vec3 a,b,f,uTint;uniform float uTime,head,tail;${WATER}
  void main(){float e=.12*sin(u.x*9.+uTime*3.);if(u.y>head+e||u.y<tail+e)discard;
    float foam=web(vec2(u.x*2.6+sin(u.y*.7)*.3,u.y*.8-uTime*2.),uTime*1.4)*.8,front=smoothstep(.5,0.,head-u.y)*step(head,uEnd-.01),side=smoothstep(.34,.5,abs(u.x-.5));
    vec3 c=mix(a,b,.25+foam*.45+front*.6+side*.3);c=mix(shine(c*uTint,w,fd,1.),f,smoothstep(24.,92.,fd));gl_FragColor=vec4(c,.86);
    #include <colorspace_fragment>
  }`.replace('uniform float uTime,', 'uniform float uTime,uEnd,'), { ...COLOURS, f: fog, head: { value: 0 }, tail: { value: 0 }, uEnd: { value: 1 } }, { side: T.DoubleSide });

// Still water, with ripples around ERIS
export const pondShader = () => shader(`varying vec3 w,v;varying float fd;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;v=cameraPosition-w;vec4 m=viewMatrix*p;fd=-m.z;gl_Position=projectionMatrix*m;}`,
      `varying vec3 w,v;varying float fd;uniform vec3 a,b,f,uFeet,uTint;uniform float uTime,wake;${WATER}
       void main(){float fr=pow(1.-max(normalize(v).y,0.),2.5),foam=web(w.xz*1.1,uTime)*(1.-fr);
         float d=distance(w.xz,uFeet.xz),ring=smoothstep(.82,.97,sin(d*13.-uTime*8.))*smoothstep(1.7,.25,d)*wake;
         vec3 c=mix(a,b,fr*.4)+foam*.2+ring*.45;c=mix(shine(c*uTint,w,fd,1.),f,smoothstep(24.,92.,fd));
         gl_FragColor=vec4(c,min(1.,.5+fr*.4+foam*.15+ring*.4));
         #include <colorspace_fragment>
       }`, { ...COLOURS, f: fog, uFeet: feet, wake: { value: 0 } });
// Water in the air or in a trough, from any side: solid facets with light on them. flow.x crosses the water, flow.y moves along with it, foam runs from 0 to 1.
export const fallShader = () => shader('attribute vec2 flow;attribute float foam;varying vec2 u;varying vec3 w;varying float k,fd;void main(){u=flow;k=foam;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;vec4 m=viewMatrix*p;fd=-m.z;gl_Position=projectionMatrix*m;}',
  `varying vec2 u;varying vec3 w;varying float k,fd;uniform vec3 a,b,f,uTint;${WATER.replace('uniform vec3', 'uniform float uTime;uniform vec3')}
  void main(){vec3 v=normalize(cameraPosition-w),n=normalize(cross(dFdx(w),dFdy(w)));if(dot(n,v)<0.)n=-n;
    float face=1.-max(dot(n,v),0.),foam=web(u,uTime*.8);vec3 c=mix(a,b,clamp(.12+foam*.4+k*.6,0.,1.))*(.8+.2*n.y+.2*max(dot(n,uSunAt),0.))*uTint;
    c=mix(c,mix(uLow,uTop,smoothstep(-.2,.5,reflect(-v,n).y)),.05+.4*face*face*face);float s=max(dot(reflect(-v,n),uSunAt),0.);s*=s;s*=s;s*=s;c+=uLit*s*s*.5;
    gl_FragColor=vec4(mix(c,f,smoothstep(24.,92.,fd)),1.);
    #include <colorspace_fragment>
  }`, { ...COLOURS, f: fog }, { side: T.DoubleSide, transparent: false, depthWrite: true });
// Rings running out from where water lands. q: how much landed there, for eight distances from the middle, so the rings outlive the stream.
export const ringShader = r => shader(`uniform float q[8];varying float d,k,fd;void main(){d=length(position.xz);k=q[int(d/${r.toFixed(2)}*7.+.5)];vec4 m=modelViewMatrix*vec4(position,1.);fd=-m.z;gl_Position=projectionMatrix*m;}`,
  `varying float d,k,fd;uniform vec3 b,f,uTint;uniform float uTime;void main(){float x=d/${r.toFixed(2)},ring=smoothstep(.45,.95,sin(d*34.-uTime*17.))*(1.-x),core=smoothstep(.2,.04,d+.02*sin(uTime*23.));
    gl_FragColor=vec4(mix((b*.6+.4)*uTint,f,smoothstep(24.,92.,fd)),clamp(k*(ring*.6+core*.75),0.,1.));
    #include <colorspace_fragment>
  }`, { b: COLOURS.b, f: fog, uTint: tint, q: { value: new Float32Array(8) } });

export function buildWaterworks(scene, water) {
  fog.value = scene.fog.color;
  const stone = mat('#5d6b69', { rough: .9, rim: .15, pulse: true }), cap = mat('#93a39c', { rough: .9, rim: .15, pulse: true }), dark = mat('#3a4544', { rough: .95 }), bronze = mat('#b98a4e', { rough: .45, metal: .35, rim: .3 }), glyph = mat('#35d9b0', { glow: 1.1 });
  const power = mat('#ff8a4a', { glow: 1.2, id: 'power' });                     // lit while the turbine turns
  const found = [], streams = {}, still = group(scene, [0, 0, 0], 'masonry');
  const lift = o => { scene.updateMatrixWorld(true); scene.attach(o); };       // moving parts leave the masonry before it is joined up
  // --- Channels
  const slope = (parent, g, m, a, b, w = 0) => { const o = add(parent, g, m); o.position.set((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, (a[1] + b[1]) / 2); o.lookAt(b[0], b[2], b[1]); if (w) o.translateX(w); return o; };
  for (const c of CHANNELS) {
    const v = [], uv = []; let d = 0;
    for (const { p, q, len } of c.legs) {
      const n = Math.max(1, Math.round(len / 2.4));
      for (let i = 0; i < n; i++) {      // laid in blocks, so it reads as masonry
        const A = [0, 1, 2].map(k => lerp(p[k], q[k], i / n)), B = [0, 1, 2].map(k => lerp(p[k], q[k], (i + 1) / n)), L = len / n;
        slope(still, box(1.3, .5, L + .02, .02), dark, [A[0], A[1], A[2] - .2], [B[0], B[1], B[2] - .2]);
        for (const s of [-1, 1]) slope(still, box(.24, .62, L - .05, .035), i % 3 === 1 ? stone : cap, [A[0], A[1], A[2] - .09], [B[0], B[1], B[2] - .09], s * .62);
      }
      const nx = -(q[1] - p[1]) / len * .5, nz = (q[0] - p[0]) / len * .5, P = (r, s, l) => { v.push(r[0] + nx * s, r[2] + .14, r[1] + nz * s); uv.push(s / 2 + .5, l); };
      P(p, -1, d); P(p, 1, d); P(q, 1, d + len); P(p, -1, d); P(q, 1, d + len); P(q, -1, d + len); d += len;
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    const m = stream(); m.uniforms.uEnd.value = c.length; add(scene, g, m).frustumCulled = false; streams[c.id] = { u: m.uniforms, c };
  }
  {   // Spring: a fall out of the northern cliff
    const x = SPRING.x, z = SPRING.z, H = 6.2, m = stream(); m.uniforms.head.value = 99; m.uniforms.uEnd.value = 0;
    const g = new T.PlaneGeometry(1.5, H, 1, 6), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const k = .5 - p.getY(i) / H; p.setZ(i, -1.5 + 1.5 * Math.sqrt(k)); uv.setY(i, k * H * .6); } add(scene, g, m, [x, SPRING.y + H / 2 + .1, z]);
    const f = group(still, [x, SPRING.y, z - 1.4]);
    for (const s of [-1, 1]) add(f, loft([[-1, 1.7, 1.9, .2], [H * .8, 1.4, 1.5, .2], [H + 1.1, .9, 1, .15]]), stone, [s * 1.65, 0, 0], [-Math.PI / 2, 0, 0]);
    add(f, box(5.4, .8, 1.9, .1), cap, [0, H + 1.1, 0]); add(f, box(2.4, H + 2, .5, .05), dark, [0, H / 2 - .3, -.75]); add(f, box(1.5, .16, .06, .01), glyph, [0, H + 1.1, .96]);
  }
  // --- Gates: a stone deck over the water. Its fin points where the water goes, and the sluice on the other side is down
  const gates = {};
  for (const id in GATES) {
    const { x, y, z } = GATES[id], g = group(scene, [x, y, z], 'gate'), outs = CHANNELS.filter(c => c.from === id).sort((a, b) => a.side - b.side), inn = CHANNELS.find(c => c.to === id);
    const angle = c => Math.atan2(c.path[1][0] - x, c.path[1][1] - z), into = Math.atan2(inn.path.at(-2)[0] - x, inn.path.at(-2)[1] - z);
    const angles = outs.map(angle), side = water.gates[id]; gates[id] = { ...gateModel(g, { stone, cap, dark, bronze, glyph }, into, angles), angles, a: angles[side], up: angles.map((_, i) => i === side ? 1 : 0) }; found.push({ id: 'gate', x, y: y + DECK + .9, z });
  }
  // --- Pumps, one at each pond, with a pipe down into the bed
  const pumps = PONDS.map(p => {
    const [x, z] = p.pump, g = group(still, [x, p.y, z], 'pump'); g.rotation.y = Math.atan2(p.x - x, p.z - z); const m = pumpModel(g, stone, cap, bronze, power); lift(m); m.userData.y = m.position.y;
    const a = new T.Vector3(x, p.y + .5, z), dir = new T.Vector3(p.x - x, 0, p.z - z).normalize(), b = new T.Vector3(p.x, 0, p.z).addScaledVector(dir, -p.r * .45); b.y = heightAt(b.x, b.z) + .25;
    const mid = b.clone().addScaledVector(dir, -p.r * .42); mid.y = p.y + .55;
    for (const [q, r] of [[a, mid], [mid, b]]) { const o = add(still, cyl(.2, .2, q.distanceTo(r) + .2, 8), bronze); o.position.lerpVectors(q, r, .5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), r.clone().sub(q).normalize()); }
    add(still, new T.IcosahedronGeometry(.3, 0), bronze, mid.toArray()); add(still, cyl(.42, .5, .4, 8), stone, b.toArray()); found.push({ id: 'pump', x, y: p.y + 1.6, z }); return m;
  });
  // --- Turbine, and the buried lines that carry its power to the pumps
  const mill = group(still, [TURBINE.x, TURBINE.y, TURBINE.z], 'turbine'), wheel = turbineModel(mill, stone, cap, bronze, power, glyph); found.push({ id: 'turbine', x: TURBINE.x, y: TURBINE.y + 2, z: TURBINE.z }); lift(wheel); bake(still);
  {
    const M = new T.Matrix4(), o = new T.Object3D(), spots = [];
    for (const p of PONDS) { const A = [TURBINE.x, TURBINE.z], B = p.pump, d = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.floor(d / 1.9); for (let i = 3; i < n; i++) { const k = i / n, bow = Math.sin(k * Math.PI) * d * .06, x = lerp(A[0], B[0], k) + (B[1] - A[1]) / d * bow, z = lerp(A[1], B[1], k) - (B[0] - A[0]) / d * bow; if (CHANNELS.some(c => c.legs.some(({ p: q, q: r, len }) => { const t = clamp(((x - q[0]) * (r[0] - q[0]) + (z - q[1]) * (r[1] - q[1])) / (len * len)); return Math.hypot(x - lerp(q[0], r[0], t), z - lerp(q[1], r[1], t)) < 1.2; })) || PONDS.some(q => Math.hypot(x - q.x, z - q.z) < q.r)) continue; spots.push([x, z, Math.atan2(B[0] - A[0], B[1] - A[1])]); } }
    for (const [geo, m, dy] of [[box(.5, .3, 1, .06), stone, -.1], [box(.14, .06, .7, .01), power, .06]]) { const i = new T.InstancedMesh(geo, m, spots.length); spots.forEach(([x, z, r], k) => { o.position.set(x, heightAt(x, z) + dy, z); o.rotation.y = r; o.updateMatrix(); i.setMatrixAt(k, M.copy(o.matrix)); }); i.receiveShadow = true; i.frustumCulled = false; scene.add(i); }
  }
  // --- Ponds
  const ponds = PONDS.map((p, i) => {       // a sheet of water that ends inside the bank all the way around, before the ground outside falls away below it
    const g = new T.CircleGeometry(p.r + 1, 40); g.rotateX(-Math.PI / 2);
    const m = add(scene, g, pondShader(), [p.x, p.y, p.z], [0, 0, 0], 'pond');
    const pads = group(scene, [p.x, p.y, p.z]), at = [[-.3, .35], [.42, .1], [.05, -.45], [-.45, -.25]].map(([x, z], k) => { const o = group(pads, [x * p.r, 0, z * p.r]); o.rotation.y = k * 1.9 + i; for (const [geo, c, opt] of PLANTS.lily) add(o, geo, mat(c, opt)); return o; });
    return { p, m, pads, at, spots: at.map(o => { const s = { id: 'lily', x: p.x + o.position.x, y: p.y, z: p.z + o.position.z, on: false }; found.push(s); return s; }) };
  });
  // --- The spring on the cliff, and the buried pipe
  const springs = buildSprings(scene, water, stream, { stone, cap, dark, glyph });

  // --- Base
  const pod = group(scene, [BASE.x, BASE.y, BASE.z], 'pod'), base = podModel(pod); let open = 0, spin = 0;
  return {
    found, springs, pod, lid: 0, pondAt: (x, z) => { for (const q of ponds) if (Math.hypot(x - q.p.x, z - q.p.z) < q.p.r + 1.5 && q.level > .03) return q.m.position.y; return -99; },
    update(dt, clock, wake, deployed) {
      for (const id in streams) { const { u, c } = streams[id], r = water.run[id]; u.head.value = r.head * c.length; u.tail.value = r.tail * c.length; }
      for (const id in gates) { const g = gates[id]; g.a += turnTo(g.a, g.angles[water.gates[id]]) * (1 - Math.exp(-dt * 4)); g.fin.rotation.y = g.a; g.sluices.forEach((s, i) => { g.up[i] += ((i === water.gates[id] ? 1 : 0) - g.up[i]) * (1 - Math.exp(-dt * 4)); s.position.y = g.up[i] * LIFT; }); }
      power.emissiveIntensity = .05 + water.power * (1 + .25 * Math.sin(clock * 5)); power.color.set('#ff8a4a').multiplyScalar(.25 + .75 * water.power);
      spin += dt * 1.7 * water.power; wheel.rotation.z = -spin; for (const m of pumps) { m.position.y = m.userData.y + Math.sin(spin * 2.4) * .35; }
      ponds.forEach(q => {
        const k = water.ponds[q.p.id]; q.level = k; q.m.visible = k > .01; q.m.position.y = pondLevel(q.p, k); q.m.material.uniforms.wake.value = wake;
        const s = smooth(.75, 1, k); q.pads.visible = s > 0; q.pads.position.y = q.m.position.y + .02; q.at.forEach((o, i) => { o.scale.setScalar(Math.max(.01, s)); o.position.y = Math.sin(clock * .9 + i * 2) * .012; q.spots[i].on = s > .6; q.spots[i].y = q.pads.position.y + .1; });
      });
      springs.update(dt, clock);
      open += Math.sign(deployed - open) * Math.min(Math.abs(deployed - open), dt / 3.2); base(open, clock, this.lid); dome.off = open < .5;
    },
    built: () => open >= 1, spin: () => spin,       // spin: how far the turbine has turned, in radians
    settle() { open = 1; springs.settle(); }, fold(k) { open = k; },
  };
}

const LIFT = .5;       // how far a sluice goes up: its lower edge is then just under the deck, well clear of the water
// A deck on a drum of stone. The drum is open toward `into`, where the water comes from, and toward each of `outs`, which have a sluice that can shut them. Returns what moves.
function gateModel(g, { stone, cap, dark, bronze, glyph }, into, outs) {
  const N = 30, wall = [], R = 1.4, open = [into, ...outs]; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; if (open.every(o => Math.abs(turnTo(o, a)) > .54)) wall.push([box(.32, 1.5, .3, .02), [Math.sin(a) * R, DECK - .16 - .75, Math.cos(a) * R], [0, a, 0]]); }
  add(g, merge(wall), dark); add(g, cyl(1.62, 1.58, .16, 12), stone, [0, DECK - .1, 0]); add(g, cyl(1.42, 1.5, .06, 12), cap, [0, DECK - .01, 0]); add(g, cyl(.24, .28, DECK, 8), dark, [0, DECK / 2 - .1, 0]);
  const sluices = outs.map(a => {
    const h = group(g, [0, 0, 0], 'sluice'); h.rotation.y = a; add(h, merge([-1, 1].flatMap(s => [[box(.14, 1.5, .2, .02), [s * .62, .55, 1.72]], [box(.1, .12, .44, .01), [s * .62, DECK - .1, 1.55]]])), stone); add(h, box(1.42, .12, .24, .02), cap, [0, 1.33, 1.72]); add(h, cyl(.03, .03, .8, 6), bronze, [0, .89, 1.72]);       // a peg fixed under the top, which the gate slides up over
    const p = group(h); add(p, box(1.12, .52, .07, .015), bronze, [0, .24, 1.72]); add(p, box(.6, .05, .02, .005), glyph, [0, .36, 1.765]); add(p, cyl(.055, .055, .08, 8), bronze, [0, .51, 1.72]); return p;
  });
  const fin = group(g, [0, DECK, 0]); add(fin, cyl(.2, .34, .75, 8), stone, [0, .35, 0]); add(fin, cyl(.42, .42, .1, 10), bronze, [0, .74, 0]);
  add(fin, loft([[-.45, .1, .3, .03, .1], [.2, .16, .62, .05, .05], [1.05, .03, .06, .01]]), bronze, [0, 1, 0]); for (const s of [-1, 1]) add(fin, box(.03, .09, .7, .005), glyph, [s * .078, .98, .1]);
  return { fin, sluices };
}
function pumpModel(g, stone, cap, bronze, power) {
  add(g, cyl(.95, 1.15, 1.1, 8), stone, [0, .1, 0]); add(g, cyl(1.05, 1.05, .16, 8), cap, [0, .7, 0]);
  for (const s of [-1, 1]) add(g, loft([[0, .3, .42, .06], [2.4, .22, .3, .05]]), stone, [s * .68, .6, 0], [-Math.PI / 2, 0, 0]);
  add(g, box(1.75, .3, .5, .06), cap, [0, 3.05, 0]); add(g, cyl(.09, .09, 2.5, 6), bronze, [0, 1.7, 0]);
  const m = group(g, [0, 1.75, 0], 'piston'); add(m, cyl(.42, .42, .5, 8), bronze); add(m, cyl(.445, .445, .12, 8), power);
  for (let i = 0; i < 3; i++) add(g, box(.34, .1, .05, .01), power, [0, .32 - i * .2, 1.03 + i * .035]); return m;
}
function turbineModel(g, stone, cap, bronze, power, glyph) {
  for (const z of [-1.25, 1.25]) { for (const s of [-1, 1]) add(g, loft([[-1, .9, .5, .08], [5, .55, .45, .08]]), stone, [s * 1.9, 0, z], [-Math.PI / 2, 0, 0]); add(g, box(3.5, .34, .3, .05), stone, [0, 2.75, z]); add(g, cyl(.48, .48, .42, 8), cap, [0, 2.75, z], [Math.PI / 2, 0, 0]); add(g, box(4.7, .5, .6, .08), cap, [0, 5.1, z]); }
  add(g, box(4.9, .3, 3.2, .05), cap, [0, 0, 0]); add(g, box(4.7, .3, 3.1, .05), stone, [0, 5.4, 0]); for (let i = -1; i < 2; i++) add(g, box(.5, .12, .06, .01), glyph, [i * 1.2, 5.1, 1.57]);
  const w = group(g, [0, 2.75, 0], 'wheel'); add(w, cyl(.35, .35, 2.6, 8), bronze, [0, 0, 0], [Math.PI / 2, 0, 0]); add(w, cyl(.5, .5, .5, 8), power, [0, 0, 0], [Math.PI / 2, 0, 0]);
  add(w, new T.TorusGeometry(2.05, .13, 5, 16), bronze, [0, 0, .5]); add(w, new T.TorusGeometry(2.05, .13, 5, 16), bronze, [0, 0, -.5]);
  add(w, merge([...Array(8)].flatMap((_, i) => { const a = i / 8 * Math.PI * 2; return [[box(.9, .1, 1.15, .02), [Math.cos(a) * 1.85, Math.sin(a) * 1.85, 0], [0, 0, a]], [box(1.6, .1, .14, .02), [Math.cos(a) * 1, Math.sin(a) * 1, 0], [0, 0, a]]]; })), bronze); return w;
}
// Stand-alone models for the collection log
export const MACHINES = {
  gate(g) { const wet = mat('#6fd0cc', { rough: .3, glow: .25 }), dark = mat('#3a4544', { rough: .95 }), stone = mat('#5d6b69', { rough: .9 }), cap = mat('#93a39c', { rough: .9 }), h = group(g, [0, .35, 0]), { sluices } = gateModel(h, { stone, cap, dark, bronze: mat('#b98a4e', { rough: .45, metal: .35 }), glyph: mat('#35d9b0', { glow: 1.1 }) }, Math.PI, [0, Math.PI / 2]); sluices[0].position.y = LIFT;
    add(h, box(1.3, .3, 3.7, .02), dark, [0, -.2, 0]); add(h, box(1, .05, 3.7, .01), wet, [0, .1, 0]); for (const s of [-1, 1]) for (const z of [-1.6, 1.6]) add(h, box(.24, .5, .55, .03), cap, [s * .62, -.05, z]); },
  pump(g) { pumpModel(g, mat('#5d6b69', { rough: .9 }), mat('#93a39c', { rough: .9 }), mat('#b98a4e', { rough: .45, metal: .35 }), mat('#ff8a4a', { glow: 1.1 })); },
  turbine(g) { turbineModel(g, mat('#5d6b69', { rough: .9 }), mat('#93a39c', { rough: .9 }), mat('#b98a4e', { rough: .45, metal: .35 }), mat('#ff8a4a', { glow: 1.1 }), mat('#35d9b0', { glow: 1.1 })); },
  tablet(g) { add(g, box(.9, 1.15, .16, .05), mat('#5d6b69', { rough: .9 }), [0, .75, 0], [-.25, 0, 0]); add(g, cyl(.5, .6, .3, 8), mat('#93a39c', { rough: .9 }), [0, .15, 0]); const q = mat('#35d9b0', { glow: 1.1 }), f = group(g, [0, .77, .085]); f.rotation.x = -.25; for (const [x, y, r] of [[0, .25, .08], [-.22, .02, .05], [.2, -.05, .06], [-.05, -.28, .045]]) add(f, new T.OctahedronGeometry(r, 0), q, [x, y, 0]); for (const [x, y, l, a] of [[-.11, .13, .28, .8], [.1, .1, .32, -1], [.07, -.16, .3, .75]]) add(f, box(l, .025, .02, .004), q, [x, y, 0], [0, 0, a]); },
};
