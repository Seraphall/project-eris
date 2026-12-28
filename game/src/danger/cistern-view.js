// Draws the old cistern under Sedgemere's dry lake and the shelf past its far shore, and adds them to the planet. Where things stand is in cistern.js and thin.js.
import { blade } from '../living.js';
import { pondShader } from '../waterworks.js';
import { stele, words } from '../hollow/view.js';
import { T, add, bake, critter, cyl, group, loft, mat, merge, random, slab, smooth, sound, sower, spread, PI } from '../areas/view.js';
import { plain } from '../areas/area.js';
import { DEPTH, LAKE, PILLARS, spot } from './thin.js';
import { DOOR, FLOOR, GAUGE, JAMBS, MARK, NOTE, POOL, PROPS, RIM, WALL, atDoor, below, door, makeCistern } from './cistern.js';

const M = () => ({ stone: mat('#6f7c76', { rough: .9, rim: .15 }), cap: mat('#a3a592', { rough: .9, rim: .15 }), dark: mat('#2b3231', { rough: 1, rim: 0 }), glyph: mat('#35d9b0', { glow: 1.1 }), bronze: mat('#b98a4e', { rough: .45, metal: .35, rim: .3 }) });
const ball = (r, d = 1) => new T.IcosahedronGeometry(r, d), fan = (n, f) => [...Array(n)].map((_, i) => f(i, i / n * PI * 2)), out = (k, a) => [k * Math.cos(a), 0, -k * Math.sin(a)];
// A white star that opens where a drop lands
const DRIPSTAR = [
  [merge(fan(6, (i, a) => [blade(.26 + i % 2 * .06, .07), [Math.sin(a) * .03, 0, Math.cos(a) * .03], out(1.1, a)])), '#7fa79c', { double: true, rim: .4 }],
  [cyl(.01, .016, .34, 5).translate(0, .17, 0), '#9cc4b4', { rim: .3 }],
  [merge(fan(7, (i, a) => [blade(.19, .045), [0, .34, 0], out(1.05 - i % 2 * .25, a)])), '#f2fbff', { double: true, glow: .75, rim: .4 }],
];
// A pale newt with feathery gills and no eyes
function newt(g) {
  const skin = mat('#f3dcd6', { rough: .45, rim: .5 }), gill = mat('#ff8f9c', { rough: .6, glow: .35 }), body = group(g, [0, .06, 0]); add(body, loft([[-.13, .05, .05, .02], [-.04, .1, .08, .04], [.08, .09, .07, .03], [.15, .06, .05, .02]]), skin); const head = group(body, [0, .005, .15]); add(head, ball(.055), skin, [0, 0, .03]).scale.set(1.05, .7, 1.15);
  add(head, merge([-1, 1].flatMap(s => [0, 1, 2].map(i => [blade(.085, .014), [s * .045, .015, -.005], [-.5 - i * .3, 0, -s * (.6 + i * .35)]]))), gill); const tail = []; let at = body; for (let i = 0; i < 4; i++) { at = group(at, [0, 0, i ? -.07 : -.12]); add(at, ball(.045 - i * .009), skin, [0, 0, -.03]).scale.set(.5, 1.1, 1.3); tail.push(at); }
  const legs = [[-1, .08], [1, .08], [-1, -.08], [1, -.08]].map(([s, z]) => { const l = group(body, [s * .045, -.01, z]); add(l, cyl(.011, .008, .08, 4), skin, [s * .03, -.02, 0], [0, 0, s * .95]); return l; });
  return (t, v) => { tail.forEach((q, i) => { q.rotation.y = Math.sin(t * (v ? 7 : 1.6) - i * .9) * (v ? .3 : .16); }); body.rotation.y = Math.sin(t * 7) * (v ? .12 : 0); legs.forEach((l, i) => { l.rotation.y = v ? Math.sin(t * 9 + (i % 3 ? PI : 0)) * .55 : 0; }); head.rotation.y = v ? 0 : Math.sin(t * .8) * .35; };
}
// One pillar: a foot, a shaft and a wide head. marks: the lines that show how high the water stood
function pillar(g, m, h, marks) {
  add(g, slab(1.15, .3, 1.15, .05), m.cap, [0, .12, 0]); add(g, cyl(.36, .42, h - .5, 8), m.stone, [0, (h - .5) / 2, 0]); add(g, cyl(.92, .4, .5, 6), m.stone, [0, h - .72, 0]); add(g, cyl(.95, .95, .5, 6), m.cap, [0, h - .19, 0]);
  if (marks) for (let i = 0; i < 9; i++) add(g, cyl(.425 - i * .005, .43 - i * .005, .035, 8), i ? m.dark : m.glyph, [0, .55 + i * .27, 0]);
}
// The rain gauge: a funnel over a clear tube, with a float in it and marks round the front of the glass, at every quarter of what it holds. Returns level(k), which sets how full it is, 0 to 1
const TUBE = { from: .56, to: 1.4 };
function gauge(g, m) {
  const { from, to } = TUBE, tall = to - from, high = k => .03 + k * (tall - .2), mark = (y, arc) => [new T.TorusGeometry(.137, .011, 4, 14, arc).rotateZ(PI / 2 - arc / 2).rotateX(PI / 2), [0, y, 0]]; add(g, cyl(.36, .48, .5, 7), m.stone, [0, .15, 0]); add(g, cyl(.24, .27, .14, 8), m.bronze, [0, .47, 0]); add(g, new T.CylinderGeometry(.6, .15, .36, 12, 1, true), mat('#b98a4e', { rough: .45, metal: .35, rim: .3, double: true }), [0, 1.62, 0]); add(g, new T.TorusGeometry(.16, .035, 5, 12), m.bronze, [0, 1.44, 0], [PI / 2, 0, 0]);
  add(g, merge([[0, -.19], [-.19, 0], [.19, 0]].map(([x, z]) => [cyl(.022, .022, tall + .06, 5), [x, from + tall / 2, z]])), m.bronze); add(g, merge([0, 1, 2, 3, 4].map(i => mark(from + high(i / 4), i % 4 ? 1.3 : 2.5))), m.dark);
  const glass = add(g, cyl(.13, .13, tall, 12), new T.MeshBasicMaterial({ color: '#d8f2f2', transparent: true, opacity: .22, depthWrite: false }), [0, from + tall / 2, 0]); glass.castShadow = false; glass.renderOrder = 2; const water = add(g, cyl(.105, .105, 1, 12).translate(0, .5, 0), mat('#4fb9c0', { rough: .2, glow: .3, id: 'gaugewater' }), [0, from, 0]), float = add(g, ball(.075), mat('#ff8a4e', { rough: .5, glow: .4, id: 'gaugefloat' }));
  const level = k => { const h = high(k); water.scale.y = h; float.position.y = from + h + .045; }; level(0); return level;
}
const MODELS = {
  dripstar(g) { for (const [geo, c, o] of DRIPSTAR) add(g, geo, mat(c, o)); }, wellnewt: newt, raingauge(g) { gauge(g, M())(.45); },
  cistern(g) { const m = M(); for (const [x, z, k] of [[-.95, -.5, 0], [.95, -.5, 1], [0, .75, 0]]) pillar(group(g, [x, 0, z]), m, 3.2, k); add(g, cyl(2, 2.1, .12, 14), m.stone, [0, -.02, 0]); add(g, cyl(1.2, 1.2, .02, 16), mat('#5cc3c0', { rough: .15, glow: .2 }), [0, .06, .1]); },
  lakenote(g) { stele(g, 'gorge'); add(g, merge(words(377, 5, .82)), mat('#ffe2a8', { glow: .9, double: true }), [0, 1.2, .245], [-.03, 0, 0]); },
};
const PLACES = { cistern: [3.75, 1.88, .2], dripstar: [2.45, 1.28, .8], wellnewt: [5, 1.32, .9], raingauge: [1.72, 1.92, .4], lakenote: [5.72, 1.95, .3] };

