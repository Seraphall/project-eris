// The wind rings: sails, streaks of wind that show how far it gets, and the rays that ride on it. Where things stand and how the rings turn is in rings.js.
import { drawGust } from '../gustview.js';
import { heightAt, open } from '../sky/level.js';
import { PLANTS } from '../sky/flora.js';
import { blade } from '../living.js';
import { onStone, stele, words } from '../hollow/view.js';
import { doorKey, lasts, postTune } from '../hearing.js';
import { BLOWS, DIAL, FUNNEL, GUSTS, HOOPS, LIFT, NEST, NOTE, PERCH, PLACES, POSTS, RINGS, angle, makeRings, riseLift, turnSails } from './rings.js';
import { T, add, bake, clamp, critter, cyl, group, loft, mat, merge, PI, random, shader, slab, smooth, sound, sower, spread, tint } from './view.js';

const M = () => ({ stone: mat('#7a7290', { rough: .9, rim: .25 }), cap: mat('#b3abc4', { rough: .9, rim: .25 }), dark: mat('#3a3350', { rough: 1, rim: 0 }), brass: mat('#c49a58', { rough: .45, metal: .4, rim: .3 }), glyph: mat('#ffcf7a', { glow: 1.1 }), cloth: ['#e8896b', '#f0c26a', '#7fb7c9'].map(c => mat(c, { rough: .85, rim: .35, double: true })) });
const ball = (r, d = 1) => new T.IcosahedronGeometry(r, d), fan = (n, f) => [...Array(n)].map((_, i) => f(i, i / n * PI * 2));
const WHISTLE = [
  [merge(fan(7, (i, a) => [cyl(.022, .03, .5 + (i * 37 % 7) * .09, 5), [Math.sin(a) * .09, (.5 + (i * 37 % 7) * .09) / 2, Math.cos(a) * .09], [.12 * Math.cos(a), 0, -.12 * Math.sin(a)]])), '#c9d989', { sway: .1, rim: .35 }],
  [merge(fan(7, (i, a) => { const h = .5 + (i * 37 % 7) * .09; return [new T.CylinderGeometry(.04, .022, .09, 6, 1, true), [Math.sin(a) * (.09 + h * .06), h, Math.cos(a) * (.09 + h * .06)], [.12 * Math.cos(a), 0, -.12 * Math.sin(a)]]; })), '#f08a9b', { sway: .1, double: true, rim: .3 }],
];
// A curved sail between two poles, facing out
function sail(w, h = 3.1) { const g = new T.PlaneGeometry(w * .94, h * .8, 5, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .26 * Math.cos(p.getX(i) / w * PI) * Math.cos(p.getY(i) / h * PI * .8) - .06); g.computeVertexNormals(); return g; }
const frame = (w, h = 3.2) => [...[-1, 1].map(s => [cyl(.05, .07, h, 5), [s * w / 2, h / 2, 0]]), [cyl(.035, .035, w, 5), [0, h - .12, 0], [0, 0, PI / 2]], [cyl(.035, .035, w, 5), [0, .42, 0], [0, 0, PI / 2]]];
function hoopray(g) {
  const skin = mat('#6f86d8', { rough: .7, rim: .45, double: true }), pale = mat('#f6e6c8', { rough: .8, rim: .3, double: true }), body = group(g, [0, 0, 0]); add(body, loft([[-.22, .06, .04, .015], [-.02, .15, .08, .03], [.16, .11, .06, .025], [.24, .05, .03, .01]]), skin); add(body, slab(.13, .02, .24, .008), pale, [0, -.04, .02]);
  const wings = [-1, 1].map(s => { const w = group(body, [s * .06, 0, .02]), q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute([0, 0, .16, s * .42, .02, -.02, 0, 0, -.16, 0, 0, .16, s * .24, .01, .14, s * .42, .02, -.02], 3)); q.computeVertexNormals(); add(w, q, skin); return w; });
  const tail = group(body, [0, 0, -.22]); add(tail, cyl(.008, .014, .4, 4), skin, [0, 0, -.2], [PI / 2, 0, 0]); add(tail, new T.TorusGeometry(.07, .014, 4, 10), pale, [0, 0, -.46], [PI / 2, 0, 0]); for (const s of [-1, 1]) add(body, ball(.017, 0), mat('#2a2440', { rough: .3 }), [s * .046, .022, .18]);
  return (t, v, s) => { const beat = 1 - (s?.glide || 0); wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (Math.sin(t * 3.2) * .38 * beat + (1 - beat) * .1); }); tail.rotation.y = Math.sin(t * 2.1) * .35; };
}
function post(g, m, turns) { add(g, loft([[-.5, .6, .6, .1], [.2, .5, .5, .08], [1.5, .34, .34, .06]]), m.stone, [0, 0, 0], [-PI / 2, 0, 0]); const f = group(g, [0, 1.55, 0]); add(f, cyl(.46, .46, .1, 14), m.cap, [0, .3, 0], [PI / 2 - .5, 0, 0]); HOOPS.forEach((h, i) => add(f, new T.TorusGeometry(.13 + i * .12, turns.includes(i) ? .032 : .012, 4, 18), turns.includes(i) ? m.glyph : m.dark, [0, .33, .055], [-.5, 0, 0])); }
const MODELS = {
  whistlegrass(g) { for (const [geo, c, o] of WHISTLE) add(g, geo, mat(c, o)); }, hoopray,
  windring(g) { const m = M(), poles = [], cloth = []; for (let k = 1; k < PLACES; k++) { const a = k / PLACES * PI * 2, at = [Math.sin(a) * 2, 0, Math.cos(a) * 2]; for (const [geo, p, r = [0, 0, 0]] of frame(1.25, 1.8)) { const q = geo.clone().rotateZ(r[2]).translate(...p); poles.push([q, at, [0, a, 0]]); } cloth.push([sail(1.25, 1.8), [at[0], .95, at[2]], [0, a, 0]]); } add(g, merge(poles), m.brass); add(g, merge(cloth), m.cloth[0]); add(g, new T.TorusGeometry(2, .09, 4, 28), m.cap, [0, .05, 0], [PI / 2, 0, 0]); },
  ringpost(g) { post(g, M(), [0, 1]); },
  nestnote(g) { stele(g, 'rings'); add(g, merge(words(951, 5, .82)), mat('#ffcf7a', { glow: .9, double: true }), ...onStone(1.2)); },
};

