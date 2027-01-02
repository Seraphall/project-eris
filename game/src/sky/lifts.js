// The two islands that aren't held by a pushed stone: the basin's water, which stands in the air over its dry bed until its clasp is opened,
// and the harbour's balloon. How they look; the rules are in balloon.js and level.js.
import * as T from 'three';
import ERIS from '../eris.js';
import { clamp, lerp, smooth } from '../level.js';
import { bake, merge } from '../living.js';
import { tint } from '../daylight.js';
import { CELL } from './ballast.js';
import { LAYERS, TOP, layerAt, windAt } from './balloon.js';
import { CLASP, COLUMN, DECK, DOCK, POND, VANE, cellAt, column, deck, load, setBalloon } from './level.js';

const { mat, shader, add, group, loft, box, cyl } = ERIS, PI = Math.PI, PLACE = cellAt(DOCK, ...DOCK.sockets[0]);
const brass = () => mat('#c79a5b', { rough: .45, metal: .35, rim: .3 }), wood = () => mat('#8a6b58', { rough: .9, rim: .2 }), rope = () => mat('#d9c9a4', { rough: 1, rim: .1 }), stone = () => mat('#756f8a', { rough: .9, rim: .2, pulse: true }), cap = () => mat('#b3abbd', { rough: .9, rim: .2, pulse: true });
const WINDS = ['#63dd82', '#459dff', '#ff74c4'];                // a colour for every layer of wind, lowest first. It is the same on the mast, on the posts, on the deck and on the floor
const LANDS = '#ffd76a', MISSES = '#d9ecff', EACH = .42, MOST = 72;       // the ring on the floor when the stone would land in its socket, and when not, as in the orchard. How far apart the marks on the floor are, and how many there can be
// Something flat that lies on the ground and points along x. tris: corners as [x, z], three for each triangle
const flat = tris => { const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(tris.flatMap(([x, z]) => [x, 0, z]), 3)); G.computeVertexNormals(); return G; };
const FALL = 1.5;                                              // seconds until the hanging water has come down

