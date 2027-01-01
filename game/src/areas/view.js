// What the areas past the hills share: how one joins its planet, and the things several of them are built from.
import * as T from 'three';
import ERIS from '../eris.js';
import { clamp, random, smooth } from '../level.js';
import { SHEDS, bake, merge } from '../living.js';
import { tint } from '../daylight.js';
import { sound } from '../sound.js';
import { inArea, joinRise, plain } from './area.js';

const { mat, shader, add, group, loft, box, cyl } = ERIS, PI = Math.PI;

// Adds an area to a planet. area: { land: from its rules, models: { id: g => pose }, reach, size, build(env) }.
// build() gets what a planet's build() gets, and `at`, what that returned. It returns { targets, uses(game), step(dt, game), update(dt, game), goal(game), save(), waterAt(x, z), rise(body): air that lifts a glider }.
// goal is only asked for while ERIS is inside, and update only runs while ERIS is close enough to see it.
export const expand = (planet, area, rise = planet.land.rise) => ({
  ...planet, reach: { ...planet.reach, ...area.reach }, size: { ...planet.size, ...area.size }, modelOf: id => { if (!area.models[id]) return planet.modelOf(id); const g = new T.Group(); return { g, pose: area.models[id](g) || undefined }; },
  async build(env) {
    const at = await planet.build(env); await env.breathe(); const root = group(env.scene, [0, 0, 0], area.land.id), a = area.build({ ...env, scene: root, world: env.scene, at, saved: plain(env.saved.area) }), was = { uses: at.uses, save: at.save, goal: at.goal, step: at.step, scenery: at.scenery, waterAt: at.waterAt };
    if (a.rise) joinRise(planet.land, rise, a.rise);
    at.targets.push(...a.targets); if (at.life && a.animals) at.life.all.push(...a.animals); at.critters = [...(at.critters || []), ...(a.critters || [])]; let seen = !!plain(env.saved.area).seen;
    return Object.assign(at, {
      area: a, uses: game => [...was.uses.call(at, game), ...a.uses(game)], save: () => ({ ...was.save.call(at), area: { ...a.save(), seen } }), goal: game => game.ui && inArea(area.land, game.body) && a.goal(game) || was.goal.call(at, game),
      step(dt, game) { was.step.call(at, dt, game); a.step?.(dt, game); if (!seen && inArea(area.land, game.body, -2)) { seen = true; game.ui.tell(area.name, area.hello, { kind: 'New area', sec: 9 }); game.feel('surprised', 3, .4); game.store(); } },
      scenery(dt, game) { was.scenery.call(at, dt, game); const c = game.view.cam.position, near = Math.hypot(c.x - area.land.x, c.z - area.land.z) < area.land.r + (area.far ?? 62); root.visible = near; if (near) a.update(dt, game); },
      waterAt: (x, z) => Math.max(was.waterAt.call(at, x, z), a.waterAt?.(x, z) ?? -99),
    });
  },
});

