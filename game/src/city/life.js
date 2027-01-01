// The flooded city's animals: what they look like, how they move, and what they do as the sea goes up and down around them.
import * as T from 'three';
import { pose } from '../lively.js';
import ERIS from '../eris.js';
import { clamp, lerp, random } from '../level.js';
import { HERDS } from '../herds.js';
import { covers } from '../physics.js';
import { blade, condense, merge } from '../living.js';
import { CHAIN, MOUTH, drop, heightAt, inWell, seaAt, solids } from './level.js';
import { PLANTS } from './flora.js';
import { MACHINES } from './works.js';

const { mat, add, group, loft, box, cyl } = ERIS, PI = Math.PI, ball = (r, d = 1) => new T.IcosahedronGeometry(r, d);
const fishes = 15;

// Each builder returns a pose function: (time, walking speed, state) => void
const BUILD = {
  rillotter(g) {       // state.swim: 0 on its feet, 1 afloat
    const fur = mat('#4f5f78', { rough: .55, rim: .5 }), pale = mat('#d9e2dc', { rough: .8, rim: .4 }), dark = mat('#15181f', { rough: .3 }), web = mat('#e88f6a', { rough: .6, rim: .3 });
    const body = group(g, [0, .22, 0]); add(body, loft([[-.46, .1, .1, .03], [-.3, .2, .19, .06], [0, .23, .22, .07, .01], [.24, .19, .19, .06, .02], [.36, .13, .14, .04, .03]]), fur); add(body, loft([[-.24, .13, .06, .02, -.075], [.08, .17, .07, .03, -.08], [.34, .1, .06, .02, -.03]]), pale);
    const head = group(body, [0, .07, .37], 'head'); add(head, loft([[-.07, .15, .15, .05], [.05, .19, .16, .05, .01], [.15, .13, .1, .04, -.015], [.2, .08, .06, .02, -.02]]), fur); add(head, loft([[.08, .13, .07, .03, -.035], [.205, .09, .055, .02, -.03]]), pale); add(head, ball(.024, 0), dark, [0, .005, .21]); for (const s of [-1, 1]) { add(head, ball(.021, 0), dark, [s * .066, .04, .12]); add(head, ball(.032, 0), fur, [s * .08, .075, -.01]); for (const k of [0, 1]) add(head, box(.09, .004, .004, .001), pale, [s * .09, -.02 - k * .015, .16], [0, s * .35, s * (.1 - k * .25)]); }
    const tail = group(body, [0, 0, -.42]), tip = group(tail, [0, 0, -.26]); add(tail, loft([[-.28, .09, .06, .02], [.04, .11, .1, .03]]), fur); add(tip, loft([[-.3, .03, .02, .005], [-.1, .1, .045, .015], [.02, .09, .055, .02]]), fur);
    const legs = [[-.09, .22], [.09, .22], [-.09, -.24], [.09, -.24]].map(([x, z]) => { const l = group(body, [x, -.06, z]); add(l, cyl(.035, .03, .15, 5), fur, [0, -.07, 0]); add(l, box(.075, .02, .1, .006), web, [0, -.148, .02]); return l; }); condense(g);
    return (t, v, s) => {
      const w = s?.swim || 0, k = Math.min(1, v / .5), p = (s?.walked || 0) * 7; body.position.y = .22 - w * .1 + Math.abs(Math.sin(p)) * .03 * k * (1 - w) + Math.sin(t * 1.4) * .015 * w; body.rotation.x = (s?.treat && !w ? -.28 : 0) + Math.sin(p) * .07 * k * (1 - w); body.rotation.z = w * Math.sin(t * .5) * .12;
      legs.forEach((l, i) => { l.rotation.x = lerp(Math.sin(p + (i === 0 || i === 3 ? 0 : PI)) * .8 * k, 1.1 + Math.sin(t * 6 + i * 1.6) * .35, w); }); head.rotation.x = s?.treat ? Math.sin(t * (s.treat === 'eat' ? 11 : 3)) * .1 : -.1 * w + Math.sin(t * .8) * .06; head.rotation.y = s?.treat ? 0 : Math.sin(t * .61) * .5 * (1 - k); head.rotation.z = s?.treat === 'pet' ? Math.sin(t * 2.4) * .2 : 0; tail.rotation.y = Math.sin(t * lerp(2, 4, w)) * (.2 + .2 * w); tip.rotation.y = Math.sin(t * lerp(2, 4, w) - .9) * .45; tail.rotation.x = .1 * (1 - w);
    };
  },
  tilecrab(g) {       // wears a roof tile, and tucks in under it
    const tile = mat('#c4704e', { rough: .85, rim: .25 }), edge = mat('#e2a07a', { rough: .85, rim: .25 }), skin = mat('#5fb3b0', { rough: .5, rim: .5 }), dark = mat('#14161d', { rough: .3 }), body = group(g, [0, .17, 0]);
    add(body, loft([[-.15, .24, .1, .04], [.02, .32, .13, .05], [.15, .22, .09, .04]]), skin); const roof = []; for (let i = 0; i < 3; i++) roof.push([new T.CylinderGeometry(.19 - i * .012, .2 - i * .012, .17, 7, 1, false, -PI / 2, PI), [0, .035 + i * .012, -.13 + i * .13], [-PI / 2, 0, 0], [1, 1, .72]]); add(body, merge(roof), tile); add(body, box(.42, .025, .05, .008), edge, [0, .06, .215]);
    const legs = [-1, 1].flatMap(s => [-.1, 0, .1].map((z, i) => { const l = group(body, [s * .13, -.01, z]); add(l, box(.13, .03, .035, .008), skin, [s * .07, .02, 0], [0, 0, s * .35]); add(l, new T.ConeGeometry(.018, .19, 5), skin, [s * .13, -.065, 0], [PI, 0, 0]); return { l, s, i }; })), claws = [-1, 1].map(s => { const c = group(body, [s * .13, -.02, .17]); add(c, loft([[0, .04, .04, .01], [.08, .09, .07, .02], [.14, .07, .05, .015]]), skin); add(c, box(.1, .03, .05, .006), skin, [-s * .05, 0, -.01]); for (const q of [-1, 1]) add(c, new T.ConeGeometry(.02, .09, 5), edge, [q * .024, 0, .17], [PI / 2, 0, 0]); return { c, s }; }), eyes = [-1, 1].map(s => { const e = group(body, [s * .05, .03, .17]); add(e, cyl(.01, .013, .08, 5), skin, [0, .04, .01]); add(e, ball(.024, 0), dark, [0, .09, .012]); return e; }); condense(g);
    return (t, v, s) => { const k = Math.min(1, v / .3), p = (s?.walked || 0) * 16, hide = s?.scare ? 1 : 0; body.position.y = lerp(body.position.y, .17 - hide * .09, .2); for (const { l, s: q, i } of legs) { l.rotation.y = Math.sin(p + i * 2.1 + (q > 0 ? PI : 0)) * .4 * k; l.rotation.z = q * Math.max(0, Math.cos(p + i * 2.1 + (q > 0 ? PI : 0))) * .35 * k; } for (const { c, s: q } of claws) { c.rotation.y = q * (.3 - hide * .7); c.rotation.x = s?.treat === 'wave' ? (q > 0 ? -1 + Math.sin(t * 9) * .4 : 0) : s?.treat ? Math.sin(t * 9 + q) * .25 - .3 : Math.sin(t * 1.3 + q) * .1; } eyes.forEach((e, i) => { e.scale.y = lerp(e.scale.y, hide ? .2 : 1, .15); e.rotation.z = Math.sin(t * .9 + i * 2) * .2; }); };
  },
  gardenback(g) {       // a slow grazer that carries its own reef
    const skin = mat('#6f9490', { rough: .75, rim: .4 }), pale = mat('#b9cdb8', { rough: .8, rim: .35 }), shell = mat('#8b7f73', { rough: .95, rim: .25 }), plate = mat('#a69a88', { rough: .9, rim: .25 }), dark = mat('#15191c', { rough: .3 });
    const body = group(g, [0, .72, 0]); add(body, ball(1, 1), shell, [0, .1, 0]).scale.set(1.02, .62, 1.36); add(body, merge([[ball(1, 1), [0, -.1, 0], [0, 0, 0], [.94, .36, 1.26]]]), pale); for (const [x, y, z, r] of [[0, .62, 0, .4], [.52, .42, .3, .32], [-.52, .42, .3, .32], [.5, .42, -.45, .32], [-.5, .42, -.45, .32], [0, .5, .78, .3], [0, .5, -.85, .3]]) add(body, new T.CylinderGeometry(r * .72, r, .14, 6), plate, [x, y, z], [z * .42, 0, -x * .62]);
    const grow = group(body, [0, 0, 0]); for (const [id, x, y, z, k] of [['cupcoral', 0, .66, .1, .9], ['cupcoral', -.45, .45, -.4, .7], ['cupcoral', .48, .46, .38, .6], ['stairmoss', .3, .58, -.1, .9], ['stairmoss', -.32, .56, .35, .8], ['tileweed', .1, .52, -.72, .8], ['tileweed', -.5, .47, .1, .6]]) for (const [geo, c, o] of PLANTS[id]) add(grow, geo, mat(c, o), [x, y, z], [z * .3, x * 3, -x * .5]).scale.setScalar(k);
    const neck = group(body, [0, -.02, 1.12]), head = group(neck, [0, .22, .38], 'head'); add(neck, loft([[-.2, .44, .4, .13, -.04], [.15, .34, .32, .1, .08], [.42, .3, .28, .09, .2]]), skin); add(head, loft([[-.12, .32, .3, .1], [.1, .4, .33, .11, .02], [.3, .32, .24, .08, -.03], [.42, .24, .15, .05, -.06]]), skin); add(head, loft([[.02, .3, .1, .04, -.13], [.43, .2, .07, .03, -.11]]), pale); for (const s of [-1, 1]) { add(head, ball(.04, 0), dark, [s * .19, .06, .16]); add(head, box(.09, .03, .13, .01), skin, [s * .18, .115, .15]); }
    const legs = [[-.74, .7], [.74, .7], [-.72, -.74], [.72, -.74]].map(([x, z], i) => { const l = group(g, [x, .55, z]); add(l, loft([[-.62, .4, .12, .04, 0], [-.3, .34, .2, .07], [.12, .3, .26, .09]]), skin, [0, 0, 0], [-PI / 2, 0, 0]); add(l, merge([-1, 0, 1].map(k => [ball(.05, 0), [k * .12, -.5, .112]])), pale); return l; }), tail = group(body, [0, -.05, -1.25]); add(tail, blade(.6, .16), skin, [0, 0, 0], [-1.8, 0, 0]); condense(g);
    return (t, v, s) => {
      const k = Math.min(1, v / .25), p = (s?.walked || 0) * 3, z = s?.sleep || 0, eat = s?.treat === 'eat'; body.position.y = lerp(.72, .5, z) + Math.sin(t * lerp(1, .55, z)) * .025 + Math.abs(Math.sin(p)) * .03 * k; body.rotation.z = Math.sin(p) * .03 * k; legs.forEach((l, i) => { l.rotation.x = Math.sin(p + (i === 0 || i === 3 ? 0 : PI)) * .4 * k; l.scale.y = lerp(1, .72, z); });
      neck.rotation.x = lerp(neck.rotation.x, s?.treat ? .1 : z ? .3 : s?.down ? .5 : -.1, .05); head.rotation.x = lerp(head.rotation.x, eat ? Math.sin(t * 7) * .1 : z ? .05 : -.05, .15); head.rotation.y = s?.treat || z ? 0 : Math.sin(t * .4) * .35; head.rotation.z = s?.treat === 'pet' ? Math.sin(t * 1.8) * .15 : 0; tail.rotation.y = Math.sin(t * (s?.treat ? 5 : 1)) * .4;
    };
  },
  lamplet(g) {       // a small jelly that left the water and never noticed
    const bell = mat('#9ff0dc', { rough: .15, glow: .55, rim: .9 }), rim = mat('#fff1c9', { rough: .4, glow: .8 }), thread = mat('#7fd6cf', { glow: .5, double: true }), top = group(g); add(top, new T.SphereGeometry(.13, 10, 6, 0, PI * 2, 0, PI * .55), bell); add(top, new T.TorusGeometry(.125, .014, 5, 14), rim, [0, -.018, 0], [PI / 2, 0, 0]); add(top, ball(.045, 0), rim, [0, .03, 0]);
    const arms = [...Array(6)].map((_, i) => { const a = i * PI / 3, h = group(top, [Math.sin(a) * .12, -.02, Math.cos(a) * .12]); add(h, blade(.24 + (i % 2) * .1, .012), thread, [0, 0, 0], [PI, a, 0]); return { h, i }; }); condense(g);
    return (t, v, s) => { const b = Math.max(0, Math.sin(t * (s?.rest ? 1.2 : 2.6))) ** 2, q = 1 - b * .22; top.scale.set(q, 1 + b * .25, q); g.children[0].position.y = b * .03; for (const { h, i } of arms) { h.rotation.x = Math.sin(t * 1.7 + i) * .22; h.rotation.z = Math.cos(t * 1.4 + i * 1.3) * .22; } };
  },
  threadfin(g) {       // a school that turns as one
    const side = mat('#cfeaf0', { rough: .2, metal: .3, rim: .6, glow: .12 }), fin = mat('#ff9e6b', { rough: .5, glow: .3, double: true }), rnd = random(8);
    const fish = [...Array(fishes)].map((_, i) => { const f = group(g, [0, 0, 0]); add(f, loft([[-.14, .01, .03, .003], [-.05, .035, .085, .012], [.05, .045, .1, .014], [.12, .02, .04, .006]]), side); add(f, blade(.11, .03), fin, [0, 0, -.13], [-PI / 2, 0, PI / 2]); add(f, blade(.16, .01), fin, [0, .04, .02], [-1.1, 0, 0]); const a = i * 2.4, r = .22 + Math.sqrt(i) * .2; return { f, a, r, h: (rnd() - .5) * .5, k: rnd() * 6 }; }); condense(g);
    return (t, v, s) => { const wide = s?.open || 0, tight = (s?.scare ? .55 : 1) * (1 + wide * .5); for (const { f, a, r: r0, h, k } of fish) { const r = r0 + wide * .75; f.position.set(Math.sin(a) * r * tight + Math.sin(t * 1.1 + k) * .07, h * tight + Math.sin(t * .9 + k * 2) * .06, Math.cos(a) * r * tight + Math.cos(t * .8 + k) * .09); f.rotation.y = Math.sin(t * 9 + k) * .22; } };
  },
};
// A stand-alone model of any log entry, with an optional pose function
export function modelOf(id) {
  const g = new T.Group(); if (BUILD[id]) return { g, pose: BUILD[id](g) };
  if (MACHINES[id]) { MACHINES[id](g); return { g }; }
  for (const [geo, c, o] of PLANTS[id]) add(g, geo, mat(c, o)); return { g };
}

