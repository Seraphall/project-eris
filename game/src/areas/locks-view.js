// The warm spring under the western glacier: the ice stair, its taps, and the last fish of Hoarfell. Where things stand and how the water moves is in locks.js.
import { drawGust } from '../gustview.js';
import { PLANTS } from '../ice/flora.js';
import { heightAt } from '../ice/level.js';
import { blade } from '../living.js';
import { stele, words } from '../hollow/view.js';
import { pondShader } from '../waterworks.js';
import { CHASM, COLUMNS, GALLERY, GUSTS, LOCKS, NOTE, POOL, STEP, TAPS, VENT, columns, lockSolids, makeStair, stand } from './locks.js';
import { T, add, bake, clamp, critter, cyl, fallSheet, group, loft, mat, merge, PI, random, rock, slab, smooth, sound, sower, spread } from './view.js';

const M = () => ({ stone: mat('#5f6978', { rough: .9, rim: .25 }), cap: mat('#aab4c2', { rough: .9, rim: .25 }), dark: mat('#2b3342', { rough: 1, rim: 0 }), copper: mat('#a8745a', { rough: .45, metal: .4, rim: .3 }), ice: mat('#bfe4f7', { rough: .12, metal: .08, rim: .7, glow: .1 }), deep: mat('#7fbfe0', { rough: .15, metal: .08, rim: .5, glow: .12 }), rock: mat('#93a3b8', { rough: .9, rim: .3 }), glyph: mat('#ffb066', { glow: 1.1 }) });
const ball = (r, d = 1) => new T.IcosahedronGeometry(r, d), fan = (n, f) => [...Array(n)].map((_, i) => f(i, i / n * PI * 2));
const LENSLEAF = [
  [merge(fan(6, (i, a) => [blade(.36, .13), [Math.sin(a) * .05, 0, Math.cos(a) * .05], [.85 * Math.cos(a), 0, -.85 * Math.sin(a)]])), '#4d8f86', { double: true, rim: .4 }],
  [merge([[cyl(.014, .02, .34, 5), [0, .17, 0]], [new T.SphereGeometry(.13, 8, 3, 0, PI * 2, PI / 2, PI / 2), [0, .45, 0]]]), '#c96f8e', { double: true, rim: .35 }],
  [ball(.095).translate(0, .46, 0), '#e6f8ff', { rough: .05, glow: .35, rim: .8 }],
];
function glassfin(g) {
  const skin = mat('#d4f0fb', { rough: .1, rim: .9, glow: .12 }), fin = mat('#a9dcf2', { rough: .2, rim: .6, double: true, glow: .1 }), body = group(g, [0, .1, 0]); add(body, loft([[-.24, .03, .05, .01], [-.05, .09, .15, .04], [.12, .08, .13, .035], [.23, .03, .04, .01]]), skin); add(body, ball(.032, 0), mat('#ff5a5a', { glow: 1.1 }), [0, .01, .1]).castShadow = false;
  const tail = group(body, [0, 0, -.22]); for (const s of [-1, 1]) add(tail, blade(.17, .07), fin, [0, 0, 0], [-PI / 2 + s * .6, 0, 0]); add(body, blade(.13, .08), fin, [0, .06, -.02], [-.7, 0, 0]); for (const s of [-1, 1]) { add(body, blade(.13, .05), fin, [s * .035, -.02, .06], [-1.2, 0, s * -1]); add(body, ball(.011, 0), mat('#22303f', { rough: .3 }), [s * .035, .025, .175]); }
  return (t, v, s) => { const go = 1 - (s?.hang || 0) * .85; tail.rotation.y = Math.sin(t * 7) * .5 * go; body.rotation.y = Math.sin(t * 7 + 1) * .1 * go; body.position.y = .1 + Math.sin(t * 1.7) * .015; };
}
// tall: how high it stands
function column(g, m, r, tall) { add(g, cyl(r * .96, r, tall, 9), m.ice, [0, tall / 2, 0]); add(g, cyl(r * .7, r * .75, tall + .02, 7), m.deep, [0, tall / 2, 0]); add(g, new T.TorusGeometry(r * .93, .07, 4, 9), m.deep, [0, tall - .03, 0], [PI / 2, 0, 0]); }
function tap(g, m) { add(g, loft([[-.5, .5, .5, .1], [.75, .36, .36, .07]]), m.stone, [0, 0, 0], [-PI / 2, 0, 0]); add(g, cyl(.24, .28, .16, 8), m.copper, [0, .82, 0]); add(g, merge([[slab(.09, .05, .34, .01), [0, 0, -.06]], [slab(.09, .05, .22, .01), [.065, 0, .1], [0, -.75, 0]], [slab(.09, .05, .22, .01), [-.065, 0, .1], [0, .75, 0]]]), m.glyph, [0, .95, 0]); add(g, cyl(.03, .03, .4, 5), m.copper, [0, .5, .22], [PI / 2, 0, 0]); }
const MODELS = {
  lensleaf(g) { for (const [geo, c, o] of LENSLEAF) add(g, geo, mat(c, o)); }, glassfin,
  icestair(g) { const m = M(); COLUMNS.forEach((c, i) => { const k = group(g, [(c.z) * .55, 0, -(c.x + 93.2) * .45]); column(k, m, .8, [3, 2, 1][i] * .8); add(k, cyl(1.05, 1.15, .25, 9), m.stone, [0, .05, 0]); }); },
  warmtap(g) { tap(g, M()); },
  icenote(g) { stele(g, 'locks'); add(g, merge(words(818, 5, .82)), mat('#ffb066', { glow: .9, double: true }), [0, 1.2, .245], [-.03, 0, 0]); },
};

