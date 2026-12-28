// Hoarfell's animals: what they look like, how they move, and what they do once there is some warmth to be had.
import * as T from 'three';
import { pose } from '../lively.js';
import ERIS from '../eris.js';
import { clamp, lerp, random, smooth } from '../level.js';
import { HERDS } from '../herds.js';
import { covers } from '../physics.js';
import { blade, condense, merge, onto } from '../living.js';
import { EMBERS, ICE, LAKE, VALLEYS, heightAt, ice, solids, windOf } from './level.js';
import { PLANTS, bareAt } from './flora.js';
import { MACHINES } from './works.js';

const { mat, add, group, loft, box, cyl } = ERIS, PI = Math.PI, IDS = Object.keys(VALLEYS), ball = (r, d = 1) => new T.IcosahedronGeometry(r, d);

// Each builder returns a pose function: (time, walking speed, state) => void
const BUILD = {
  mufflox(g) {       // a small hill of wool with a face at one end
    const wool = mat('#8d6e5c', { rough: 1, rim: .45 }), light = mat('#b8977d', { rough: 1, rim: .45 }), face = mat('#4a3a38', { rough: .8, rim: .3 }), horn = mat('#e8dcc4', { rough: .5, rim: .3 }), dark = mat('#17141a', { rough: .3 }), frost = mat('#eef5ff', { rough: .9, rim: .3 });
    const body = group(g, [0, .95, 0]); add(body, loft([[-.95, .5, .5, .16, -.02], [-.7, 1, .95, .28, .02], [-.05, 1.16, 1.12, .32, .08], [.5, 1.05, 1.06, .3, .1], [.8, .66, .72, .2, .02]]), wool); add(body, loft([[-.62, .7, .3, .12, .5], [0, .84, .34, .14, .6], [.5, .74, .3, .12, .58]]), frost);
    const skirt = []; for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2, x = Math.sin(a) * .52, z = Math.cos(a) * .82 - .06; skirt.push([new T.ConeGeometry(.17, .62 + (i % 3) * .08, 5), [x, -.42, z], [PI, a, 0]]); } add(body, merge(skirt), light);
    const head = group(body, [0, -.02, .86], 'head'); add(head, loft([[-.12, .5, .5, .14, .06], [.14, .42, .44, .13, .02], [.4, .28, .26, .08, -.08], [.48, .2, .16, .05, -.09]]), face); add(head, merge([0, 1, 2, 3, 4].map(i => [new T.ConeGeometry(.1, .34, 5), [(i - 2) * .1, .13, .14 - Math.abs(i - 2) * .03], [PI - .5, 0, (i - 2) * .12]])), wool);
    for (const s of [-1, 1]) { add(head, ball(.032, 0), dark, [s * .165, .03, .27]); add(head, merge([[cyl(.075, .1, .3, 6), [s * .32, .14, .02], [0, 0, s * -1.35]], [cyl(.055, .075, .28, 6), [s * .5, .05, .06], [.2, 0, s * -.25 + PI]], [new T.ConeGeometry(.055, .3, 6), [s * .53, .02, .22], [1.25, 0, s * .1]]]), horn); add(head, blade(.2, .07), wool, [s * .24, .02, -.02], [0, 0, s * -2]); }
    const tail = group(body, [0, .12, -.95]); add(tail, ball(.13, 0), light); const legs = [[-.3, .42], [.3, .42], [-.3, -.5], [.3, -.5]].map(([x, z]) => { const l = group(g, [x, .55, z]); add(l, cyl(.13, .11, .5, 6), wool, [0, -.24, 0]); add(l, cyl(.12, .14, .12, 6), dark, [0, -.49, 0]); return l; }); condense(g);
    return (t, v, s) => {
      const k = Math.min(1, v / .7), p = (s?.walked || 0) * (v > 2.5 ? 2.6 : 3.4), eat = s?.treat === 'eat'; legs.forEach((l, i) => { l.rotation.x = Math.sin(p + (i === 0 || i === 3 ? 0 : PI)) * .55 * k; }); body.position.y = .95 + Math.abs(Math.sin(p)) * .06 * k + Math.sin(t * 1.1) * .012; body.rotation.z = Math.sin(p) * .035 * k + (s?.treat === 'pet' ? Math.sin(t * 13) * .02 : 0);
      head.rotation.x = lerp(head.rotation.x, s?.down ? .65 : s?.treat ? (eat ? .3 : .12) : Math.sin(t * .6) * .08, .07); head.rotation.y = s?.treat || k > .5 ? 0 : Math.sin(t * .37) * .4; head.rotation.z = s?.treat === 'pet' ? Math.sin(t * 2.1) * .14 : 0; tail.rotation.y = Math.sin(t * (s?.treat ? 10 : 2)) * .5; head.position.y = -.02 + (eat ? Math.sin(t * 9) * .012 : 0);
    };
  },
  pipfox(g) {       // state.dive: 0 to 1, a leap that ends nose first in the snow
    const fur = mat('#f3f6fb', { rough: .85, rim: .5 }), tip = mat('#f09a5a', { rough: .85, rim: .4 }), dark = mat('#2a2632', { rough: .4 });
    const body = group(g, [0, .27, 0]); add(body, loft([[-.24, .12, .13, .04, .01], [-.05, .19, .19, .06, 0], [.14, .17, .18, .05, .02], [.23, .11, .12, .04, .04]]), fur); const head = group(body, [0, .1, .24], 'head'); add(head, loft([[-.08, .16, .16, .05], [.05, .2, .17, .05, .01], [.14, .1, .09, .03, -.02], [.24, .035, .035, .01, -.035]]), fur); add(head, ball(.02, 0), dark, [0, -.03, .245]);
    for (const s of [-1, 1]) { add(head, blade(.17, .055), fur, [s * .065, .06, -.01], [-.1, 0, s * -.3]); add(head, blade(.08, .03), tip, [s * .092, .145, -.02], [-.1, 0, s * -.3]); add(head, ball(.02, 0), dark, [s * .062, .03, .12]); }
    const tail = group(body, [0, .02, -.24]); add(tail, loft([[-.42, .05, .05, .015, .07], [-.28, .15, .14, .04, .04], [-.1, .13, .12, .04, 0], [.02, .05, .05, .015]]), fur); add(tail, loft([[-.52, .015, .015, .004, .09], [-.41, .09, .09, .03, .07], [-.34, .135, .13, .04, .055]]), tip); const legs = [[-.06, .13], [.06, .13], [-.06, -.16], [.06, -.16]].map(([x, z]) => { const l = group(body, [x, -.06, z]); add(l, cyl(.028, .022, .2, 5), fur, [0, -.1, 0]); add(l, cyl(.024, .028, .04, 5), tip, [0, -.19, .005]); return l; }); condense(g);
    return (t, v, s) => {
      const k = Math.min(1, v / .5), p = (s?.walked || 0) * 7, d = s?.dive || 0, hop = Math.sin(d * PI); legs.forEach((l, i) => { l.rotation.x = d ? (i < 2 ? -.9 : .9) * hop : Math.sin(p + (i === 0 || i === 3 ? 0 : PI)) * .75 * k; }); body.position.y = .27 + Math.abs(Math.sin(p)) * .03 * k + hop * .75; body.rotation.x = d ? lerp(-.9, 1.5, d) * Math.min(1, hop * 2.5) : s?.treat ? -.18 : 0;
      head.rotation.x = s?.treat === 'eat' ? .3 + Math.sin(t * 10) * .1 : s?.down ? .45 + Math.sin(t * 7) * .06 : Math.sin(t * .8) * .08; head.rotation.y = s?.treat ? 0 : Math.sin(t * .9) * .4 * (1 - k); head.rotation.z = s?.treat ? Math.sin(t * 3) * .18 : Math.sin(t * .43) > .7 ? .25 : 0; tail.rotation.y = Math.sin(t * (s?.treat ? 12 : 2.6)) * (s?.treat ? .6 : .25); tail.rotation.x = .1 + Math.sin(t * 1.3) * .08; if (s?.curl) { tail.rotation.y = lerp(tail.rotation.y, 2.45, s.curl); tail.rotation.x *= 1 - s.curl; }
    };
  },
  cinderwing(g) {       // a moth the colour of a coal
    const fuzz = mat('#5a3a3c', { rough: .95, rim: .5 }), pale = mat('#f0d8c0', { rough: .9, rim: .4 }), wing = mat('#ff9a52', { rough: .5, glow: .75, double: true }), edge = mat('#6d2f2c', { rough: .7, rim: .3, double: true });
    add(g, loft([[-.13, .03, .03, .01], [-.06, .07, .07, .02], [.03, .08, .08, .025], [.09, .06, .06, .02]]), fuzz); add(g, new T.TorusGeometry(.04, .02, 5, 9), pale, [0, .005, .06]); for (const s of [-1, 1]) { add(g, ball(.018, 0), mat('#17141a', { rough: .3 }), [s * .03, .015, .1]); add(g, blade(.12, .012), pale, [s * .02, .03, .09], [.9, 0, s * -.5]); }
    const half = (pts, s) => { const q = new T.BufferGeometry(), v = []; for (let i = 1; i < pts.length - 1; i++) for (const p of [pts[0], pts[i], pts[i + 1]]) v.push(p[0] * s, 0, p[1]); q.setAttribute('position', new T.Float32BufferAttribute(v, 3)); q.computeVertexNormals(); return q; };
    const wings = [-1, 1].map(s => { const h = group(g, [s * .03, .025, 0]); add(h, half([[0, .02], [.1, .13], [.25, .15], [.24, .03], [.12, -.02]], s), wing); add(h, half([[0, 0], [.13, -.01], [.2, -.08], [.12, -.17], [.03, -.1]], s), wing); add(h, half([[.2, .15], [.25, .15], [.3, .1], [.26, .02], [.23, .04]], s), edge, [0, .003, 0]); add(h, half([[.17, -.05], [.21, -.08], [.12, -.19], [.1, -.15]], s), edge, [0, .003, 0]); return { h, s }; }); condense(g);
    return (t, v, s) => { for (const { h, s: d } of wings) h.rotation.z = d * (s?.rest || s?.treat ? .95 + Math.sin(t * 2.6) * .3 : .2 + Math.sin(t * 15) * .85); g.rotation.x = -.15; };
  },
  bellyskid(g) {       // state.slide: 0 to 1, down on its belly. state.swim: afloat
    const back = mat('#3d5068', { rough: .4, rim: .5 }), front = mat('#f6f3ea', { rough: .6, rim: .4 }), beak = mat('#ffab52', { rough: .5 }), dark = mat('#14161d', { rough: .3 }), scarf = mat('#e8574f', { rough: .8 });
    const tilt = group(g, [0, .015, 0]), body = group(tilt, [0, .24, 0]); add(body, loft([[-.24, .2, .2, .07, .01], [-.05, .37, .35, .12, .02], [.12, .34, .32, .11, .02], [.28, .2, .2, .07, .01]]), back, [0, 0, 0], [-PI / 2, 0, 0]); add(body, loft([[-.2, .16, .1, .04, -.09], [-.04, .29, .16, .07, -.12], [.13, .26, .14, .06, -.11], [.24, .14, .08, .03, -.07]]), front, [0, 0, 0], [-PI / 2, 0, 0]);
    const head = group(body, [0, .32, 0], 'head'); add(head, ball(.135), back).scale.set(1, .95, 1); add(head, ball(.1), front, [0, -.015, .055]).scale.set(1, .9, .9); add(head, new T.ConeGeometry(.035, .11, 5), beak, [0, -.015, .175], [PI / 2, 0, 0]); add(head, blade(.12, .02), scarf, [0, .11, -.03], [-.9, 0, 0]); add(head, blade(.1, .018), scarf, [0, .12, 0], [-.4, 0, 0]); for (const s of [-1, 1]) add(head, ball(.018, 0), dark, [s * .06, .025, .125]);
    const wings = [-1, 1].map(s => { const w = group(body, [s * .17, .12, 0]); add(w, loft([[0, .04, .13, .015], [.16, .035, .15, .015], [.3, .015, .05, .005]]), back, [0, 0, 0], [PI / 2, 0, 0]); return { w, s }; }), feetG = [-1, 1].map(s => { const f = group(tilt, [s * .08, 0, .02]); add(f, merge([-1, 0, 1].map(i => [blade(.12, .02), [0, 0, 0], [1.5, i * .45, 0]])), beak); return { f, s }; }); condense(g);
    return (t, v, s) => { const d = s?.slide || 0, k = Math.min(1, v / .35) * (1 - d), p = (s?.walked || 0) * 11; tilt.rotation.x = d * 1.42; tilt.position.y = .015 + d * .145 - (s?.swim || 0) * .115; tilt.rotation.z = Math.sin(p) * .16 * k; body.rotation.x = -.06; head.rotation.x = -d * 1.1 + (s?.treat ? Math.sin(t * 8) * .1 : 0); head.rotation.y = d ? 0 : Math.sin(t * .7) * .6; for (const { w, s: q } of wings) w.rotation.z = q * (.12 + d * .75 + Math.abs(Math.sin(t * (d ? 9 : 1.1))) * (d ? .35 : .08) + k * .3); feetG.forEach(({ f, s: q }) => { f.rotation.x = d * .9 + Math.max(0, Math.sin(p + (q > 0 ? 0 : PI))) * -.4 * k; }); };
  },
  slumberback(g) {       // state.wake: 0 to 1. Asleep it is a boulder under snow
    const shell = mat('#76808f', { rough: .95, rim: .25 }), plate = mat('#8f9aa8', { rough: .9, rim: .25 }), skin = mat('#8a9a6c', { rough: .8, rim: .35 }), dark = mat('#1d1f22', { rough: .3 }), snow = mat('#f2f7ff', { rough: .9, rim: .25 }), moss = mat('#6fa35c', { rough: 1, rim: .3 }), flower = mat('#ff9db0', { rough: .7, glow: .15 });
    const top = group(g, [0, .5, 0]); add(top, ball(1, 1), shell).scale.set(1.15, .78, 1.42); for (const [x, y, z, r] of [[0, .66, .2, .42], [.55, .42, .35, .36], [-.55, .44, .3, .38], [.45, .45, -.55, .36], [-.42, .47, -.58, .37], [0, .55, -.98, .3], [0, .5, .98, .3]]) add(top, new T.DodecahedronGeometry(r, 0), plate, [x, y, z], [x * 3, z * 2, 0]).scale.set(1, .5, 1);
    const cover = group(top), garden = group(top); add(cover, ball(1, 1), snow, [0, .28, 0]).scale.set(1.05, .66, 1.3); const bed = merge([[0, .82, .15], [.4, .68, -.25], [-.45, .66, .1], [.1, .72, -.7], [-.3, .74, -.45]].map(([x, y, z], i) => [ball(.26 - i * .015), [x, y, z], [0, i, 0], [1, .5, 1]])); add(garden, bed, moss); add(garden, merge([[.1, .2], [-.4, .15], [.42, -.2], [.05, -.68], [-.25, -.4], [-.05, -.02]].map(([x, z]) => { const p = onto(bed, x, z); p[1] += .02; return [ball(.05, 0), p]; })), flower);
    const head = group(g, [0, .42, 1.2], 'head'); add(head, loft([[-.5, .34, .34, .1, 0], [.05, .3, .32, .1, .1], [.2, .4, .36, .12, .14], [.48, .3, .24, .09, .08], [.56, .2, .14, .05, .06]]), skin); for (const s of [-1, 1]) { add(head, ball(.035, 0), dark, [s * .185, .2, .32]); add(head, box(.1, .03, .12, .01), skin, [s * .17, .25, .3]); } add(head, box(.24, .012, .012, .002), dark, [0, .03, .555]);
    const legs = [[-.72, .72], [.72, .72], [-.74, -.72], [.74, -.72]].map(([x, z]) => { const l = group(g, [x, .5, z]); add(l, cyl(.2, .25, .5, 7), skin, [0, -.25, 0]); add(l, merge([-1, 0, 1].map(i => [ball(.06, 0), [i * .13, -.45, .2]])), plate); return l; }), tail = group(g, [0, .4, -1.22]); add(tail, blade(.5, .13), skin, [0, 0, 0], [-1.9, 0, 0]); condense(g);
    return (t, v, s) => {
      const w = s?.log ? 1 : s?.wake ?? 1, k = Math.min(1, v / .25), p = (s?.walked || 0) * 3.2; top.position.y = lerp(.28, .62, w) + Math.sin(t * lerp(.55, 1, w)) * .025 + Math.abs(Math.sin(p)) * .02 * k; top.rotation.z = Math.sin(p) * .025 * k; cover.scale.setScalar(Math.max(.01, 1 - smooth(.05, .5, w))); garden.scale.setScalar(Math.max(.01, smooth(.45, 1, w)));
      head.position.z = lerp(.45, 1.2, w); head.scale.setScalar(Math.max(.01, smooth(.15, .7, w))); head.rotation.x = s?.down ? .3 : -.12 + Math.sin(t * .5) * .08; head.rotation.y = Math.sin(t * .31) * .35 * w; legs.forEach((l, i) => { l.scale.setScalar(Math.max(.01, smooth(.1, .5, w))); l.rotation.x = Math.sin(p + (i === 0 || i === 3 ? 0 : PI)) * .35 * k; }); tail.scale.setScalar(Math.max(.01, w)); tail.rotation.y = Math.sin(t * .9) * .3;
    };
  },
};
// A stand-alone model of any log entry, with an optional pose function
export function modelOf(id) {
  const g = new T.Group(); if (BUILD[id]) return { g, pose: BUILD[id](g) };
  if (MACHINES[id]) { MACHINES[id](g); return { g }; }
  for (const [geo, c, o, d] of PLANTS[id]) if (!d?.snow || id === 'rimepine') add(g, geo, mat(c, o)); return { g };
}

