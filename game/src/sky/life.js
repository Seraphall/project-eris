// The islands' animals: what they look like, how they move, and how they get by without weight.
import * as T from 'three';
import { pose } from '../lively.js';
import ERIS from '../eris.js';
import { clamp, lerp, random, smooth } from '../level.js';
import { HERDS } from '../herds.js';
import { covers } from '../physics.js';
import { blade, condense, merge, onto } from '../living.js';
import { DOCK, ISLES, POND, cellAt, heightAt, isleAt, looseAt, rimGap, SITES, solids } from './level.js';
import { PLANTS } from './flora.js';
import { MACHINES } from './works.js';

const { mat, add, group, loft, box, cyl } = ERIS, PI = Math.PI, ball = (r, d = 1) => new T.IcosahedronGeometry(r, d), dark = () => mat('#262235', { rough: .3 });

// Each builder returns a pose function: (time, walking speed, state) => void
const BUILD = {
  // state.hold: 0 to 1, dug in with its beak shut on a stone
  anchorback(g) {
    const skin = mat('#8a9a84', { rough: .8, rim: .3 }), pale = mat('#c9c7a4', { rough: .8, rim: .3 }), shell = mat('#6b6482', { rough: .75, rim: .35 }), plate = mat('#9d93b4', { rough: .7, rim: .35 }), moss = mat('#8fc79a', { rough: 1, rim: .4 });
    const body = group(g, [0, .52, 0]); add(body, loft([[-.82, .5, .24, .1, 0], [-.5, 1.02, .34, .14, 0], [.4, 1.06, .34, .14, 0], [.78, .6, .26, .1, .02]]), pale); add(body, merge([[ball(.72), [0, .1, -.04], [0, 0, 0], [.92, .78, 1.16]]]), shell);
    for (const [x, y, z, r] of [[0, .62, 0, .27], [0, .52, -.46, .21], [0, .52, .42, .21], [.38, .44, .2, .2], [-.38, .44, .2, .2], [.37, .44, -.26, .2], [-.37, .44, -.26, .2]]) add(body, cyl(r * .72, r, .12, 6), plate, [x, y, z], [z * .75, 0, -x * 1.2]); for (const [x, z] of [[.16, -.2], [-.2, .12], [.05, .3]]) add(body, ball(.11, 0), moss, [x, .7 - Math.abs(z) * .3, z]).scale.set(1.2, .5, 1);
    const neck = group(body, [0, .02, .68]); add(neck, loft([[0, .3, .28, .09], [.36, .24, .22, .07, .06]]), skin); const head = group(neck, [0, .08, .4], 'head'); add(head, loft([[-.12, .24, .22, .07], [.08, .32, .28, .09], [.26, .2, .17, .06, -.02]]), skin); add(head, loft([[.18, .17, .12, .04, .01], [.38, .05, .08, .02, -.05]]), plate); for (const s of [-1, 1]) { add(head, ball(.038, 0), dark(), [s * .15, .06, .1]); add(head, box(.09, .025, .12, .01), plate, [s * .13, .12, .1], [0, 0, s * -.35]); }
    const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([s, f]) => { const l = group(body, [s * .46, -.1, f * .46]); add(l, cyl(.17, .15, .34, 6), skin, [0, -.17, 0]); add(l, cyl(.17, .2, .1, 6), skin, [0, -.36, 0]); add(l, merge([-1, 0, 1].map(i => [blade(.2, .045), [i * .09, -.34, .12], [2.1, i * .3, 0]])), plate); return { l, p: (s * f > 0 ? 0 : PI) }; }); add(body, blade(.3, .08), skin, [0, -.02, -.78], [-1.8, 0, 0]); condense(g);
    return (t, v, s) => { const p = (s?.walked || 0) * 4.4, k = Math.min(1, v / .3), h = s?.hold || 0; body.position.y = .52 + Math.abs(Math.sin(p)) * .03 * k - h * .08 + Math.sin(t * 1.1) * .008; body.rotation.z = Math.sin(p) * .035 * k; for (const { l, p: o } of legs) { l.rotation.x = Math.sin(p + o) * .42 * k; l.position.y = -.1 + Math.max(0, Math.cos(p + o)) * .07 * k; } if (s?.step) legs[1].l.rotation.x -= s.step * .7; neck.position.z = .68 + h * .1; neck.rotation.x = lerp(neck.rotation.x, s?.treat === 'eat' ? .1 : s?.treat ? -.3 : h * .12 + Math.sin(t * .6) * .07 * (1 - h), .07); neck.rotation.y = s?.treat || h > .5 ? Math.sin(t * 7) * .02 * h : Math.sin(t * .37) * .4; head.rotation.x = s?.treat === 'eat' ? Math.sin(t * 7) * .14 : h * -.08; head.rotation.z = s?.treat === 'pet' ? Math.sin(t * 2) * .16 : 0; };
  },
  // state.up: how high it is off the ground. state.glide: 0 to 1, skin spread
  puffkit(g) {
    const fur = mat('#f3dcc8', { rough: 1, rim: .6 }), fluff = mat('#fff6ea', { rough: 1, rim: .7, glow: .08 }), pink = mat('#f39aa6', { rough: .6 }), ear = mat('#c98f86', { rough: .9, rim: .4, double: true });
    const body = group(g, [0, .17, 0]); add(body, ball(.155), fur).scale.set(1, .95, 1.12); add(body, ball(.1), fluff, [0, -.03, .09]); const tail = group(body, [0, .05, -.15]); add(tail, ball(.13), fluff, [0, .06, -.07]); add(tail, ball(.09, 0), fluff, [0, .17, -.1]);
    const head = group(body, [0, .12, .11], 'head'); add(head, ball(.11), fur).scale.set(1.06, .95, 1); add(head, ball(.016, 0), pink, [0, -.005, .11]); for (const s of [-1, 1]) { add(head, ball(.019, 0), dark(), [s * .052, .022, .092]); add(head, ball(.035, 0), fluff, [s * .055, -.03, .075]); }
    const ears = [-1, 1].map(s => { const e = group(head, [s * .06, .08, -.01]); add(e, blade(.24, .055), ear, [0, 0, 0], [-.25, 0, s * -.35]); return { e, s }; }), arms = [-1, 1].map(s => { const a = group(body, [s * .09, -.05, .1]); add(a, cyl(.022, .026, .1, 5), fur, [0, -.05, 0]); add(a, ball(.027, 0), pink, [0, -.1, .01]); return { a, s }; }), feet = [-1, 1].map(s => { const f = group(body, [s * .08, -.12, -.03]); add(f, ball(.045, 0), fur, [0, -.01, .03]).scale.set(.8, .6, 1.7); return f; }); condense(g);
    return (t, v, s) => { const up = s?.up || 0, air = Math.min(1, up * 4); body.scale.set(1 + air * .06, 1 - air * .04 + Math.sin(t * 5) * .012, 1); body.position.y = .17; body.rotation.x = -air * .2; tail.rotation.x = Math.sin(t * 3) * .12 + air * .5; for (const { e, s: d } of ears) e.rotation.set(air * .2 + Math.sin(t * 2.2 + d) * .06, 0, d * -air * 1.05); for (const f of feet) f.rotation.x = air * .9; arms.forEach(({ a, s: d }) => { a.rotation.set(s?.treat === 'wave' && d > 0 ? -2.5 : s?.treat === 'eat' ? -1.5 + Math.sin(t * 12 + d) * .2 : -.3, 0, s?.treat === 'wave' && d > 0 ? .3 + Math.sin(t * 9) * .4 : d * Math.max(air * 1.2, (s?.hold || 0) * d * 1.5)); }); head.rotation.z = s?.treat ? Math.sin(t * 3) * .14 : 0; head.rotation.y = s?.treat ? 0 : Math.sin(t * .7) * .4; };
  },
  ribbonray(g) {       // flat and wide, with a tail like a kite's
    const skin = mat('#ff9f8a', { rough: .5, rim: .5, glow: .12, double: true }), pale = mat('#ffe6d2', { rough: .5, rim: .4, double: true }), body = group(g); add(body, loft([[-.16, .03, .025, .006], [-.04, .1, .06, .02], [.07, .09, .06, .02], [.14, .05, .035, .01]]), skin); for (const s of [-1, 1]) add(body, ball(.013, 0), dark(), [s * .035, .025, .1]);
    const wings = [-1, 1].map(s => { const a = group(body, [s * .04, 0, 0]), b = group(a, [s * .12, 0, 0]); const flap = (x0, x1, z0, z1, z2, z3) => { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute([x0 * s, .008, z0, x1 * s, .004, z1, x0 * s, .008, z3, x1 * s, .004, z1, x1 * s, .004, z2, x0 * s, .008, z3], 3)); q.computeVertexNormals(); return q; }; add(a, flap(0, .125, .1, .05, -.1, -.1), skin); add(b, flap(0, .15, .05, -.09, -.12, -.1), pale); return { a, b, s }; });
    const tail = []; let at = group(body, [0, 0, -.15]); for (let i = 0; i < 6; i++) { add(at, box(.03 + (i % 2) * .035, .008, .1, .002), i % 2 ? pale : skin, [0, 0, -.05]); tail.push(at); at = group(at, [0, 0, -.1]); } condense(g);
    return (t, v, s) => { const rest = s?.near || s?.rest, w = Math.sin(t * (rest ? 2 : 5.2)) * (rest ? .12 : .5); for (const { a, b, s: d } of wings) { a.rotation.z = d * (w + .08); b.rotation.z = d * (Math.sin(t * (rest ? 2 : 5.2) - .9) * (rest ? .15 : .6)); } const tie = s?.tie || 0; tail.forEach((q, i) => { q.rotation.x = s?.laid ? .03 + Math.sin(t * 1.6 - i * .8) * .03 : Math.sin(t * 3.2 - i * .8) * .22 * (1 - Math.abs(tie)); q.rotation.y = lerp(Math.sin(t * 1.7 - i * .6) * .16, i > 1 ? .85 * Math.sign(tie) : 0, Math.abs(tie)); }); body.rotation.x = s?.laid ? 0 : Math.sin(t * .8) * .1; };
  },
  cloudwhale(g) {
    const back = mat('#7f8fc4', { rough: .7, rim: .5 }), belly = mat('#f2ecf4', { rough: .8, rim: .4 }), fin = mat('#6b7ab2', { rough: .7, rim: .5 }), spot = mat('#cfe3ff', { glow: .5 }), moss = mat('#8fcba0', { rough: 1, rim: .4 });
    const body = group(g), hull = loft([[-3.4, .5, .55, .16, .35], [-2, 1.5, 1.4, .45, .15], [0, 2.7, 2.2, .7, 0], [1.8, 2.7, 2, .7, -.05], [3, 1.9, 1.3, .5, -.2], [3.5, .9, .6, .24, -.35]]), side = hull.clone().rotateZ(PI / 2); add(body, hull, back); const jaw = group(body, [0, -.5, -1.2]); add(jaw, loft([[-1.6, .9, .4, .15, -.45], [.2, 2.2, .7, .3, -.85], [2, 2.3, .7, .3, -.8], [3.35, 1, .3, .12, -.6]]), belly, [0, .5, 1.2]); const maw = group(body, [0, -.62, 2.1]); add(maw, ball(1), mat('#4a3a5c', { rough: 1 })).scale.set(.95, .3, 1.15);
    for (let i = 0; i < 7; i++) add(jaw, box(.06, .05, 2.2 - Math.abs(i - 3) * .2, .02), mat('#c9bfd6', { rough: .9 }), [(i - 3) * .3, -.72 + Math.abs(i - 3) * .04, 2.6]); for (const s of [-1, 1]) { add(body, ball(.12), dark(), [s * 1.13, -.25, 2.55]); for (let i = 0; i < 7; i++) add(body, ball(.07 + (i % 3) * .03, 0), spot, [s * onto(side, -.4 - (i % 2) * .22, 1.9 - i * .55)[1], .4 + (i % 2) * .22, 1.9 - i * .55]).scale.x = .35; }
    for (const [x, z, r] of [[0, .6, .6], [.5, -.3, .42], [-.4, 1.4, .4], [-.3, -.8, .35]]) add(body, ball(r, 1), moss, [x, 1.05 - Math.abs(z - .5) * .08, z]).scale.set(1.2, .28, 1.2); add(body, new T.ConeGeometry(.34, .5, 6), mat('#4f9a90', { rough: 1, rim: .3 }), [.1, 1.62, .5]); add(body, cyl(.05, .07, .4, 5), mat('#8a6652', { rough: 1 }), [.1, 1.3, .5]);
    const fins = [-1, 1].map(s => { const f = group(body, [s * 1.2, -.45, 1.2]); add(f, loft([[0, 1.1, .22, .08], [1.2, .85, .14, .05, 0], [2.3, .3, .07, .02, 0]]), fin, [0, 0, 0], [0, s * (PI / 2 + .35), 0]); return { f, s }; }), tail = group(body, [0, .35, -3.3]); add(tail, loft([[-1, .22, .24, .08, .06], [0, .5, .52, .16]]), back); const fluke = group(tail, [0, .06, -.95]); for (const s of [-1, 1]) add(fluke, loft([[0, .7, .16, .05], [1.3, .3, .06, .02]]), fin, [0, 0, 0], [0, s * (PI / 2 + .6), 0]); condense(g);
    return (t, v, s) => { const w = t * .75, open = s?.gape || 0; jaw.rotation.x = open * .24; maw.visible = open > .05; body.rotation.x = Math.sin(w) * .05; body.position.y = Math.sin(w * .6) * .4; tail.rotation.x = Math.sin(w - 1) * .2; fluke.rotation.x = Math.sin(w - 1.8) * .3; for (const { f, s } of fins) f.rotation.z = s * (-.25 + Math.sin(w * .8) * .3); };
  },
  dripnewt(g) {
    const skin = mat('#58d3c4', { rough: .25, rim: .6, glow: .15 }), frill = mat('#ff8fb1', { rough: .5, glow: .25, double: true }), body = group(g); add(body, loft([[-.14, .05, .05, .015], [0, .1, .08, .025], [.1, .07, .065, .02]]), skin); const head = group(body, [0, .01, .12], 'head'); add(head, loft([[-.03, .09, .075, .025], [.05, .11, .075, .025], [.1, .05, .04, .012]]), skin); for (const s of [-1, 1]) { add(head, ball(.017, 0), dark(), [s * .045, .035, .05]); add(head, merge([0, 1, 2].map(i => [blade(.085, .014), [s * .045, .01, -.02], [-.5 + i * .4, 0, s * -1.2 - i * .1]])), frill); }
    const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([s, f]) => { const l = group(body, [s * .03, -.02, f * .07]); add(l, box(.07, .016, .022, .005), skin, [s * .035, -.01, 0]); return { l, s, f }; }), tail = []; let at = group(body, [0, 0, -.13]); for (let i = 0; i < 4; i++) { add(at, box(.03 - i * .005, .06 - i * .006, .08, .008), i > 1 ? frill : skin, [0, 0, -.035]); tail.push(at); at = group(at, [0, 0, -.07]); } condense(g);
    return (t, v, s) => { tail.forEach((q, i) => { q.rotation.y = Math.sin(t * 7 - i * .9) * .35; }); body.rotation.y = Math.sin(t * 7 + .8) * .12; for (const { l, s: d, f } of legs) l.rotation.y = d * (.5 + Math.sin(t * 7 + f) * .5); };
  },
};
// A stand-alone model of any log entry, with an optional pose function
export function modelOf(id) {
  const g = new T.Group(); if (BUILD[id]) return { g, pose: BUILD[id](g) };
  if (MACHINES[id]) { MACHINES[id](g); return { g }; }
  for (const [geo, c, o] of PLANTS[id]) add(g, geo, mat(c, o)); return { g };
}

