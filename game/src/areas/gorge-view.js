// The old headwater: the first dam, its falls, and what lives in their spray. Where things stand and how the falls move is in gorge.js.
import { heightAt } from '../level.js';
import { PLANTS, blade } from '../living.js';
import { pondShader } from '../waterworks.js';
import { listen, shine } from '../listening.js';
import { ringing } from '../hearing.js';
import { stele, words } from '../hollow/view.js';
import { DAM, GATE, GORGE, HEAD, LAKE, POOL, STONE, WALLS, WHEELS, door, gorgeSolids, makeFalls, panels } from './gorge.js';
import { T, add, bake, clamp, cyl, fallSheet, flitter, group, loft, mat, merge, notched, PI, plants, rock, slab, smooth, sound, sower, spread, wheel } from './view.js';

const M = () => ({ stone: mat('#5d6b69', { rough: .9, rim: .15 }), cap: mat('#93a39c', { rough: .9, rim: .15 }), dark: mat('#26302f', { rough: 1, rim: 0 }), glyph: mat('#35d9b0', { glow: 1.1 }), rock: mat('#9aa58c', { rough: .95, rim: .15 }) });
// One colour for every wheel, its rim and the two spouts it works
const PIPES = () => [mat('#c9924a', { rough: .45, metal: .35, rim: .3 }), mat('#4f9f90', { rough: .5, metal: .3, rim: .3 }), mat('#b7a6d8', { rough: .45, metal: .3, rim: .3 })];
const ball = (r, d = 1) => new T.IcosahedronGeometry(r, d), fan = (n, f) => [...Array(n)].map((_, i) => f(i, i / n * PI * 2));
const CLIFFCUP = [
  [merge(fan(7, (i, a) => [blade(.34 + i % 2 * .1, .1), [Math.sin(a) * .05, 0, Math.cos(a) * .05], [.95 * Math.cos(a), 0, -.95 * Math.sin(a)]])), '#3f9d78', { double: true, rim: .3 }],
  [merge(fan(3, (i, a) => [cyl(.012, .016, .36 + i * .1, 5), [Math.sin(a) * .07, .18 + i * .05, Math.cos(a) * .07]])), '#5fae86', { rim: .2 }],
  [merge(fan(3, (i, a) => [new T.CylinderGeometry(.13, .03, .13, 7, 1, true), [Math.sin(a) * .07, .4 + i * .1, Math.cos(a) * .07], [.25 * Math.cos(a), 0, -.25 * Math.sin(a)]])), '#ffcf6e', { double: true, glow: .3, rim: .3 }],
];
function wren(g) {
  const back = mat('#4f7f8c', { rough: .7, rim: .35 }), pale = mat('#f4efe0', { rough: .8, rim: .3 }), dark = mat('#2a2f33', { rough: .5 }), gold = mat('#f2b14e', { rough: .6 }), body = group(g, [0, .13, 0]);
  add(body, ball(.09), back).scale.set(.9, .85, 1.2); add(body, ball(.075), pale, [0, -.02, .035]).scale.set(.9, .85, 1); const head = group(body, [0, .085, .075]); add(head, ball(.06), back); add(head, blade(.06, .018), gold, [0, -.005, .05], [PI / 2, 0, 0]); for (const s of [-1, 1]) add(head, ball(.011, 0), dark, [s * .035, .015, .04]);
  add(body, blade(.17, .035), back, [0, .02, -.08], [-.7, 0, 0]); const wings = [-1, 1].map(s => { const w = group(body, [s * .07, .03, 0]); add(w, blade(.17, .055), back, [0, 0, 0], [-1.5, 0, s * -.4]); return w; }); for (const s of [-1, 1]) add(g, cyl(.007, .007, .07, 4), gold, [s * .03, .035, .01]);
  return (t, v, s) => { const f = s?.fly || 0; wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (f ? .6 + Math.sin(t * 38) * 1 : 0); }); body.position.y = .13 + (f ? 0 : Math.max(0, Math.sin(t * 3.4)) ** 6 * -.045); body.rotation.x = f ? .25 : 0; head.rotation.y = f ? 0 : Math.sin(t * .9) * .6 * (Math.sin(t * .37) > 0 ? 1 : -1); };
}
const falling = (g, m, w, h, z = 0) => add(g, slab(w, h, .06, .02), mat('#a9e2dc', { rough: .25, glow: .3 }), [0, h / 2, z]);
const MODELS = {
  cliffcup(g) { for (const [geo, c, o] of CLIFFCUP) add(g, geo, mat(c, o)); }, wren,
  firstdam(g) { const m = M(); add(g, slab(5, 3, 1, .08), m.stone, [0, 1.5, 0]); add(g, slab(5.2, .3, 1.2, .05), m.cap, [0, 3, 0]); add(g, slab(1.5, 1.2, .7, .05), m.cap, [-1.5, .6, .7]); add(g, slab(1.5, 1.6, .7, .05), m.cap, [1.5, .8, .7]); falling(g, m, 1.1, 2.9, .75).position.x = 0; for (const x of [-1.6, 0, 1.6]) add(g, slab(.5, .3, 1.1, .04), m.stone, [x, 2.9, .4]); },
  fallwheel(g) { wheel(g, { x: 0, y: 0, z: 0 }, M(), PIPES()[0]); },
  damnote(g) { stele(g, 'gorge'); add(g, merge(words(212, 5, .82)), mat('#ffe2a8', { glow: .9, double: true }), [0, 1.2, .245], [-.03, 0, 0]); },
};

