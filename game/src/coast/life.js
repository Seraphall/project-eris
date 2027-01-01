// The coast's animals: what they look like, how they move, and what they do once they can hear each other again.
import * as T from 'three';
import { pose } from '../lively.js';
import ERIS from '../eris.js';
import { clamp, lerp, random, smooth } from '../level.js';
import { HERDS } from '../herds.js';
import { covers } from '../physics.js';
import { blade, condense, merge, onto } from '../living.js';
import { COVES, SLAB, heightAt, shore, solids } from './level.js';
import { PLANTS, quietAt } from './flora.js';
import { leap, together } from './leap.js';

import { MACHINES } from './works.js';

const { mat, add, group, loft, box, cyl } = ERIS, PI = Math.PI, ball = (r, d = 1) => new T.IcosahedronGeometry(r, d);

// Each builder returns a pose function: (time, walking speed, state) => void
const BUILD = {
  // state.hush: 0 to 1, flippers over its ears. state.sing: 0 to 1, throat blown up
  lullseal(g) {
    const hide = mat('#7f8fa3', { rough: .45, rim: .5 }), pale = mat('#dfe3e2', { rough: .5, rim: .4 }), dark = mat('#222a35', { rough: .3 }), sac = mat('#c9a4e8', { rough: .4, glow: .15, rim: .4 });
    const body = group(g, [0, .3, 0]); const back = loft([[-.95, .16, .1, .04, -.17], [-.6, .4, .32, .12, -.1], [-.1, .74, .56, .2, 0], [.35, .7, .56, .2, .03], [.62, .46, .44, .15, .1]]); add(body, back, hide); add(body, loft([[-.5, .3, .14, .05, -.2], [.1, .6, .2, .07, -.21], [.5, .44, .2, .07, -.12]]), pale); for (let i = 0; i < 7; i++) add(body, ball(.045, 0), pale, onto(back, (i % 2 ? 1 : -1) * (.12 + (i % 3) * .06), -.45 + i * .14)).scale.set(1, .35, 1);
    const tail = group(body, [0, -.17, -.92]); for (const s of [-1, 1]) add(tail, blade(.42, .13), hide, [s * .05, 0, 0], [-1.65, 0, s * -.35]);
    const neck = group(body, [0, .1, .5]); add(neck, loft([[0, .42, .4, .13], [.36, .31, .3, .1]]), hide, [0, 0, 0], [-.7, 0, 0]); const throat = add(neck, ball(.17), sac, [0, .02, .32]);
    const head = group(neck, [0, .34, .3], 'head'); add(head, ball(.2), hide).scale.set(1, .92, 1.1); add(head, loft([[.1, .22, .18, .06, -.04], [.27, .13, .1, .04, -.05]]), pale); add(head, ball(.032, 0), dark, [0, -.01, .285]); for (const s of [-1, 1]) { add(head, ball(.038, 0), dark, [s * .11, .06, .155]); for (const y of [-.05, -.08]) add(head, box(.16, .008, .008, .002), dark, [s * .13, y, .2], [0, s * .35, 0]); }
    const arms = [-1, 1].map(s => { const a = group(body, [s * .33, -.06, .3]); add(a, loft([[0, .17, .08, .03], [.3, .22, .06, .02], [.5, .1, .04, .015]]), hide); a.rotation.order = 'YXZ'; return { a, s }; }); condense(g);
    return (t, v, s) => {
      const h = s?.hush || 0, k = Math.min(1, v / .4), p = (s?.walked || 0) * 6, sing = s?.sing || 0; body.position.y = .3 + Math.abs(Math.sin(p)) * .09 * k; body.rotation.x = Math.sin(p) * .07 * k; tail.rotation.x = Math.sin(t * 1.3) * .12;
      for (const { a, s: d } of arms) { a.rotation.set(lerp(.12 + Math.sin(p) * .4 * k, -1.32, h), lerp(d * 1.0, d * -.12, h), 0); a.position.y = lerp(-.06, .12, h); }
      const up = s?.treat ? (s.treat === 'eat' ? .35 : .1) : lerp(-.05 + Math.sin(t * .7) * .06, .62, h) - sing * .45; neck.rotation.x = lerp(neck.rotation.x, up, .08); head.rotation.x = s?.treat ? Math.sin(t * (s.treat === 'eat' ? 9 : 2.2)) * .08 : -.1 - sing * .2; head.rotation.y = s?.treat || h > .4 ? 0 : Math.sin(t * .5) * .4 * (1 - sing); head.rotation.z = s?.treat === 'pet' ? Math.sin(t * 2.2) * .15 : 0; throat.scale.setScalar(.75 + sing * 1.15 + Math.sin(t * 1.6) * .03);
    };
  },
  // state.tuck: 0 to 1, pulled into its shell
  knockshell(g) {
    const shell = mat('#e8c39a', { rough: .6, rim: .3 }), band = mat('#c2705a', { rough: .6, rim: .3 }), skin = mat('#e8765a', { rough: .55, rim: .3 }), dark = mat('#2a2430', { rough: .3 });
    const s0 = group(g, [0, .17, -.05]); for (let i = 0; i < 6; i++) { const a = i * 1.05, r = .17 * .8 ** i; add(s0, ball(r), i % 2 ? band : shell, [Math.cos(a) * .07 * .8 ** i, .03 + i * .055, -.02 - i * .05]).scale.set(1.1, .85, 1); } add(s0, blade(.12, .03), shell, [0, .33, -.3], [-.8, 0, 0]); add(s0, new T.TorusGeometry(.13, .035, 5, 11), band, [0, 0, .12], [.25, 0, 0]);
    const me = group(g, [0, .12, .1]); add(me, ball(.1), skin).scale.set(1.1, .7, 1); for (const s of [-1, 1]) { add(me, cyl(.012, .015, .13, 5), skin, [s * .04, .09, .07], [.3, 0, s * -.2]); add(me, ball(.025, 0), dark, [s * .055, .16, .09]); }
    const legs = [-1, 1].flatMap(s => [0, 1, 2].map(i => { const l = group(me, [s * .07, -.02, .02 - i * .05]); add(l, box(.15, .025, .03, .008), skin, [s * .07, .015, 0], [0, 0, s * .35]); add(l, box(.025, .11, .025, .006), skin, [s * .15, -.03, 0]); l.rotation.y = s * (i - .6) * .5; return { l, s, i }; }));
    const claws = [-1, 1].map(s => { const c = group(me, [s * .072, .01, .062]); add(c, box(.05, .05, .11, .015), skin, [0, 0, .05]); add(c, ball(s > 0 ? .06 : .045, 0), skin, [0, .01, .13]).scale.set(.8, .9, 1.3); return { c, s }; }); condense(g);
    return (t, v, s) => { const p = (s?.walked || 0) * 18, k = Math.min(1, v * 3), tuck = s?.tuck || 0; me.scale.setScalar(1 - tuck * .75); me.position.z = .1 - tuck * .1; s0.position.y = .17 - tuck * .04; s0.rotation.z = Math.sin(p * .5) * .06 * k; legs.forEach(({ l, s: d, i }) => { l.rotation.z = d * Math.max(0, Math.sin(p + i * 2.1 + d)) * .45 * k; }); const knock = s?.tap !== undefined && !s.treat ? s.tap : s?.treat ? Math.max(0, Math.sin(t * 9)) : Math.max(0, Math.sin(t * 9)) * (Math.sin(t * .8) > .8 ? 1 : 0); claws.forEach(({ c, s: d }) => { c.rotation.set(s?.treat === 'eat' ? -.6 + Math.sin(t * 10 + d) * .3 : -.2 - knock * 1.5 * (d > 0 ? 1 : .2), d * .3, 0); }); };
  },
  thrumble(g) {
    const fuzz = mat('#ffd98a', { rough: .95, rim: .5 }), band = mat('#8a4a63', { rough: .95, rim: .4 }), pale = mat('#fff4dc', { rough: .9, rim: .4 }), dark = mat('#2a2430', { rough: .3 }), wing = mat('#e6f6ff', { rough: .3, glow: .3, double: true });
    add(g, loft([[-.13, .06, .06, .02], [-.09, .13, .13, .04], [-.045, .155, .155, .05]]), pale); add(g, loft([[-.05, .155, .155, .05], [0, .165, .165, .05]]), band); add(g, loft([[-.004, .165, .165, .05], [.05, .15, .15, .045], [.09, .09, .1, .03]]), fuzz); add(g, ball(.055), band, [0, -.005, .105]); for (const s of [-1, 1]) { add(g, ball(.017, 0), dark, [s * .035, .012, .142]); add(g, blade(.075, .008), dark, [s * .02, .035, .13], [.7, 0, s * -.4]); add(g, ball(.026, 0), fuzz, [s * .055, -.075, -.02]); }
    const wings = [-1, 1].map(s => { const h = group(g, [s * .045, .07, .01]); add(h, merge([[ball(.09, 0), [s * .08, .004, 0], [0, s * .3, 0], [1.15, .06, .6]], [ball(.06, 0), [s * .055, 0, -.06], [0, s * -.4, 0], [1.1, .06, .55]]]), wing); return { h, s }; }); condense(g);
    return (t, v, s) => { const q = s?.rest ? .1 : 1; for (const { h, s: d } of wings) h.rotation.z = d * (s?.rest ? -.15 : .25 + Math.sin(t * 43) * .65); g.children[0].rotation.z = s?.treat ? Math.sin(t * 6) * .05 : 0; g.scale.y = g.scale.x * (1 + Math.sin(t * (s?.treat ? 9 : 4)) * .03 * q); };
  },
  tidestilt(g) {
    const down = mat('#f4efe6', { rough: .8, rim: .4 }), wing = mat('#6aa9b8', { rough: .7, rim: .4 }), leg = mat('#f08a6a', { rough: .5, rim: .2 }), dark = mat('#2a2d38', { rough: .4 }), crest = mat('#ff86ac', { rough: .6, glow: .2, double: true });
    const body = group(g, [0, 1.12, 0]); add(body, loft([[-.42, .06, .05, .02, .08], [-.2, .24, .24, .08, .02], [.08, .3, .32, .1, 0], [.28, .16, .2, .06, .08]]), down); for (const s of [-1, 1]) add(body, loft([[-.46, .03, .05, .01, .06], [-.12, .05, .22, .02, .04], [.14, .04, .2, .015, .03]]), wing, [s * .15, .02, 0]);
    const neck = group(body, [0, .12, .22]); add(neck, loft([[0, .12, .13, .04], [.5, .07, .07, .02]]), down, [0, 0, 0], [-1.25, 0, 0]); const head = group(neck, [0, .5, .16], 'head'); add(head, ball(.095), down).scale.set(.9, .95, 1.15); add(head, merge([[blade(.24, .025), [0, 0, .09], [1.75, 0, 0]], [blade(.2, .02), [0, -.045, .3], [2.15, 0, 0]]]), leg); for (const s of [-1, 1]) add(head, ball(.016, 0), dark, [s * .075, .025, .05]);
    const plume = group(head, [0, .07, -.03]); for (let i = 0; i < 4; i++) add(plume, blade(.2 - i * .025, .025), crest, [0, 0, 0], [-.3 - i * .42, 0, 0]);
    const legs = [-1, 1].map(s => { const l = group(body, [s * .07, -.1, 0]), k = group(l, [0, -.48, 0]); add(l, cyl(.018, .024, .5, 5), leg, [0, -.24, 0]); add(k, cyl(.014, .018, .52, 5), leg, [0, -.26, 0]); add(k, merge([-1, 0, 1].map(i => [blade(.13, .014), [0, -.52, 0], [1.5, i * .5, 0]])), leg); return { l, k, s }; }); condense(g);
    return (t, v, s) => { const p = (s?.walked || 0) * 3.4, k = Math.min(1, v / .5), down_ = s?.down ? 1 : 0; for (const { l, k: q, s: d } of legs) { const a = Math.sin(p + (d > 0 ? 0 : PI)); l.rotation.x = -a * .42 * k; q.rotation.x = Math.max(0, Math.cos(p + (d > 0 ? 0 : PI))) * .75 * k; if (d > 0 && s?.lift) { l.rotation.x -= s.lift * .95; q.rotation.x += s.lift * 1.75; } } body.position.y = 1.12 + Math.abs(Math.cos(p)) * .03 * k; neck.rotation.x = lerp(neck.rotation.x, down_ ? 2.1 : s?.alert ? -.15 : Math.sin(t * .8) * .08 + k * Math.sin(p * 2) * .06, .07); head.rotation.x = down_ ? -.75 + Math.max(0, Math.sin(t * 5)) * .25 : 0; plume.rotation.x = s?.alert ? .5 : Math.sin(t * 1.2) * .08; };
  },
  silverskip(g) {       // a school that leaps in turn. Each is under water, and not drawn, until its next leap.
    const skin = mat('#bfe6f2', { rough: .15, metal: .5, rim: .7, glow: .12 }), fin = mat('#ff9fb8', { rough: .3, glow: .2, double: true }), rnd = random(9);
    const all = [...Array(6)].map((_, i) => { const f = group(g); add(f, loft([[-.2, .015, .05, .004], [-.08, .07, .12, .02], [.08, .08, .13, .025], [.2, .03, .05, .01]]), skin); add(f, merge([-1, 1].map(s => [blade(.24, .06), [s * .03, .02, .06], [-.6, 0, s * -1.15]])), fin); add(f, merge([-1, 1].map(s => [blade(.12, .035), [0, 0, -.18], [-1.57 + s * .5, 0, 0]])), fin); condense(f); return { f, x: rnd() * 1.6 - .8, z: rnd() * 1 - .5, a: i / 6 + rnd() * .08 }; });
    return (t, v, s) => { for (const { f, x, z, a } of all) { const l = s?.beat === undefined ? leap(t, a) : together(s, a, t); f.visible = !!l; if (!l) continue; f.position.set(x + l.along, l.y, z); f.rotation.set(l.tilt, PI / 2, 0); f.rotation.order = 'YXZ'; } };
  },
};
// A stand-alone model of any log entry, with an optional pose function
export function modelOf(id) {
  const g = new T.Group(); if (BUILD[id]) return { g, pose: BUILD[id](g) };
  if (MACHINES[id]) { MACHINES[id](g); return { g }; }
  for (const [geo, c, o] of PLANTS[id]) add(g, geo, mat(c, o)); return { g };
}