// --- Pieces
// A wall with rows of notches, the sign that grips can hold it. s: a solid. m: { stone, cap, dark, glyph }. sides: which of its four sides show, 0 is the front (+z).
export function notched(parent, s, m, sides = [0, 1, 2, 3]) {
  const g = group(parent, [s.x, 0, s.z]), w = s.hx * 2, d = s.hz * 2, h = s.y1 - s.y0, cuts = [], bars = []; g.rotation.y = s.yaw; add(g, box(w - .06, h - .14, d - .06, .05), m.cap, [0, s.y0 + (h - .14) / 2, 0]); if (s.grab) add(g, box(w, .16, d, .035), m.stone, [0, s.y1 - .08, 0]);
  for (const q of sides) { const a = q * PI / 2, W = q % 2 ? d : w, D = (q % 2 ? w : d) / 2 - .02, across = Math.max(1, Math.round((W - .5) / .62)); if (W < .7) continue; const at = (u, y, k) => [[Math.sin(a) * k + Math.cos(a) * u, y, Math.cos(a) * k - Math.sin(a) * u], [0, a, 0]];
    for (let i = 0; i <= across; i++) for (let y = s.y1 - .5, j = 0; y > s.y0 + .25; y -= .5, j++) cuts.push([new T.PlaneGeometry(.26, .1), ...at((i / across - .5) * (W - .7) + (j % 2 ? .1 : -.1), y, D)]); for (const e of [-1, 1]) bars.push([box(.05, h - .6, .03, .005), ...at(e * (W / 2 - .12), s.y0 + h / 2, D - .005)]); }
  if (cuts.length) add(g, merge(cuts), m.dark); if (bars.length) add(g, merge(bars), m.glyph); return g;
}
// A block that only its top edge can be held of
export function block(parent, s, m) { const g = group(parent, [s.x, 0, s.z]), w = s.hx * 2, d = s.hz * 2, h = s.y1 - s.y0; g.rotation.y = s.yaw; add(g, box(w - .08, h - .14, d - .08, .05), m.stone, [0, s.y0 + (h - .14) / 2, 0]); add(g, box(w, .16, d, .035), m.cap, [0, s.y1 - .08, 0]); return g; }
// Rough rock in the shape of a solid
export function rock(parent, s, m, seed = 1) { const rnd = random(seed * 97 + 5), w = (s.type === 'cyl' ? s.r : s.hx) * 2, d = (s.type === 'cyl' ? s.r : s.hz) * 2, h = Math.min(s.y1, s.top ?? 1e9) - s.y0, k = () => .9 + rnd() * .2; const q = add(parent, loft([[0, w * 1.12, d * 1.12, w * .2], [h * .45, w * k(), d * k(), w * .22], [h * .85, w * .92, d * .9, w * .24], [h, w * .6, d * .62, w * .16]]), m, [s.x, s.y0, s.z], [-PI / 2, 0, 0]); q.rotation.set(-PI / 2, 0, s.yaw || rnd() * 6); return q; }
// A hand wheel on a post. Returns the part that turns.
export function wheel(parent, p, m, rim) { const g = group(parent, [p.x, p.y, p.z], 'wheel'); add(g, cyl(.26, .38, .9, 8), m.stone, [0, .35, 0]); add(g, cyl(.32, .32, .1, 8), m.cap, [0, .82, 0]); const w = group(g, [0, 1.08, 0]); w.rotation.x = -.5; add(w, new T.TorusGeometry(.42, .06, 5, 14), rim, [0, 0, 0], [PI / 2, 0, 0]); for (let i = 0; i < 3; i++) add(w, box(.8, .05, .07, .01), rim, [0, 0, 0], [0, i * PI / 3, 0]); add(w, cyl(.09, .11, .24, 6), rim); const spin = group(w); while (w.children.length > 1) spin.add(w.children[0]); return { g, spin }; }