export const gorge = {
  land: GORGE, name: 'The old headwater', hello: 'So this is where the river used to come from. The wall at the far end is older than anything in the valley.', models: MODELS,
  places: { cliffcup: [4.15, 1.05, .8], wren: [1.1, .7, 1, { fly: 1.45 }], firstdam: [2.1, 1.35, .15], fallwheel: [3.05, 1.75, .3], damnote: [.95, 1.95, .3] },
  reach: { firstdam: 14, wren: 7, fallwheel: 5 }, size: { firstdam: [3, 4, 3], fallwheel: [.6, .5, .9], damnote: [.6, .7, .9], wren: [.3, .25, .2], cliffcup: [.4, .4, .3], headgate: [.7, .6, 1] },

  build({ scene, world, saved, at }) {
    const falls = makeFalls(saved), m = M(), pipes = PIPES(), still = group(scene), { x: DX, y: DY, z: DZ } = DAM, P = (x, y, z) => [DX + x, DY + y, DZ + z];
    // --- The dam
    for (const s of gorgeSolids) {
      if (s.kind === 'dam') { add(still, slab(s.hx * 2, s.y1 - s.y0 - .5, s.hz * 2, .12), m.stone, [s.x, (s.y0 + s.y1 - .5) / 2, s.z]); add(still, slab(s.hx * 2 + .3, .5, s.hz * 2 + .3, .1), m.cap, [s.x, s.y1 - .25, s.z]); }
      else if (s.kind === 'sill') notched(still, s, m, [0, 1, 3]); else if (s.kind === 'notched') notched(still, { ...s, y1: s.y1 - .04 }, m, [0]);       // a little lower than the solid, or its top edge and the dam's would fight over the same height
      else if (s.kind === 'gorgerock') rock(still, { ...s, top: GATE.y + 6 }, m.rock, s.x); else if (s.kind === 'gorgeboulder') rock(still, s, m.rock, s.z);
    }
    for (let y = 1.8; y < 12; y += 2.4) add(still, slab(29.6, .12, .1, .02), m.dark, P(0, y, .5)); for (const x of [-11, -4.6, 4.6, 11]) add(still, loft([[0, 1.1, 1, .12], [12.4, .8, .5, .1]]), m.stone, P(x, 0, .55), [-PI / 2, 0, 0]);
    // The spouts: two for every wheel, in its colour. a and b fall clear of the blocks in front of the dam, the others run down the wall itself.
    const spouts = WHEELS.flatMap((w, i) => [...w.walls].map((id, j) => {
      const q = WALLS[id], long = id === 'a' || id === 'b', x = id === 'c' ? (i === 1 ? -2.7 : 2.7) : long ? q.x + Math.sign(q.x) * -.2 : q.x, wide = id === 'c' ? 5.2 : long ? 4.7 : 3.3, z = long ? 3.1 : 1.15, floor = id === 'a' || id === 'b' ? 0 : id === 'd' ? 4.6 : id === 'e' ? 6.2 : 0;
      add(still, slab(wide + .3, .34, .5, .05), pipes[i], P(x, 12.75, z - .4)); add(still, slab(.7, .3, z + .6, .05), pipes[i], P(x, 12.95, z / 2 - .4)); return { i, j, fall: fallSheet(world, group(scene, P(x, 12.7, z)), wide, 12.7 - floor, { bow: .15 }), at: { x: DX + x, z: DZ + z, y: DY + floor }, wide };
    }));
    const flood = fallSheet(world, group(scene, P(0, 12.7, 3.3)), 3, 12.8, { bow: .4 }); add(still, slab(3.4, .4, 4.2, .08), m.cap, P(0, 12.8, 1.2)); add(still, slab(2.6, .2, 3.9, .03), m.dark, P(0, 12.98, 1.2));
    // Signs on the wheels: which two walls each one waters, drawn as the dam seen from the front
    const wheels = WHEELS.map((w, i) => { const { g, spin } = wheel(scene, { x: DX + w.x, y: DY + w.y, z: DZ + w.z }, m, pipes[i]); return { g, spin, a: falls.wheels[i] * 1.6, at: { id: 'fallwheel', x: DX + w.x, y: DY + w.y + 1.05, z: DZ + w.z } }; });
    // --- On top: the headgate and the writing
    const head = group(scene, P(HEAD.x, HEAD.y, HEAD.z)); add(head, cyl(.55, .75, 1, 8), m.stone, [0, .4, 0]); add(head, cyl(.62, .62, .12, 8), m.cap, [0, .95, 0]); const capstan = group(head, [0, 1.15, 0]); add(capstan, cyl(.2, .3, .5, 8), pipes[0]); for (let i = 0; i < 4; i++) add(capstan, slab(1.7, .09, .1, .02), pipes[0], [0, .1, 0], [0, i * PI / 4, 0]); let lift = falls.open ? 1 : 0;
    const note = group(still, P(STONE.x, STONE.y, STONE.z)); stele(note, 'gorge'); add(note, merge(words(212, 5, .82)), mat('#ffe2a8', { glow: .9, double: true }), [0, 1.2, .245], [-.03, 0, 0]);
    // --- The door in the pass
    const frame = group(still, [GATE.x, GATE.y, GATE.z]); frame.rotation.y = GATE.yaw; for (const s of [-1, 1]) add(frame, slab(.7, GATE.tall + 1, 1.5, .08), m.stone, [s * (GATE.wide + .15), GATE.tall / 2 - .2, 0]); add(frame, slab(GATE.wide * 2 + 1.6, .6, 1.8, .08), m.cap, [0, GATE.tall + .3, 0]);
    const gate = group(scene, [GATE.x, GATE.y, GATE.z]), rings = [0, 1, 2].map(i => mat('#35d9b0', { glow: .7, id: `gorgedoor${i}` })); gate.rotation.y = GATE.yaw; add(gate, slab(GATE.wide * 2, GATE.tall + .3, .4, .05), m.cap, [0, GATE.tall / 2, .1]); [.9, .6, .3].forEach((r, i) => add(gate, new T.TorusGeometry(r, .04, 4, 22), rings[i], [0, 1.75, .31])); add(gate, new T.OctahedronGeometry(.1, 0), rings[2], [0, 1.75, .32]); let ajar = falls.door ? 1 : 0; door.off = falls.door;
    bake(still);
    // --- Water: the lake behind the dam, always, and the pool in front of it once the headgate is open
    const lake = add(scene, new T.PlaneGeometry(24, 13).rotateX(-PI / 2), pondShader(), [0, LAKE.y, LAKE.z - 5.4]), pool = add(scene, new T.CircleGeometry(POOL.r + .4, 30).rotateX(-PI / 2), pondShader(), [POOL.x, POOL.y, POOL.z]), run = add(scene, new T.PlaneGeometry(2.6, 7.4).rotateX(-PI / 2), pondShader(), [0, GORGE.y + .05, -91.2]); let full = falls.open ? 1 : 0;
    // --- Plants. Cliffcups live in the spray; the rest comes back with the water.
    const land = (x, z) => heightAt(x, z), clear = (x, z) => gorgeSolids.every(s => s.type === 'cyl' ? Math.hypot(x - s.x, z - s.z) > s.r + .4 : s.kind === 'gorgerock' || Math.abs(x - s.x) > s.hx + .4 || Math.abs(z - s.z) > s.hz + .4);
    const cups = [...spread(26, 71, r => { const x = (r() - .5) * 25, z = DZ + 1.6 + r() * 6; return clear(x, z) && Math.abs(x) > 2 ? [x, land(x, z) - .02, z, .8 + r() * .7, r() * 6] : null; }), [-5.2, DY + 4.58, DZ + .9, 1, 1], [5.3, DY + 6.18, DZ + .9, 1.1, 2], [5.6, DY + 12.58, DZ - 1.6, 1, 3]]; const sow = sower(scene, PLANTS); sow('cliffcup', cups, CLIFFCUP);
    const round = (n, seed, r0, r1, k) => spread(n, seed, r => { const a = r() * 6.283, d = r0 + (r1 - r0) * r(), x = POOL.x + Math.cos(a) * d, z = POOL.z + Math.sin(a) * d; return clear(x, z) && Math.hypot(x, z + 84) < 15.5 && !(Math.abs(x) < 1.7 && z < POOL.z) ? [x, land(x, z) - .03, z, k + r() * k, r() * 6] : null; });
    const reeds = round(26, 82, 4.3, 5.4, .7), sedge = round(20, 83, 5.2, 7, .7), banks = [['reed', reeds, .7], ['sedge', sedge, .6]].flatMap(([id, list, up]) => list.map(([x, y, z, k]) => ({ id, x, y: y + up * k, z, on: false })));
    const green = [sow('bellfern', round(44, 81, 5.6, 14, .6)), plants(scene, PLANTS.reed, reeds), plants(scene, PLANTS.sedge, sedge), sow('threadgrass', round(16, 84, 7, 14, .8))]; const scrub = sow('thirstbulb', round(14, 85, 6, 14, .7)); green.forEach(g => g.grow(full)); scrub.grow(1 - full * .75);
    // --- Birds that nest behind the falls
    const perch = [...cups.slice(0, 10).map(c => [c[0], c[1] + .02, c[2] + .5]), [-9, DY + 1.17, DZ + 9], [10.5, DY + 1.4, DZ + 12], [-5.2, DY + 4.6, DZ + 2.2], [9, DY + 6.2, DZ + 2.4], [2.6, DY + 12.6, DZ - .4], [-9.5, DY + 12.6, DZ - .4]], wrens = [1, 2, 3].map(i => flitter(scene, 'wren', wren, perch, { seed: i, size: 1.25 })), targets = [...banks, ...sow.targets, ...wrens.map(w => w.target), ...wheels.map(w => w.at), { id: 'firstdam', x: 0, y: DY + 3.4, z: DZ + 1 }, { id: 'damnote', ...((p) => ({ x: p[0], y: p[1], z: p[2] }))(P(STONE.x, STONE.y + 1, STONE.z)) }];
    for (const id in panels) panels[id].holds = () => !falls.wet(id);
    const settle = () => { for (const s of spouts) s.fall.set(!falls.open && falls.wheels[s.i] === s.j); flood.set(falls.open); }; settle();
    const top = { x: DX + HEAD.x, y: DY + HEAD.y + 1.1, z: DZ + HEAD.z };
    return {
      critters: wrens.map(w => w.critter), falls, targets, save: () => falls.save(),
      waterAt: (x, z) => z < DZ - 2.6 && Math.abs(x) < 12 && z > -112 ? LAKE.y : full > .2 && Math.hypot(x - POOL.x, z - POOL.z) < POOL.r ? pool.position.y : -99,
      uses: (game, { me, ui, feel, store } = game) => [
        ...listen('gorge-door', GATE, { out: .32, up: 1.75, wide: .9, isOpen: () => falls.door, onOpen: () => { falls.door = true; ui.tell('The rock heard its tune', 'A whole piece of the hill sinks into the ground. Cold, wet air comes out of the gap.', { sec: 8 }); } }, game),
        ...wheels.map((w, i) => ({ text: 'Turn the wheel', at: w.at, r: 1.9, on: () => !!me.deployed && !falls.open, run() { falls.turn(i); sound.play('gate', { at: w.at }); sound.play('splash', { wait: .5, hard: .7 }); } })),
        { text: 'Open the headgate', only: 'headgate', at: top, r: 2.4, on: () => !!me.deployed && !falls.open, run() { falls.open = true; sound.play('raise', { at: top }); sound.play('healed', { wait: .8 }); feel('love', 6, 1.2); ui.tell('The river has its old bed back', 'All of the lake\'s spare water goes down the middle now, and the walls are dry. Down below, something green has been waiting for this.', { sec: 11 }); store(); } },
      ],
      goal: ({ ui, every }) => falls.open ? ui.log.has('damnote') ? '' : ['Look around on top of the first dam.', () => every('damnote')] : ['Climb the first dam. Water on a wall leaves nothing to hold.', () => [top]],
      update(dt, { clock: t, body, wake }) {
        for (const s of spouts) s.fall.update(dt, !falls.open && falls.wheels[s.i] === s.j); flood.update(dt, falls.open); wheels.forEach((w, i) => { w.a += (falls.wheels[i] * 1.6 - w.a) * (1 - Math.exp(-dt * 4)); w.spin.rotation.y = w.a * 2; });
        const ring = ringing(GATE, dt); if (ring === null || !falls.door) ajar = clamp(ajar + (falls.door ? dt / 2.6 : -1)); door.off = ajar > .7; gate.position.y = GATE.y - smooth(.1, 1, ajar) * (GATE.tall + .5); gate.visible = ajar < 1; shine(rings, ring, falls.door, t);
        lift = clamp(lift + (falls.open ? dt / 2.5 : -1)); capstan.rotation.y = smooth(0, 1, lift) * 7; full = clamp(full + (falls.open ? dt / 9 : -1)); pool.visible = full > 0; pool.position.y = POOL.y - (1 - smooth(0, 1, full)) * .8; run.visible = full > .12; for (const q of [lake, pool, run]) q.material.uniforms.wake.value = wake;
        for (const b of banks) b.on = full > .8; const k = smooth(.25, 1, full); green.forEach((g, i) => g.grow(smooth(i * .1, .7 + i * .1, k))); scrub.grow(1 - k * .75); for (const w of wrens) w.update(dt, t, body);
        const d = Math.hypot(body.x - DX, body.z - DZ); sound.loop('outflow', d < 40 ? 1 - smooth(6, 40, d) : 0);
      },
    };
  },
};