export const rings = {
  land: RINGS, name: 'The wind rings', hello: 'The wind blows straight at this island, and stops. Three rings of sails stand in its way, one inside the other.', models: MODELS, far: 78,
  reach: { windring: 10, hoopray: 8, ringpost: 4 }, size: { windring: [2.4, 2, 2], whistlegrass: [.4, .5, .5], hoopray: [.45, .25, .25], ringpost: [.5, .8, 1], nestnote: [.6, .7, .9] },

  build({ scene, saved }) {
    const state = makeRings(saved), m = M(), still = group(scene), rnd = random(17), F = DIAL.y;
    // --- Floor, funnel, posts, writing, and wind vanes beside the rising air
    add(still, new T.CylinderGeometry(1.5, 1.7, .16, 18), m.dark, [DIAL.x, F + .02, DIAL.z]); add(still, new T.TorusGeometry(1.7, .16, 5, 18), m.cap, [DIAL.x, F + .06, DIAL.z], [PI / 2, 0, 0]); for (const h of HOOPS) for (const d of [-.32, .32]) add(still, new T.TorusGeometry(h.r + d, .05, 3, 48), m.cap, [DIAL.x, F + .03, DIAL.z], [PI / 2, 0, 0]);
    { const g = group(still, [FUNNEL.x, F, FUNNEL.z]); g.rotation.y = BLOWS; for (const s of [-1, 1]) add(g, loft([[-.5, .9, .9, .15], [4, .5, .6, .1]]), m.stone, [s * 1.7, 0, 0], [-PI / 2, 0, 0]); add(g, new T.TorusGeometry(1.55, .16, 5, 20), m.brass, [0, 2.1, 0]); add(g, slab(4.2, .4, .8, .08), m.cap, [0, 4.1, 0]); add(g, merge([[slab(.14, .06, 1.6, .01), [0, .05, -1.6]], [slab(.14, .06, .7, .01), [.2, .05, -2.2], [0, .75, 0]], [slab(.14, .06, .7, .01), [-.2, .05, -2.2], [0, -.75, 0]]]), m.glyph); }
    for (const p of POSTS) { const g = group(still, [p.x, F, p.z]); g.rotation.y = p.yaw; post(g, m, p.turns); }
    { const g = group(still, [NOTE.x, NOTE.y, NOTE.z]); g.rotation.y = NOTE.yaw; MODELS.nestnote(g); }
    for (const q of GUSTS) for (let k = 0; k < 6; k++) { const a = k * PI / 3, x = q.x + Math.sin(a) * (q.r + .3), z = q.z + Math.cos(a) * (q.r + .3), y = heightAt(x, z); if (y > -20) add(still, slab(.5, .3, .34, .06), k % 2 ? m.stone : m.cap, [x, y + .05, z], [0, a, 0]); }
    bake(still); for (const g of GUSTS) drawGust(scene, g); const lift = drawGust(scene, LIFT);
    // --- The rings
    const hoops = HOOPS.map((h, i) => { const g = group(scene, [DIAL.x, F, DIAL.z], 'windring'), poles = [], cloth = []; for (let k = 1; k < PLACES; k++) { const a = k / PLACES * PI * 2, at = [Math.sin(a) * h.r, 0, Math.cos(a) * h.r]; for (const [geo, p, r = [0, 0, 0]] of frame(h.w)) { const q = geo.clone().rotateZ(r[2]).translate(...p); poles.push([q, at, [0, a, 0]]); } cloth.push([sail(h.w), [at[0], 1.7, at[2]], [0, a, 0]]); } add(g, merge(poles), m.brass); add(g, merge(cloth), m.cloth[i]); add(g, new T.TorusGeometry(h.r, .12, 4, 48), m.stone, [0, .05, 0], [PI / 2, 0, 0]); add(g, new T.OctahedronGeometry(.22, 0), m.glyph, [0, .3, h.r]); return { g, at: state.at[i] }; }), lay = i => { hoops[i].g.rotation.y = angle(hoops[i].at, 0); turnSails(i, hoops[i].at); }; hoops.forEach((_, i) => lay(i));
    // --- Wind, as streaks that run from the funnel to the first sail in the way
    const n = 46, v = []; for (let i = 0; i < n; i++) { const o = rnd(), x = (rnd() - .5) * 2.2, y = .5 + rnd() * 2.4; v.push(x, y, o, x, y, o + .07); } const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(v, 3)); const reach = { value: 3 }, wind = new T.LineSegments(wg, shader(`uniform float uTime,reach;varying float k;void main(){float s=fract(position.z-uTime*.0+uTime*.55),d=s*13.;k=smoothstep(0.,.6,d)*smoothstep(reach,reach-.8,d);vec3 p=vec3(position.x*(1.-.25*s)+sin(d*.9+position.y*3.)*.12,position.y+sin(d*1.3+position.x*5.)*.1,-d);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`, 'varying float k;uniform vec3 uTint;void main(){if(k<.02)discard;gl_FragColor=vec4(vec3(1.)*(.5+.5*uTint),k*.8);}', { reach, uTint: tint })); wind.position.set(FUNNEL.x, F, FUNNEL.z); wind.rotation.y = BLOWS; wind.frustumCulled = false; scene.add(wind);
    // --- Plants
    const grow = (N, seed, c, r0, r1, k) => spread(N, seed, r => { const a = r() * 6.283, d = r0 + (r1 - r0) * Math.sqrt(r()), x = c.x + Math.sin(a) * d, z = c.z + Math.cos(a) * d; return open(x, z, .5, .6) && !(c === DIAL && (HOOPS.some(h => Math.abs(d - h.r) < .75) || Math.cos(a - BLOWS) > .955)) && GUSTS.every(g => Math.hypot(x - g.x, z - g.z) > g.r + .5) ? [x, heightAt(x, z) - .02, z, k * (.7 + r() * .6), r() * 6] : null; });
    const sow = sower(scene, PLANTS); sow('whistlegrass', [...grow(34, 51, DIAL, 11, 15, 1.2), ...grow(10, 52, DIAL, 2.4, 9.4, 1)], WHISTLE); sow('cloudmoss', [...grow(18, 53, DIAL, 11, 15, .9), ...grow(8, 54, PERCH, 0, 3.4, .8), ...grow(8, 55, NEST, 0, 4.4, .9)]); sow('tetherbloom', grow(9, 56, NEST, 0, 4.2, .9)); const late = [sow('tetherbloom', grow(26, 57, DIAL, 2.4, 14.8, 1)), sow('whistlegrass', grow(26, 58, DIAL, 2.4, 14.8, 1.2), WHISTLE)]; late.forEach(g => g.grow(state.done ? 1 : 0));
    // --- Hooprays ride round and round, and up the middle once the air rises there. One that passes ERIS slows down for a look while ERIS stands still, long enough to be scanned.
    const rays = [...Array(5)].map((_, i) => { const g = group(scene, [0, 0, 0], 'hoopray'), pose = hoopray(g); g.scale.setScalar(1.7); return { g, pose, a: { id: 'hoopray', x: DIAL.x, y: F + 3, z: DIAL.z, on: true }, u: i * 1.3, pace: 1, call: 3 + i * 4 }; });
    let k = state.done ? 1 : 0, told = false; const spots = POSTS.map(p => ({ id: 'ringpost', x: p.x, y: F + 1.6, z: p.z }));
    // Where one is on its round, so many seconds from now
    let gone = 0; const at0 = (i, u) => { const R = 11.8 - i * .5 - gone * (i % 2 ? 0 : 8.6); return { x: DIAL.x + Math.sin(-u) * R, y: F + 3.7 + Math.sin(u * 1.7 + i) * .8 + (i % 2 ? 0 : gone * (4 + 4 * Math.sin(u * .5 + i))), z: DIAL.z + Math.cos(-u) * R }; };
    const round = (i, sec = 0) => { const u = rays[i].u + sec * (.42 + i * .03) * rays[i].pace, p = at0(i, u), q = at0(i, u - .01), far = Math.hypot(p.x - q.x, p.z - q.z) || 1; return { ...p, yaw: Math.atan2(p.x - q.x, p.z - q.z), pitch: -clamp((p.y - q.y) / far, -.6, .6), roll: .35 }; };
    return {
      critters: rays.map((r, i) => critter(r, r.a, r, { ride: sec => round(i, sec), skip(sec) { r.u += sec * (.42 + i * .03) * r.pace; } })),
      state, save: () => state.save(), rise: b => k > .5 ? riseLift(b) : 0,
      targets: [...spots, ...[0, 2, 4, 6].map(q => ({ id: 'windring', x: DIAL.x + Math.sin(q * .785) * HOOPS[2].r, y: F + 1.8, z: DIAL.z + Math.cos(q * .785) * HOOPS[2].r })), { id: 'nestnote', x: NOTE.x, y: NOTE.y + 1, z: NOTE.z }, ...sow.targets, ...rays.map(r => r.a)],
      uses: ({ me, ui, feel, store, kit }) => spots.map((at, i) => ({ get text() { return !kit.has('emitter') ? 'Try the post' : kit.knows(doorKey(`ringpost${i}`)) ? 'Play its tune' : 'Listen to the post'; }, only: 'ringpost', at, r: 2.2, on: () => !!me.deployed && !state.done && hoops.every((h, j) => Math.abs(h.at - state.at[j]) < .02 || Math.abs(Math.abs(h.at - state.at[j]) - PLACES) < .02), run() {
        const notes = postTune(POSTS[i].turns); if (!kit.has('emitter')) { sound.play('knock', { at }); sound.play('tune', { at, notes, wait: .5 }); feel('confused', 2.6, 1.2); ui.tell('A post that listens', 'Three circles, and nothing to push or pull. It hums when ERIS taps it, and seems to be waiting to hear that back.', { sec: 8 }); return; }
        if (kit.learn(doorKey(`ringpost${i}`))) { sound.play('tune', { at, notes, wait: .1 }); feel('alert', 2, 1); ui.tell('The post has a tune', 'One note for each circle that is bright on it. ERIS knows them now, and can play them back.', { sec: 6 }); store(); return; }
        const done = state.turn(i); sound.play('tune', { notes, played: true }); sound.play('gate', { at, wait: lasts(notes) }); if (done) { sound.play('healed', { wait: 1.4 }); feel('love', 6, 1.8); ui.tell('The wind gets through', 'It goes in at one end, through three gaps in a row, and straight up from the middle. A glider could ride on that.', { sec: 11 }); store(); } else if (!told) { told = true; ui.tell('The rings turn', 'Each post moves the rings that are bright on it, one place at a time. The streaks of wind show how far it gets.', { sec: 9 }); }
      } })),
      goal: ({ ui, body, every }) => state.done ? ui.log.has('nestnote') ? '' : body.y > NEST.y - 2 ? ['Look around on the high rock.', () => every('nestnote')] : ['Ride the wind up from the middle of the rings, to the rock above.', () => [DIAL]] : [`Turn the rings until the wind can blow through all their gaps: ${state.through} of 3.`, () => spots],
      update(dt, { clock: t, body }) {
        hoops.forEach((h, i) => { let d = (state.at[i] - h.at) % PLACES; if (d < -PLACES / 2) d += PLACES; if (Math.abs(d) < .002) { if (h.at !== state.at[i]) { h.at = state.at[i]; lay(i); } } else { h.at = (h.at + Math.sign(d) * Math.min(Math.abs(d), dt * 1.1) + PLACES) % PLACES; lay(i); } });
        const far = [2.4, 5.1, 7.9, 12.6][state.through]; reach.value += (far - reach.value) * (1 - Math.exp(-dt * 2)); k = clamp(k + (state.done ? dt / 3 : -1)); lift.visible = k > .4; late.forEach((g, i) => g.grow(smooth(i * .2, .7 + i * .2, k)));
        gone = smooth(.5, 1, k); rays.forEach((r, i) => { if (r.play) return; const A = r.a, looks = Math.hypot(A.x - body.x, A.z - body.z) < 4 && Math.hypot(body.vx, body.vz) < .3; r.pace += ((looks ? .15 : 1) - r.pace) * (1 - Math.exp(-dt * 4)); r.u += dt * (.42 + i * .03) * r.pace; const p = round(i); Object.assign(A, { x: p.x, y: p.y, z: p.z }); r.g.position.set(A.x, A.y, A.z); r.g.rotation.set(p.pitch, p.yaw, p.roll, 'YXZ'); r.pose(t + i * 2); if ((r.call -= dt) < 0) { r.call = 9 + Math.random() * 14; sound.play('hoopray', { at: A, reach: 18 }); } });
      },
    };
  },
};