// A sheet of falling water, w wide and h high, that hangs from its top edge. on runs from 0 to 1 and it starts and stops from the top.
export function fallSheet(scene, parent, w, h, { bow = .5, a = '#5fc3c4', b = '#e4f7f2' } = {}) {
  const g = new T.PlaneGeometry(w, h, Math.max(1, Math.round(w / 1.4)), 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.max(0, .5 - p.getY(i) / h); p.setZ(i, bow * Math.sqrt(k) - bow); p.setX(i, p.getX(i) * (1 + k * .06)); } g.translate(0, -h / 2, 0); g.computeVertexNormals();
  const u = { a: { value: new T.Color(a) }, b: { value: new T.Color(b) }, f: { value: scene.fog.color }, uTint: tint, H: { value: h }, W: { value: w }, head: { value: 1 }, tail: { value: 0 } };
  const m = add(parent, g, shader('varying vec2 u;varying float fd;void main(){u=uv;vec4 m=modelViewMatrix*vec4(position,1.);fd=-m.z;gl_Position=projectionMatrix*m;}',
    `varying vec2 u;varying float fd;uniform vec3 a,b,f,uTint;uniform float uTime,H,W,head,tail;
     float h2(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5);}
     float n(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h2(i),h2(i+vec2(1,0)),q.x),mix(h2(i+vec2(0,1)),h2(i+1.),q.x),q.y);}
     void main(){float d=1.-u.y,x=u.x*W,rag=.05*sin(x*7.)+.03*sin(x*17.);if(d>head*1.1+rag*step(head,.999)||d<tail*1.1-.05+rag)discard;
       float s=n(vec2(x*3.2,d*H*.55-uTime*4.2)),t=n(vec2(x*7.5,d*H*.9-uTime*6.)),edge=smoothstep(.5,.42,abs(u.x-.5)+(s-.5)*.05);
       float foam=smoothstep(.45,.8,s*.6+t*.5)+smoothstep(.8,1.,d)*.6+smoothstep(.05,.0,d)*.4;vec3 c=mix(a,b,clamp(foam,0.,1.));c=mix(c*uTint,f,smoothstep(24.,92.,fd));
       gl_FragColor=vec4(c,edge*(.62+.35*clamp(foam,0.,1.)));
       #include <colorspace_fragment>
     }`, u, { side: T.DoubleSide })); m.castShadow = m.receiveShadow = false; let on = 0, gone = 1;
  return { m, set(v) { on = v ? 1 : 0; gone = v ? 0 : 1; }, get k() { return on * (1 - gone); }, update(dt, want) { const v = dt * 9 / h; if (want) { if (gone > 0 && gone < 1) { gone = 0; on = 0; } gone = 0; on = Math.min(1, on + v); } else if (on > 0) { gone = Math.min(1, gone + v); if (gone >= 1) on = 0; } m.visible = on > 0; u.head.value = on; u.tail.value = gone; } };
}
// Plants on their own spots, as instances. parts: [geometry, colour, options] as in PLANTS. spots: [x, y, z, size, turn]. grow(k) scales all of them, 0 to 1.
export function plants(parent, parts, spots, o = {}) {
  const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), S = new T.Vector3(), all = parts.map(([geo, c, opt]) => { const m = new T.InstancedMesh(geo, c.isMaterial ? c : mat(c, opt), spots.length); m.castShadow = o.shadow !== false; m.receiveShadow = true; parent.add(m); return m; }); let was = -1;
  const lay = { all, grow(k) { if (Math.abs(k - was) < .004 && k !== 0 && k !== 1 || k === was) return; was = k; for (const m of all) { m.visible = k > 0; spots.forEach(([x, y, z, size, turn = 0, tilt = 0], i) => m.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromEuler(E.set(tilt, turn, 0)), S.setScalar(size * Math.max(.001, k))))); m.instanceMatrix.needsUpdate = true; if (k > 0) m.computeBoundingSphere(); } lay.targets?.forEach(t => { t.on = k > .2; }); } }; lay.grow(1);
  // Every plant with an entry can be selected while it can be seen. One that was picked sags a little, or loses the part that was taken.
  if (o.id) lay.targets = spots.map(([x, y, z, size, turn = 0, tilt = 0], i) => ({ id: o.id, x, y: y + UP[o.id], z, size, on: true, tucked: !!o.tucked, pick: full => { const k = size * Math.max(.001, was), from = SHEDS[o.id]; V.set(x, y, z); Q.setFromEuler(E.set(tilt, turn, 0)); all.forEach((m, j) => { M.compose(V, Q, full || j < from ? S.setScalar(k) : from ? S.setScalar(.001) : S.set(k * .85, k * .65, k * .85)); m.setMatrixAt(i, M); m.instanceMatrix.needsUpdate = true; }); } }));
  return lay;
}
// How far above the ground a plant is aimed at
const UP = { bellkelp: 1.4, tidelace: .8, lensleaf: .35, whistlegrass: .5, cliffcup: .35, dripstar: .3, tidebloom: .62, saltpillow: .2, whisperreed: .7, seasilk: .22, hushcap: .3, starmoss: .1, nightbell: .75, tileweed: .25, cupcoral: .25, sillbloom: .45, bellfern: .4, threadgrass: .5, thirstbulb: .3, hearthmoss: .1, frostlace: .3, wakebloom: .3, cloudmoss: .15, tetherbloom: .95 };
// Plants that can be selected: sow(id, spots, parts) draws them and adds each one to sow.targets. own: the planet's PLANTS.
// The planet's own plants are `tucked` in here: they can be scanned and picked, but nothing leads the player to them, because the area may still be shut.
export function sower(parent, own = {}) {
  const sow = (id, spots, parts = own[id]) => { const lay = plants(parent, parts, spots, { id, tucked: id in own }); sow.targets.push(...lay.targets); return lay; };
  sow.targets = []; return sow;
}
export function spread(n, seed, make) { const rnd = random(seed), out = []; for (let i = 0; out.length < n && i < n * 40; i++) { const q = make(rnd); if (q) out.push(q); } return out; }

