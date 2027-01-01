// The forest's animals: what they look like, how they move, and what they do when the lamps go out.
import * as T from 'three';
import { pose } from '../lively.js';
import ERIS from '../eris.js';
import { firstlight } from '../sleepers.js';
import { clamp, lerp, random } from '../level.js';
import { HERDS } from '../herds.js';
import { covers } from '../physics.js';
import { blade, condense, merge } from '../living.js';
import { DENS, GROVES, LAMPS, STONES, heightAt, solids } from './level.js';
import { PLANTS } from './flora.js';
import { MACHINES } from './works.js';

const { mat, add, group, loft, box, cyl } = ERIS, PI = Math.PI, ball = (r, d = 1) => new T.IcosahedronGeometry(r, d);

// Each builder returns a pose function: (time, walking speed, state) => void. n tells animals of a kind apart.
const BUILD = {
  moonhart(g, n = 'log') {
    const hide = mat('#7f90c4', { rough: .75, rim: .6 }), pale = mat('#c4d2f0', { rough: .75, rim: .5 }), dark = mat('#232a40', { rough: .6 }), horn = mat('#bfeaff', { glow: 1, id: 'horn' + n });
    const body = group(g, [0, .98, 0]); add(body, loft([[-.56, .2, .24, .07, .06], [-.4, .36, .42, .12, .03], [0, .36, .4, .12, 0], [.34, .36, .44, .12, .03], [.52, .22, .3, .08, .1]]), hide); add(body, loft([[-.36, .22, .14, .05, -.17], [.05, .25, .16, .05, -.16], [.44, .2, .16, .05, -.12]]), pale); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) add(body, ball(.024, 0), horn, [s * (.13 + (i % 2) * .035), .17 - (i % 2) * .05, -.34 + i * .15]);
    const tail = group(body, [0, .12, -.54]); add(tail, blade(.24, .07), pale, [0, 0, 0], [-2.3, 0, 0]);
    const neck = group(body, [0, .14, .42]); add(neck, loft([[0, .2, .26, .07], [.6, .13, .15, .04]]), hide, [0, 0, 0], [-1.02, 0, 0]);
    const head = group(neck, [0, .52, .32], 'head'); add(head, loft([[-.12, .14, .15, .05, .02], [.04, .18, .19, .06, .01], [.3, .1, .1, .04, -.04]]), hide); add(head, loft([[.27, .105, .09, .03, -.04], [.34, .08, .06, .02, -.04]]), dark);
    for (const s of [-1, 1]) {
      add(head, ball(.026, 0), dark, [s * .09, .05, .09]); add(head, blade(.2, .055), hide, [s * .066, .055, -.05], [-.4, 0, s * -1.25]);
      const rod = (len, x, y, z, rx, rz) => [blade(len, .026), [x, y, z], [rx, 0, rz]]; add(head, merge([rod(.4, s * .05, .08, -.03, -.35, s * -.5), rod(.34, s * .22, .4, -.16, -.1, s * .25), rod(.24, s * .14, .27, -.1, .5, s * -.2), rod(.2, s * .2, .39, -.15, -.5, s * -1), rod(.17, s * .18, .55, -.18, .5, s * -.5)]), horn);
    }
    const legs = [[-.12, .33], [.12, .33], [-.12, -.36], [.12, -.36]].map(([x, z]) => { const l = group(g, [x, .88, z]); add(l, loft([[0, .13, .17, .05], [.4, .07, .08, .02], [.8, .055, .06, .02]]), hide, [0, 0, 0], [PI / 2, 0, 0]); add(l, cyl(.036, .046, .08, 5), dark, [0, -.84, 0]); return l; });
    condense(g);
    return (t, v, s) => {
      const k = Math.min(1, v / .6), p = s.walked * 4.2; legs.forEach((l, i) => { l.rotation.x = Math.sin(p + (i === 0 || i === 3 ? 0 : PI)) * .5 * k; }); body.position.y = .98 + Math.abs(Math.sin(p)) * .035 * k; horn.emissiveIntensity = (s.friend ? 1.7 : .8) + Math.sin(t * 1.4) * .2;
      neck.rotation.x = lerp(neck.rotation.x, s.down ? 1.65 : s.treat ? (s.treat === 'eat' ? .85 : .72) + clamp((s.call?.drop || 0) * 1.4, -.5, .5) : s.alert ? -.2 : Math.sin(t * .7) * .06, .06); head.rotation.x = s.treat ? -.35 + Math.sin(t * (s.treat === 'eat' ? 8 : 2.2)) * .06 : s.down ? -.5 + Math.sin(t * 5) * .05 : 0; head.rotation.y = s.treat ? 0 : Math.sin(t * .5 + 1) * (s.down ? .1 : .4); head.rotation.z = s.treat === 'pet' ? Math.sin(t * 2.2) * .14 : 0; tail.rotation.y = Math.sin(t * (s.treat ? 9 : 2.4)) * .35;
    };
  },
  glintmole(g) {
    const fur = mat('#4a4468', { rough: .85, rim: .6 }), pale = mat('#d9c4d8', { rough: .7, rim: .3 }), star = mat('#ff9fc8', { glow: .9 }), dark = mat('#15131f', { rough: .4 }), loot = mat('#ffe39a', { glow: .5, metal: .3, rough: .3 });
    const body = group(g, [0, .2, 0]); add(body, ball(.24), fur).scale.set(.95, .82, 1.2); add(body, ball(.17), fur, [0, .02, .2]).scale.set(.9, .85, 1); add(body, cyl(.035, .07, .12, 6), pale, [0, .01, .39], [PI / 2, 0, 0]);
    const nose = group(body, [0, .01, .46]); add(nose, merge([...Array(8)].map((_, i) => { const a = i * PI / 4; return [blade(.1, .02), [Math.cos(a) * .015, Math.sin(a) * .015, 0], [0, 0, a - PI / 2]]; })), star); add(nose, ball(.028, 0), star);
    for (const s of [-1, 1]) add(body, ball(.017, 0), dark, [s * .085, .1, .32]); for (const [x, y, z] of [[.07, .19, -.06], [-.08, .185, .02], [0, .185, -.17]]) add(body, new T.OctahedronGeometry(.04, 0), loot, [x, y, z], [.4, x * 9, 0]);
    const paws = [-1, 1].map(s => { const p = group(body, [s * .2, -.08, .14]); add(p, box(.12, .05, .14, .02), pale, [s * .03, 0, .03]); add(p, merge([-1, 0, 1].map(i => [blade(.1, .02), [s * .03 + i * .035, 0, .1], [1.45, 0, 0]])), pale); return p; }); for (const s of [-1, 1]) add(body, box(.08, .05, .12, .02), pale, [s * .13, -.17, -.16]); add(body, blade(.16, .025), pale, [0, -.02, -.28], [-1.8, 0, 0]); condense(g);
    return (t, v, s) => { const p = s.walked * 13, k = Math.min(1, v * 1.4); paws.forEach((q, i) => { q.rotation.x = s.treat === 'eat' ? -1 + Math.sin(t * 10 + i * PI) * .3 : s.treat ? -1.4 + Math.sin(t * 9 + i * PI) * .4 : s.down ? Math.sin(t * 13 + i * PI) * .8 : Math.sin(p + i * PI) * .7 * k; }); nose.rotation.z = Math.sin(t * 3) * .3 + Math.sin(t * 17) * .08; nose.scale.setScalar(1 + Math.max(0, Math.sin(t * 7)) * .22); body.position.y = .2 + Math.abs(Math.sin(p)) * .025 * k; body.rotation.x = s.treat ? -.35 : s.down ? .22 : 0; };
  },
  duskwing(g) {
    const fuzz = mat('#d8cbe8', { rough: .9, rim: .5 }), wing = mat('#8f86c4', { rough: .6, glow: .25, double: true }), pale = mat('#cfe8ff', { rough: .5, glow: .6, double: true }), tri = (pts, m, h) => { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); q.computeVertexNormals(); return add(h, q, m); };
    add(g, loft([[-.17, .02, .02, .006], [-.06, .062, .062, .018], [.05, .075, .07, .02], [.12, .05, .05, .015]]), fuzz); for (const s of [-1, 1]) add(g, blade(.13, .018), pale, [s * .02, .025, .1], [.9, 0, s * -.5]);
    const wings = [-1, 1].map(s => { const h = group(g); tri([0, 0, .08, s * .33, .01, .17, s * .3, .01, -.03, 0, 0, .08, s * .3, .01, -.03, 0, 0, -.04], wing, h); tri([0, 0, 0, s * .27, .005, -.04, s * .16, 0, -.25, 0, 0, 0, s * .16, 0, -.25, 0, 0, -.09], wing, h); tri([s * .17, .0085, .1, s * .235, .0105, .055, s * .17, .0085, .01, s * .17, .0085, .1, s * .17, .0085, .01, s * .11, .0065, .055], pale, h); tri([s * .14, .006, -.07, s * .18, .0065, -.12, s * .13, .005, -.16], pale, h); return { h, s }; });
    return (t, v, q) => { for (const { h, s } of wings) h.rotation.z = s * (q?.laid ? (q.treat ? .42 : .28) + Math.sin(t * (q.treat ? 3 : 1.7)) * .13 : q?.fold ? .2 + q.fold * 1.25 : q?.treat ? .7 + Math.sin(t * 2.2) * .4 : .2 + Math.sin(t * (q?.busy ? 17 : 9)) * .75); };
  },
  hushowl(g) {
    const down = mat('#6d7694', { rough: .9, rim: .6 }), pale = mat('#dfe6f5', { rough: .85, rim: .4 }), eye = mat('#ffd98a', { glow: 1.1 }), dark = mat('#1b2033', { rough: .5 }), body = group(g, [0, .06, 0]);
    add(body, loft([[0, .22, .2, .07], [.2, .36, .32, .11], [.42, .32, .28, .1]]), down, [0, 0, 0], [-PI / 2, 0, 0]); add(body, loft([[.04, .16, .06, .02], [.2, .26, .08, .03], [.36, .2, .06, .02]]), pale, [0, 0, .13], [-PI / 2, 0, 0]);
    const head = group(body, [0, .5, 0], 'head'); add(head, ball(.2), down).scale.set(1.12, .85, .95); add(head, cyl(.11, .12, .05, 8), pale, [-.085, .01, .15], [PI / 2, 0, -.1]); add(head, cyl(.11, .12, .05, 8), pale, [.085, .01, .15], [PI / 2, 0, .1]); for (const s of [-1, 1]) { add(head, cyl(.055, .055, .03, 8), eye, [s * .085, .015, .18], [PI / 2, 0, 0]); add(head, ball(.026, 0), dark, [s * .085, .015, .2]); add(head, blade(.17, .05), down, [s * .12, .11, 0], [0, 0, s * -.45]); } add(head, blade(.07, .025), dark, [0, 0, .2], [2.7, 0, 0]);
    const lid = group(head, [.085, .015, .186]); add(lid, cyl(.064, .064, .04, 8), down, [0, 0, 0], [PI / 2, 0, 0]);
    const wings = [-1, 1].map(s => { const w = group(body, [s * .16, .38, 0]); add(w, loft([[-.13, .5, .03, .01], [.13, .62, .05, .02]]), down, [s * .28, 0, 0]); add(w, merge([0, 1, 2, 3].map(i => [box(.12, .02, .24, .01), [s * (.12 + i * .13), -.005, -.22 - (i % 2) * .03]])), pale); return { w, s }; });
    for (const s of [-1, 1]) add(body, cyl(.02, .035, .07, 4), eye, [s * .07, -.02, .05]); condense(g);
    return (t, v, s) => { const f = s?.air || 0; lid.visible = s?.wink > .1; lid.scale.y = .2 + .8 * (s?.wink || 0); for (const { w, s: d } of wings) { const flat = s?.laid && !f; w.rotation.x = flat ? -PI / 2 : 0; w.rotation.z = f ? d * (Math.sin(t * 6.5) * .55 + .1) : flat ? 0 : d * -1.42; w.rotation.y = f ? 0 : d * (flat ? 1.12 + Math.sin(t * 1.1) * .04 : .25); w.position.z = flat ? -.1 : 0; } body.rotation.x = f * .95; head.rotation.x = -f * .85; head.rotation.y = f || s?.laid ? 0 : Math.round(Math.sin(t * .55) * 2) * .55; body.position.y = .06 + (f ? 0 : Math.sin(t * 1.6) * .006); };
  },
  emberfly(g) {
    const glow = mat('#ffcf6a', { glow: 1.8, id: 'ember' }), dark = mat('#2b2633', { rough: .6 }), wing = mat('#bfe0ff', { glow: .3, double: true }), rnd = random(4), flies = [...Array(7)].map((_, i) => { const f = group(g); add(f, ball(.024, 0), glow, [0, 0, -.008]).scale.set(1, 1, 1.4); add(f, ball(.016, 0), dark, [0, .004, .02]); add(f, merge([-1, 1].map(s => [blade(.07, .02), [0, .012, 0], [-.5, 0, s * -.95]])), wing); return { f, a: i * .9, r: .12 + rnd() * .3, y: rnd() * .5 - .25, s: .5 + rnd() * .7 }; });
    return (t, v, s) => { flies.forEach(({ f, a, r, y, s: k }, i) => { const w = a + t * k; f.position.set(Math.cos(w) * r, y + Math.sin(t * 1.3 * k + a) * .12, Math.sin(w * 1.1) * r); f.rotation.y = -w; f.children[0].scale.setScalar(.5 + .75 * Math.max(0, Math.sin(t * 2.4 + (s?.seed || 0) + i * .22)) ** 2); }); };
  },
};
// A stand-alone model of any log entry, with an optional pose function
export function modelOf(id) {
  const g = new T.Group(); if (BUILD[id]) return { g, pose: BUILD[id](g) };
  if (MACHINES[id]) { MACHINES[id](g); return { g }; }
  if (id === 'firstlight') return { g: firstlight() };
  for (const [geo, c, o, d] of PLANTS[id]) add(g, geo, mat(d ? d.glow : c, d && d.power > .5 ? { ...o, glow: .8 } : o)); if (id === 'veilwood' || id === 'hushcap' || id === 'starmoss') g.children.forEach((m, i) => { const [, c, o, d] = PLANTS[id][i]; if (d && d.power < .5) m.material = mat(c, o); });
  return { g };
}

