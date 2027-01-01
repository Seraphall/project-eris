// The deep gardens: walls on the sea floor, currents between them, and eels that ride along. Where things stand and how the currents turn is in deep.js.
import { PLANTS } from '../city/flora.js';
import { heightAt } from '../city/level.js';
import { blade } from '../living.js';
import { onStone, stele, words } from '../hollow/view.js';
import { DEEP, DOORS, HEART, NOTE, PLUG, WHEELS, deepSolids, flow, makeCurrents, plug } from './deep.js';
import { T, add, bake, clamp, critter, cyl, ease, group, loft, mat, merge, PI, random, rock, shader, slab, smooth, sound, sower, spread, wheel } from './view.js';

const M = () => ({ stone: mat('#5f7378', { rough: .9, rim: .2 }), cap: mat('#a9b8b2', { rough: .9, rim: .2 }), dark: mat('#26343a', { rough: 1, rim: 0 }), rock: mat('#6b7f82', { rough: .95, rim: .2 }), ice: mat('#a9d8f2', { rough: .12, metal: .08, rim: .7, glow: .12 }), brass: mat('#b8975a', { rough: .45, metal: .4, rim: .3 }) });
// A colour for every door. The one that nothing turns around is grey.
const TINTS = ['#ffb45e', '#63e0c8', '#b79bff', '#ff8f86', '#93a5a6', '#a7e06a'], glow = i => mat(TINTS[i], { glow: i === 4 ? .3 : .95 });
const ball = (r, d = 1) => new T.IcosahedronGeometry(r, d), fan = (n, f) => [...Array(n)].map((_, i) => f(i, i / n * PI * 2));
const TIDELACE = [
  [merge([[cyl(.05, .09, .5, 6), [0, .25, 0]], ...[-1.05, -.7, -.35, 0, .35, .7, 1.05].map((a, i) => [cyl(.012, .028, 1.05 - Math.abs(a) * .25, 4), [Math.sin(a) * .5, .45 + Math.cos(a) * .5, 0], [0, 0, -a]])]), '#d8708c', { sway: .06, rim: .3 }],
  [merge([.42, .66, .9].map(r => [new T.TorusGeometry(r, .018, 3, 12, 2.3), [0, .45, 0], [0, 0, (PI - 2.3) / 2]])), '#ffb3a0', { sway: .06, rim: .4, glow: .25 }],
];
function drifteel(g) {
  const skin = mat('#e8d27a', { rough: .5, rim: .5 }), band = mat('#4f6f8c', { rough: .5, rim: .4 }), segs = [...Array(8)].map((_, i) => { const s = group(g); add(s, ball(.1 - Math.abs(i - 2) * .009), i % 2 ? band : skin).scale.set(.8, 1, 1.5); return s; }); const head = segs[0]; for (const s of [-1, 1]) add(head, ball(.02, 0), mat('#1d2a33', { rough: .3 }), [s * .055, .035, .09]); add(segs[7], blade(.2, .08), skin, [0, 0, -.04], [-PI / 2, 0, 0]);
  const mouth = group(head, [0, -.02, .1]); add(mouth, ball(.075), mat('#7a3f4a', { rough: .8 })).scale.set(.95, 1, .7);
  return (t, v, q) => { mouth.visible = q?.gape > .05; mouth.scale.setScalar(.4 + .6 * (q?.gape || 0)); head.scale.set(.8, 1 + .25 * (q?.gape || 0), 1.5); let x = 0, z = .55; segs.forEach((s, i) => { const yaw = Math.cos(t * 3 - i * .75) * (.12 + i * .06); s.position.set(x, Math.sin(t * 1.3 - i * .4) * .03, z); s.rotation.y = yaw; const far = .15 - Math.max(0, i - 4) * .012; x -= Math.sin(yaw) * far; z -= Math.cos(yaw) * far; }); };       // every piece follows from the one before it
}
function gate(g, m, i, wide = 1.6, tall = 3.7) { for (const s of [-1, 1]) add(g, slab(.5, tall + .4, 1.3, .08), m.cap, [s * (wide + .1), tall / 2, 0]); add(g, slab(wide * 2 + 1.1, .55, 1.4, .08), m.cap, [0, tall + .3, 0]); add(g, new T.TorusGeometry(wide - .15, .07, 4, 20, PI), glow(i), [0, tall - wide + .05, .5]); add(g, new T.TorusGeometry(wide - .15, .07, 4, 20, PI), glow(i), [0, tall - wide + .05, -.5]); }
const ARROW = () => merge([[slab(.16, .1, 1.3, .02), [0, 0, 0]], [slab(.16, .1, .62, .02), [.18, 0, .45], [0, -.75, 0]], [slab(.16, .1, .62, .02), [-.18, 0, .45], [0, .75, 0]]]);
function heart(g, m) { add(g, cyl(.95, 1.2, .5, 10), m.stone, [0, .1, 0]); add(g, cyl(.8, .8, .14, 10), m.cap, [0, .42, 0]); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; add(g, loft([[.3, .2, .16, .04], [1.4, .16, .12, .03, .28], [2.3, .1, .08, .02, .05]]), m.brass, [Math.sin(a) * .62, 0, Math.cos(a) * .62], [-PI / 2, 0, a]); } add(g, new T.TorusGeometry(.5, .06, 5, 18), m.brass, [0, 2.2, 0], [PI / 2, 0, 0]); }
const MODELS = {
  tidelace(g) { for (const [geo, c, o] of TIDELACE) add(g, geo, mat(c, o)); }, drifteel,
  currentgate(g) { const m = M(); gate(g, m, 1); add(g, ARROW(), glow(1), [0, 4.25, 0]); add(g, slab(3.2, .2, 1.8, .05), m.stone, [0, .02, 0]); },
  stillheart(g) { heart(g, M()); add(g, ball(.42), mat('#8dfff0', { glow: .9 }), [0, 1.35, 0]); },
  deepnote(g) { stele(g, 'deep'); add(g, merge(words(277, 5, .82)), mat('#8dfff0', { glow: .9, double: true }), ...onStone(1.2)); },
};

