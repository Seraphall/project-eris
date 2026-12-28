// The animals: what they look like, how they move, and how they react to ERIS and to the water.
import * as T from 'three';
import { pose } from './lively.js';
import ERIS from './eris.js';
import { COURT, PONDS, clamp, heightAt, lerp, random, smooth, solids, tablet } from './level.js';
import { HERDS } from './herds.js';
import { covers } from './physics.js';
import { PLANTS, blade, condense, merge, wetness } from './living.js';
import { MACHINES } from './waterworks.js';
import { HIDDEN } from './hollow/view.js';

const { mat, add, group, loft, box, cyl } = ERIS, PI = Math.PI;
const ball = (r, d = 1) => new T.IcosahedronGeometry(r, d);

// Each builder returns a pose function: (time, walking speed, state) => void
const BUILD = {
  dewback(g) {
    const hide = mat('#c79a6b', { rough: .8, rim: .3 }), pale = mat('#ecd9b4', { rough: .8, rim: .3 }), leaf = mat('#5aa77c', { rough: .6, rim: .35 }), dark = mat('#4a3730', { rough: .7 });
    const body = group(g, [0, .72, 0]); add(body, loft([[-.62, .2, .2, .07, .04], [-.45, .46, .46, .14, .02], [0, .56, .56, .17], [.4, .46, .5, .14, .04], [.6, .26, .32, .09, .12]]), hide); add(body, loft([[-.4, .3, .2, .07, -.19], [0, .4, .22, .08, -.21], [.42, .3, .2, .07, -.15]]), pale);
    [[-.4, .24, .75], [-.16, .28, 1], [.1, .28, 1.05], [.34, .28, .8]].forEach(([z, y, k]) => { for (const s of [-1, 1]) add(body, merge([[blade(.34 * k, .15 * k), [s * .07, y - .04, z], [-.5, 0, s * -.5]]]), leaf); });
    const tail = group(body, [0, .06, -.6]); add(tail, loft([[-.42, .03, .03, .01, .04], [0, .13, .13, .04]]), hide); add(tail, blade(.24, .09), leaf, [0, .03, -.38], [-1.9, 0, 0]);
    const neck = group(body, [0, .14, .5]); add(neck, loft([[0, .27, .28, .08], [.52, .17, .17, .05]]), hide, [0, 0, 0], [-.85, 0, 0]);
    const head = group(neck, [0, .42, .36], 'head'); add(head, loft([[-.14, .17, .18, .06, .02], [.04, .24, .24, .08, .02], [.3, .15, .13, .05, -.03]]), hide); add(head, loft([[.26, .16, .12, .04, -.03], [.34, .12, .08, .03, -.03]]), dark);
    for (const s of [-1, 1]) { add(head, ball(.032, 0), dark, [s * .115, .06, .1]); add(head, blade(.3, .08), leaf, [s * .08, .09, -.06], [-.7, 0, s * -.95]); }
    const legs = [[-.17, .34], [.17, .34], [-.17, -.36], [.17, -.36]].map(([x, z]) => { const l = group(g, [x, .62, z]); add(l, loft([[0, .17, .17, .05], [.34, .11, .11, .04], [.55, .1, .1, .03]]), hide, [0, 0, 0], [PI / 2, 0, 0]); add(l, cyl(.065, .075, .09, 6), dark, [0, -.575, 0]); return l; });
    condense(g);
    return (t, v, s) => { const k = Math.min(1, v / .5), p = s.walked * 5.2; legs.forEach((l, i) => { l.rotation.x = Math.sin(p + (i === 0 || i === 3 ? 0 : PI)) * .5 * k; }); const z = s.sleep || 0; body.position.y = .72 - z * .4 + Math.abs(Math.sin(p)) * .03 * k + Math.sin(t * 1.1) * .012 * z; for (const l of legs) { l.position.y = .62 - z * .4; l.scale.y = 1 - z * .63; } body.rotation.z = Math.sin(p) * .03 * k;
      neck.rotation.x = lerp(neck.rotation.x, z > .3 ? 1.05 : s.down ? 1.35 : s.treat ? (s.treat === 'eat' ? .95 : .6) + clamp((s.call?.drop || 0) * 1.7, -.5, .6) : s.alert ? -.15 : .1 + Math.sin(t * .8) * .05, .06); head.rotation.x = s.treat ? -.45 + Math.sin(t * (s.treat === 'eat' ? 9 : 2.4)) * .07 : z > .3 ? 0 : s.down ? -.35 + Math.sin(t * 5) * .06 : 0; head.rotation.y = s.treat || z > .3 ? 0 : Math.sin(t * .6 + 1) * (s.down ? .1 : .35); head.rotation.z = s.treat === 'pet' ? Math.sin(t * 2.4) * .14 : 0; tail.rotation.y = Math.sin(t * (s.treat ? 8 : 2.1)) * (s.treat ? .45 : .3); };
  },
  skitter(g) {
    const top = mat('#b5654a', { rough: .55, rim: .35 }), pale = mat('#f1cf9f', { rough: .7 }), dark = mat('#2b1f1d', { rough: .4 }), body = group(g, [0, .15, 0]);
    add(body, ball(.17), top).scale.set(1.25, .6, .9); add(body, ball(.15), pale, [0, -.035, .01]).scale.set(1.15, .45, .85); for (const [x, z, r] of [[0, -.04, .05], [.1, .02, .035], [-.1, .02, .035]]) add(body, ball(r, 0), pale, [x, .085, z]);
    for (const s of [-1, 1]) { add(body, cyl(.012, .012, .1, 4), top, [s * .055, .12, .1]); add(body, ball(.028, 0), dark, [s * .055, .18, .1]); }
    const legs = [-1, 1].flatMap(s => [-1, 0, 1].map(i => { const l = group(body, [s * .15, 0, i * .08]); add(l, box(.15, .025, .025, .005), top, [s * .06, .03, 0], [0, 0, s * .5]); add(l, box(.025, .21, .025, .005), top, [s * .132, -.052, 0], [0, 0, s * .2]); return l; }));
    const claws = [-1, 1].map(s => { const c = group(body, [s * .15, 0, .12]); add(c, box(.05, .04, .13, .01), top, [0, 0, .05]); add(c, merge([[blade(.15, .05), [-.018, 0, .1], [1.35, 0, .2]], [blade(.13, .035), [.03, 0, .1], [1.35, 0, -.35]]]), pale); return c; });
    return (t, v, s) => { const p = s.walked * 30, k = Math.min(1, v); legs.forEach((l, i) => { l.rotation.y = Math.sin(p + i * 2) * .5 * k; l.rotation.z = Math.max(0, Math.cos(p + i * 2)) * .3 * k; }); claws.forEach((c, i) => { c.rotation.x = s.treat === 'wave' ? -1.5 + Math.sin(t * 11 + i * PI) * .45 : s.treat === 'eat' ? -.9 + Math.sin(t * 9 + i * PI) * .25 : -.35 - Math.max(0, Math.sin(t * 3 + i * PI)) * .6 * (1 - k); }); body.position.y = .15 + (s.treat === 'wave' ? Math.abs(Math.sin(t * 5.5)) * .05 : Math.sin(t * 3) * .006); };
  },
  hopper(g) {
    const skin = mat('#58b39a', { rough: .4, rim: .4 }), pale = mat('#f3efc4', { rough: .5, id: 'hop' }), dark = mat('#1c2a2a', { rough: .3 }), gold = mat('#ffd36b', { glow: .3 }), body = group(g, [0, .15, 0]);
    add(body, ball(.17), skin).scale.set(1, .78, 1.12); const throat = add(body, ball(.12), pale, [0, -.04, .09]);
    for (const s of [-1, 1]) { add(body, ball(.055), gold, [s * .085, .12, .09]); add(body, ball(.032, 0), dark, [s * .105, .13, .125]); add(body, blade(.16, .035), skin, [s * .07, .1, -.08], [-.9, 0, s * -.4]); }
    const back = [-1, 1].map(s => { const l = group(body, [s * .13, -.02, -.08]); add(l, ball(.085), skin, [s * .02, 0, 0]).scale.set(.7, .8, 1.3); add(l, box(.045, .08, .06, .01), skin, [s * .045, -.07, 0]); add(l, box(.07, .03, .19, .01), skin, [s * .05, -.11, .06]); return l; });
    for (const s of [-1, 1]) add(body, box(.035, .13, .04, .01), skin, [s * .1, -.09, .12], [.2, 0, s * .2]);
    return (t, v, s) => { const h = s.hop || 0, up = Math.sin(h * PI); body.position.y = .15 + up * .42; body.rotation.x = h > 0 ? Math.cos(h * PI) * -.5 : 0; back.forEach(l => { l.rotation.x = up * 1.2; }); throat.scale.setScalar(1 + (h ? 0 : (s.sing ?? Math.max(0, Math.sin(t * 2.2)) ** 3) * .45)); };
  },
  petalwing(g) {
    const wing = mat('#f7a8c4', { rough: .5, glow: .35, double: true }), tip = mat('#ffe9a8', { rough: .5, glow: .4, double: true }), dark = mat('#4b3350', { rough: .6 }), W = (pts, m, h) => { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); q.computeVertexNormals(); return add(h, q, m); };
    add(g, loft([[-.13, .012, .012, .004], [0, .035, .035, .01], [.09, .03, .03, .01]]), dark);
    const wings = [-1, 1].map(s => { const h = group(g); W([0, 0, .06, s * .24, .02, .15, s * .26, .01, .01, 0, 0, .06, s * .26, .01, .01, 0, 0, -.03], wing, h); W([0, 0, -.01, s * .2, .01, -.05, s * .12, 0, -.19, 0, 0, -.01, s * .12, 0, -.19, 0, 0, -.07], tip, h); return { h, s }; });
    return (t, v, q) => { for (const { h, s } of wings) h.rotation.z = s * (q?.rest > .5 ? 1.1 + Math.sin(t * 1.3) * .12 : q?.treat ? .75 + Math.sin(t * 2.6) * .45 : .25 + Math.sin(t * 13) * .75); };
  },
};
// A stand-alone model of any log entry, with an optional pose function
export function modelOf(id) {
  const g = new T.Group();
  if (BUILD[id]) return { g, pose: BUILD[id](g) };
  if (HIDDEN[id]) { HIDDEN[id](g); return { g }; }
  if (MACHINES[id]) { MACHINES[id](g); return { g }; }
  for (const [geo, c, o] of PLANTS[id]) add(g, geo, mat(c, o)); return { g };
}