export function cellar(planet) {
  if (planet.id !== 'meadow') return planet; const ids = Object.keys(MODELS);
  return {
    ...planet, reach: { ...planet.reach, cistern: 7, wellnewt: 5.5 }, size: { ...planet.size, cistern: [.8, 1.5, 1.6], dripstar: [.35, .3, .3], wellnewt: [.4, .25, .3], raingauge: [.6, .8, .7], lakenote: [.6, .7, .9], cisterndoor: [1.2, 1, 1.5] }, dome: { ...planet.dome, places: { ...planet.dome.places, ...PLACES } },
    modelOf: id => { if (!ids.includes(id)) return planet.modelOf(id); const g = new T.Group(); return { g, pose: MODELS[id](g) || undefined }; },
    async build(env) {
      const at = await planet.build(env), s = makeCistern(plain(env.saved.cistern)), root = group(env.scene, [0, 0, 0], 'cistern'), still = group(root), m = M(), was = { goal: at.goal, uses: at.uses, save: at.save, step: at.step, scenery: at.scenery, waterAt: at.waterAt }, rnd = random(41);
      // --- The store: a paved floor, walls of long blocks, and the pillars that hold up the lake
      add(still, cyl(LAKE.r - .5, LAKE.r - .5, .1, 24), m.stone, [LAKE.x, FLOOR, LAKE.z]); add(still, merge([...Array(60)].map(() => { const a = rnd() * 2 * PI, r = 2.6 + rnd() * 4.1, q = spot(LAKE, Math.cos(a) * r, Math.sin(a) * r); return [slab(.7 + rnd() * .5, .05, .5 + rnd() * .3, .02), [q.x, FLOOR + .045, q.z], [0, a + LAKE.way, 0]]; })), m.cap);
      const H = DEPTH - .35, blocks = [[], []]; for (let row = 0; row < 5; row++) for (let i = 0; i < 26; i++) { const a = (i + (row % 2) / 2) / 26 * 2 * PI; if (Math.cos(a) > Math.cos(.32)) continue; const q = spot(LAKE, Math.cos(a) * (WALL + .1 + rnd() * .06), Math.sin(a) * (WALL + .1)); blocks[rnd() < .3 ? 1 : 0].push([slab(1.78, H / 5 - .03, .5, .04), [q.x, FLOOR + (row + .5) * H / 5, q.z], [0, LAKE.way + a, 0]]); } add(still, merge(blocks[0]), m.stone); add(still, merge(blocks[1]), m.cap);
      for (const p of PILLARS) pillar(group(still, [p.x, FLOOR, p.z]), m, DEPTH, p === MARK);
      // --- The way out, with a door that only opens from the inside
      const frame = group(still, [DOOR.x, FLOOR, DOOR.z]); frame.rotation.y = DOOR.yaw; for (const k of [-1, 1]) add(frame, slab(1.5, DEPTH + .1, 1, .07), m.cap, [k * (DOOR.wide + .7), DEPTH / 2, 0]); add(frame, slab(DOOR.wide * 2 + 3, .5, 1.1, .07), m.cap, [0, DOOR.tall + .2, 0]); add(frame, slab(DOOR.wide * 2 + .4, DEPTH - DOOR.tall - .4, .6, .05), m.stone, [0, (DEPTH + DOOR.tall + .4) / 2, 0]);
for (const p of PROPS) { const g = group(still, [p.x, FLOOR, p.z]), h = p.y1 - FLOOR; g.rotation.y = p.yaw; add(g, slab(p.hx * 2, h - 1.2, p.hz * 2, .1), m.stone, [0, (h - 1.2) / 2, 0]); add(g, loft([[0, 1.2, 3.4, .1], [.3, 1.2, 3.4, .1], [1.2, .8, 1.5, .1]]), m.cap, [0, h - 1.2, 0], [-PI / 2, 0, 0]); }
      for (const j of JAMBS) add(still, slab(j.hx * 2, RIM - FLOOR, j.hz * 2, .06), m.stone, [j.x, (FLOOR + RIM) / 2, j.z], [0, j.yaw, 0]);
      // What closes the joints of the wall from behind, and its top, which shows where the mud has gone
      const open = .3, dull = mat('#59645f', { rough: 1, rim: 0, double: true }); add(still, new T.CylinderGeometry(WALL + .12, WALL + .12, RIM - FLOOR, 44, 1, true, LAKE.way + open, 2 * PI - 2 * open), dull, [LAKE.x, (FLOOR + RIM) / 2, LAKE.z]); add(still, new T.RingGeometry(WALL - .28, WALL + 1.6, 44, 1, open - PI / 2 + LAKE.way, 2 * PI - 2 * open).rotateX(-PI / 2), m.cap, [LAKE.x, RIM + .01, LAKE.z]);
      const sill = spot(LAKE, LAKE.r + .6, 0); add(still, slab(3.2, .1, 2.6, .02), m.stone, [sill.x, FLOOR, sill.z], [0, LAKE.way, 0]);
      const leaf = group(root, [DOOR.x, FLOOR, DOOR.z]); leaf.rotation.y = DOOR.yaw; const panel = group(leaf); add(panel, slab(DOOR.wide * 2, DOOR.tall, .3, .05), m.stone, [0, DOOR.tall / 2, 0]); for (const y of [.55, 1.95]) add(panel, slab(DOOR.wide * 2 - .1, .2, .06, .02), m.bronze, [0, y, .16]); add(panel, slab(.5, .1, .1, .03), m.dark, [0, 1.25, .17]);
      // On the inside: a bar in two hooks that slides away to the side, under a light that shows from anywhere in the store
      const bar = add(leaf, slab(DOOR.wide * 2 + .3, .2, .16, .04), mat('#d9a052', { rough: .4, metal: .3, rim: .4, glow: .25, id: 'cisternbar' }), [0, 1.15, -.27]); for (const k of [-1, 1]) add(panel, slab(.16, .42, .3, .03), m.bronze, [k * .8, 1.12, -.22]); const mark = group(leaf, [0, DOOR.tall + .2, -.6]); add(mark, new T.TorusGeometry(.17, .035, 5, 16), m.glyph); add(mark, slab(.05, .36, .05, .01), m.glyph); let ajar = s.open ? 1 : 0; door.off = s.open;
      // --- The shelf in the hills
      const post = group(root, [GAUGE.x, LAKE.y, GAUGE.z]), level = gauge(post, m); post.rotation.y = LAKE.way; level(s.level); const note = group(still, [NOTE.x, LAKE.y, NOTE.z]); note.rotation.y = NOTE.face; MODELS.lakenote(note); bake(still);
      // --- What is left of the water, and what lives on it
      const water = add(root, new T.CircleGeometry(POOL.r, 26).rotateX(-PI / 2), pondShader(), [POOL.x, POOL.y, POOL.z]), lamp = new T.PointLight('#cfeee6', 9, 11, 1.3); lamp.position.set(POOL.x, FLOOR + 1.9, POOL.z); env.scene.add(lamp);
      const stars = spread(17, 23, r => { const a = r() * 2 * PI, d = POOL.r + .1 + r() * .8, x = POOL.x + Math.cos(a) * d, z = POOL.z + Math.sin(a) * d; return PILLARS.every(p => Math.hypot(p.x - x, p.z - z) > .75) ? [x, FLOOR + .05, z, .8 + r() * .6, r() * 6] : null; }); const sow = sower(root); sow('dripstar', stars, DRIPSTAR);
      const newts = [0, 1].map(i => { const g = group(root, [0, 0, 0], 'wellnewt'), pose = newt(g); g.scale.setScalar(1.5); return { g, pose, a: i * 3, to: i * 3, r: 1.7 + i * .4, wait: 2 + i * 2, call: 4 + i * 5, target: { id: 'wellnewt', x: POOL.x, y: FLOOR, z: POOL.z } }; });
      const drops = [0, 1, 2].map(i => ({ m: add(root, ball(.035, 0), mat('#d8f6f4', { glow: .5 }), [0, 0, 0]), x: POOL.x + Math.cos(i * 2.2) * 1.2, z: POOL.z + Math.sin(i * 2.2) * 1.2, t: i * 1.7 }));
      const targets = [{ id: 'cistern', x: MARK.x, y: FLOOR + 1.6, z: MARK.z }, ...sow.targets, ...newts.map(n => n.target), { id: 'raingauge', x: GAUGE.x, y: LAKE.y + 1.1, z: GAUGE.z }, { id: 'lakenote', x: NOTE.x, y: LAKE.y + 1, z: NOTE.z }]; at.targets.push(...targets); at.critters = [...(at.critters || []), ...newts.map(n => critter(n, n.target, n, { pool: { x: POOL.x, z: POOL.z, radius: n.r, start: () => -n.a }, released(p) { n.a = n.to = -Math.atan2(p.s, p.f); n.wait = 3; } }))];
      return Object.assign(at, {
        cistern: s, save: () => ({ ...was.save.call(at), cistern: s.save() }), waterAt: (x, z) => Math.max(was.waterAt.call(at, x, z), Math.hypot(x - POOL.x, z - POOL.z) < POOL.r ? POOL.y : -99),
        uses: game => [...was.uses.call(at, game), { get text() { return below(game.body) ? 'Push the bar aside' : 'Push the door'; }, only: 'cisterndoor', at: { x: DOOR.x, y: FLOOR + 1, z: DOOR.z }, r: 3.3, on: () => !!game.me.deployed && !s.open && atDoor(game.body), run() {
          if (!below(game.body)) { sound.play('knock', { at: DOOR }); game.feel('confused', 2.2, .3); game.ui.tell('It is barred from the inside', 'It moves by a finger\'s width and stops. There is a hollow sound behind it.', { sec: 7 }); return; }
          s.open = true; door.off = true; sound.play('slab', { at: DOOR }); game.feel('happy', 3, .8); game.ui.tell('The door is open', 'Daylight, for the first time in a very long while. ERIS can come and go this way from now on.', { sec: 7 }); game.store();
        } }],
        // Down there the first thing to know is where the way out is
        goal: game => game.body && !s.open && below(game.body) ? ['A door is barred from this side. Push the bar aside to get out.', () => [{ x: DOOR.x, y: FLOOR + 1, z: DOOR.z }]] : was.goal.call(at, game),
        step(dt, game) { was.step.call(at, dt, game); const { body, me } = game, w = at.nature?.weather; s.rain(w?.kind === 'rain' ? w.k : 0, dt); if (!s.met && !game.ui.telling && me.deployed && !me.down && body.grounded && below(body) && Math.hypot(body.x - LAKE.x, body.z - LAKE.z) < LAKE.r) { s.met = true; game.feel('surprised', 3, .8); game.ui.tell('An old water store', 'The lake was the roof. It is cool down here, and something is still dripping.', { kind: 'New area', sec: 9 }); game.store(); } },
        scenery(dt, game) {
          was.scenery.call(at, dt, game); const c = game.view.cam.position, { body, clock: t } = game; root.visible = Math.hypot(c.x - LAKE.x, c.z - LAKE.z) < 75; if (!root.visible) return; const close = Math.hypot(body.x - LAKE.x, body.z - LAKE.z) < 22;
          ajar = Math.min(1, ajar + (s.open ? dt / 1.3 : 0)); panel.position.y = -smooth(.35, 1, ajar) * (DOOR.tall + .1); panel.visible = ajar < 1; bar.position.x = smooth(0, .4, ajar) * 1.6; bar.visible = ajar < .45; mark.visible = !s.open; level(s.level); if (water.material.uniforms.wake) water.material.uniforms.wake.value = game.wake;
          for (const n of newts) {       // they walk along the edge of the pool, stop, and slip away from ERIS
            if (n.play) continue;
            n.wait -= dt; const near = below(body) && Math.hypot(n.target.x - body.x, n.target.z - body.z) < 1.3 && Math.hypot(body.vx, body.vz) > 1.6; if (n.wait < 0 || near && Math.abs(n.to - n.a) < .1) { n.to = n.a + (rnd() < .5 ? -1 : 1) * (.5 + rnd() * (near ? 1.8 : 1)); n.wait = 3 + rnd() * 6; }
            const go = n.to - n.a, v = Math.abs(go) > .01; n.a += Math.sign(go) * Math.min(Math.abs(go), dt * .32); const x = POOL.x + Math.cos(n.a) * n.r, z = POOL.z + Math.sin(n.a) * n.r; n.g.position.set(x, FLOOR + .06, z); if (v) n.g.rotation.y = Math.atan2(-Math.sin(n.a) * Math.sign(go), Math.cos(n.a) * Math.sign(go)); n.pose(t + n.r * 9, v); Object.assign(n.target, { x, y: FLOOR + .2, z }); if ((n.call -= dt) < 0) { n.call = 7 + rnd() * 12; if (close && below(body)) sound.play('wellnewt', { at: n.target, reach: 14 }); }
          }
          for (const d of drops) { const was = d.t; d.t = (d.t + dt) % 4.1; const f = d.t, y = LAKE.y - .4 - 7.5 * f * f; d.m.visible = y > POOL.y; d.m.position.set(d.x, Math.max(y, POOL.y), d.z); if (close && below(body) && was < .66 && f >= .66) sound.play('drip', { at: { x: d.x, y: POOL.y, z: d.z }, reach: 14, gain: .7 }); }
        },
      });
    },
  };
}