const SHIELD = 3.1;       // how close to a mufflox the wind doesn't reach
export function buildLife(scene, heat, plants) {
  const rnd = random(53), all = [], found = [], blooms = plants.filter(p => p.id === 'wakebloom'), tall = { mufflox: 1.05, pipfox: .3, cinderwing: 0, bellyskid: .32, slumberback: .8 };
  function spawn(id, n, make) { for (let i = 0; i < n; i++) { const g = group(scene, [0, 0, 0], id), a = { id, g, pose: BUILD[id](g), seed: rnd() * 20, walked: 0, yaw: rnd() * 6.3, v: 0, wait: rnd() * 3, tx: 0, tz: 0, on: true, show: 1, x: 0, z: 0, y: 0, ...make(i) }; a.home = { x: a.x, z: a.z }; a.tx = a.x; a.tz = a.z; a.key = id + i; a.target = { id, a, x: a.x, y: 0, z: a.z, on: a.on, live: true }; all.push(a); found.push(a.target); } }
  spawn('mufflox', HERDS.ice.mufflox, i => ({ x: [9.5, 12.5, 7][i], z: [-5, -8.5, -9][i], size: [1, .92, .66][i] }));
  spawn('pipfox', HERDS.ice.pipfox, i => ({ x: [-10, -30, 13][i], z: [15, 14, 14][i], size: [1, 1.1, .9][i], dive: 0 }));
  spawn('cinderwing', HERDS.ice.cinderwing, i => { const id = i < 1 ? '' : IDS[i % 3], c = id ? VALLEYS[id] : EMBERS, r = id ? c.r : c.warm; return { valley: id, x: c.x, z: c.z, y: 3, on: false, show: 0, size: 1.1 + rnd() * .3, blooms: blooms.filter(b => Math.hypot(b.x - c.x, b.z - c.z) < r) }; });
  spawn('bellyskid', 5, i => ({ x: LAKE.x + Math.cos(i * 1.26) * 5, z: LAKE.z + Math.sin(i * 1.26) * 5, size: .9 + rnd() * .35, slide: 0, swim: 0 }));
  spawn('slumberback', 1, () => ({ x: 38.6, z: 12, yaw: -2.3, wake: heat.warm.east }));

  const onLake = (x, z) => Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r - .6, footing = (x, z) => ice.off ? heightAt(x, z) : Math.max(heightAt(x, z), covers(ice, x, z) ? ICE : -9);
  const free = (x, z, pad) => !solids.some(q => q.kind !== 'ice' && covers(q, x, z, pad)) && Math.hypot(x, z) < 47;
  const pick = (a, x, z, r0, r1, pad, ok = () => true) => { for (let i = 0; i < 9; i++) { const w = Math.random() * 6.283, r = r0 + Math.random() * (r1 - r0), X = x + Math.cos(w) * r, Z = z + Math.sin(w) * r; if (free(X, Z, pad) && ok(X, Z)) { a.tx = X; a.tz = Z; return; } } };
  const turn = (a, want, k) => { const w = want - a.yaw; a.yaw += Math.atan2(Math.sin(w), Math.cos(w)) * k; }, dry = (x, z) => !onLake(x, z);
  // Walk toward the target and slip round whatever is in the way. Returns the distance left.
  function walk(a, speed, dt, rate = 4, pad = .28) {
    const dx = a.tx - a.x, dz = a.tz - a.z, d = Math.hypot(dx, dz), want = d > .15 ? speed : 0; a.v += (want - a.v) * (1 - Math.exp(-dt * 5)); a.dodge = Math.max(0, (a.dodge || 0) - dt);
    if (d > .15) turn(a, Math.atan2(dx, dz) + (a.dodge ? a.side * 1.25 : 0), 1 - Math.exp(-dt * rate)); const X = a.x + Math.sin(a.yaw) * a.v * dt, Z = a.z + Math.cos(a.yaw) * a.v * dt;
    if (free(X, Z, pad) || a.stuck > .5 || !free(a.x, a.z, pad)) { a.x = X; a.z = Z; a.walked += a.v * dt; if (!a.call) a.stuck = 0; } else { if (!a.dodge) a.side = Math.random() < .5 ? -1 : 1; a.dodge = .8; a.stuck = (a.stuck || 0) + dt; turn(a, a.yaw + a.side, dt * 5); } return d;
  }
  function come(a, speed, dt) {      // called over by ERIS: go to the spot, then turn to face it
    a.tx = a.call.x; a.tz = a.call.z; a.scare = 0; a.down = false; const gap = Math.hypot(a.tx - a.x, a.tz - a.z), left = a.near ? gap : walk(a, Math.min(speed * (a.call.haste || 1), .35 + gap * 1.6), dt, 6); a.near = left < (a.near ? .4 : .18); if (a.near) { a.v *= Math.exp(-dt * 8); turn(a, a.call.yaw, 1 - Math.exp(-dt * 5)); }
  }
  const warmHands = () => heat.ember > 0 || heat.sun === 'held'; let guard = null;
  const life = {
    found, all, get guard() { return guard; },
    // Is a friendly mufflox standing between ERIS and the wind?
    lee: body => !!guard && !guard.call && Math.hypot(guard.x - body.x, guard.z - body.z) < SHIELD,
    update(dt, t, body, night) {
      const noise = body.hush ? 0 : Math.hypot(body.vx, body.vz), snowy = (x, z) => bareAt(x, z) < .4;
      // The closest mufflox that is a friend walks along with whatever is warm
      if (!warmHands()) guard = null; else if (!guard) guard = all.filter(a => a.id === 'mufflox' && a.friend).sort((a, b) => Math.hypot(a.x - body.x, a.z - body.z) - Math.hypot(b.x - body.x, b.z - body.z))[0] || null;
      for (const a of all) {
        if (a.play) continue;       // it is acting something out, see acts/stage.js
        const dx = a.x - body.x, dz = a.z - body.z, d = Math.hypot(dx, dz) || 1, T0 = t + a.seed; a.wait -= dt; if (!a.call) a.near = false;
        if (a.id === 'mufflox') {
          if (a.call) come(a, 1.4, dt);
          else if (a === guard) {       // on the side the wind comes from, or beside ERIS where there is none
            const id = IDS.find(k => windOf(k, body.x, body.z) > 0) || IDS.find(k => { const { stack: s } = VALLEYS[k], ux = body.x - s.x, uz = body.z - s.z; return ux * s.dir[0] + uz * s.dir[1] > 0 && Math.abs(ux * s.dir[1] - uz * s.dir[0]) < s.half + 4; }), dir = id ? VALLEYS[id].stack.dir : [Math.cos(body.x * .1), .3]; a.down = false;
            a.tx = body.x - dir[0] * 1.7 + body.vx * .28; a.tz = body.z - dir[1] * 1.7 + body.vz * .28; const gap = Math.hypot(a.tx - a.x, a.tz - a.z); if (gap > .35) walk(a, Math.min(6.2, .8 + gap * 2.6), dt, 9, .2); else { a.v *= Math.exp(-dt * 6); if (noise > .3) turn(a, Math.atan2(body.vx, body.vz), Math.min(1, dt * 4)); }
          } else {
            if (!a.friend && d < 3 && noise > 3) { a.scare = 1.4; a.wait = 5; pick(a, a.x + dx / d * 4, a.z + dz / d * 4, 0, 2, .7, dry); } a.scare = Math.max(0, (a.scare || 0) - dt);
            if (a.wait < 0) { a.wait = 6 + Math.random() * 9; pick(a, a.home.x, a.home.z, 0, heat.healed ? 9 : 4.5, .8, dry); } const left = walk(a, a.scare ? 2.6 : .6, dt, 3, .6); a.down = left < .4 && Math.sin(T0 * .4) > -.2;
          }
        } else if (a.id === 'pipfox') {
          if (a.call) { a.dive = 0; come(a, 1.6, dt); }
          else {
            if (!a.friend && d < (noise > 3 ? 6 : 2.6) && noise > .3) { a.scare = 1.2; pick(a, a.x + dx / d * 6, a.z + dz / d * 6, 0, 3, .4, dry); } a.scare = Math.max(0, (a.scare || 0) - dt);
            if (a.dive > 0) { a.dive += dt / .85; a.x += Math.sin(a.yaw) * dt * 1.1; a.z += Math.cos(a.yaw) * dt * 1.1; if (a.dive >= 1) { a.dive = 0; a.wait = 2 + Math.random() * 3; if (snowy(a.x, a.z)) life.onDive?.(a); } }
            else { if (a.wait < 0) { a.wait = 4 + Math.random() * 6; if (!a.scare && Math.random() < .45 && free(a.x + Math.sin(a.yaw), a.z + Math.cos(a.yaw), .3)) a.dive = .001; else pick(a, a.home.x, a.home.z, 0, 6, .4, dry); } const left = walk(a, a.scare ? 4.2 : 1, dt, a.scare ? 8 : 4); a.down = left < .4 && Math.sin(T0 * .9) > .2; }
          }
        } else if (a.id === 'cinderwing') {
          const on = !a.valley || heat.healed || heat.warm[a.valley] > .8; a.show = clamp(a.show + (on ? dt * .8 : -dt)); a.on = a.show > .02; if (!a.on) continue; let X, Y, Z;
          if (a.call) { const c = a.call; X = c.x; Y = c.y; Z = c.z; a.near = Math.hypot(X - a.x, Y - a.y, Z - a.z) < .12; if (a.near) a.yaw = c.yaw; a.rest = false; }
          else {
            const c = a.valley ? VALLEYS[a.valley] : EMBERS; if (!a.flower || a.wait < 0) { a.wait = 5 + Math.random() * 6; const pool = heat.healed && Math.random() < .3 ? blooms : a.blooms; a.flower = pool.length && Math.random() < .7 ? pool[Math.floor(Math.random() * pool.length)] : null; if (!a.flower) { const w = Math.random() * 6.3; a.flower = { x: c.x + Math.cos(w) * 1.9, y: c.y + 1.7, z: c.z + Math.sin(w) * 1.9 }; } }
            const f = a.flower, close = Math.hypot(f.x - a.x, f.z - a.z) < .5 && a.wait < 3.4 && f.id; a.rest = close && a.y < f.y + .85; X = f.x + (close ? 0 : Math.sin(T0 * 1.7) * .4); Z = f.z + (close ? 0 : Math.cos(T0 * 1.4) * .4); Y = f.y + (f.id ? close ? .72 : 1.1 : 0) + (close ? 0 : Math.sin(T0 * 2.3) * .18);
          }
          const qx = X - a.x, qy = Y - a.y, qz = Z - a.z, q = Math.hypot(qx, qy, qz), k = Math.min(1, dt * ((a.call ? 1.8 : 1.4) / Math.max(q, .01) + 1.2)); a.x += qx * k; a.y += qy * k; a.z += qz * k; if (!a.near && q > .05) turn(a, Math.atan2(qx, qz), Math.min(1, dt * 8));
        } else if (a.id === 'bellyskid') {
          if (d < 3.4 && noise > 1.5 && a.wait < 7) { a.wait = 8; pick(a, a.x + dx / d * 6, a.z + dz / d * 6, 0, 3, .4, onLake); a.dash = true; }
          if (a.wait < 0) { a.wait = 3 + Math.random() * 5; a.dash = Math.random() < .6; pick(a, LAKE.x, LAKE.z, 0, LAKE.r - 1, .5, onLake); } const swim = ice.off ? 1 : 0; a.swim += (swim - a.swim) * Math.min(1, dt * 2); const left = walk(a, swim ? .9 : a.dash ? Math.min(3.6, 1 + Math.hypot(a.tx - a.x, a.tz - a.z)) : .4, dt, a.dash ? 6 : 4); a.slide += ((swim || a.dash && left > .6 ? 1 : 0) - a.slide) * Math.min(1, dt * 5);
        } else {
          const warm = heat.healed ? 1 : heat.warm.east; a.wake = clamp(a.wake + (warm > .9 ? dt / 5 : -dt)); if (a.wake > .95) { if (a.wait < 0) { a.wait = 12 + Math.random() * 12; pick(a, a.home.x, a.home.z, 0, 4.5, 1.2, (x, z) => dry(x, z) && Math.hypot(x, z) < 43); } const left = walk(a, .24, dt, .9, 1); a.down = left < .4 && Math.sin(T0 * .25) > 0; }
        }
        if (a.id !== 'cinderwing') { const y = a.swim > .5 ? ICE - .05 : footing(a.x, a.z); a.y = !a.y || Math.abs(y - a.y) > 2 ? y : a.y + (y - a.y) * Math.min(1, dt * 9); }
        a.g.position.set(a.x, a.y, a.z); a.g.rotation.y = a.yaw; a.g.scale.setScalar(Math.max(.01, (a.size || 1) * a.show)); pose(a, dt, T0, body);
      }
      for (const a of all) { a.g.visible = a.on; Object.assign(a.target, { x: a.x, z: a.z, on: a.on && a.show > .5, y: a.y + tall[a.id] * (a.size || 1) }); }
    },
  };
  return life;
}