export function buildLife(scene, water) {
  const rnd = random(77), all = [], found = [];
  function spawn(id, n, make) { for (let i = 0; i < n; i++) { const g = group(scene, [0, 0, 0], id), a = { id, g, pose: BUILD[id](g), seed: rnd() * 20, walked: 0, yaw: rnd() * 6.3, v: 0, wait: rnd() * 3, tx: 0, tz: 0, on: true, x: 0, z: 0, y: 0, ...make(i) }; a.tx = a.x; a.tz = a.z; a.key = id + i; a.target = { id, a, x: a.x, y: 0, z: a.z, on: true, live: true }; g.scale.setScalar(a.size || 1); all.push(a); found.push(a.target); } }
  spawn('dewback', HERDS.meadow.dewback, i => ({ x: 14 + Math.cos(i * 1.3) * 3.5, z: -21 + Math.sin(i * 1.3) * 2.5, size: i === 4 ? .6 : .92 + rnd() * .16, slot: i }));
  spawn('skitter', HERDS.meadow.skitter, i => { const p = PONDS[i % 3]; return { pond: p, x: p.x + (rnd() - .5) * 4, z: p.z + (rnd() - .5) * 4, size: .85 + rnd() * .4 }; });
  spawn('hopper', 7, i => { const p = PONDS[i % 3], a = i * 2.2; return { pond: p, x: p.x + Math.cos(a) * (p.r + .6), z: p.z + Math.sin(a) * (p.r + .6), size: .8 + rnd() * .35, on: false }; });
  const ferns = []; spawn('petalwing', HERDS.meadow.petalwing, i => ({ slot: i, on: false, size: .8 + rnd() * .4 }));
  // The tablet waits on top of the lookout
  const tx = tablet.x, tz = tablet.z, ty = tablet.y1 - 1.3, tab = group(scene, [tx, ty, tz], 'tablet'); MACHINES.tablet(tab); tab.rotation.y = COURT.yaw + PI; found.push({ id: 'tablet', x: tx, y: ty + .8, z: tz });

  const free = (x, z, pad) => !solids.some(q => q.kind !== 'channel' && covers(q, x, z, pad)) && Math.hypot(x, z) < 43;
  const pick = (a, x, z, r0, r1, pad) => { for (let i = 0; i < 8; i++) { const w = Math.random() * 6.283, r = r0 + Math.random() * (r1 - r0), X = x + Math.cos(w) * r, Z = z + Math.sin(w) * r; if (free(X, Z, pad)) { a.tx = X; a.tz = Z; return; } } };
  // Walk toward the target, turning as it goes. Returns the distance left.
  function walk(a, speed, dt, rate = 4, side = 0) {
    const dx = a.tx - a.x, dz = a.tz - a.z, d = Math.hypot(dx, dz), want = d > .15 ? speed : 0; a.v += (want - a.v) * (1 - Math.exp(-dt * 5));
    if (d > .15) { const t = Math.atan2(dx, dz) + side - a.yaw; a.yaw += Math.atan2(Math.sin(t), Math.cos(t)) * (1 - Math.exp(-dt * rate)); }
    const h = a.yaw - side, X = a.x + Math.sin(h) * a.v * dt, Z = a.z + Math.cos(h) * a.v * dt; if (free(X, Z, .3) || a.call && a.stuck > .5 || !free(a.x, a.z, .3)) { a.x = X; a.z = Z; a.walked += a.v * dt; } else { a.v = 0; a.tx = a.x; a.tz = a.z; a.wait = 0; if (a.call) a.stuck += dt; } return d;
  }
  // Called over by ERIS: go to the spot, then turn to face it
  function come(a, speed, dt, side = 0) {
    a.tx = a.call.x; a.tz = a.call.z; a.scare = 0; a.down = false; const left = a.near ? Math.hypot(a.tx - a.x, a.tz - a.z) : walk(a, Math.min(speed * (a.call.haste || 1), .35 + Math.hypot(a.tx - a.x, a.tz - a.z) * 1.6), dt, 5, side); a.near = left < (a.near ? .4 : .16);
    if (a.near) { a.v *= Math.exp(-dt * 8); const w = a.call.yaw - a.yaw; a.yaw += Math.atan2(Math.sin(w), Math.cos(w)) * (1 - Math.exp(-dt * 5)); }
  }
  let herd = null;
  return {
    found, setFerns(list) { ferns.push(...list); },
    // night: 0 by day to 1 after dark. Dewbacks lie down to sleep and petalwings settle on a flower; pond hoppers and mud skitters stay up.
    update(dt, t, body, waterAt, night = 0) {
      const noise = body.hush ? 0 : Math.hypot(body.vx, body.vz), best = PONDS.filter(p => water.ponds[p.id] > .55).sort((a, b) => water.ponds[b.id] - water.ponds[a.id])[0]; if (!herd || !(water.ponds[herd.id] > .4)) herd = best;
      for (const a of all) {
        if (a.play) continue;       // it is acting something out, see acts/stage.js
        const dx = a.x - body.x, dz = a.z - body.z, d = Math.hypot(dx, dz), T0 = t + a.seed; a.wait -= dt; if (!a.call) { a.near = false; a.stuck = 0; } if (a.id === 'dewback') { const z = night > .6 && !a.call && !a.scare && !(d < 2.6 && noise > .2) && a.v < .1 ? 1 : 0; a.sleep = clamp((a.sleep || 0) + Math.sign(z - (a.sleep || 0)) * dt * (z ? .5 : 2)); }       // a called animal squeezes past whatever holds it up for half a second
        if (a.call && a.id === 'dewback') { a.alert = false; come(a, 1.5, dt); }
        else if (a.call && a.id === 'skitter') come(a, 1.5, dt, PI / 2);
        else if (a.call && a.id === 'petalwing') { const c = a.call, X = c.x - a.x, Y = c.y - a.g.position.y, Z = c.z - a.z, q = Math.hypot(X, Y, Z), k = Math.min(1, dt * (1.6 / Math.max(q, .01) + 1.5)); a.near = q < .12; a.x += X * k; a.z += Z * k; a.fly = a.g.position.y + Y * k; a.yaw = a.near ? c.yaw : Math.atan2(X, Z); a.cx = a.x; a.cz = a.z; a.rest = 0; }
        else if (a.id === 'dewback') {
          if (!a.friend && d < (noise > 3.2 ? 6.5 : 1.7) && noise > .2) { a.scare = 1.6; a.tx = a.x + dx / d * 6; a.tz = a.z + dz / d * 6; if (!free(a.tx, a.tz, .7)) pick(a, a.x + dx / d * 4, a.z + dz / d * 4, 0, 4, .7); }
          a.scare = Math.max(0, (a.scare || 0) - dt);
          const home = herd || { x: 14, z: -21, r: 2 }, ang = a.slot * 1.05 + (herd ? 1 : 0), at = [home.x + Math.cos(ang) * (home.r + .5), home.z + Math.sin(ang) * (home.r + .5)];
          const far = Math.hypot(a.x - at[0], a.z - at[1]) > 5; if (!a.scare && a.wait < 0 && (night < .6 || far)) { a.wait = 4 + Math.random() * 6; pick(a, at[0], at[1], 0, far ? .8 : 3, .7); }
          const left = walk(a, a.scare ? 3.4 : herd && Math.hypot(a.x - at[0], a.z - at[1]) > 7 ? 1.9 : .75, dt, a.scare ? 7 : 2.5); a.down = !a.scare && left < .4 && Math.sin(T0 * .35) > -.3 && d > 3; a.alert = d < 7;
        } else if (a.id === 'skitter') {
          const wet = water.ponds[a.pond.id] > .12, r = wet ? [a.pond.r + .3, a.pond.r + 1.6] : [0, a.pond.r - 2];
          if (!a.friend && d < 1.8 && noise > 1.7) { a.tx = a.x + dx / d * 2.5; a.tz = a.z + dz / d * 2.5; a.rush = .8; a.wait = 1; }
          if (a.wait < 0) { a.wait = 1 + Math.random() * 3; if (wet) { const w = Math.atan2(a.z - a.pond.z, a.x - a.pond.x) + (Math.random() - .5) * .7, q = lerp(...r, Math.random()); a.tx = a.pond.x + Math.cos(w) * q; a.tz = a.pond.z + Math.sin(w) * q; } else pick(a, a.pond.x, a.pond.z, ...r, .3); }
          a.rush = Math.max(0, (a.rush || 0) - dt); walk(a, a.rush ? 2.6 : 1.1, dt, 9, PI / 2);
        } else if (a.id === 'hopper') {
          a.on = water.ponds[a.pond.id] > .8; if (!a.on) { a.hop = 0; continue; }
          if (a.hop > 0) { a.hop += dt / .55; const k = Math.min(1, a.hop); a.x = lerp(a.fx, a.tx, k); a.z = lerp(a.fz, a.tz, k); if (a.hop >= 1) { a.hop = 0; a.wait = 1.5 + Math.random() * 4; } }
          else if (a.wait < 0 || d < 1.3 && noise > 1.7) { const w = Math.atan2(a.z - a.pond.z, a.x - a.pond.x) + (Math.random() - .5) * .35, q = a.pond.r - .4 + Math.random() * 1.6; a.fx = a.x; a.fz = a.z; a.tx = a.pond.x + Math.cos(w) * q; a.tz = a.pond.z + Math.sin(w) * q; if (free(a.tx, a.tz, .3)) { a.hop = .01; a.yaw = Math.atan2(a.tx - a.x, a.tz - a.z); } else a.wait = 1; }
        } else {
          if (!a.flower || wetness(a.flower.x, a.flower.z) < .7) { a.flower = null; if (a.wait < 0) { a.wait = .7; const ok = ferns.filter(f => wetness(f.x, f.z) > .9); if (ok.length) a.flower = ok[Math.floor(Math.random() * ok.length)]; } a.on = !!a.flower; if (a.on) { a.cx = a.flower.x; a.cz = a.flower.z; } else continue; }
          if (a.wait < 0 && night < .6) { a.wait = 6 + Math.random() * 8; const near = ferns.filter(f => Math.hypot(f.x - a.cx, f.z - a.cz) < 9 && wetness(f.x, f.z) > .9); if (near.length) a.flower = near[Math.floor(Math.random() * near.length)]; }
          a.cx += clamp(a.flower.x - a.cx, -dt, dt); a.cz += clamp(a.flower.z - a.cz, -dt, dt); const px = a.x, pz = a.z, still = night > .6 && Math.hypot(a.flower.x - a.cx, a.flower.z - a.cz) < .1; a.rest = clamp((a.rest || 0) + (still ? .4 : -.6) * dt); const out = 1 - smooth(0, 1, a.rest); a.x = a.cx + (Math.sin(T0 * .9) * .7 + Math.sin(T0 * 2.3) * .2) * out; a.z = a.cz + Math.cos(T0 * .7) * .7 * out; if (a.rest < .5) a.yaw = Math.atan2(a.x - px, a.z - pz);
        }
        const y = heightAt(a.x, a.z), sea = waterAt(a.x, a.z), wings = a.id === 'petalwing';
        a.y = wings ? lerp(y + 1.15 + Math.sin(T0 * 1.7) * .3, a.flower ? a.flower.y - .4 + .9 * a.flower.size : y, smooth(0, 1, a.rest || 0)) : a.id === 'hopper' ? Math.max(y, sea - .06) : y + (solids.some(q => q.kind === 'channel' && covers(q, a.x, a.z, .2)) ? .22 : 0);
        a.g.position.y -= a.life?.hop || 0; a.g.position.x = a.x; a.g.position.z = a.z; if (a.call && wings) a.g.position.y = a.fly; else a.g.position.y += (a.y - a.g.position.y) * (Math.abs(a.y - a.g.position.y) > 2 ? 1 : Math.min(1, dt * 12)); a.g.rotation.y = a.yaw; pose(a, dt, T0, body);
      }
      for (const a of all) { a.g.visible = a.on; Object.assign(a.target, { x: a.x, z: a.z, on: a.on, y: a.g.position.y + { dewback: .8 * (a.size || 1), skitter: .18, hopper: .2, petalwing: 0 }[a.id] }); }
    },
    all,
  };
}