export function buildLife(scene, calls, plants) {
  const rnd = random(47), all = [], found = [], blooms = plants.filter(p => p.id === 'tidebloom'), tall = { lullseal: .6, knockshell: .2, thrumble: 0, tidestilt: 1.15, silverskip: .4 };
  function spawn(id, n, make) { for (let i = 0; i < n; i++) { const g = group(scene, [0, 0, 0], id), a = { id, g, pose: BUILD[id](g), seed: rnd() * 20, walked: 0, yaw: rnd() * 6.3, v: 0, wait: rnd() * 3, tx: 0, tz: 0, on: true, show: 1, x: 0, z: 0, y: 0, ...make(i) }; a.home = { x: a.x, z: a.z }; a.tx = a.x; a.tz = a.z; a.key = id + i; a.target = { id, a, x: a.x, y: 0, z: a.z, on: a.on, live: true }; all.push(a); found.push(a.target); } }
  spawn('lullseal', HERDS.coast.lullseal, i => ({ x: [31.4, 34.3, 25.2][i], z: [-18.4, -16.6, -17][i], yaw: 2.6 + i * .7, size: [1.08, .95, .72][i], hush: 1 }));
  for (const a of all) if (a.key === calls.singer) Object.assign(a, { x: SLAB.x, z: SLAB.z, there: true, hush: 0 });
  spawn('knockshell', HERDS.coast.knockshell, i => ({ x: COVES.flats.x + Math.cos(i * 1.3) * 6.5, z: COVES.flats.z + 2 + Math.sin(i * 1.3) * 5, size: .9 + rnd() * .5 }));
  const ids = Object.keys(COVES); spawn('thrumble', HERDS.coast.thrumble, i => { const c = COVES[ids[i % 3]], mine = blooms.filter(b => Math.hypot(b.x - c.x, b.z - c.z) < c.r); return { cove: ids[i % 3], blooms: mine, x: c.x, z: c.z, y: 3, on: false, show: 0, size: 1 + rnd() * .35 }; });
  spawn('tidestilt', 3, i => ({ x: [-41, -20, -38][i], z: [-15, -19.5, -22][i], size: [1, .92, .7][i] }));
  spawn('silverskip', 3, i => { const [x, z] = [[-.5, -25], [16.5, -30], [-16, -26]][i]; return { x, z, y: 0, led: true, on: false, show: 0, yaw: i * 2 }; });

  const free = (x, z, pad) => !solids.some(q => q.kind !== 'slab' && covers(q, x, z, pad)) && Math.hypot(x, z) < 47, wet = (x, z) => heightAt(x, z) > -.55;
  const pick = (a, x, z, r0, r1, pad, ok = wet) => { for (let i = 0; i < 9; i++) { const w = Math.random() * 6.283, r = r0 + Math.random() * (r1 - r0), X = x + Math.cos(w) * r, Z = z + Math.sin(w) * r; if (free(X, Z, pad) && ok(X, Z)) { a.tx = X; a.tz = Z; return; } } };
  const turn = (a, want, k) => { const w = want - a.yaw; a.yaw += Math.atan2(Math.sin(w), Math.cos(w)) * k; };
  // Walk toward the target and slip round whatever is in the way. Returns the distance left.
  function walk(a, speed, dt, rate = 4) {
    const dx = a.tx - a.x, dz = a.tz - a.z, d = Math.hypot(dx, dz), want = d > .15 ? speed : 0; a.v += (want - a.v) * (1 - Math.exp(-dt * 5)); a.dodge = Math.max(0, (a.dodge || 0) - dt);
    if (d > .15) turn(a, Math.atan2(dx, dz) + (a.dodge ? a.side * 1.25 : 0), 1 - Math.exp(-dt * rate)); const X = a.x + Math.sin(a.yaw) * a.v * dt, Z = a.z + Math.cos(a.yaw) * a.v * dt;
    if (free(X, Z, .28) || a.stuck > .5 || !free(a.x, a.z, .28)) { a.x = X; a.z = Z; a.walked += a.v * dt; if (!a.call) a.stuck = 0; } else { if (!a.dodge) a.side = Math.random() < .5 ? -1 : 1; a.dodge = .8; a.stuck = (a.stuck || 0) + dt; turn(a, a.yaw + a.side, dt * 5); } return d;
  }
  // Head for a place that is some way off. Whoever gets no closer for a while goes round what is in the way, first on one side and then on the other, further out each time.
  function aim(a, p, dt) {
    const dx = p.x - a.x, dz = p.z - a.z, d = Math.hypot(dx, dz); if (a.best === undefined || d < a.best - .15 || d > a.best + 6) { a.best = d; a.slow = 0; if (!a.round) a.tries = 0; } else a.slow += dt;
    if (a.round && ((a.round.left -= dt) < 0 || Math.hypot(a.round.x - a.x, a.round.z - a.z) < .4)) { a.round = null; a.best = d; a.slow = 0; }
    if (!a.round && a.slow > 1.2 && d > 1) { const n = a.tries = (a.tries || 0) + 1, far = 1.6 + n * .5, s = n % 2 ? 1 : -1; a.round = { x: a.x + (dz * s - dx * .35) / d * far, z: a.z + (-dx * s - dz * .35) / d * far, left: far * 1.6 }; }
    a.tx = (a.round || p).x; a.tz = (a.round || p).z;
  }
  function come(a, speed, dt) {      // called over by ERIS: go to the spot, then turn to face it
    a.tx = a.call.x; a.tz = a.call.z; a.scare = 0; a.down = false; const gap = Math.hypot(a.tx - a.x, a.tz - a.z), left = a.near ? gap : walk(a, Math.min(speed * (a.call.haste || 1), .35 + gap * 1.6), dt, 6); a.near = left < (a.near ? .4 : .18); if (a.near) { a.v *= Math.exp(-dt * 8); turn(a, a.call.yaw, 1 - Math.exp(-dt * 5)); }
  }
  return {
    found, all,
    update(dt, t, body, night) {
      const noise = body.hush ? 0 : Math.hypot(body.vx, body.vz), still = ids.filter(id => calls.loud[id] < .2), hushed = id => calls.healed || calls.loud[id] < .2;
      for (const a of all) {
        if (a.play) continue;       // it is acting something out, see acts/stage.js
        const dx = a.x - body.x, dz = a.z - body.z, d = Math.hypot(dx, dz) || 1, T0 = t + a.seed; a.wait -= dt; if (!a.call) a.near = false; const quiet = quietAt(a.x, a.z);
        if (a.id === 'lullseal') {
          const mine = calls.singer === a.key; a.onto = mine ? 'slab' : ''; const want = a.call || a.treat || mine || quiet > .5 ? 0 : 1; a.hush += (want - a.hush) * Math.min(1, dt * 3); let sing = 0;
          if (a.call) come(a, 1.1, dt);
          else if (mine) {       // the one that gives the deep note lies on the flat rock and listens to the horn
            aim(a, SLAB, dt); const left = walk(a, .95, dt) + (a.round ? 9 : 0); a.there = left < .5; if (a.there) { a.v = 0; turn(a, Math.atan2(COVES.cliffs.horn.x - a.x, COVES.cliffs.horn.z - a.z), Math.min(1, dt * 2)); const q = calls.now.cliffs; if (q.answer === 3) sing = Math.sin(clamp(q.k * 1.1) * PI); }
          } else { if (!a.friend && d < 1.6 && noise > 3) { pick(a, a.x + dx / d * 3, a.z + dz / d * 3, 0, 2, .7); a.wait = 5; } if (a.wait < 0) { a.wait = 12 + Math.random() * 14; pick(a, a.home.x, a.home.z, 0, quiet > .5 ? 4 : 1.2, .7, (x, z) => { const y = heightAt(x, z); return y > -.3 && y < .8 && Math.hypot(x - SLAB.x, z - SLAB.z) > SLAB.r + 1.4; }); } walk(a, .6, dt, 2); }
          if (hushed('cliffs') && !a.call && a.v < .1) sing = Math.max(sing, smooth(.86, 1, Math.sin(T0 * .33))); a.sing = (a.sing || 0) + (sing - (a.sing || 0)) * Math.min(1, dt * 9);
        } else if (a.id === 'knockshell') {
          if (a.call) { a.tuck = Math.max(0, (a.tuck || 0) - dt * 4); come(a, 1, dt); }
          else { if (!a.friend && d < 2 && noise > 2.4) a.hide = 1.8; a.hide = Math.max(0, (a.hide || 0) - dt); a.tuck = clamp((a.tuck || 0) + (a.hide ? dt * 7 : -dt * 2)); if (a.wait < 0) { a.wait = 3 + Math.random() * 5; pick(a, a.home.x, a.home.z, 0, 3.6, .35); } walk(a, a.tuck > .1 ? 0 : .42, dt, 5); }
        } else if (a.id === 'thrumble') {
          const on = hushed(a.cove); a.show = clamp(a.show + (on ? dt * .8 : -dt)); a.on = a.show > .02; if (!a.on) continue; let X, Y, Z;
          if (a.call) { const c = a.call; X = c.x; Y = c.y; Z = c.z; a.near = Math.hypot(X - a.x, Y - a.y, Z - a.z) < .12; if (a.near) a.yaw = c.yaw; a.rest = false; }
          else {
            if (!a.flower || a.wait < 0) { a.wait = 4 + Math.random() * 6; const list = calls.healed && Math.random() < .3 ? blooms : a.blooms; a.flower = list[Math.floor(Math.random() * list.length)] || { ...COVES[a.cove], y: 1.4 }; }
            const f = a.flower, close = Math.hypot(f.x - a.x, f.z - a.z) < .5 && a.wait < 3.4; a.rest = close && a.y < f.y + .3; X = f.x + (close ? 0 : Math.sin(T0 * 1.7) * .35); Z = f.z + (close ? 0 : Math.cos(T0 * 1.4) * .35); Y = f.y + (close || night > .7 ? .2 : .75 + Math.sin(T0 * 2.3) * .16);
          }
          const qx = X - a.x, qy = Y - a.y, qz = Z - a.z, q = Math.hypot(qx, qy, qz), k = Math.min(1, dt * ((a.call ? 1.8 : 1.5) / Math.max(q, .01) + 1.2)); a.x += qx * k; a.y += qy * k; a.z += qz * k; if (!a.near && q > .05) turn(a, Math.atan2(qx, qz), Math.min(1, dt * 8));
        } else if (a.id === 'tidestilt') {
          const near = hushed('flats'), hx = near ? COVES.flats.x : a.home.x, hz = near ? COVES.flats.z - 1 : a.home.z; if (d < (noise > 3 ? 8 : 2.4) && noise > .2) { a.scare = 1.5; pick(a, a.x + dx / d * 6, a.z + dz / d * 6, 0, 3, .5, (x, z) => heightAt(x, z) > -.75); } a.scare = Math.max(0, (a.scare || 0) - dt);
          if (!a.scare && a.wait < 0) { a.wait = 5 + Math.random() * 7; pick(a, hx, hz, 1, near ? 9 : 3, .5, (x, z) => heightAt(x, z) > -.75 && shore(x, z) < 6); } const left = walk(a, a.scare ? 3.6 : .75, dt, a.scare ? 7 : 3); a.down = !a.scare && left < .4 && Math.sin(T0 * .5) > 0; a.alert = d < 7 || quiet < .5 && a.wait > 3;
        } else { const on = calls.healed || still.length > 1; a.show = clamp(a.show + (on ? dt : -dt)); a.on = a.show > .02; if (!a.on) continue; a.x = a.home.x + Math.sin(T0 * .06) * 2; a.z = a.home.z + Math.cos(T0 * .05) * 1.5; a.y = 0; }
        if (a.id !== 'thrumble' && a.id !== 'silverskip') { const h = heightAt(a.x, a.z), y = a.id !== 'lullseal' ? h : lerp(Math.max(-.22, h), SLAB.y, a.onto ? smooth(SLAB.r + .7, SLAB.r - .3, Math.hypot(a.x - SLAB.x, a.z - SLAB.z)) : 0); a.y = !a.y || Math.abs(y - a.y) > 2 ? y : a.y + (y - a.y) * Math.min(1, dt * 9); }
        a.g.position.set(a.x, a.y, a.z); a.g.rotation.y = a.yaw; a.g.scale.setScalar(Math.max(.01, (a.size || 1) * a.show)); pose(a, dt, T0, body);
      }
      for (const a of all) { a.g.visible = a.on; Object.assign(a.target, { x: a.x, z: a.z, on: a.on && a.show > .5, y: a.y + tall[a.id] * (a.size || 1) }); }
    },
    singing: () => all.some(a => a.key === calls.singer && a.there && !a.call)       // is the deep voice in its place?,
  };
}