export function buildLife(scene, tide) {
  const rnd = random(61), all = [], found = [], tall = { rillotter: .28, tilecrab: .16, gardenback: 1, lamplet: 0, threadfin: 0 };
  function spawn(id, n, make) { for (let i = 0; i < n; i++) { const g = group(scene, [0, 0, 0], id), a = { id, g, pose: BUILD[id](g), seed: rnd() * 20, walked: 0, yaw: rnd() * 6.3, v: 0, wait: rnd() * 3, tx: 0, tz: 0, on: true, show: 1, x: 0, z: 0, y: 0, ...make(i) }; a.home = { x: a.x, z: a.z }; a.tx = a.x; a.tz = a.z; a.key = id + i; a.target = { id, a, x: a.x, y: 0, z: a.z, on: a.on, live: true }; all.push(a); found.push(a.target); } }
  const town = (a, r) => ({ x: Math.sin(a) * r, z: Math.cos(a) * r });
  spawn('rillotter', HERDS.city.rillotter, i => ({ ...town([.25, -.9, 1.3, 2.1][i], [30.5, 27, 21, 11.5][i]), size: [1, 1.1, .75, 1.05][i], swim: 0 }));
  spawn('tilecrab', HERDS.city.tilecrab, i => ({ ...(i < 5 ? town([-.3, .75, -.75, 1.45, .15][i], [33, 34, 23, 22, 12][i]) : { x: -4, z: -26 }), size: .9 + rnd() * .4 }));
  spawn('gardenback', HERDS.city.gardenback, i => i ? { ...town(2.05, 23.6), size: .85, sleep: 0 } : { x: CHAIN.x, z: CHAIN.z, yaw: -1.2, size: 1, sleep: tide.moved ? 0 : 1 });
  spawn('lamplet', HERDS.city.lamplet, i => ({ ...(i < 6 ? town(i * 1.05 - .5, 14 + (i % 3) * 9) : { x: (i - 6.5) * 9, z: -18 }), y: 3, size: 1 + rnd() * .6 }));
  spawn('threadfin', 3, i => ({ ...[{ x: MOUTH.x, z: MOUTH.z, r: 3.3 }, { x: -9, z: -24, r: 2.8 }, { x: 11, z: -25.6, r: 2.8 }][i], y: -5, led: true, turn: i % 2 ? -1 : 1 })); for (const a of all) if (a.id === 'threadfin') a.c = { ...a.home };

  const free = (x, z, pad) => !solids.some(q => !q.off && !q.clear && q.kind !== 'pod' && covers(q, x, z, pad)) && Math.hypot(x, z) < 50 && !inWell(x, z);
  const pick = (a, x, z, r0, r1, pad, ok = () => true) => { for (let i = 0; i < 9; i++) { const w = Math.random() * 6.283, r = r0 + Math.random() * (r1 - r0), X = x + Math.cos(w) * r, Z = z + Math.sin(w) * r; if (free(X, Z, pad) && ok(X, Z)) { a.tx = X; a.tz = Z; return; } } };
  const turn = (a, want, k) => { const w = want - a.yaw; a.yaw += Math.atan2(Math.sin(w), Math.cos(w)) * k; }, dry = (x, z) => drop(x, z) < .05;
  // Walk toward the target and slip round whatever is in the way. Returns the distance left.
  function walk(a, speed, dt, rate = 4, pad = .28) {
    const dx = a.tx - a.x, dz = a.tz - a.z, d = Math.hypot(dx, dz), want = d > .15 ? speed : 0; a.v += (want - a.v) * (1 - Math.exp(-dt * 5)); a.dodge = Math.max(0, (a.dodge || 0) - dt);
    if (d > .15) turn(a, Math.atan2(dx, dz) + (a.dodge ? a.side * 1.25 : 0), 1 - Math.exp(-dt * rate)); const X = a.x + Math.sin(a.yaw) * a.v * dt, Z = a.z + Math.cos(a.yaw) * a.v * dt;
    if (free(X, Z, pad) || a.stuck > .5 || !free(a.x, a.z, pad)) { a.x = X; a.z = Z; a.walked += a.v * dt; if (!a.call) a.stuck = 0; } else { if (!a.dodge) a.side = Math.random() < .5 ? -1 : 1; a.dodge = .8; a.stuck = (a.stuck || 0) + dt; turn(a, a.yaw + a.side, dt * 5); } return d;
  }
  function come(a, speed, dt) {      // called over by ERIS: go to the spot, then turn to face it
    a.tx = a.call.x; a.tz = a.call.z; a.scare = 0; a.down = false; const gap = Math.hypot(a.tx - a.x, a.tz - a.z), left = a.near ? gap : walk(a, Math.min(speed * (a.call.haste || 1), .35 + gap * 1.6), dt, 6); a.near = left < (a.near ? .4 : .18); if (a.near) { a.v *= Math.exp(-dt * 8); turn(a, a.call.yaw, 1 - Math.exp(-dt * 5)); }
  }
  return {
    found, all,
    update(dt, t, body, night) {
      const noise = body.hush ? 0 : Math.hypot(body.vx, body.vz);
      for (const a of all) {
        if (a.play) continue;       // it is acting something out, see acts/stage.js
        const dx = a.x - body.x, dz = a.z - body.z, d = Math.hypot(dx, dz) || 1, T0 = t + a.seed, ground = heightAt(a.x, a.z), top = seaAt(a.x, a.z); a.wait -= dt; if (!a.call) a.near = false; if (a.id !== 'threadfin') a.scare = Math.max(0, (a.scare || 0) - dt);
        if (a.id === 'rillotter') {
          if (a.call) come(a, 1.7, dt);
          else { if (!a.friend && d < 2.6 && noise > 3 && !a.scare) { a.scare = 1.3; pick(a, a.x + dx / d * 6, a.z + dz / d * 6, 0, 3, .4, dry); } if (a.wait < 0) { a.wait = 5 + Math.random() * 7; pick(a, a.home.x, a.home.z, 0, 7, .4, dry); } walk(a, a.scare ? 3.8 : a.swim > .5 ? 1.2 : .9, dt, 3.5); }
          a.swim += ((top > ground + .3 ? 1 : 0) - a.swim) * Math.min(1, dt * 4); const y = Math.max(ground, top - .2 * (a.size || 1)); a.y = !a.y || Math.abs(y - a.y) > 3 ? y : a.y + (y - a.y) * Math.min(1, dt * 7);
        } else if (a.id === 'tilecrab') {
          if (a.call) come(a, 1.1, dt);
          else { if (!a.friend && d < 2.4 && noise > 2.4) { a.scare = 1.8; a.tx = a.x; a.tz = a.z; } if (a.wait < 0) { a.wait = 4 + Math.random() * 8; pick(a, a.home.x, a.home.z, 0, 4.5, .3); } if (a.scare) a.v = 0; else walk(a, .55, dt, 3); }
          a.y = ground;
        } else if (a.id === 'gardenback') {
          const on = a.key === 'gardenback0' && !tide.moved; a.busy = top - ground > 1.35; a.sleep = clamp(a.sleep + (on && !a.call ? dt / 2 : -dt / 1.6)); if (!on && a.key === 'gardenback0' && !a.left) { a.left = true; a.home = { x: -9.6, z: 8 }; a.wait = 2.5; if (d > 20) { a.x = a.tx = a.home.x; a.z = a.tz = a.home.z; } }
          if (a.call) come(a, .9, dt); else if (!on && a.sleep < .1) { if (a.wait < 0) { a.wait = 12 + Math.random() * 12; pick(a, a.home.x, a.home.z, 0, 3.6, 1.1, dry); } const left = walk(a, .4, dt, 1.1, .95); a.down = left < .4 && Math.sin(T0 * .3) > -.2; } else { if (Math.hypot(a.home.x - a.x, a.home.z - a.z) > .6 && on) { a.tx = a.home.x; a.tz = a.home.z; walk(a, .5, dt, 1.4, .2); } else a.v *= Math.exp(-dt * 4); a.down = false; }
          a.y = !a.y ? ground : a.y + (ground - a.y) * Math.min(1, dt * 7);
        } else if (a.id === 'lamplet') {
          let X, Y, Z; if (a.call) { const c = a.call; X = c.x; Y = c.y + .1; Z = c.z; a.near = Math.hypot(X - a.x, Y - a.y, Z - a.z) < .14; if (a.near) a.yaw = c.yaw; }
          else { if (a.wait < 0) { a.wait = 6 + Math.random() * 8; const w = Math.random() * 6.3, r = Math.random() * 5; a.tx = a.home.x + Math.cos(w) * r; a.tz = a.home.z + Math.sin(w) * r; } X = a.tx; Z = a.tz; Y = Math.max(heightAt(a.x, a.z), top) + 1.5 + Math.sin(T0 * .5) * .5 + night * .4; }
          a.rest = a.near; const qx = X - a.x, qy = Y - a.y, qz = Z - a.z, q = Math.hypot(qx, qy, qz), k = Math.min(1, dt * (a.call ? 1.5 / Math.max(q, .01) + 1.2 : .45 / Math.max(q, .01) + .12)); a.x += qx * k; a.y += qy * k; a.z += qz * k;
        } else {
          const w = T0 * .16 * a.turn, near = d < 3 && noise > 1.6; a.scare = clamp((a.scare || 0) + (near ? dt * 3 : -dt * .5)); a.push = (a.push || 0) + ((near ? 1.8 : 0) - (a.push || 0)) * Math.min(1, dt * 2); const r = a.r + a.push, X = a.c.x + Math.sin(w) * r, Z = a.c.z + Math.cos(w) * r; a.yaw = Math.atan2(X - a.x, Z - a.z); a.v = 1; a.x = X; a.z = Z; const g0 = heightAt(X, Z), s0 = seaAt(X, Z), y = Math.min(s0 - (a.key === 'threadfin0' ? .95 : .32), Math.max(g0 + .45, lerp(g0, s0, .45 + Math.sin(T0 * .23) * .2))); a.y += (y - a.y) * Math.min(1, dt * 2); a.on = s0 - g0 > .5;
        }
        a.g.position.set(a.x, a.y, a.z); a.g.rotation.y = a.yaw; a.g.scale.setScalar(Math.max(.01, (a.size || 1) * a.show)); pose(a, dt, T0, body); a.g.visible = a.on; Object.assign(a.target, { x: a.x, z: a.z, on: a.on, y: a.y + tall[a.id] * (a.size || 1) });
      }
    },
  };
}

