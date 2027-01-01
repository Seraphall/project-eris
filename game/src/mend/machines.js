// The six small broken machines, one on each planet, that a spare ancient part brings back to life. Models only: rules.js says
// where they stand and what they take, and view.js puts them on their planets.
// Each builder fills the group g and returns pose(t, k, dt, o). k runs from 0, broken, to 1, mended and running. o changes how it runs: push makes the
// wheel, the clock and the boats go faster (1 is normal), ring is how far the bell swings (0 to 1), flakes is the snow around it, loop takes the kite
// once around (0 to 1), and low keeps the kite close, for small pictures.
// Names, looks and sizes are drafts for Koji to change.
import * as T from 'three';
import ERIS from '../eris.js';
import { condense, merge } from '../living.js';

const { mat, add, group, loft, box, cyl, aim } = ERIS, PI = Math.PI, TAU = PI * 2, V = (...a) => new T.Vector3(...a);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k, span = (k, a, b) => { const x = clamp((k - a) / (b - a)); return x * x * (3 - 2 * x); };
const ring = (r, w, n = 24, sides = 6) => new T.TorusGeometry(r, w, sides, n), ball = (r, d = 1) => new T.IcosahedronGeometry(r, d), lathe = (pts, n = 18) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n);
const around = (n, f) => { for (let i = 0; i < n; i++) f(i / n * TAU, i); };
const bar = (g, a, b, w, m, w2 = w) => { const d = V(...b).sub(V(...a)), q = add(g, loft([[0, w, w, w * .25], [d.length(), w2, w2, w2 * .25]]), m); aim(q, V(...a), V(...b)); return q; };
// A coil of wire along y
const helix = (r, h, turns, w) => new T.TubeGeometry(new (class extends T.Curve { getPoint(u) { const a = u * turns * TAU; return V(Math.cos(a) * r, (u - .5) * h, Math.sin(a) * r); } })(), turns * 14, w, 5);
// Meshes that move or change by themselves, which condense() must not join with the others
const free = m => { m.userData.free = true; return m; };
const water = (r, c = '#5fc4d8') => free(new T.Mesh(new T.CircleGeometry(r, 28).rotateX(-PI / 2), new T.MeshStandardMaterial({ color: c, transparent: true, opacity: .82, roughness: .12, metalness: .1 })));
// Many small pieces that move by themselves. each(i, o) places one and returns how big it is
function swarm(g, n, geo, m, each) { const q = new T.InstancedMesh(geo, m, n), o = new T.Object3D(); q.frustumCulled = false; g.add(q); return (...a) => { q.visible = false; for (let i = 0; i < n; i++) { o.rotation.set(0, 0, 0); const k = each(i, o, ...a); if (k > .001) q.visible = true; o.scale.setScalar(Math.max(1e-4, k)); o.updateMatrix(); q.setMatrixAt(i, o.matrix); } q.instanceMatrix.needsUpdate = true; }; }
// Straight pieces of rope, drawn together. put(i, a, b) lays one from a to b.
function strands(g, n, w, m) { const q = new T.InstancedMesh(new T.BoxGeometry(w, w, 1), m, n), o = new T.Object3D(); q.frustumCulled = false; g.add(q); return (i, a, b) => { o.position.copy(a).lerp(b, .5); o.scale.set(1, 1, Math.max(.001, a.distanceTo(b))); o.lookAt(b); o.updateMatrix(); q.setMatrixAt(i, o.matrix); q.instanceMatrix.needsUpdate = true; }; }
const DROP = new T.OctahedronGeometry(.035, 0), wet = () => mat('#a8e6f7', { rough: .1, glow: .35, rim: 1 });
const frac = v => v - Math.floor(v);