export function buildLife(scene, ballast, world) {
  // Where the whale is on its round, w being how far along
  const round = (w, show = 1) => { const x = Math.cos(w) * 67, z = Math.sin(w) * 67, far = smooth(26, 14, Math.hypot(x - ISLES.far.x, z - ISLES.far.z)); return { x, z, y: lerp(3.6 + Math.sin(w * 3) * 1.4 - (1 - show) * 14, -10.5, far), yaw: Math.atan2(-Math.sin(w), Math.cos(w)) }; };
  const rnd = random(61), all = [], found = [], tall = { anchorback: .85, puffkit: .25, ribbonray: 0, cloudwhale: 0, dripnewt: 0 }, blooms = world.found.filter(p => p.id === 'tetherbloom' || p.id === 'driftpine'), beside = cellAt(DOCK, ...DOCK.start);
  const here = (id, x, z) => ({ isle: id, x: ISLES[id].x + x, z: ISLES[id].z + z });
  function spawn(id, n, make) { for (let i = 0; i < n; i++) { const g = group(scene, [0, 0, 0], id), a = { id, g, pose: BUILD[id](g), seed: rnd() * 20, walked: 0, yaw: rnd() * 6.3, v: 0, wait: rnd() * 3, on: true, show: 1, y: 0, up: 0, ...make(i) }; a.home = { x: a.x, z: a.z }; a.tx = a.x; a.tz = a.z; a.key = id + i; a.target = { id, a, x: a.x, y: 0, z: a.z, on: a.on, live: true }; all.push(a); found.push(a.target); } }
  spawn('anchorback', HERDS.sky.anchorback, i => ({ ...(i ? here(['', 'home', 'orchard'][i], [0, -9, 5][i], [0, 2, 7][i]) : { isle: 'harbour', x: beside.x, z: beside.z + 1.95, yaw: PI, hold: ballast.gripped ? 1 : 0 }), size: [1.05, .72, .95][i] }));
  if (!ballast.gripped) Object.assign(all[0], here('harbour', 5, 11), { home: { ...here('harbour', 5, 11) } }), all[0].tx = all[0].x, all[0].tz = all[0].z;
  spawn('puffkit', HERDS.sky.puffkit, i => ({ ...here(...[['home', 7, 9], ['home', -10, 0], ['home', 2, -11], ['orchard', -7, 3], ['orchard', 3, 8], ['basin', -3, 9]][i]), size: .95 + rnd() * .4, hop: 0 }));
  spawn('ribbonray', HERDS.sky.ribbonray, i => { const isle = ['home', 'home', 'orchard', 'orchard', 'orchard', 'basin', 'harbour'][i]; return { isle, ...here(isle, 0, 0), y: ISLES[isle].y + 4, blooms: blooms.filter(b => isleAt(b.x, b.z) === isle), size: 1.3 + rnd() * .5 }; });
  spawn('cloudwhale', 1, () => ({ x: 67, z: 0, y: 3, led: true, on: false, show: 0, size: 1.25, w: 2.4, ride(sec) { return round(this.w + sec * .034); }, skip(sec) { this.w += sec * .034; } }));
  spawn('dripnewt', 4, i => ({ x: POND.x, z: POND.z, y: 3, led: true, drop: i % 3, size: 1.25 + rnd() * .4 }));

  const block = solids.filter(q => q.kind !== 'floor' && q.kind !== 'bridge'), off = (x, z) => Object.values(SITES).every(b => Math.abs(x - b.x) > b.cols * .75 + .8 || Math.abs(z - b.z) > b.rows * .75 + .8), dry = (x, z) => Math.hypot(x - POND.x, z - POND.z) > POND.r;
  const free = (x, z, pad) => rimGap(x, z) > pad + .5 && !block.some(q => covers(q, x, z, pad));
  const pick = (a, r, pad) => { for (let i = 0; i < 12; i++) { const w = Math.random() * 6.283, d = r * Math.sqrt(Math.random()), X = a.home.x + Math.cos(w) * d, Z = a.home.z + Math.sin(w) * d; if (free(X, Z, pad) && isleAt(X, Z) === a.isle && off(X, Z) && dry(X, Z)) { a.tx = X; a.tz = Z; return; } } };
  const turn = (a, want, k) => { const w = want - a.yaw; a.yaw += Math.atan2(Math.sin(w), Math.cos(w)) * k; };
  // Walk toward the target, slip round whatever is in the way, and never over the rim. Returns the distance left.
  function walk(a, speed, dt, rate = 4, pad = .28) {
    const dx = a.tx - a.x, dz = a.tz - a.z, d = Math.hypot(dx, dz), want = d > .15 ? speed : 0; a.v += (want - a.v) * (1 - Math.exp(-dt * 5)); a.dodge = Math.max(0, (a.dodge || 0) - dt);
    if (d > .15) turn(a, Math.atan2(dx, dz) + (a.dodge ? a.side * 1.25 : 0), 1 - Math.exp(-dt * rate)); const X = a.x + Math.sin(a.yaw) * a.v * dt, Z = a.z + Math.cos(a.yaw) * a.v * dt;
    if (rimGap(X, Z) < .45 && rimGap(X, Z) < rimGap(a.x, a.z)) { a.v = 0; a.wait = Math.min(a.wait, 1); return d; }
    if (free(X, Z, pad) || a.stuck > .5 || !free(a.x, a.z, pad)) { a.x = X; a.z = Z; a.walked += a.v * dt; if (!a.call) a.stuck = 0; } else { if (!a.dodge) a.side = Math.random() < .5 ? -1 : 1; a.dodge = .8; a.stuck = (a.stuck || 0) + dt; turn(a, a.yaw + a.side, dt * 5); } return d;
  }
  function come(a, speed, dt) {      // called over by ERIS: go to the spot, then turn to face it
    a.tx = a.call.x; a.tz = a.call.z; a.scare = 0; const gap = Math.hypot(a.tx - a.x, a.tz - a.z), left = a.near ? gap : walk(a, Math.min(speed * (a.call.haste || 1), .35 + gap * 1.6), dt, 6); a.near = left < (a.near ? .4 : .18); if (a.near) { a.v *= Math.exp(-dt * 8); turn(a, a.call.yaw, 1 - Math.exp(-dt * 5)); }
  }
  let boom = 0;
  return {
    found, all, onSong: null,
    update(dt, t, body, night) {
      const noise = body.hush ? 0 : Math.hypot(body.vx, body.vz), mine = isleAt(body.x, body.z), n = ['orchard', 'basin', 'harbour'].filter(id => ballast.hold[id] > .95).length;
      for (const a of all) {
        if (a.play) continue;       // it is acting something out, see acts/stage.js
        const dx = a.x - body.x, dz = a.z - body.z, d = Math.hypot(dx, dz) || 1, T0 = t + a.seed; a.wait -= dt; if (!a.call) a.near = false;
        if (a.id === 'anchorback') {
          const held = ballast.gripped && a.key === 'anchorback0'; a.busy = mine !== a.isle; a.hold = clamp((a.hold || 0) + (held && !a.call ? dt * 1.5 : -dt * 1.5));
          if (held && a.call) { a.near = true; a.v = 0; }       // it won't leave its stone, not even for this
          else if (a.call) come(a, .9, dt);
          else if (!held) { if (a.key === 'anchorback0' && !a.freed) { a.freed = true; const h = here('harbour', 5, 11); a.home = { x: h.x, z: h.z }; a.wait = 1.5; } if (a.wait < 0) { a.wait = 9 + Math.random() * 12; pick(a, 5, .7); } walk(a, .34, dt, 1.6, .5); }
          a.y = Math.max(heightAt(a.x, a.z), held || !off(a.x, a.z) ? ISLES[a.isle].y + .08 : -99);
        } else if (a.id === 'puffkit') {       // hops. Where nothing has weight, each hop is a slow flight.
          a.busy = mine !== a.isle; const light = looseAt(a.x, a.z), far = 1 + light * 1.7;
          if (!a.friend && !a.call && d < 2.4 && noise > 2.6 && !a.scare) { a.scare = 1.2; const w = Math.atan2(dx, dz); a.tx = a.x + Math.sin(w) * 3; a.tz = a.z + Math.cos(w) * 3; if (!free(a.tx, a.tz, .3)) pick(a, 4, .3); } a.scare = Math.max(0, (a.scare || 0) - dt);
          if (!a.call && a.wait < 0) { a.wait = 2.5 + Math.random() * 5; pick(a, 5.5, .35); }
          const moving = a.hop > 0; if (moving) a.hop = Math.max(0, a.hop - dt / (.34 * far)); const want = a.call ? Math.hypot(a.call.x - a.x, a.call.z - a.z) > .2 : Math.hypot(a.tx - a.x, a.tz - a.z) > .3;
          if (!a.hop && want && !a.near && (a.gap = (a.gap || 0) - dt) < 0) { a.hop = 1; a.gap = a.call || a.scare ? .04 : .1 + Math.random() * .5; }
          const speed = a.hop ? (a.scare ? 3 : 1.5) : 0; if (a.call) { come(a, a.hop ? 1.8 : .4, dt); } else if (a.hop) walk(a, speed, dt, 7, .22); else a.v = 0; a.up = Math.sin(a.hop * PI) * (.2 + light * .75); a.y = heightAt(a.x, a.z) + a.up;
          if (!off(a.x, a.z)) a.y += .08;
        } else if (a.id === 'ribbonray') {
          let X, Y, Z; const i = ISLES[a.isle], held = a.isle === 'home' || ballast.hold[a.isle] > .5; a.show = clamp(a.show + (held ? dt : -dt)); a.on = a.show > .02; if (!a.on) continue;
          if (a.call) { const c = a.call; X = c.x; Y = c.y; Z = c.z; a.near = Math.hypot(X - a.x, Y - a.y, Z - a.z) < .12; if (a.near) a.yaw = c.yaw; }
          else if (Math.sin(T0 * .17) > .1 && a.blooms.length) { if (!a.flower || a.wait < 0) { a.wait = 5 + Math.random() * 6; a.flower = a.blooms[Math.floor(Math.random() * a.blooms.length)]; } const f = a.flower; X = f.x + Math.cos(T0 * 1.1) * .7; Z = f.z + Math.sin(T0 * 1.1) * .7; Y = f.y + .75 + Math.sin(T0 * .9) * .25; }
          else { const w = T0 * .38, r = i.r * (.62 + Math.sin(T0 * .23) * .2); X = i.x + Math.cos(w) * r; Z = i.z + Math.sin(w) * r; Y = i.y + 3 + Math.sin(T0 * .5) * 1.1; }
          const qx = X - a.x, qy = Y - a.y, qz = Z - a.z, q = Math.hypot(qx, qy, qz), k = Math.min(1, dt * ((a.call ? 2.2 : 1.7) / Math.max(q, .01) + 1)); a.x += qx * k; a.y += qy * k; a.z += qz * k; if (!a.near && q > .05) turn(a, Math.atan2(qx, qz), Math.min(1, dt * 5));
        } else if (a.id === 'cloudwhale') {
          const on = n > 1 || ballast.healed; a.show = clamp(a.show + (on ? dt * .25 : -dt)); a.on = a.show > .02; if (!a.on) continue; a.w += dt * .034; Object.assign(a, round(a.w, a.show)); a.g.rotation.order = 'YXZ'; if ((boom -= dt) < 0) { boom = 14 + Math.random() * 14; this.onSong?.(a); }
        } else {       // newts swim in the big drops, and in the pond once there is one
          const filled = world.level > .45, w = T0 * (1 + (a.drop % 2) * .3); let X, Y, Z; if (filled) { const r = POND.r * (.35 + .13 * a.drop); X = POND.x + Math.cos(w * .35) * r; Z = POND.z + Math.sin(w * .35) * r; Y = world.surface; } else { const [x, y, z, r] = world.dropAt(a.drop, t); X = x + Math.cos(w) * r * .55; Z = z + Math.sin(w) * r * .55; Y = y + Math.sin(w * .7) * r * .3; }
          const k = Math.min(1, dt * 5); a.x += (X - a.x) * k; a.z += (Z - a.z) * k; a.y += (Y - a.y) * k; a.yaw = -w * (filled ? .35 : 1);
        }
        a.g.position.set(a.x, a.y, a.z); a.g.rotation.y = a.yaw; if (a.id === 'cloudwhale') a.bank = .1; a.g.scale.setScalar(Math.max(.01, (a.size || 1) * (a.id === 'cloudwhale' ? 1 : a.show))); pose(a, dt, T0, body);
      }
      for (const a of all) { a.g.visible = a.on; Object.assign(a.target, { x: a.x, z: a.z, on: a.on && a.show > .5, y: a.y + tall[a.id] * (a.size || 1) }); }
    },
  };
}