export const locks = {
  land: LOCKS, name: 'The spring that never froze', hello: 'Something warm is still running under all this ice. Three columns stand at the far end, each one at its own height.', models: MODELS, far: 52,
  places: { lensleaf: [2.85, 1.25, .9], glassfin: [2.9, .8, .7, { fly: .5 }], icestair: [3.05, 1.72, .17], warmtap: [1.6, 1.5, .4], icenote: [2.3, 1.88, .28] },
  reach: { icestair: 10, glassfin: 6, warmtap: 4 }, size: { icestair: [3, 3, 3], lensleaf: [.35, .3, .3], glassfin: [.3, .2, .2], warmtap: [.4, .6, .7], icenote: [.6, .7, .9], springvent: [.8, .7, 1] },

  build({ scene, world, saved, kit }) {
    const state = makeStair(saved), m = M(), still = group(scene), rnd = random(31), F = LOCKS.y;
    // --- The gallery, boulders, taps and pipes
    for (const s of lockSolids) if (s.kind === 'iceboulder') rock(still, s, m.rock, s.x);
    { const g = group(still, [GALLERY.x, F, GALLERY.z]), w = GALLERY.hx * 2, d = GALLERY.hz * 2; add(g, slab(w - .3, GALLERY.top + .7, d - .3, .2), m.rock, [0, GALLERY.top / 2 - .4, 0]); add(g, slab(w, .3, d, .08), m.cap, [0, GALLERY.top - .15, 0]); for (let i = 0; i < 9; i++) add(g, loft([[0, 1.5, .8, .25], [GALLERY.top - .5, 1.1, .4, .15]]), i % 2 ? m.ice : m.stone, [GALLERY.hx - .1, -.3, (i / 8 - .5) * (d - 1.6)], [-PI / 2, 0, PI / 2]); const drips = []; for (let i = 0; i < 26; i++) { const l = .4 + rnd() * 1.3; drips.push([new T.ConeGeometry(.1, l, 5), [GALLERY.hx + .02, GALLERY.top - .3 - l / 2, (rnd() - .5) * (d - .6)], [PI, 0, 0]]); } add(g, merge(drips), m.ice); }
    for (const t of TAPS) { const g = group(still, [t.x, t.y, t.z]); g.rotation.y = t.yaw; tap(g, m); }
    for (const c of COLUMNS) { const g = group(still, [c.x, F, c.z]); add(g, new T.TorusGeometry(c.r + .16, .16, 5, 18), m.stone, [0, .04, 0], [PI / 2, 0, 0]); const a = Math.atan2(c.x + 92.9, c.z || .001), p = group(g, [Math.sin(a) * (c.r + .3), 0, Math.cos(a) * (c.r + .3)]); p.rotation.y = a; add(p, slab(.16, c.most * STEP + .3, .14, .03), m.copper, [0, (c.most * STEP + .3) / 2, 0]); for (let i = 1; i <= c.most; i++) add(p, slab(.42, .07, .18, .01), m.glyph, [0, i * STEP, 0]); }       // a rule beside each column shows how high it can go
    for (const i of [0, 2, 4]) { const t = TAPS[i], q = TAPS[i + 1], d = Math.hypot(q.x - t.x, q.z - t.z); add(still, cyl(.11, .11, d, 6), m.copper, [(t.x + q.x) / 2, F + .12, (t.z + q.z) / 2], [PI / 2, 0, -Math.atan2(q.x - t.x, q.z - t.z)]).rotation.order = 'YXZ'; }
    { const g = group(still, [NOTE.x, NOTE.y, NOTE.z]); g.rotation.y = NOTE.yaw; MODELS.icenote(g); }
    // Ice along both sides of the chasm, and two poles that show where to jump
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const x = s > 0 ? CHASM.x1 + .1 : CHASM.x0 - .1, z = CHASM.z + (i / 6 - .5) * 15 + rnd(), h = 3 + rnd() * 3, y = Math.min(heightAt(x + s * .9, z), 6) - .4; add(still, new T.ConeGeometry(.35 + rnd() * .3, h, 5), m.ice, [x, y - h / 2, z], [PI, 0, 0]); } for (const [x, z] of [[-57.8, -1.3], [-57.8, 2.5], [-73.9, -1.3], [-73.9, 2.3]]) { const y = heightAt(x, z); add(still, cyl(.07, .1, 2.6, 5), m.stone, [x, y + 1, z]); add(still, new T.OctahedronGeometry(.17, 0), m.glyph, [x, y + 2.5, z]); }
    bake(still); for (const g of GUSTS) drawGust(scene, g);
    // --- The columns
    const cols = COLUMNS.map((c, i) => { const g = group(scene, [c.x, 0, c.z], 'icestair'), solid = columns[i], y = stand(state.at[i]); column(g, m, c.r, c.most * STEP + 1); bake(g); return { g, solid, y, tall: c.most * STEP + 1 }; }), stock = q => { q.g.position.y = F + q.y - q.tall; q.solid.y1 = F + q.y; }; cols.forEach(stock);
    // --- The vent on the gallery, and what it lets go
    const vent = group(scene, [VENT.x, VENT.y, VENT.z]); add(vent, cyl(.7, .85, .5, 9), m.stone, [0, .15, 0]); add(vent, cyl(.72, .72, .12, 9), m.copper, [0, .45, 0]); const lid = group(vent, [0, .55, 0]); add(lid, new T.SphereGeometry(.62, 9, 4, 0, PI * 2, 0, PI / 2), m.ice).scale.y = .8; const falls = fallSheet(world, group(scene, [GALLERY.x + GALLERY.hx + .25, F + GALLERY.top - .05, -5.4]), 2.6, GALLERY.top, { bow: .5, a: '#7fd0e0', b: '#f2fbff' }); falls.set(state.open); falls.m.parent.rotation.y = PI / 2;
    const pool = add(scene, new T.CircleGeometry(POOL.r + .3, 28).rotateX(-PI / 2), pondShader(), [POOL.x, POOL.y, POOL.z]), wide = add(scene, new T.CircleGeometry(4.6, 28).rotateX(-PI / 2), pondShader(), [-93.6, F + .06, -7.6]);
    const clear = (x, z, pad = .5) => lockSolids.every(s => s.type === 'cyl' ? Math.hypot(x - s.x, z - s.z) > s.r + pad : s.kind === 'stele' || x > s.x + s.hx + pad), ring = (n, seed, c, r0, r1, k) => spread(n, seed, r => { const a = r() * 6.283, d = r0 + (r1 - r0) * r(), x = c.x + Math.sin(a) * d, z = c.z + Math.cos(a) * d; return Math.hypot(x - LOCKS.x, z) < 14.5 && Math.hypot(x - POOL.x, z - POOL.z) > POOL.r && clear(x, z) ? [x, heightAt(x, z) - .02, z, k * (.7 + r() * .6), r() * 6] : null; });
    const sow = sower(scene, PLANTS); sow('lensleaf', ring(26, 41, POOL, POOL.r + .15, POOL.r + 2.6, 1.2), LENSLEAF); sow('hearthmoss', ring(16, 42, POOL, POOL.r + .2, POOL.r + 3, .9)); sow('frostlace', ring(24, 43, LOCKS, 5, 14, 1)); const middle = { x: -86, z: 0 }, late = [sow('hearthmoss', ring(34, 44, middle, 0, 12, 1)), sow('lensleaf', ring(40, 45, middle, 1, 12, 1.2), LENSLEAF), sow('wakebloom', ring(22, 46, middle, 1, 12, 1))]; late.forEach(g => g.grow(state.open ? 1 : 0));
    // --- Glassfins: seven that circle in the pool, and now and then one leaps
    const fish = [...Array(7)].map((_, i) => { const g = group(scene, [0, 0, 0], 'glassfin'), pose = glassfin(g); g.scale.setScalar(1.3); return { g, pose, a: { id: 'glassfin', x: 0, y: 0, z: 0, on: true }, u: i * .9, r: 1 + (i % 4) * .6, s: (i % 2 ? 1 : -1) * (.35 + (i % 3) * .1), leap: 2 + i * 2.3, k: 1 }; });
    let k = state.open ? 1 : 0, told = false; const ends = { x: VENT.x, y: VENT.y + .7, z: VENT.z };
    return {
      critters: fish.map(f => critter(f, f.a, f, { within: (x, z) => Math.hypot(x - POOL.x, z - POOL.z) < POOL.r })),
      state, save: () => state.save(), targets: [...TAPS.map(t => ({ id: 'warmtap', x: t.x, y: t.y + .95, z: t.z })), ...COLUMNS.map((c, i) => ({ id: 'icestair', get x() { return c.x + c.r * .8; }, get y() { return F + Math.min(1.6, cols[i].y); }, z: c.z })), { id: 'icenote', x: NOTE.x, y: NOTE.y + 1, z: NOTE.z }, ...sow.targets, ...fish.map(f => f.a)],
      waterAt: (x, z) => Math.hypot(x - POOL.x, z - POOL.z) < POOL.r + .1 ? POOL.y : -99,
      uses: ({ me, ui, feel, store, kit }) => [
        ...TAPS.map(t => ({ text: 'Warm the tap', get move() { return kit.has('heat') ? 'heat' : 'attempt'; }, at: { x: t.x, y: t.y + .95, z: t.z }, r: 1.5, on: () => !!me.deployed && cols.every((q, i) => Math.abs(q.y - stand(state.at[i])) < .05), run() {
          if (!kit.has('heat')) { sound.play('fizzle', { gain: .4 }); feel('confused', 2.6, .5); ui.tell('Frozen shut', 'ERIS holds the tap in both hands for a while. Nothing. It needs something that is really hot.', { sec: 8 }); return; }
          const n = state.pour(t.from, t.to); sound.play(n ? 'ember' : 'locked', { at: t }); if (n) sound.play('gate', { at: t, wait: .3 }); if (!told) { told = true; ui.tell(n ? 'Water moves under the ice' : 'Nothing moves', n ? 'One column sinks and another one rises. It runs until the first is empty, or the second can go no higher.' : 'Either there is no water on this side, or the other column is as high as it can go.', { sec: 9 }); } if (n) store();
        } })),
        { text: 'Open the vent', only: 'springvent', at: ends, r: 2.2, on: () => !!me.deployed && !state.open, run() { state.open = true; sound.play('raise', { at: ends }); sound.play('healed', { wait: .8 }); feel('love', 6, 1.2); ui.tell('The spring runs over', 'Warm water goes down the front of the gallery and out across the floor. It has been waiting to do that for a very long time.', { sec: 11 }); store(); } },
      ],
      goal: ({ ui, every }) => state.open ? ui.log.has('icenote') ? '' : ['Look around on the gallery.', () => every('icenote')] : ['Share the water between the columns, so that they make a stair up to the gallery.', () => TAPS],
      update(dt, { clock: t, wake }) {
        cols.forEach((q, i) => { const d = stand(state.at[i]) - q.y; if (Math.abs(d) > .001) { q.y += Math.sign(d) * Math.min(Math.abs(d), dt * 1.5); stock(q); } });
        k = clamp(k + (state.open ? dt / 6 : -1)); falls.update(dt, state.open); lid.position.y = .55 - smooth(0, .3, k) * .6; wide.visible = k > .1; wide.scale.setScalar(Math.max(.01, smooth(.1, 1, k))); late.forEach((g, i) => g.grow(smooth(.15 + i * .1, .75 + i * .1, k))); for (const q of [pool, wide]) q.material.uniforms.wake.value = wake;
        for (const f of fish) { if (f.play) continue; f.u += dt * f.s * (1 + .4 * Math.sin(t * .7 + f.r * 5)); if ((f.leap -= dt) < 0) { f.leap = 7 + Math.random() * 14; f.k = 0; sound.play('glassfin', { at: f.a, reach: 14 }); } f.k = Math.min(1, f.k + dt / 1.1); const up = Math.sin(f.k * PI), a = f.a; a.x = POOL.x + Math.sin(f.u) * f.r; a.z = POOL.z + Math.cos(f.u) * f.r; a.y = POOL.y - .42 + up * 1.25; f.g.position.set(a.x, a.y, a.z); f.g.rotation.set(f.k < 1 ? -Math.cos(f.k * PI) * .9 : 0, f.u + (f.s > 0 ? PI / 2 : -PI / 2), 0, 'YXZ'); f.pose(t + f.r * 9); }
      },
    };
  },
};