// A small animal that keeps moving between places. perches: [x, y, z, yaw?]. It flies in an arc and leaves when ERIS comes too close.
export function flitter(parent, id, build, perches, { size = 1, seed = 1, shy = 1.5, speed = 5, high = 1.2, rest = [3, 8] } = {}) {
  const rnd = random(seed * 31), g = group(parent, [0, 0, 0], id), pose = build(g), a = { id, x: 0, y: 0, z: 0, on: true }; g.scale.setScalar(size); let at = Math.floor(rnd() * perches.length), to = at, k = 1, wait = rnd() * 5, yaw = 0, len = 1; [a.x, a.y, a.z] = perches[at];
  const me = { target: a, g, update(dt, t, body, up = true) {
    if (me.play) return;
    wait -= dt; const P = perches[at], close = Math.hypot(P[0] - body.x, P[2] - body.z) < shy && Math.abs(P[1] - body.y) < 2.5 && Math.hypot(body.vx, body.vz) > 1.8; if (k >= 1 && (wait < 0 || close)) { let next = at; for (let i = 0; i < 6 && (next === at || close && Math.hypot(perches[next][0] - body.x, perches[next][2] - body.z) < shy + 1); i++) next = Math.floor(rnd() * perches.length); to = next; k = to === at ? 1 : 0; wait = rest[0] + rnd() * (rest[1] - rest[0]); const Q = perches[to]; len = Math.hypot(Q[0] - P[0], Q[1] - P[1], Q[2] - P[2]) || 1; if (k === 0 && rnd() < .5) sound.play(id, { at: a, reach: 14 }); }
    if (k < 1) { k = Math.min(1, k + dt * speed / len); const Q = perches[to], q = smooth(0, 1, k); a.x = P[0] + (Q[0] - P[0]) * q; a.z = P[2] + (Q[2] - P[2]) * q; a.y = P[1] + (Q[1] - P[1]) * q + Math.sin(k * PI) * high; yaw = Math.atan2(Q[0] - P[0], Q[2] - P[2]); if (k >= 1) at = to; } else { [a.x, a.y, a.z] = perches[at]; if (perches[at][3] != null) yaw = perches[at][3]; }
    g.visible = a.on = up; g.position.set(a.x, a.y, a.z); g.rotation.y += Math.atan2(Math.sin(yaw - g.rotation.y), Math.cos(yaw - g.rotation.y)) * Math.min(1, dt * 7); pose(t + seed * 3, k < 1 ? 1 : 0, { fly: k < 1 ? 1 : 0, walked: t });
  } }; me.critter = Object.defineProperty(critter(me, a, { g, pose }), 'on', { get: () => a.on && k >= 1 }); return me;
}
// What a scene of acts/stage.js needs to know to borrow one of these animals. mover: whatever its view moves, which stops while `play` is set. more: the ways it can be moved, such as ride(seconds) for the round it flies.
export const critter = (mover, target, { g, pose } = mover, more = {}) => Object.defineProperty({ id: target.id, g, pose, target, critter: true, seed: 0, size: g.scale.x, ...more }, 'play', { get: () => mover.play, set: q => { mover.play = q; } });
// Turns something slowly toward an angle
export const ease = (from, to, dt, rate = 5) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * (1 - Math.exp(-dt * rate));
export { T, ERIS, mat, shader, add, group, loft, cyl, PI, bake, merge, random, clamp, smooth, sound, tint };
export const slab = box;