export function buildLifts(scene, ballast, balloon, stoneModel, lamp) {
  // --- The water, and the clasp in the middle of it
  const H = COLUMN.top - COLUMN.y, geo = new T.CylinderGeometry(COLUMN.r, COLUMN.r * .94, H, 22, 14, false); geo.translate(0, H / 2, 0);
  const water = shader('varying vec3 n,v,w;uniform float uTime;void main(){vec3 p=position;float a=atan(p.z,p.x),r=length(p.xz);vec2 d=r>.01?p.xz/r:vec2(0.);float b=.09*sin(p.y*1.3-uTime*1.5+a*2.)+.07*sin(p.y*2.1+uTime*1.1-a*3.);p.xz+=d*b*smoothstep(0.,.5,r);p.y+=.07*sin(uTime*1.7+a*2.)*step(.5,p.y);vec4 q=modelMatrix*vec4(p,1.);w=q.xyz;vec4 m=viewMatrix*q;n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
    'varying vec3 n,v,w;uniform vec3 uTint;uniform float uTime;void main(){float f=pow(1.-abs(dot(normalize(n),v)),1.7),s=smoothstep(.75,1.,sin(w.y*2.4+sin(w.x*2.+uTime)*1.3-uTime*.8)*.5+.5);gl_FragColor=vec4(mix(vec3(.25,.62,.86),vec3(.85,.97,1.),f)*uTint+s*.07,.3+f*.5);\n#include <colorspace_fragment>\n}', { uTint: tint }, { side: T.DoubleSide, transparent: true, depthWrite: false });
  const pillar = add(scene, geo, water, [COLUMN.x, COLUMN.y, COLUMN.z]); pillar.castShadow = pillar.receiveShadow = false; pillar.renderOrder = 2;
  const cg = group(scene, [CLASP.x, CLASP.y, CLASP.z], 'clasp'), glow = lamp('clasp'), jaws = [0, 1, 2].map(i => { const q = group(cg); q.rotation.y = i * PI * 2 / 3; add(q, new T.TorusGeometry(.62, .075, 5, 9, 1.7), brass(), [0, 0, 0], [PI / 2, 0, .2]); add(q, box(.2, .24, .2, .04), stone(), [0, 0, .62]); return q; }); add(cg, new T.IcosahedronGeometry(.2, 0), glow).castShadow = false; let fallen = ballast.done('basin') ? FALL : 0;
  // --- The balloon: a deck on posts, a burner under a ring, and the bag over it. The stone hangs below.
  const g = group(scene, [0, 0, 0], 'balloon'), d = DECK.half, still = group(g); for (let i = -2; i <= 2; i++) add(still, box(d * 2, .12, d * .39, .03), wood(), [0, -.06, i * d * .4]); for (const s of [-1, 1]) { add(still, box(.14, .16, d * 2 + .1, .03), brass(), [s * (d - .1), -.17, 0]); }
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { add(still, cyl(.035, .045, 2.9, 6), brass(), [x * (d - .14), 1.4, z * (d - .14)]); add(still, box(.05, .05, .7, .01), rope(), [x * (d - .3), -.45, z * (d - .3)], [z * .5, 0, -x * .5]); } add(still, new T.TorusGeometry(d * 1.25, .06, 5, 20), brass(), [0, 2.85, 0], [PI / 2, 0, 0]); add(still, box(d * 2.3, .06, .06, .01), brass(), [0, 2.82, 0]); add(still, box(.06, .06, d * 2.3, .01), brass(), [0, 2.82, 0]); add(still, cyl(.3, .16, .34, 8, true), mat('#9a7244', { rough: .5, metal: .35, double: true }), [0, 2.6, 0]); add(still, cyl(.025, .025, 1.5, 5), rope(), [d - .3, 2.05, d - .3]); add(still, new T.TorusGeometry(.09, .025, 4, 10), brass(), [d - .3, 1.24, d - .3]); bake(still);
  const hot = mat('#ff9a4d', { glow: 0, id: 'burner' }); add(g, new T.IcosahedronGeometry(.17, 0), hot, [0, 2.66, 0]).castShadow = false;
  const bag = group(g, [0, 2.85, 0], 'bag'), halves = [[], []]; for (let i = 0; i < 10; i++) { const a = i * PI / 5, prof = [[1.68, 0], [2.35, 1.1], [2.75, 2.4], [2.5, 3.7], [1.6, 4.7], [0, 5.1]], v = halves[i % 2], at = ([r, y], b) => [Math.sin(b) * r, y, Math.cos(b) * r]; for (let k = 0; k < 5; k++) { const p = at(prof[k], a), q = at(prof[k], a + PI / 5), r = at(prof[k + 1], a), s = at(prof[k + 1], a + PI / 5); v.push(...p, ...q, ...s, ...p, ...s, ...r); } }
  // The bag would hide the floor from whoever steers, so it turns see-through while ERIS is on the deck
  const cloth = ['#e9d7b0', '#b98fd0'].map((c, i) => { const m = mat(c, { rough: .85, rim: .3, double: true, id: 'bag' + i }), G = new T.BufferGeometry(); m.transparent = true; m.alphaToCoverage = false; G.setAttribute('position', new T.Float32BufferAttribute(halves[i], 3)); G.computeVertexNormals(); add(bag, G, m); return m; }); let aboard = false, ghost = 0;
  const sg = group(scene, [0, 0, 0], 'ballast'), sm = lamp('stone-harbour'); stoneModel(sg, sm); sg.scale.setScalar(1.33);
  // Where the balloon goes if it is left alone: marks along its way in the colour of the wind that carries it there, and a ring where the stone comes down. The thin line shows what is right below it now.
  const mark = add(scene, new T.TorusGeometry(.62, .075, 4, 24).rotateX(PI / 2), mat(MISSES, { glow: 1, id: 'balloon-mark' })), drop = add(scene, cyl(.018, .018, 1, 5), mat('#ffd08a', { glow: .7, id: 'balloon-line' })); mark.castShadow = drop.castShadow = false;
  const trail = new T.InstancedMesh(flat([[.2, 0], [-.14, -.16], [-.05, 0], [.2, 0], [-.05, 0], [-.14, .16]]), new T.MeshBasicMaterial({ side: T.DoubleSide }), MOST), tones = WINDS.map(c => new T.Color(c)), spot = new T.Object3D(); for (let i = 0; i < MOST; i++) trail.setColorAt(i, tones[0]); trail.count = 0; trail.frustumCulled = false; scene.add(trail);
  function draw(path, y) {       // measured from the far end, so that the marks stay where they are while the balloon moves along them
    let n = 0, left = EACH; for (let i = path.length - 1; i > 0 && n < MOST; i--) {
      const [x1, z1, h] = path[i], [x0, z0] = path[i - 1], L = Math.hypot(x1 - x0, z1 - z0); let s = left; for (; s <= L && n < MOST; s += EACH) { spot.position.set(lerp(x1, x0, s / L), y, lerp(z1, z0, s / L)); spot.rotation.y = Math.atan2(z0 - z1, x1 - x0); spot.updateMatrix(); trail.setMatrixAt(n, spot.matrix); trail.setColorAt(n++, tones[layerAt(h)]); } left = s - L;
    }
    trail.count = n; trail.instanceMatrix.needsUpdate = trail.instanceColor.needsUpdate = true;
  }
  // A light over the socket, so that it can be found from up there
  const ray = add(scene, cyl(.5, .5, 12, 16, true), shader('varying vec2 u;varying vec3 n,v;void main(){u=uv;vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}', 'varying vec2 u;varying vec3 n,v;uniform float k;void main(){float f=pow(abs(dot(normalize(n),v)),1.5);gl_FragColor=vec4(1.,.8,.38,f*k*(1.-u.y));\n#include <colorspace_fragment>\n}', { k: { value: 0 } }, { side: T.DoubleSide, blending: T.AdditiveBlending }), [PLACE.x, DOCK.y + 6.1, PLACE.z]); ray.visible = false;
  // --- The mast: a ribbon for every layer of wind, pointing where it blows, as high up as the deck is in that wind. The one the balloon is in glows, and a collar shows how high the deck is.
  const UP = DOCK.y - VANE.y + .2 + DECK.over, tall = UP + TOP + .3, vg = group(scene, [VANE.x, VANE.y, VANE.z], 'vane'); add(vg, cyl(.3, .4, .4, 6), stone(), [0, .1, 0]); add(vg, cyl(.05, .08, tall, 6), brass(), [0, tall / 2, 0]); add(vg, cyl(.12, .12, .14, 6), cap(), [0, tall, 0]); const collar = add(vg, new T.TorusGeometry(.24, .07, 5, 14), mat('#fff4d6', { glow: .9 }), [0, UP, 0], [PI / 2, 0, 0]);
  const ribbons = LAYERS.map((l, i) => { const to = Math.min(l.to, TOP), q = group(vg, [0, UP + (l.from + to) / 2, 0]), m = mat(WINDS[i], { glow: .2, double: true, rough: .8, id: 'ribbon' + i }), parts = [0, 1, 2, 3].map(k => { const f = group(q); add(f, new T.PlaneGeometry(.6, .5 - k * .09).translate(.3, 0, 0), m); return f; }); add(vg, cyl(.1, .1, to - l.from - .1, 6), m, [0, UP + (l.from + to) / 2, 0]); q.rotation.y = Math.atan2(-l.v[1], l.v[0]); return { parts, m, l }; });
  // The same heights on the deck's four posts, with a ring on each that shows how high the balloon is, and an arrow on the boards that points where the wind blows right now
  const posts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => [x * (d - .14), z * (d - .14)]), scale = h => .35 + h / TOP * 2.1; for (const { m, l } of ribbons) { const a = scale(l.from), b = scale(Math.min(l.to, TOP)); add(g, merge(posts.map(([x, z]) => [cyl(.065, .065, b - a - .04, 6), [x, (a + b) / 2, z]])), m).castShadow = false; }
  const beads = add(g, merge(posts.map(([x, z]) => [new T.TorusGeometry(.115, .035, 4, 10), [x, 0, z], [PI / 2, 0, 0]])), mat('#fff4d6', { glow: .9 })); beads.castShadow = false;
  const arrow = add(g, flat([[.85, 0], [.2, -.5], [.2, .5], [.2, -.17], [-.75, -.17], [-.75, .17], [.2, -.17], [-.75, .17], [.2, .17]]), new T.MeshBasicMaterial({ side: T.DoubleSide }), [0, .025, 0]); arrow.castShadow = arrow.receiveShadow = false; let way = null, next = 0;
  let sunk = balloon.set ? 1 : 0, puff = 0; const floor = DOCK.y + .1, clasp = { x: CLASP.x, y: CLASP.y, z: CLASP.z }, burner = { x: 0, y: 0, z: 0 }, cord = { x: 0, y: 0, z: 0 }, target = { id: 'ballast', key: 'harbour', x: 0, y: 0, z: 0 }, foot = { x: COLUMN.x, y: POND.y + 1, z: COLUMN.z };
  return {
    clasp, burner, cord, target, foot,
    update(dt, t) {
      // The water comes down all at once, and takes ERIS with it
      fallen = ballast.done('basin') ? Math.min(FALL, fallen + dt) : 0; const k = fallen / FALL; column.top = k < 1 ? lerp(COLUMN.top, POND.y - .2, k * k) : -99; pillar.visible = k < 1; pillar.scale.set(1 + k * k * .55, Math.max(.01, 1 - k * k), 1 + k * k * .55); cg.position.y = Math.max(POND.y - POND.deep + .1, CLASP.y - k * k * 9); cg.rotation.set(k * .3, k ? .4 : t * .25, 0); for (const j of jaws) j.position.set(Math.sin(j.rotation.y) * k * .5, 0, Math.cos(j.rotation.y) * k * .5); glow.emissiveIntensity = k ? .3 : 1.2 + Math.sin(t * 2.6) * .4;
      // The balloon
      const b = balloon; sunk = clamp(sunk + (b.set ? dt * .8 : 0)); const s = sunk * sunk * (3 - 2 * sunk), y = setBalloon(b.x, b.z, b.h, b.set), sway = Math.min(1, b.h), [vx, vz] = windAt(b.h); g.position.set(b.x, y + DECK.over, b.z); g.rotation.set(0, 0, 0); sg.position.set(b.x, y + Math.sin(t * 1.3) * .02 * sway - s * 1.42, b.z);
      puff += ((b.set ? .85 : .16 + .84 * smooth(0, .3, b.warm + b.h * .1)) - puff) * Math.min(1, dt * 1.6 || 1); bag.scale.set(.72 + .28 * puff, puff, .72 + .28 * puff); bag.rotation.set((vz * .1 + Math.sin(t * .8) * .02) * sway + (1 - puff) * .12, 0, (-vx * .1 + Math.sin(t * .7 + 1) * .02) * sway); hot.emissiveIntensity = b.warm * 2.2; hot.color.set('#5a4038').lerp(new T.Color('#ff9a4d'), Math.min(1, b.warm * 2)); hot.emissive.copy(hot.color);
      if ((next -= dt) <= 0 || b.set) { next = .1; way = b.forecast(); if (way) draw(way.path, floor + .015); } const hit = !!way?.set, wind = Math.hypot(vx, vz);
      const m = b.set ? 1 : hit ? .9 : .3; sm.color.set('#b58aff').lerp(new T.Color('#ffd08a'), m); sm.emissive.copy(sm.color); mark.visible = trail.visible = !!way; if (way) mark.position.set(way.x, floor + .03, way.z); mark.material.color.set(hit ? LANDS : MISSES); mark.material.emissive.copy(mark.material.color); mark.material.emissiveIntensity = hit ? 1.6 + Math.sin(t * 6) * .5 : .7; drop.visible = b.h > .3; drop.position.set(b.x, (floor + y) / 2, b.z); drop.scale.y = Math.max(.01, y - floor);
      const shine = ray.material.uniforms.k; shine.value += ((b.set || !way && !aboard ? 0 : hit ? .75 : .4) - shine.value) * Math.min(1, dt * 4); ray.visible = shine.value > .01;
      ghost = clamp(ghost + (aboard && !b.set ? dt : -dt) * 3); for (const c of cloth) { c.opacity = 1 - ghost * .86; c.depthWrite = ghost < .05; }
      collar.position.y = UP + b.h; beads.position.y = scale(b.h); arrow.visible = !b.set && wind > .15; if (arrow.visible) { arrow.rotation.y = Math.atan2(-vz, vx); arrow.material.color.copy(tones[layerAt(b.h)]); }
      for (const [i, r] of ribbons.entries()) { const on = !b.set && b.h > r.l.from && b.h <= r.l.to; r.m.emissiveIntensity = on ? 1.1 : .2; let x = 0, dy = 0; r.parts.forEach((f, n) => { const a = Math.sin(t * 4 - n * .9 + i) * .28 * (n + 1) / 4; f.position.set(x, dy, 0); f.rotation.set(Math.sin(t * 3 + n) * .1, a, Math.sin(t * 2.6 - n) * .08); x += Math.cos(a) * .58; }); }
      Object.assign(burner, { x: b.x, y: y + DECK.over + 1, z: b.z }); Object.assign(cord, { x: b.x + d - .3, y: y + DECK.over + 1, z: b.z + d - .3 }); Object.assign(target, { x: b.x, y: y + .8 - s * .9, z: b.z });
    },
    settle() { sunk = balloon.set ? 1 : 0; fallen = ballast.done('basin') ? FALL : 0; },
    // Whoever stands on the deck goes where it goes
    carry(body) { aboard = Math.abs(body.x - deck.x) < d + .4 && Math.abs(body.z - deck.z) < d + .4 && body.y > deck.y1 - .4 && body.y < deck.y1 + 3; if (body.grounded && Math.abs(body.x - deck.x) < d + .1 && Math.abs(body.z - deck.z) < d + .1 && Math.abs(body.y - deck.y1) < .3) { body.x += balloon.dx; body.z += balloon.dz; if (!balloon.set) body.y += balloon.dh; } },
  };
}