export const deep = {
  land: DEEP, name: 'The deep gardens', hello: 'Something is growing down here in rows. The water moves on its own, in through one door and out through the next.', models: MODELS, far: 46,
  reach: { currentgate: 8, drifteel: 6.5, stillheart: 5, tidelace: 5 }, size: { currentgate: [2, 2.4, 2], stillheart: [1.1, 1.2, 1.3], tidelace: [.8, .7, .7], drifteel: [.6, .25, .25], deepnote: [.6, .7, .9], 'deep-ice': [1.8, 1.8, 2], 'deep-ice-shut': [1.8, 1.8, 2] },

  build({ scene, saved }) {
    const state = makeCurrents(saved), m = M(), still = group(scene), rnd = random(63), F = DEEP.y; flow.state = state;
    // --- Walls, gates, wheels and the heart
    for (const s of deepSolids) if (s.kind === 'deeprock') rock(still, s, m.rock, s.x); else if (s.kind === 'deepwall') { const g = group(still, [s.x, 0, s.z]); g.rotation.y = s.yaw; const h = s.y1 - s.y0; add(g, slab(s.hx * 2, h, s.hz * 2, .06), m.stone, [0, s.y0 + h / 2, 0]); add(g, slab(s.hx * 2 + .05, .35, s.hz * 2 + .25, .05), m.cap, [0, s.y1 - .1, 0]); for (let y = F + 4.3; y < s.y1 - 1; y += 4.2) add(g, slab(s.hx * 2 + .02, .22, s.hz * 2 + .12, .03), m.cap, [0, y, 0]); }
    { const g = group(still, [PLUG.x, F, PLUG.z]); g.rotation.y = PLUG.yaw; for (let i = 0; i < 6; i++) add(g, loft([[PLUG.tall - .2 + rnd() * .3, 2.4, 3, .5], [12, 2.6, 3.4, .6], [21, 1.6, 2, .5]]), m.rock, [(i / 5 - .5) * 7.4, 0, (rnd() - .5) * .5], [-PI / 2, 0, 0]); for (const s of [-1, 1]) add(g, slab(.9, PLUG.tall + .6, 2.6, .12), m.cap, [s * 2.75, PLUG.tall / 2 - .1, 0]); }
    DOORS.forEach((d, i) => { const g = group(still, [d.x, F, d.z]); g.rotation.y = d.yaw; gate(g, m, i); add(g, slab(3.2, .16, 1.8, .04), m.dark, [0, 0, 0]); });
    const wheels = WHEELS.map((w, i) => { const { g, spin } = wheel(scene, w, m, m.brass); g.rotation.y = Math.atan2(DEEP.x - w.x, DEEP.z - w.z); w.turns.forEach((k, j) => { const x = (j - (w.turns.length - 1) / 2) * .34; add(still, ball(.13, 0), glow(k), [w.x + Math.cos(g.rotation.y) * x + Math.sin(g.rotation.y) * .4, F + .5, w.z - Math.sin(g.rotation.y) * x + Math.cos(g.rotation.y) * .4]); }); return { spin, a: 0, to: 0, at: { x: w.x, y: F + 1.05, z: w.z } }; });
    { const g = group(still, [HEART.x, F, HEART.z]); heart(g, m); const n = group(still, [NOTE.x, F, NOTE.z]); n.rotation.y = NOTE.yaw; MODELS.deepnote(n); }
    for (const [x, z] of [[16.6, -57], [12.4, -59], [13.8, -64.4]]) { const y = heightAt(x, z); add(still, loft([[-.5, .5, .5, .08], [1.1, .34, .34, .06]]), m.stone, [x, y, z], [-PI / 2, 0, 0]); add(still, new T.OctahedronGeometry(.24, 0), glow(1), [x, y + 1.4, z]); }
    bake(still); const core = mat('#8dfff0', { glow: .9, id: 'stillheart' }), beat = add(scene, ball(.42), core, [HEART.x, F + 1.35, HEART.z]); beat.castShadow = false;
    const lump = group(scene, [PLUG.x, F, PLUG.z]); lump.rotation.y = PLUG.yaw; for (let i = 0; i < 7; i++) add(lump, loft([[-.4, 1.5, 1.4, .3], [2.4 + rnd(), 1.4, 1.5, .3], [4 + rnd() * .5, .9, .9, .2]]), m.ice, [(i / 6 - .5) * 4.2, 0, (rnd() - .5) * .7], [-PI / 2, 0, 0]); bake(lump); let melt = state.open ? 1 : 0; plug.off = state.open;
    // --- Currents: an arrow on top of each gate, and streaks through it
    const arrows = DOORS.map((d, i) => { const g = add(scene, ARROW(), glow(i), [d.x, F + 4.25, d.z]); g.rotation.y = d.yaw + (state.back[i] ? PI : 0); return g; }), sv = []; for (let i = 0; i < 40; i++) { const x = (rnd() - .5) * 2.7, y = .25 + rnd() * 3, o = rnd(); sv.push(x, y, o, x, y, o + .1); }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(sv, 3)); const streaks = DOORS.map((d, i) => { const u = { push: { value: 1 }, run: { value: rnd() }, c: { value: new T.Color(TINTS[i]).lerp(new T.Color('#ffffff'), .55) } }, l = new T.LineSegments(sg, shader('uniform float run,push;varying float k;void main(){float s=fract(position.z+run),z=(s-.45)*8.;k=smoothstep(0.,.2,s)*smoothstep(1.,.7,s)*push;vec3 p=vec3(position.x*(1.+.18*abs(z)*.4),position.y,z);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', 'varying float k;uniform vec3 c;void main(){if(k<.02)discard;gl_FragColor=vec4(c,k*.75);}', u)); l.position.set(d.x, F, d.z); l.rotation.y = d.yaw + (state.back[i] ? PI : 0); l.frustumCulled = false; scene.add(l); return { l, u }; });
    // --- Gardens, in rows round the middle
    const clear = (x, z) => deepSolids.every(s => s.type === 'cyl' ? Math.hypot(x - s.x, z - s.z) > s.r + .5 : s.kind !== 'deepwall' && s.kind !== 'stele' || (() => { const dx = x - s.x, dz = z - s.z, c = Math.cos(s.yaw), n = Math.sin(s.yaw); return Math.abs(dx * c - dz * n) > s.hx + .5 || Math.abs(dx * n + dz * c) > s.hz + .5; })()) && DOORS.every(d => Math.hypot(x - d.x, z - d.z) > 3.2);
    const rows = (list, seed, n, k) => spread(n, seed, r => { const a = r() * 6.283, d = list[Math.floor(r() * list.length)] + (r() - .5) * .5, x = DEEP.x + Math.sin(a) * d, z = DEEP.z + Math.cos(a) * d; return clear(x, z) ? [x, heightAt(x, z) - .03, z, k * (.7 + r() * .6), a + (r() - .5) * .3] : null; });
    const sow = sower(scene, PLANTS); sow('tidelace', rows([7.2, 9.4, 16.4], 71, 46, 1.15), TIDELACE); sow('tileweed', rows([8.2, 13.2, 16.8], 72, 40, 1)); sow('cupcoral', rows([6.4, 10.4, 17], 73, 26, 1)); const late = [sow('tidelace', rows([6.6, 8.8, 13, 15.6], 74, 60, 1.3), TIDELACE), sow('sillbloom', rows([7.6, 9.9, 14, 16], 75, 50, 1.1))]; late.forEach(g => g.grow(state.still ? 1 : 0));
    // --- Eels go round through the four gates between the gardens. One that passes ERIS slows down while ERIS stands still, long enough to be scanned.
    const eels = [...Array(5)].map((_, i) => { const g = group(scene, [0, 0, 0], 'drifteel'), pose = drifteel(g); g.scale.setScalar(1.5); return { g, pose, a: { id: 'drifteel', x: 0, y: 0, z: 0, on: true }, u: i * 1.257, r: 11.4 + (i % 3 - 1) * .45, y: 1.3 + i % 2 * .9, pace: 1, call: 4 + i * 5 }; });
    let k = state.still ? 1 : 0, met = false; const ice = { x: PLUG.x + Math.sin(PLUG.yaw) * 1.2, y: F + 1.4, z: PLUG.z + Math.cos(PLUG.yaw) * 1.2 }, middle = { x: HEART.x, y: F + 1.4, z: HEART.z };
    // Where one is on its round, so many seconds from now
    let rate = .3, now = 0; const drift = (e, sec = 0) => { const u = e.u + sec * rate * e.pace, r = e.r + Math.sin(u * 4) * .3; return { x: DEEP.x + Math.sin(u) * r, y: F + e.y + Math.sin((now + sec) * .8 + e.r) * .25, z: DEEP.z + Math.cos(u) * r, yaw: u + PI / 2 }; };
    return {
      critters: eels.map(e => critter(e, e.a, e, { ride: sec => drift(e, sec), skip(sec) { e.u += sec * rate * e.pace; now += sec; } })),
      state, save: () => state.save(), targets: [...DOORS.map(d => ({ id: 'currentgate', x: d.x, y: F + 2.6, z: d.z })), { id: 'stillheart', x: HEART.x, y: F + 1.4, z: HEART.z }, { id: 'deepnote', x: NOTE.x, y: F + 1, z: NOTE.z }, ...sow.targets, ...eels.map(e => e.a)],
      uses: ({ me, ui, feel, store, kit }) => [
        { text: 'Melt the ice', only: 'deep-ice', at: ice, r: 3.2, on: () => kit.has('heat') && !state.open, run() { state.open = true; sound.play('melt', { at: ice }); feel('happy', 3, .8); ui.tell('The way is open', 'The ice goes all at once, and the water behind it starts to move, as if it had been holding its breath.', { sec: 8 }); store(); } },
        { text: 'Try the ice', only: 'deep-ice-shut', at: { ...ice }, r: 3.2, on: () => !kit.has('heat') && !state.open, run() { sound.play('knock', { at: ice }); feel('confused', 2.6, .5); ui.tell('Old ice', 'Blue ice from Hoarfell, wedged into a gap in the rock. Something behind it is humming. It would take a steady heat, held close.', { sec: 8 }); } },
        ...wheels.map((w, i) => ({ text: 'Turn the wheel', at: w.at, r: 2, on: () => !!me.deployed && !state.still, run() { state.turn(i); w.to += PI / 2; sound.play('sluice', { at: w.at, pitch: 1.3 }); if (!met) { met = true; ui.tell('The water turns around', 'The current runs the other way now in every gate that has one of this wheel\'s colours.', { sec: 8 }); } store(); } })),
        { text: 'Slow the heart', only: 'stillheart', at: middle, r: 2.6, on: () => !!me.deployed && !state.still, run() { state.still = true; sound.play('winddown', { at: middle }); sound.play('healed', { wait: 1 }); feel('love', 6, 1.4); ui.tell('The water slows down', 'The heart settles into a slower beat. The currents still move, but gently now, and ERIS can swim either way. All around, the gardens open up.', { sec: 11 }); store(); } },
      ],
      goal: ({ ui, every }) => state.still ? ui.log.has('deepnote') ? '' : ['Look around in the room in the middle.', () => every('deepnote')] : ['Ride the currents to the room in the middle. The wheels turn some of them around.', () => [middle]],
      update(dt, { clock: t, body }) {
        melt = clamp(melt + (state.open ? dt / 2 : -1)); plug.off = melt > .4; lump.visible = melt < 1; lump.scale.set(1 - melt * .3, Math.max(.01, 1 - smooth(0, 1, melt)), 1 - melt * .3); k = clamp(k + (state.still ? dt / 5 : -1));
        streaks.forEach(({ l, u }, i) => { const to = DOORS[i].yaw + (state.back[i] ? PI : 0); arrows[i].rotation.y = ease(arrows[i].rotation.y, to, dt, 4); if (Math.abs(l.rotation.y - to) > .01) { u.push.value = Math.max(0, u.push.value - dt * 3); if (!u.push.value) l.rotation.y = to; } else u.push.value += ((1 - k * .55) - u.push.value) * Math.min(1, dt * 2); u.run.value += dt * (.95 - k * .75); });
        wheels.forEach(w => { w.a += (w.to - w.a) * (1 - Math.exp(-dt * 3)); w.spin.rotation.y = w.a; }); const b = Math.max(0, Math.sin(t * (3.4 - k * 2))) ** 3; beat.scale.setScalar(1 + b * .18); core.emissiveIntensity = .5 + b * .7; late.forEach((g, i) => g.grow(smooth(i * .2, .7 + i * .2, k)));
        for (const e of eels) { rate = .3 - k * .12; if (e.play) continue; const a = e.a, looks = Math.hypot(a.x - body.x, a.z - body.z) < 4 && Math.hypot(body.vx, body.vz) < .6; e.pace += ((looks ? .15 : 1) - e.pace) * (1 - Math.exp(-dt * 4)); e.u += dt * rate * e.pace; now = t; const p = drift(e); Object.assign(a, { x: p.x, y: p.y, z: p.z }); e.g.position.set(a.x, a.y, a.z); e.g.rotation.y = p.yaw; e.pose(t + e.u * 3); if ((e.call -= dt) < 0) { e.call = 10 + Math.random() * 16; sound.play('drifteel', { at: a, reach: 15 }); } }
      },
    };
  },
};