export const BROKEN = {
  // Sedgemere: a wheel of little buckets that throws water over a flower bed. Missing: the gasket around its axle
  waterwheel(g) {
    const stone = mat('#5d6b69', { rough: .9, rim: .15 }), cap = mat('#93a39c', { rough: .9, rim: .15 }), bronze = mat('#b98a4e', { rough: .45, metal: .35, rim: .3 }), pale = mat('#d8ae6c', { rough: .4, metal: .35, rim: .4 }), dark = mat('#3a4544', { rough: .95 }), soil = mat('#6b5340', { rough: 1, rim: 0, id: 'wheelsoil' }), DRY = new T.Color('#6b5340'), WET = new T.Color('#3b2a20');
    add(g, cyl(1.95, 2.05, .24, 14), stone, [0, .06, 0]); add(g, ring(1.88, .11, 28), cap, [0, .2, 0], [PI / 2, 0, 0]); const soil_ = add(g, cyl(1.8, 1.8, .04, 24), soil, [0, .19, 0]);
    add(g, cyl(1.12, .82, .42, 14, true), mat('#93a39c', { rough: .9, rim: .15, double: true }), [0, .4, 0]); add(g, ring(1.12, .085, 24), cap, [0, .62, 0], [PI / 2, 0, 0]); add(g, cyl(.84, .84, .04, 14), dark, [0, .23, 0]);
    around(10, a => add(g, box(.1, .2, .05, .015), bronze, [Math.sin(a) * 1.03, .42, Math.cos(a) * 1.03], [.58, a, 0]).rotation.order = 'YXZ');
    const pool = water(1.04); g.add(pool);
    // The wheel stands on a turntable, so every throw lands on another part of the bed
    const top = group(g), A = 1.42, R = .92, SCOOPS = 3; add(top, cyl(.6, .66, .07, 16), bronze, [0, .28, 0]); for (const s of [-1, 1]) { bar(top, [-.36, .3, s * .4], [0, A, s * .31], .13, bronze, .1); bar(top, [.36, .3, s * .4], [0, A, s * .31], .13, bronze, .1); bar(top, [-.19, .84, s * .36], [.19, .84, s * .36], .07, pale); add(top, cyl(.16, .16, .1, 10), bronze, [0, A, s * .32], [PI / 2, 0, 0]); add(top, ball(.09), pale, [0, A, s * .41]); }
    const wheel = group(top, [0, A, 0]); for (const s of [-1, 1]) add(wheel, ring(R - .06, .042, 32), bronze, [0, 0, s * .2]); for (const s of [-1, 1]) add(wheel, ring(.46, .028, 24), pale, [0, 0, s * .162]); add(wheel, cyl(.075, .075, .6, 10), dark, [0, 0, 0], [PI / 2, 0, 0]); add(wheel, cyl(.17, .17, .34, 12), bronze, [0, 0, 0], [PI / 2, 0, 0]);
    around(6, a => { for (const s of [-1, 1]) bar(wheel, [Math.cos(a) * .15, Math.sin(a) * .15, s * .13], [Math.cos(a) * (R - .06), Math.sin(a) * (R - .06), s * .2], .045, bronze); add(wheel, box(.05, .05, .42, .012), bronze, [Math.cos(a) * (R - .06), Math.sin(a) * (R - .06), 0], [0, 0, a]); });
    // Three deep scoops. The wheel turns clockwise, seen from its hub's flower, and each opens that way, toward -y, so it goes through the pool mouth first, comes up level and tips over the top.
    const full = mat('#8fdcf0', { rough: .1, rim: 1, glow: .2 }), scoops = [...Array(SCOOPS)].map((_, i) => { const a = i / SCOOPS * TAU, c = group(wheel, [Math.cos(a) * (R + .02), Math.sin(a) * (R + .02), 0]); c.rotation.z = a; add(c, new T.CylinderGeometry(.17, .17, .46, 10, 1, true, PI, PI).rotateX(PI / 2).rotateZ(PI / 2 + PI), mat('#d8ae6c', { rough: .4, metal: .35, rim: .4, double: true }));
      for (const s of [-1, 1]) add(c, new T.CircleGeometry(.17, 10, 0, PI), mat('#d8ae6c', { rough: .4, metal: .35, rim: .4, double: true }), [0, 0, s * .23]); for (const s of [-1, 1]) add(c, cyl(.02, .02, .5, 6), bronze, [s * .17, 0, 0], [PI / 2, 0, 0]); bar(c, [-.3, 0, 0], [-.15, 0, 0], .06, bronze); const w = add(c, box(.31, .03, .44, .01), full, [0, .03, 0]); w.castShadow = false; return { a, w: free(w) }; });
    around(6, a => add(wheel, merge([[ball(.075, 0), [0, 0, 0], [0, 0, 0], [1.7, .8, .4]]]), pale, [Math.cos(a) * .26, Math.sin(a) * .26, .19], [0, 0, a]));      // a flower in the hub
    const part = group(top, [0, A, .215]); add(part, ring(.125, .045, 18), mat('#c2703f', { rough: .8, rim: .5 }));
    const beds = [...Array(26)].map((_, i) => { const a = i * 2.4, r = 1.32 + frac(i * .618) * .42; return { x: Math.sin(a) * r, z: Math.cos(a) * r, h: .22 + frac(i * .37) * .22, turn: [frac(i * .7) * .24 - .12, a, .1], c: ['#ffd45e', '#ff9ec4', '#fff6e6', '#f58a5a'][i % 4], at: .45 + (i % 9) * .05 }; });
    const flower = (parts, m, live, tint) => { const each = swarm(g, 26, merge(parts), m, (i, o, k) => { const b = beds[i], s = span(k, b.at, b.at + .15); o.position.set(b.x, .2, b.z); o.rotation.set(...b.turn); return b.h * (live ? s : s < .5 ? 1 : 0); }); if (tint) { const q = g.children.at(-1); beds.forEach((b, i) => q.setColorAt(i, new T.Color(b.c))); } return each; }, petals = []; around(5, b => petals.push([ball(.14, 0), [Math.cos(b) * .17, 1.03, Math.sin(b) * .17], [0, 0, 0], [1, .4, 1]]));
    const bed = [flower([[cyl(.038, .05, 1, 4), [0, .5, 0]], ...[-1, 1].map(s => [ball(.16, 0), [s * .16, .35, 0], [0, 0, s * .6], [1.3, .25, .6]])], mat('#62a850', { rough: .8 }), true), flower(petals, mat('#ffffff', { rough: .6, glow: .12, id: 'bedpetal' }), true, true), flower([[ball(.105, 0), [0, 1.09, 0]]], mat('#ffe9a0', { glow: .3 }), true), flower([[cyl(.025, .038, .6, 4), [0, .28, 0], [0, 0, .3]], [ball(.08, 0), [-.12, .56, 0]]], mat('#978052', { rough: 1 }), false)];
    // Every drop really flies: a scoop lets go of a sheet of water near the top, it opens into a spray, and falls on the bed
    const G = 5.6, BED = .23, rnd = (() => { let q = 7; return () => (q = q * 16807 % 2147483647) / 2147483647; })(), drops = [...Array(170)].map(() => ({ p: V(), v: V(), size: 0, bit: false })), body = new T.InstancedMesh(ball(1, 0), wet(), drops.length), o = new T.Object3D(), to = V(), UP = V(0, 1, 0), dir = V(); body.frustumCulled = false; g.add(body); let next = 0;
    const puddles = [...Array(16)].map(() => { const m = new T.Mesh(new T.RingGeometry(.6, 1, 18).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#cdf3fb', transparent: true, opacity: 0, depthWrite: false })); g.add(free(m)); return { m, t: 1 }; }); let wetted = 0, shown = -1; free(soil_);
    const loose = (x, y, z, size, bit) => { const d = drops[next = (next + 1) % drops.length]; d.p.set(x, y, z); d.size = size; d.bit = bit; return d; };
    function toss(q, yaw) {      // from a scoop that has come q around from the bottom, out over the side it is moving to
      const d = loose(-Math.sin(q) * (R + .02) + (rnd() - .5) * .12, A - Math.cos(q) * (R + .02) + (rnd() - .5) * .12, (rnd() - .5) * .42, .013 + rnd() ** 2 * .026, false), side = clamp(d.p.z / .21, -1, 1) * .42 + (rnd() - .5) * .3, r = 1.24 + rnd() * .5, T0 = 1.02 + rnd() * .2;
      to.set(Math.cos(side) * r, BED, Math.sin(side) * r); d.v.set((to.x - d.p.x) / T0, (to.y - d.p.y) / T0 + G * T0 / 2, (to.z - d.p.z) / T0); d.p.applyAxisAngle(UP, yaw); d.v.applyAxisAngle(UP, yaw);
    }
    let spin = .6, yaw = .4, due = 0; return (t, k, dt, { push = 1 } = {}) => {
      const run = span(k, .25, .8); spin += dt * .95 * run * push; yaw += dt * .3 * run; wheel.rotation.z = -spin; top.rotation.y = yaw; part.visible = k > .01; part.position.z = lerp(.9, .235, span(k, 0, .2)); part.scale.setScalar(lerp(1.5, 1, span(k, 0, .2)));
      const depth = span(k, .25, .55); pool.visible = k > .25; pool.position.y = lerp(.32, .56, depth) + Math.sin(t * 3) * .005;
      for (const { a, w } of scoops) { const q = ((spin - a - PI / 2) % TAU + TAU) % TAU, up = depth * span(q, .25, .5) * (1 - span(q, 2.72, 3.12)); w.visible = up > .02; w.scale.set(.6 + up * .4, Math.max(.01, up), 1); w.rotation.z = clamp(q - PI / 2, -1, .9); w.position.y = .12 - up * .09;       // q: how far it has come around from the bottom. The water stays level while the scoop turns
        if (run > .5 && q > 2.76 && q < 3.12) for (due += dt * 170; due >= 1; due--) toss(q, yaw); else if (run > .5 && q > .6 && q < 1.5 && rnd() < dt * 7) { const d = loose(-Math.sin(q) * (R + .1), A - Math.cos(q) * (R + .02) - .15, (rnd() - .5) * .4, .017, false); d.v.set(0, 0, 0); d.p.applyAxisAngle(UP, yaw); } }
      drops.forEach((d, i) => { if (d.size) { d.v.y -= G * dt; d.p.addScaledVector(d.v, dt); const r = Math.hypot(d.p.x, d.p.z), floor = r < 1.08 ? .57 : r < 1.8 ? BED : .02; if (d.v.y < 0 && d.p.y < floor) { const { x, z } = d.p, was = d.size; d.size = 0; if (!d.bit) { if (floor === BED) wetted = Math.min(1, wetted + .02); if (rnd() < .5) { const q = puddles.reduce((a, b) => b.t > a.t ? b : a); if (q.t > .6) { q.t = 0; q.m.position.set(x, floor + .012, z); } } for (let n = 0; n < 2; n++) { const e = loose(x, floor + .01, z, was * .5, true), h = rnd() * TAU; e.v.set(Math.cos(h) * .35, .75 + rnd() * .6, Math.sin(h) * .35); } } } }
        o.position.copy(d.p); const v = d.v.length(); o.quaternion.setFromUnitVectors(UP, dir.copy(d.v).multiplyScalar(1 / (v || 1))); o.scale.set(d.size || 1e-4, (d.size || 1e-4) * (d.bit ? 1 : 1.1 + v * .32), d.size || 1e-4); o.updateMatrix(); body.setMatrixAt(i, o.matrix); }); body.instanceMatrix.needsUpdate = true; body.visible = k > .3;
      for (const q of puddles) { q.t += dt * 1.8; q.m.scale.setScalar(.03 + Math.min(1, q.t) * .15); q.m.material.opacity = Math.max(0, 1 - q.t) * .8; }
      if (k < .5) wetted = Math.max(0, wetted - dt); soil.color.lerpColors(DRY, WET, Math.max(wetted, k >= 1 ? .9 : 0)); if (shown !== k) { shown = k; for (const f of bed) f(k); }
    };
  },

  // Gloamwold: a clock that flies a ring of metal moths. Missing: the spring
  mothclock(g) {
    const stone = mat('#4b566c', { rough: .9, rim: .25 }), cap = mat('#76849c', { rough: .9, rim: .25 }), metal = mat('#8a7fa8', { rough: .4, metal: .45, rim: .4 }), pale = mat('#c9b8ea', { rough: .3, metal: .4, rim: .6 }), dark = mat('#1d2130', { rough: 1, rim: 0 }), brass = mat('#c79a5b', { rough: .4, metal: .4, rim: .4 });
    add(g, cyl(.95, 1.05, .2, 8), stone, [0, .1, 0]); add(g, cyl(.78, .86, .14, 8), cap, [0, .26, 0]);
    // The case is a hollow tree stump of metal, with an open front low down where the spring sits
    const body = group(g, [0, .33, 0]); for (const s of [-1, 1]) { bar(body, [s * .52, 0, .36], [s * .34, 1.62, .25], .14, metal, .1); bar(body, [s * .52, 0, -.36], [s * .34, 1.62, -.25], .14, metal, .1); }
    add(body, loft([[-.02, 1.1, .8, .08], [.1, 1.1, .8, .08]]), metal, [0, 0, 0], [-PI / 2, 0, 0]); add(body, box(.9, .72, .04, .02), dark, [0, .4, -.3]); add(body, loft([[0, .92, .7, .1], [.86, .76, .58, .08]]), stone, [0, .78, 0], [-PI / 2, 0, 0]); add(body, box(1, .09, .78, .03), pale, [0, .78, 0]); add(body, box(.88, .12, .7, .04), pale, [0, 1.66, 0]);
    for (const s of [-1, 1]) add(body, box(.04, .7, .56, .015), dark, [s * .44, .4, 0], [0, 0, s * .1]);
    const lamp = mat('#ffd98a', { glow: .01, id: 'mothface' }), hand = mat('#3a2f55', { rough: .5 }); add(body, cyl(.3, .32, .08, 20), pale, [0, 1.22, .33], [PI / 2 - .1, 0, 0]); add(body, cyl(.25, .25, .1, 20), lamp, [0, 1.22, .335], [PI / 2 - .1, 0, 0]);
    const face = group(body, [0, 1.23, .4]); face.rotation.x = -.1; around(6, a => add(face, ball(.022, 0), hand, [Math.sin(a) * .2, Math.cos(a) * .2, 0])); add(face, cyl(.02, .02, .06, 8), hand, [0, 0, .002], [PI / 2, 0, 0]); const big = group(face), small = group(face); add(big, box(.022, .17, .015, .004), hand, [0, .075, .008]); add(small, box(.03, .11, .015, .004), hand, [0, .045, .02]);
    // Spring, on its post
    add(body, cyl(.045, .045, .64, 8), dark, [0, .42, .06]); const part = group(body, [0, .4, .06]); add(part, helix(.19, .5, 5, .032), mat('#d79a4a', { rough: .35, metal: .4, rim: .6 })); for (const s of [-1, 1]) add(part, cyl(.2, .2, .03, 12), brass, [0, s * .25, 0]);
    // The big key: two rings, like wings
    const key = group(g, [.44, 1.02, 0]); bar(key, [-.06, 0, 0], [.34, 0, 0], .07, brass); add(key, cyl(.08, .08, .08, 10), brass, [.05, 0, 0], [0, 0, PI / 2]); for (const s of [-1, 1]) add(key, ring(.125, .035, 16), brass, [.34, s * .14, 0], [0, PI / 2, 0]);
    // Mast and six jointed arms
    add(g, cyl(.05, .09, .75, 8), metal, [0, 2.4, 0]); add(g, ring(.1, .03, 12), pale, [0, 2.14, 0], [PI / 2, 0, 0]); const top = group(g, [0, 2.78, 0]); add(top, ball(.13), brass); add(top, new T.ConeGeometry(.06, .22, 6), pale, [0, .18, 0]);
    const wing = mat('#e8c27a', { rough: .35, metal: .3, rim: .6, glow: .06, double: true }), vein = mat('#a9763c', { rough: .45, metal: .35 });
    const arms = [...Array(6)].map((_, i) => { const a = group(top); a.rotation.y = i * PI / 3; const j = group(a, [.1, 0, 0]); bar(j, [0, 0, 0], [.98, 0, 0], .035, metal, .022); add(j, ball(.035, 0), pale, [.98, 0, 0]); const m = group(j, [.98, -.02, 0]); bar(m, [0, 0, 0], [0, -.175, 0], .015, metal); const b = m, D = -.2; add(b, loft([[-.15, .02, .02, .005], [-.05, .06, .06, .015], [.06, .075, .075, .02], [.13, .05, .05, .015]]), vein, [0, D, 0]); for (const s of [-1, 1]) bar(b, [s * .015, D + .02, .13], [s * .07, D + .08, .24], .009, vein);
      return { a, j, m, i }; });
    // The wings and eyes of all the moths are drawn together
    const pair = (pts, y) => { const s = new T.Shape(); s.moveTo(...pts[0]); for (const p of pts.slice(1)) s.quadraticCurveTo(...p); return [new T.ShapeGeometry(s, 5).rotateX(-PI / 2), [0, y, 0]]; }, fore = merge([pair([[0, -.07], [.1, -.24, .3, -.2], [.34, -.06, .22, .02], [.1, .04, 0, .03]], 0)]), hind = merge([pair([[0, 0], [.16, .02, .2, .1], [.16, .24, .05, .2], [.01, .12, 0, .03]], -.004)]);
    const fly = (n, geo, m, at) => { const q = new T.InstancedMesh(geo, m, n), o = new T.Object3D(), A = new T.Matrix4(); q.frustumCulled = false; g.add(q); return flap => { for (let i = 0; i < n; i++) { const { a, j, m } = arms[i % 6]; at(o, i < 6 ? 1 : -1, i % 6, flap); o.updateMatrix(); for (const l of [m, j, a, top]) { l.updateMatrix(); o.matrix.premultiply(l.matrix); } q.setMatrixAt(i, o.matrix); } q.instanceMatrix.needsUpdate = true; }; };
    const hinge = (o, s, i, flap) => { o.position.set(s * .02, -.175, .02); o.rotation.set(0, 0, s * flap(i)); o.scale.set(s, 1, 1); }, moths = [fly(12, fore, wing, hinge), fly(12, hind, vein, hinge), fly(6, ball(.022, 0), lamp, (o) => { o.position.set(0, -.19, .14); })];
    let turn = 0, wind = 0; return (t, k, dt, { push = 1 } = {}) => { const run = span(k, .45, 1), lift = span(k, .35, .85); turn += dt * .85 * run * push; wind += dt * 5 * (k > .15 && k < .5 || push > 1.5 ? 1 : 0); top.rotation.y = -turn; key.rotation.x = wind; big.rotation.z = -turn * 1.5 - .5; small.rotation.z = -turn * .2 - 2; lamp.emissiveIntensity = span(k, .3, .6) * 1.1;
      part.visible = k > .01; part.position.z = lerp(.95, .06, span(k, 0, .2)); part.scale.y = 1 + .12 * Math.sin(t * 2.5) * run - .18 * span(k, .15, .5);
      for (const { j, m, i } of arms) { const bob = Math.sin(t * 1.7 + i * 1.05) * .1 * run, droop = lerp(-.86 - (i % 2) * .1, .1 + bob, lift); j.rotation.z = droop; m.rotation.z = -droop; } for (const f of moths) f(i => lerp(-1.05, .28 + Math.sin(t * 9 + i) * .6, lift)); };
  },

  // Stillsound: a harp of threads that combs water out of the fog. Missing: the cold coil on top
  fogcatcher(g) {
    const stone = mat('#6d767f', { rough: .9, rim: .2 }), cap = mat('#a5adb0', { rough: .9, rim: .2 }), green = mat('#5f9f93', { rough: .5, metal: .35, rim: .35 }), deep = mat('#3f7a74', { rough: .5, metal: .35, rim: .2 }), sand = mat('#d9c39a', { rough: 1, rim: 0 }), dark = mat('#30363d', { rough: 1, rim: 0 });
    add(g, cyl(1.7, 1.42, .4, 16, true), mat('#a5adb0', { rough: .9, rim: .2, double: true }), [0, .22, 0]); add(g, ring(1.7, .1, 30), cap, [0, .42, 0], [PI / 2, 0, 0]); add(g, cyl(1.5, 1.5, .08, 20), dark, [0, .05, 0]); around(12, a => add(g, box(.24, .3, .12, .04), stone, [Math.sin(a) * 1.68, .16, Math.cos(a) * 1.68], [0, a, 0]));
    const pool = water(1.62, '#7ed0e0'), H = 3.15; g.add(pool);
    // Two bent posts, like the ribs of a boat
    const X = y => lerp(1.02, .42, (y / H) ** 1.5), Y = [0, .55, 1.1, 1.65, 2.2, 2.7, H]; for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) bar(g, [s * X(Y[i]), Y[i], 0], [s * X(Y[i + 1]), Y[i + 1], 0], .17 - i * .012, i % 2 ? green : deep, .16 - i * .012); add(g, cyl(.2, .26, .24, 8), stone, [s * 1.02, .14, 0]); for (const z of [-1, 1]) bar(g, [s * .9, 1.1, 0], [s * 1, .12, z * .62], .08, deep); }
    add(g, box(1.06, .16, .22, .05), green, [0, H, 0]); add(g, cyl(.24, .3, .12, 12), deep, [0, H + .12, 0]); bar(g, [-.86, .98, 0], [.86, .98, 0], .1, green);
    const thread = mat('#c8d6d6', { rough: .2, metal: .2, rim: .8, glow: .01, id: 'fogthread' }), n = 17, lines = [...Array(n)].map((_, i) => { const u = i / (n - 1) * 2 - 1; bar(g, [u * .42, H - .06, 0], [u * .84, 1, 0], .012, thread); if (i % 2) add(g, new T.ConeGeometry(.035, .13, 5), deep, [u * .84, .89, 0], [PI, 0, 0]); return u; });
    const cold = mat('#7fc4ee', { rough: .15, metal: .2, rim: .9, glow: .25, id: 'fogcoil' }), part = group(g, [0, H + .42, 0]); add(part, helix(.2, .42, 5, .036), cold); add(part, cyl(.05, .05, .52, 8), mat('#a8745a', { rough: .45, metal: .4 })); add(part, ball(.085), mat('#d6f1ff', { rough: .1, rim: 1, glow: .4 }), [0, .3, 0]);
    const beads = swarm(g, 90, DROP, wet(), (i, o, t, k) => { const u = lines[i % n], v = frac(t * (.12 + (i % 5) * .02) + i * .618), y = lerp(H - .1, 1, v); o.position.set(u * lerp(.42, .84, v), y, .02); return span(k, .4, .8) * (.35 + v * .35); });
    const fall = swarm(g, 26, DROP, wet(), (i, o, t, k) => { const u = lines[(i % 8) * 2 + 1], s = frac(t * .8 + i * .377) * 1.25; o.position.set(u * .84, .84 - 2.2 * s * s * .35, 0); return k > .55 && o.position.y > .34 ? .9 : 0; });
    // Fog: soft discs that always face the camera, drawn toward the threads
    const c = globalThis.document?.createElement('canvas'), mist = []; if (c) { c.width = c.height = 64; const x = c.getContext('2d'), q = x.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.85)'); q.addColorStop(.5, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); const map = new T.CanvasTexture(c); for (let i = 0; i < 10; i++) { const m = new T.Sprite(new T.SpriteMaterial({ map, color: '#e6f2f6', transparent: true, depthWrite: false, opacity: 0 })); g.add(m); mist.push(m); } }
    return (t, k) => { part.visible = k > .01; part.position.y = lerp(H + 1.1, H + .42, span(k, 0, .2)); pool.visible = k > .5; pool.position.y = lerp(.12, .36, span(k, .5, 1)); thread.emissiveIntensity = span(k, .2, .5) * .35; beads(t, k); fall(t, k);
      mist.forEach((m, i) => { const u = frac(t * .035 + i / 10), a = i * 2.4 + t * .05, r = lerp(3, .25, u); m.position.set(Math.cos(a) * r, 1.3 + (i % 5) * .38 + Math.sin(t * .4 + i) * .1, Math.sin(a) * r * .8); m.scale.set(2.4 - u * .9, 1.25 - u * .4, 1); m.material.opacity = Math.sin(u * PI) * .34 * span(k, .25, .7); }); };
  },

  // Hoarfell: a bell that rings before snow. Missing: the tongue
  snowbell(g) {
    const stone = mat('#5f6978', { rough: .9, rim: .25 }), cap = mat('#aab4c2', { rough: .9, rim: .25 }), copper = mat('#a8745a', { rough: .45, metal: .4, rim: .3 }), inside = mat('#7c5343', { rough: .5, metal: .4, rim: .2, double: true }), snow = mat('#f2f7ff', { rough: .9, rim: .3 }), glyph = mat('#8fe6ff', { glow: .2, id: 'bellmark' }), wood = mat('#6d5a4e', { rough: .9 });
    for (const s of [-1, 1]) { add(g, box(.62, .3, .8, .06), stone, [s * 1.12, .13, 0]); for (let i = 0; i < 4; i++) add(g, box(.46 - i * .015, .52, .56 - i * .015, .05), i % 2 ? cap : stone, [s * (1.12 - i * .02), .52 + i * .51, 0], [0, (i % 2 ? .05 : -.04) * s, 0]); add(g, box(.62, .14, .72, .04), cap, [s * 1.05, 2.4, 0]); add(g, ball(.24), snow, [s * 1.3, .3, .3]).scale.set(1.5, .5, 1); }
    // The arch, of seven stones
    for (let i = 0; i < 7; i++) { const a = PI * (i + .5) / 7; add(g, box(.5, .36, i % 2 ? .58 : .55, .04), i % 2 ? stone : cap, [Math.cos(a) * 1.05, 2.42 + Math.sin(a) * .68, 0], [0, 0, Math.atan2(Math.cos(a) * 1.05, -Math.sin(a) * .68) + PI / 2 + PI / 2]); if (i > 0 && i < 6) add(g, box(.5, .12, .64, .05), snow, [Math.cos(a) * 1.22, 2.44 + Math.sin(a) * .88, 0], [0, 0, a - PI / 2]); }
    for (let i = 0; i < 5; i++) add(g, box(.05, .16, .03, .005), glyph, [-1.12 + .02, .75 + i * .3, .27], [0, 0, i % 2 ? .4 : -.3]);
    add(g, box(1.9, .12, .14, .03), wood, [0, 2.42, 0]);
    const bell = group(g, [0, 2.36, 0]), shape = [[.03, -.12], [.2, -.13], [.31, -.2], [.36, -.36], [.4, -.62], [.47, -.86], [.6, -1.04], [.63, -1.1]]; add(bell, lathe(shape.map(([r, y]) => [r, y])), mat('#a8745a', { rough: .45, metal: .4, rim: .3, double: true })); add(bell, lathe(shape.map(([r, y]) => [r - .035, y - .03])), inside);
    for (const [r, y, w] of [[.62, -1.09, .045], [.415, -.66, .02], [.375, -.42, .02]]) add(bell, ring(r, w, 26), copper, [0, y, 0], [PI / 2, 0, 0]); add(bell, ring(.1, .035, 12), copper, [0, -.03, 0]); around(8, a => add(bell, new T.OctahedronGeometry(.05, 0), glyph, [Math.sin(a) * .445, -.78, Math.cos(a) * .445]).scale.set(.6, 1.4, .4));
    add(bell, ball(.16), snow, [0, -.13, 0]).scale.set(1.5, .45, 1.4);
    const part = group(bell, [0, -.22, 0]), green = mat('#5f9f93', { rough: .45, metal: .4, rim: .5 }); bar(part, [0, 0, 0], [0, -.9, 0], .05, green, .075); add(part, ball(.13), green, [0, -.96, 0]); add(part, new T.ConeGeometry(.07, .18, 6), green, [0, -1.1, 0], [PI, 0, 0]);
    const waves = [0, 1, 2].map(() => { const m = new T.Mesh(ring(1, .012, 40, 4).rotateX(PI / 2), new T.MeshBasicMaterial({ color: '#ffe6b0', transparent: true, opacity: 0, depthWrite: false })); g.add(free(m)); return m; });
    const flakes = swarm(g, 170, new T.OctahedronGeometry(.028, 0), mat('#ffffff', { glow: .5 }), (i, o, t, k, many) => { const u = frac(t * (.09 + (i % 7) * .008) + i * .618034), a = i * 2.4, r = .4 + Math.sqrt(frac(i * .377)) * 3.4; o.position.set(Math.cos(a) * r + Math.sin(t * .7 + i) * .15, 4.6 * (1 - u), Math.sin(a) * r); return span(k * many, .6 + frac(i * .73) * .3, 1) * Math.min(1, u * 8); });
    let swing = 0; return (t, k, dt, { ring = 1, flakes: many = 1 } = {}) => { const run = span(k, .3, .7) * ring; swing += dt * 2.6; bell.rotation.z = Math.sin(swing) * .24 * run; part.visible = k > .01; part.position.y = lerp(-1.3, -.22, span(k, 0, .22)); part.rotation.z = Math.sin(swing - .9) * .3 * run - bell.rotation.z * .5; glyph.emissiveIntensity = .15 + run * (.6 + .4 * Math.sin(t * 2.6));
      waves.forEach((m, i) => { const u = frac(swing / PI / 3 + i / 3); m.position.y = 1.5; m.scale.set(.6 + u * 2.6, 1, .6 + u * 2.6); m.material.opacity = run * (1 - u) * .5; m.visible = run > .02; }); flakes(t, k, many); };
  },

  // Driftholm: a winch that flies a kite. Missing: the spring that keeps its line tight
  kitewinch(g) {
    const stone = mat('#756f8a', { rough: .9, rim: .2 }), cap = mat('#b3abbd', { rough: .9, rim: .2 }), brass = mat('#c79a5b', { rough: .45, metal: .35, rim: .3 }), pale = mat('#e8c98a', { rough: .4, metal: .35, rim: .4 }), wood = mat('#8d6a4e', { rough: .9, rim: .2 }), dark = mat('#35314a', { rough: 1, rim: 0 }), rope = mat('#e9e2cc', { rough: .95, rim: .2 });
    add(g, cyl(1.02, 1.14, .22, 10), stone, [0, .08, 0]); add(g, cyl(.9, .94, .08, 10), cap, [0, .22, 0]); const table = group(g, [0, .26, 0]); add(table, cyl(.72, .76, .09, 16), brass, [0, .04, 0]); add(table, box(1.3, .1, .8, .03), wood, [0, .13, 0]);
    for (const s of [-1, 1]) { bar(table, [s * .5, .16, .32], [s * .5, .86, 0], .1, wood); bar(table, [s * .5, .16, -.32], [s * .5, .86, 0], .1, wood); add(table, cyl(.13, .13, .13, 10), brass, [s * .5, .86, 0], [0, 0, PI / 2]); }
    const drum = group(table, [0, .86, 0]); add(drum, cyl(.19, .19, .84, 12), wood, [0, 0, 0], [0, 0, PI / 2]); add(drum, cyl(.05, .05, 1.36, 8), dark, [0, 0, 0], [0, 0, PI / 2]); for (const s of [-1, 1]) add(drum, cyl(.34, .34, .05, 14), brass, [s * .38, 0, 0], [0, 0, PI / 2]); const coil = group(drum); for (let i = 0; i < 9; i++) add(coil, ring(.215 + (i % 2) * .008, .035, 16), rope, [-.29 + i * .072, 0, 0], [0, PI / 2, 0]);
    around(6, a => add(drum, box(.06, .16, .05, .01), pale, [.415, Math.cos(a) * .2, Math.sin(a) * .2], [a, 0, 0]));
    const crank = group(drum, [-.7, 0, 0]); bar(crank, [0, 0, 0], [0, .36, 0], .06, brass); bar(crank, [0, .34, 0], [-.24, .34, 0], .07, pale);
    add(table, box(.05, .62, .5, .02), dark, [.66, .5, 0]); add(table, cyl(.05, .05, .13, 8), pale, [.72, .72, 0], [0, 0, PI / 2]); const part = group(table, [.75, .72, 0]); { const pts = [...Array(70)].map((_, i) => { const u = i / 69, a = u * TAU * 4; return V(0, Math.cos(a) * (.04 + u * .24), Math.sin(a) * (.04 + u * .24)); }); add(part, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 110, .02, 5), mat('#d79a4a', { rough: .35, metal: .4, rim: .6 })); }
    bar(table, [0, .16, -.34], [0, 1.18, -.62], .07, brass); add(table, ring(.09, .025, 12), pale, [0, 1.26, -.65]);      // the eye that the line runs through
    // The kite
    const kite = group(g), cloth = c => mat(c, { rough: .75, rim: .4, glow: .1, double: true }), tri = (a, b, c, m) => { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c], 3)); q.computeVertexNormals(); return add(kite, q, m); };
    const top = [0, .78, 0], bot = [0, -1.02, 0], l = [-.66, .16, -.12], r = [.66, .16, -.12], mid = [0, .16, .1]; tri(top, l, mid, cloth('#ff9a5c')); tri(top, mid, r, cloth('#ffc978')); tri(bot, mid, l, cloth('#ffd98f')); tri(bot, r, mid, cloth('#f2784a')); bar(kite, top, bot, .028, wood); bar(kite, l, [0, .16, -.03], .025, wood); bar(kite, r, [0, .16, -.03], .025, wood); add(kite, ring(.15, .03, 14), pale, [0, .16, .1]);
    const M = 26, S = 20, rows = strands(g, M + S, .026, rope), bowed = [...Array(8)].map(() => new T.Object3D()), bows = new T.InstancedMesh(merge([-1, 1].map(s => [new T.ConeGeometry(.1, .2, 4), [s * .1, 0, 0], [0, 0, s * PI / 2], [1, 1, .35]])), mat('#fffffe', { rough: .75, rim: .4, glow: .1, id: 'kitebow' }), 8); bows.frustumCulled = false; g.add(bows); bowed.forEach((_, i) => bows.setColorAt(i, new T.Color(['#7fb8ea', '#ffd98f', '#ff9a5c'][i % 3])));
    const low = V(1.6, .16, .75), eye = V(0, 1.52, -.65), at = V(), high = V(), from = V(), p = V(), q0 = new T.Quaternion(), q1 = new T.Quaternion(), e = new T.Euler();
    let spin = 0, last = 0; return (t, k, dt, { loop = 0, low: near = false } = {}) => { const up = span(k, .35, 1), out = up - last; last = up; spin += out * 14 + dt * .25 * Math.sin(t * .7) * up; drum.rotation.x = -spin; coil.scale.set(1, lerp(1, .93, up), lerp(1, .93, up)); part.visible = k > .01; part.position.x = lerp(1.35, .75, span(k, 0, .2)); part.rotation.x = -spin * .3;
      const L = loop * TAU, B = near ? .55 : 1; high.set(Math.sin(t * .55) * 1.1 * B + Math.sin(L) * 1.5, (4.7 + Math.sin(t * .8) * .28 - (1 - Math.cos(L)) * .9) * (near ? .72 : 1), (-2.1 + Math.cos(t * .55) * .4) * B); at.lerpVectors(low, high, up); at.y += Math.sin(up * PI) * .7; kite.position.copy(at); q0.setFromEuler(e.set(-1.42, .1, .7)); q1.setFromEuler(e.set(.38, Math.sin(t * .55) * .2, -Math.cos(t * .55) * .28 - L)); kite.quaternion.slerpQuaternions(q0, q1, up);
      const hook = V(0, .16, .1).applyQuaternion(kite.quaternion).add(at), start = p.copy(eye).clone(); let a = start; for (let i = 0; i < S; i++) { const u = (i + 1) / S, b = start.clone().lerp(hook, u); b.y = Math.max(.05, b.y - Math.sin(u * PI) * lerp(1.1, .35, up)); rows(i, a, b); a = b; }
      from.copy(V(...bot)).applyQuaternion(kite.quaternion).add(at); let c = from.clone(), n = 0; for (let i = 0; i < M; i++) { const u = (i + 1) / M, w = u * (near ? 1.9 : 2.6), fly = V(from.x + Math.sin(t * 2.2 - i * .33) * .3 * u, from.y - w * .86, from.z + Math.cos(t * 1.7 - i * .3) * .22 * u - w * .3), lie = V(from.x - Math.sin(i * .5) * .22, .06, from.z + w * .28), b = lie.lerp(fly, up); rows(S + i, c, b); if (i % 3 === 2 && n < 8) { const o = bowed[n]; o.position.copy(b); o.rotation.set(0, Math.sin(t + i) * .5 * up, Math.sin(t * 2 - i) * .3 * up); o.updateMatrix(); bows.setMatrixAt(n++, o.matrix); } c = b; } bows.instanceMatrix.needsUpdate = true; };
  },

  // Fathomstead: little bronze boats that sail by themselves. Missing: the lodestone
  boatbasin(g) {
    const stone = mat('#7f8c88', { rough: .9, rim: .2 }), cap = mat('#c4c6b8', { rough: .9, rim: .2 }), bronze = mat('#b98a4e', { rough: .45, metal: .35, rim: .3 }), pale = mat('#d8ae6c', { rough: .4, metal: .35, rim: .4 }), dark = mat('#26363b', { rough: 1, rim: 0 }), tile = mat('#4d7f86', { rough: .6, rim: .2 });
    // It lies in the paving, with a low flat rim, so that small animals can look in or sit on the edge
    const G0 = g; g = group(G0, [0, -.69, 0]);
    around(16, (a, i) => add(G0, box(.8, .09, .62, .03), i % 2 ? stone : mat('#98a49d', { rough: .9, rim: .2 }), [Math.sin(a) * 2.22, .025 + (i % 3) * .008, Math.cos(a) * 2.22], [0, a, 0]));
    add(g, lathe([[1.62, .7], [1.62, .92], [1.66, .95], [1.94, .95], [1.98, .91], [1.98, .66]], 32), mat('#c4c6b8', { rough: .9, rim: .2, double: true })); add(g, cyl(1.64, 1.64, .03, 28), tile, [0, .715, 0]); add(g, ring(1.1, .02, 36, 4), pale, [0, .735, 0], [PI / 2, 0, 0]);
    around(9, a => { const w = group(g, [Math.sin(a) * 1.8, .953, Math.cos(a) * 1.8]); w.rotation.y = a; for (const s of [-1, 0, 1]) add(w, ring(.065, .014, 10, 4), pale, [s * .13, 0, 0], [PI / 2, 0, 0]); });
    // In the middle a hand of bronze holds the stone
    add(g, cyl(.13, .24, .3, 10), bronze, [0, .86, 0]); add(g, cyl(.17, .12, .1, 10), pale, [0, 1.05, 0]); around(5, a => { const x = Math.cos(a), z = Math.sin(a); bar(g, [x * .13, 1.08, z * .13], [x * .24, 1.26, z * .24], .05, bronze, .04); bar(g, [x * .24, 1.26, z * .24], [x * .19, 1.44, z * .19], .04, bronze, .022); });
    const load = mat('#7f74a8', { rough: .45, metal: .2, rim: .9, glow: .15, id: 'boatstone' }), part = group(g, [0, 1.3, 0]); add(part, ball(.17, 0), load).scale.set(1, 1.15, .95); add(part, ball(.07, 0), mat('#a99be0', { rough: .4, rim: 1, glow: .3 }), [.12, .12, .05]);
    const pool = water(1.64, '#4fb8c4'); g.add(pool);
    const sails = ['#f3e3c0', '#f2a48c', '#a9d8cf'], cloth = c => mat(c, { rough: .8, rim: .4, glow: .08, double: true });
    const boats = [...Array(7)].map((_, i) => { const b = group(g), h = group(b), c = cloth(sails[i % 3]); add(h, loft([[-.19, .1, .06, .02, .02], [-.12, .16, .09, .03], [.06, .16, .09, .03], [.2, .03, .06, .01, .03]]), bronze, [0, .035, 0]); add(h, loft([[-.14, .11, .02, .008], [.08, .11, .02, .008]]), dark, [0, .085, 0]); bar(h, [0, .06, .01], [0, .46, -.01], .018, pale); 
      const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute([0, .34, -.01, 0, 0, -.01, .05, .02, -.2, 0, .34, -.01, .05, .02, -.2, .03, .2, -.11, 0, .31, .02, .03, .02, .17, 0, .01, .02], 3)); q.computeVertexNormals(); add(h, q, c, [0, .1, 0]); const outer = i < 4; return { b, h, r: outer ? 1.28 : .72, a: outer ? i * PI / 2 : i * TAU / 3 + .4, v: outer ? .42 : -.62, i }; });
    const wake = boats.map(() => { const m = new T.Mesh(new T.PlaneGeometry(.2, .55).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#d9f7f7', transparent: true, opacity: .3, depthWrite: false })); g.add(free(m)); return m; });
    let sail = 0; return (t, k, dt, { push = 1 } = {}) => { const fill = span(k, .2, .55), run = span(k, .5, 1); sail += dt * run * push; part.visible = k > .01; part.position.y = lerp(2.1, 1.3, span(k, 0, .2)) + Math.sin(t * 1.6) * .012 * run; part.rotation.y = t * .25 * run; load.emissiveIntensity = .12 + run * (.3 + .15 * Math.sin(t * 2)); pool.visible = k > .2; pool.position.y = lerp(.738, .885, fill);
      boats.forEach(({ b, h, r, a, v, i }) => { const w = a + sail * v, dir = Math.sign(v); b.position.set(Math.cos(w) * r, lerp(.755, .872, fill) + Math.sin(t * 2 + i) * .008 * fill, Math.sin(w) * r); b.rotation.y = lerp(i * 2.1, 0, 0) - w + (dir > 0 ? 0 : PI) + lerp(Math.sin(i * 5) * 1.4, 0, fill); h.rotation.z = lerp((i % 2 ? 1 : -1) * 1.25, Math.sin(t * 1.4 + i) * .07 - dir * .1, fill); h.position.y = lerp(.042, 0, fill); const m = wake[i]; m.position.set(Math.cos(w - dir * .3) * r, .892, Math.sin(w - dir * .3) * r); m.rotation.y = -w + dir * .15; m.material.opacity = .28 * run; }); };
  },
};
// A machine ready for the game: every limb is one or two things to draw. Returns { g, pose }.
export function buildBroken(id) {
  const g = new T.Group(), pose = BROKEN[id](g), kept = []; g.traverse(o => { if (o.userData.free) kept.push([o, o.parent]); }); for (const [m] of kept) m.removeFromParent();
  condense(g); for (const [m, to] of kept) to.add(m); return { g, pose };
}