export function buildLife(scene, light, plants) {
  const rnd = random(31), all = [], found = [], bells = plants.filter(p => p.id === 'nightbell'), tall = { moonhart: 1.1, glintmole: .24, duskwing: 0, hushowl: .4, emberfly: 0 };
  function spawn(id, n, make) { for (let i = 0; i < n; i++) { const g = group(scene, [0, 0, 0], id), a = { id, g, pose: BUILD[id](g, i), seed: rnd() * 20, walked: 0, yaw: rnd() * 6.3, v: 0, wait: rnd() * 3, tx: 0, tz: 0, on: true, show: 0, x: 0, z: 0, y: 0, ...make(i) }; a.tx = a.x; a.tz = a.z; a.key = id + i; a.target = { id, a, x: a.x, y: 0, z: a.z, on: a.on, live: true }; all.push(a); found.push(a.target); } }
  const FAR = { x: -7, z: -40 };       // the last dark corner, where the herd waits
  spawn('moonhart', HERDS.forest.moonhart, i => ({ x: FAR.x + Math.cos(i * 1.6) * 3, z: FAR.z + Math.sin(i * 1.6) * 2, size: i === 3 ? .66 : .92 + rnd() * .14, slot: i }));
  spawn('glintmole', HERDS.forest.glintmole, i => ({ home: DENS[i], x: DENS[i].x + 2 + i * .5, z: DENS[i].z + 1.5 - i, size: i ? .75 + rnd() * .15 : 1.1, on: false }));
  spawn('duskwing', HERDS.forest.duskwing, i => { const mine = LAMPS.filter(l => l.grove === GROVES[i % 3].id), l = mine[i % mine.length], bell = bells.filter(b => Math.hypot(b.x - GROVES[i % 3].x, b.z - GROVES[i % 3].z) < GROVES[i % 3].r); return { lamp: l, bells: bell, x: l.x, z: l.z, y: l.head, size: .85 + rnd() * .4, turn: i % 2 ? 1 : -1 }; });
  const perches = [...STONES.filter(s => s.x > 10).map(s => ({ x: s.x, z: s.z, y: s.y + 3.6 })), ...LAMPS.filter(l => l.grove === 'east' && l.r < .4).map(l => ({ x: l.x, z: l.z, y: heightAt(l.x, l.z) + l.tall + .28 }))];
  spawn('hushowl', 2, i => { const p = perches[2 + i] || perches[i]; return { perch: p, x: p.x, z: p.z, y: p.y, led: true, on: false, size: 1 - i * .15, wait: 5 + i * 6 }; });
  spawn('emberfly', 9, i => ({ x: GROVES[i % 3].x + (rnd() - .5) * 12, z: GROVES[i % 3].z + (rnd() - .5) * 12, on: false, grove: GROVES[i % 3] }));

  const free = (x, z, pad) => !solids.some(q => covers(q, x, z, pad)) && Math.hypot(x, z) < 45;
  const pick = (a, x, z, r0, r1, pad) => { for (let i = 0; i < 8; i++) { const w = Math.random() * 6.283, r = r0 + Math.random() * (r1 - r0), X = x + Math.cos(w) * r, Z = z + Math.sin(w) * r; if (free(X, Z, pad)) { a.tx = X; a.tz = Z; return; } } };
  const turn = (a, want, k) => { const w = want - a.yaw; a.yaw += Math.atan2(Math.sin(w), Math.cos(w)) * k; };
  // Walk toward the target and slip round whatever is in the way. Returns the distance left.
  function walk(a, speed, dt, rate = 4) {
    const dx = a.tx - a.x, dz = a.tz - a.z, d = Math.hypot(dx, dz), want = d > .15 ? speed : 0; a.v += (want - a.v) * (1 - Math.exp(-dt * 5)); a.dodge = Math.max(0, (a.dodge || 0) - dt);
    if (d > .15) turn(a, Math.atan2(dx, dz) + (a.dodge ? a.side * 1.25 : 0), 1 - Math.exp(-dt * rate)); const X = a.x + Math.sin(a.yaw) * a.v * dt, Z = a.z + Math.cos(a.yaw) * a.v * dt;
    if (free(X, Z, .28) || a.stuck > .5 || !free(a.x, a.z, .28)) { a.x = X; a.z = Z; a.walked += a.v * dt; if (!a.call) a.stuck = 0; } else { if (!a.dodge) a.side = Math.random() < .5 ? -1 : 1; a.dodge = .8; a.stuck = (a.stuck || 0) + dt; turn(a, a.yaw + a.side, dt * 5); } return d;
  }
  function come(a, speed, dt) {      // called over by ERIS: go to the spot, then turn to face it
    a.tx = a.call.x; a.tz = a.call.z; a.scare = 0; a.down = false; const gap = Math.hypot(a.tx - a.x, a.tz - a.z), left = a.near ? gap : walk(a, Math.min(speed * (a.call.haste || 1), .35 + gap * 1.6), dt, 6); a.near = left < (a.near ? .4 : .18); if (a.near) { a.v *= Math.exp(-dt * 8); turn(a, a.call.yaw, 1 - Math.exp(-dt * 5)); }
  }
  return {
    found, all,
    update(dt, t, body) {
      const noise = body.hush ? 0 : Math.hypot(body.vx, body.vz), dark = GROVES.filter(g => light.lit[g.id] < .2), isDark = id => light.lit[id] < .2;
      for (const a of all) {
        if (a.play) continue;       // it is acting something out, see acts/stage.js
        const dx = a.x - body.x, dz = a.z - body.z, d = Math.hypot(dx, dz) || 1, T0 = t + a.seed; a.wait -= dt; if (!a.call) a.near = false;
        const flee = (loud, quiet) => { if (!a.friend && d < (noise > 3.2 ? loud : quiet) && noise > .2) { a.scare = 1.6; a.tx = a.x + dx / d * 6; a.tz = a.z + dz / d * 6; if (!free(a.tx, a.tz, .6)) pick(a, a.x + dx / d * 4, a.z + dz / d * 4, 0, 4, .6); } a.scare = Math.max(0, (a.scare || 0) - dt); };
        if (a.id === 'moonhart') {
          if (a.call) { a.alert = false; come(a, 1.6, dt); }
          else {
            flee(6.5, 1.7); const want = dark.length ? dark[light.healed ? a.slot % dark.length : 0] : null, home = want ? { x: want.x, z: want.z, r: 6.5 } : { ...FAR, r: 3.5 }, far = Math.hypot(a.x - home.x, a.z - home.z);
            if (a.goal !== home.x) { a.goal = home.x; a.wait = Math.min(a.wait, a.slot * .8); } if (!a.scare && a.wait < 0) { a.wait = 5 + Math.random() * 6; pick(a, home.x, home.z, far > 11 ? 3 : 2.5, home.r, .7); if (far > 11) a.wait = far / 2.2; }
            const left = walk(a, a.scare ? 4 : far > 11 ? 2.5 : .85, dt, a.scare ? 7 : 3); a.down = !a.scare && left < .4 && Math.sin(T0 * .35) > -.2 && d > 3; a.alert = d < 7;
          }
        } else if (a.id === 'glintmole') {
          const h = a.home, out = isDark(h.grove); a.on = out || a.show > .02; a.show = clamp(a.show + (out ? dt : -dt * 1.6)); if (!a.on) { a.x = h.x + .3; a.z = h.z + .3; a.tx = a.x; a.tz = a.z; continue; }
          if (a.call) come(a, 1.5, dt); else { if (!a.friend && d < 1.8 && noise > 2.4) { a.tx = a.x + dx / d * 2.5; a.tz = a.z + dz / d * 2.5; a.wait = 1; a.rush = .8; } a.rush = Math.max(0, (a.rush || 0) - dt); if (a.wait < 0) { a.wait = 2.5 + Math.random() * 4; pick(a, h.x, h.z, 1.6, 4.5, .35); } const left = walk(a, a.rush ? 2.4 : .8, dt, 6); a.down = left < .3; }
        } else if (a.id === 'duskwing') {
          a.show = 1; a.busy = !isDark(a.lamp.grove); let X, Y, Z;
          if (a.call) { const c = a.call; X = c.x; Y = c.y; Z = c.z; a.near = Math.hypot(X - a.x, Y - a.y, Z - a.z) < .12; if (a.near) a.yaw = c.yaw; }
          else if (a.busy) { const w = T0 * 2.1 * a.turn, r = .75 + Math.sin(T0 * 1.7) * .3 + a.lamp.r; X = a.lamp.x + Math.cos(w) * r; Z = a.lamp.z + Math.sin(w) * r; Y = a.lamp.head + Math.sin(T0 * 2.7) * .4 - (a.lamp.r > .4 ? 1.4 : 0); a.flower = null; }
          else { if (!a.flower || a.wait < 0) { a.wait = 5 + Math.random() * 7; if (a.bells.length) a.flower = a.bells[Math.floor(Math.random() * a.bells.length)]; } const f = a.flower || a.lamp; X = f.x + Math.sin(T0 * .8) * .6; Z = f.z + Math.cos(T0 * .65) * .6; Y = heightAt(X, Z) + 1.25 + Math.sin(T0 * 1.5) * .3; }
          const qx = X - a.x, qy = Y - a.y, qz = Z - a.z, q = Math.hypot(qx, qy, qz), k = Math.min(1, dt * ((a.call ? 1.6 : 1.1) / Math.max(q, .01) + (a.busy ? 5 : 1.5))); a.x += qx * k; a.y += qy * k; a.z += qz * k; if (!a.near && q > .02) turn(a, Math.atan2(qx, qz), Math.min(1, dt * 7));
        } else if (a.id === 'hushowl') {
          a.on = isDark('east') || a.show > .02; a.show = clamp(a.show + (isDark('east') ? dt * .8 : -dt)); if (!a.on) continue;
          if (a.fly > 0) { a.fly = Math.min(1, a.fly + dt / a.time); const k = a.fly * a.fly * (3 - 2 * a.fly), p = a.from, q = a.perch, px = a.x, pz = a.z; a.x = lerp(p.x, q.x, k); a.z = lerp(p.z, q.z, k); a.y = lerp(p.y, q.y, k) + Math.sin(k * PI) * 1.6; if (Math.hypot(a.x - px, a.z - pz) > 1e-4) a.yaw = Math.atan2(a.x - px, a.z - pz); a.air = Math.min(1, Math.min(a.fly, 1 - a.fly) * 8); if (a.fly >= 1) { a.fly = 0; a.air = 0; a.wait = 9 + Math.random() * 9; } }
          else if (a.wait < 0 || d < 3 && noise > 3.2 && a.wait < 6) { const next = perches.filter(p => p !== a.perch && !all.some(b => b !== a && b.perch === p)); a.from = a.perch; a.perch = next[Math.floor(Math.random() * next.length)]; a.fly = .001; a.time = Math.max(1.6, Math.hypot(a.perch.x - a.x, a.perch.z - a.z) / 5.5); }
          else if (d < 12) turn(a, Math.atan2(-dx, -dz), Math.min(1, dt * 1.5));
        } else {
          const on = light.healed || dark.length > 1 && isDark(a.grove.id); a.show = clamp(a.show + (on ? dt * .5 : -dt)); a.on = a.show > .02; if (!a.on) continue; if (a.wait < 0) { a.wait = 8 + Math.random() * 8; const w = Math.random() * 6.283, r = Math.random() * a.grove.r; a.tx = a.grove.x + Math.cos(w) * r; a.tz = a.grove.z + Math.sin(w) * r; } a.x += clamp(a.tx - a.x, -dt * .6, dt * .6); a.z += clamp(a.tz - a.z, -dt * .6, dt * .6); a.y = heightAt(a.x, a.z) + 1.3 + Math.sin(T0 * .7) * .3;
        }
        if (a.id === 'moonhart' || a.id === 'glintmole') { const y = heightAt(a.x, a.z); a.y = !a.y || Math.abs(y - a.y) > 2 ? y : a.y + (y - a.y) * Math.min(1, dt * 12); a.show = a.id === 'moonhart' ? 1 : a.show; }
        a.g.position.set(a.x, a.y, a.z); a.g.rotation.y = a.yaw; a.g.scale.setScalar(Math.max(.01, (a.size || 1) * a.show)); pose(a, dt, T0, body);
      }
      for (const a of all) { a.g.visible = a.on; Object.assign(a.target, { x: a.x, z: a.z, on: a.on && a.show > .5, y: a.y + tall[a.id] * (a.size || 1) }); }
    },
  };
}
