// The two ponds in Sedgemere that ERIS can only fill with a tool from another world: the closed spring on the cliff in the west,
// and the tank whose buried pipe runs to the south. How they look; what they do to the water is in water.js.
import * as T from 'three';
import ERIS from './eris.js';
import { CLIFF, HILL, PIPE, PONDS, TANK, VALVES, along, barYaw, heightAt, lerp, random, smooth, solids } from './level.js';
import { bake, merge } from './living.js';
import { ink } from './hollow/view.js';
import { mark } from './lens.js';
import { fallSheet } from './areas/view.js';

const { mat, add, group, loft, box, cyl } = ERIS, PI = Math.PI;
// A flat ribbon that lies on the ground along some points
function trail(points, wide, up = .05) {
  const v = [], uv = []; let d = 0; const n = points.length, side = points.map((p, i) => { const a = points[Math.max(0, i - 1)], b = points[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l * wide / 2, (b[0] - a[0]) / l * wide / 2]; }), at = (i, s) => { const x = points[i][0] + side[i][0] * s, z = points[i][1] + side[i][1] * s; return [x, (points[i][2] ?? heightAt(x, z)) + up, z]; };
  for (let i = 1; i < n; i++) { const l = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]), a = at(i - 1, -1), b = at(i - 1, 1), c = at(i, 1), e = at(i, -1); v.push(...a, ...b, ...c, ...a, ...c, ...e); uv.push(0, d, 1, d, 1, d + l, 0, d, 1, d + l, 0, d + l); d += l; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return { g, len: d };
}
// The course of the pipe between two shares of its length, and of a side pipe
const course = (a, b) => { const n = Math.max(2, Math.ceil((b - a) * PIPE.length / .5)); return [...Array(n + 1)].map((_, i) => { const p = along(PIPE, lerp(a, b, i / n)); return [p.x, p.z]; }); };
const branch = v => [...Array(14)].map((_, i) => [lerp(v.from.x, v.end.x, i / 13), lerp(v.from.z, v.end.z, i / 13)]);

export function buildSprings(scene, water, stream, { stone, cap, dark, glyph }) {
  const still = group(scene, [0, 0, 0], 'springs'), rnd = random(63), found = {}, rough = mat('#a09a80', { rough: .95, rim: .15 }), turf = mat('#8a9a62', { rough: 1 });
  // --- The cliff. Its ledge is flat, and the rest of it only goes up.
  for (const s of solids) if (s.kind === 'cliff') { const w = s.hx * 2, d = s.hz * 2, h = s.y1 - s.y0, ledge = s.y1 === CLIFF.y; add(still, loft(ledge ? [[0, w * 1.06, d * 1.06, 1], [h * .5, w * 1.02, d * 1.02, .8], [h - .25, w, d, .7], [h, w * .985, d * .985, .6]] : [[0, w * 1.08, d * 1.06, 1.2], [h * .55, w, d, 1.1], [h * .85, w * .9, d * .92, 1.3], [h + .3, w * .55, d * .6, .9]]), rough, [s.x, s.y0, s.z], [-PI / 2, 0, 0]); }
  add(still, box(CLIFF.hx * 1.7, .1, CLIFF.hz * 1.75, .03), turf, [CLIFF.x - .1, CLIFF.y - .03, CLIFF.z]);
  const back = CLIFF.x - CLIFF.hx + .75, top = CLIFF.y, face = CLIFF.x + CLIFF.hx;       // the mouth of the spring, cut like the one in the north
  { const g = group(still, [back, top, CLIFF.z]); g.rotation.y = PI / 2; for (const s of [-1, 1]) add(g, loft([[-.4, 1, 1.1, .12], [2.6, .75, .8, .1]]), stone, [s * 1.35, 0, 0], [-PI / 2, 0, 0]); add(g, box(3.9, .55, 1.15, .08), cap, [0, 2.75, 0]); add(g, box(2.2, 2.6, .3, .04), dark, [0, 1.2, -.35]); add(g, box(1, .12, .05, .01), glyph, [0, 2.75, .6]); }
  for (const s of [-1, 1]) add(still, box(face - back - .4, .2, .22, .03), cap, [(face + back) / 2 + .2, top + .06, CLIFF.z + s * .8]);
  const pond = PONDS[1], bed = trail([...Array(9)].map((_, i) => [lerp(back + .3, face + .05, i / 8), CLIFF.z, top]), 1.4, .07), low = trail([...Array(8)].map((_, i) => [lerp(face + .1, pond.x - pond.r + 1.9, i / 7), CLIFF.z]), 2.1, .06);
  const runs = [bed, low].map(r => { const m = stream(); m.uniforms.uEnd.value = 0; add(scene, r.g, m).frustumCulled = false; return m.uniforms; }), drop = top - heightAt(face + .5, CLIFF.z), sheet = group(scene, [face + .55, top + .08, CLIFF.z]); sheet.rotation.y = PI / 2; const fall = fallSheet(scene, sheet, 1.4, drop + .1, { bow: .5 }); let out = water.spring ? 9 : 0;
  // Rocks that came down in front of it. They roll over the edge and stay where they land.
  const rocks = [[.5, -.55, .62], [.62, .5, .7], [1.35, 0, .55], [.4, 0, .5, 1], [1.5, -.75, .34], [1.55, .7, .38]].map(([x, z, r, up = 0], i) => { const g = add(scene, new T.DodecahedronGeometry(r, 0), rough, [0, 0, 0], [i, i * 2, 0]); const home = [back + x + .35, top + r * .7 + up * .85, CLIFF.z + z]; const s = i % 2 ? 1 : -1, x1 = face + .75 + rnd() * .8, z1 = CLIFF.z + s * (1.5 + rnd() * 1.3); return { g, r, home, end: [x1, heightAt(x1, z1) + r * .55, z1], late: i * .08 }; }); let gone = water.spring ? 1 : 0;
  found.spring = { x: back + 1.3, y: top + .9, z: CLIFF.z };
  // --- The hill on the near side has a worn stone on top
  add(still, cyl(1.25, 1.4, .3, 9), cap, [HILL.x, heightAt(HILL.x, HILL.z) - .06, HILL.z]);
  // --- The tank and the valves
  { const g = group(still, [TANK.x, TANK.y, TANK.z]); add(g, cyl(1.5, 1.62, 1.5, 10), stone, [0, -.1, 0]); add(g, new T.TorusGeometry(1.34, .17, 5, 20), cap, [0, .68, 0], [PI / 2, 0, 0]); add(g, cyl(1.25, 1.25, .06, 14), dark, [0, .52, 0]); }
  const pool = add(scene, cyl(1.22, 1.22, .06, 16), mat('#6fd0cc', { rough: .3, glow: .25 }), [TANK.x, TANK.y + .56, TANK.z]); pool.castShadow = false;
  const bronze = mat('#b98a4e', { rough: .45, metal: .35, rim: .3 }), read = { value: 0 }, cut = VALVES.map(v => v.at);
  // The bar on a valve lies along its own pipe when it is open, and across it when it is shut. So on a side pipe it stands the other way round than on the main one.
  const valves = VALVES.map((v, i) => {
    add(still, cyl(.42, .55, .9, 8), stone, [v.x, v.y + .2, v.z]); add(still, cyl(.46, .46, .1, 8), cap, [v.x, v.y + .68, v.z]); const stand = group(scene, [v.x, v.y + .73, v.z]); stand.rotation.y = barYaw(v); const g = group(stand, [0, 0, 0], 'valve'); add(g, cyl(.3, .34, .22, 6), bronze, [0, .1, 0]); add(g, box(.74, .08, .12, .02), bronze, [0, .25, 0]); const m = mark(g, [0, .3, 0], [-PI / 2, 0, 0], .34, 'valve' + i);
    // Its light runs from this valve on to the next one, or to the end of a side pipe
    const next = i === 3 ? 1 : i === 0 ? .8 : 0, way = v.end ? branch(v) : course(i === 3 ? v.at : 0, next), l = add(scene, merge([[trail(way, .2, .07).g, [0, 0, 0]], ...[...Array(Math.floor(way.length / 4))].map((_, k) => { const p = way[k * 4 + 2], q = way[Math.min(way.length - 1, k * 4 + 3)], a = Math.atan2(q[0] - p[0], q[1] - p[1]); return [new T.CircleGeometry(.26, 3), [p[0], heightAt(p[0], p[1]) + .1, p[1]], [-PI / 2, 0, a - PI / 2]]; })]), ink(read)); l.castShadow = false; l.renderOrder = 2;
    const wet = v.end && add(scene, new T.CircleGeometry(1.5, 14).rotateX(-PI / 2), mat('#4f8f8c', { rough: .15, glow: .1, id: 'leak' + i }), [v.end.x, heightAt(v.end.x, v.end.z) + .07, v.end.z]); if (wet) { wet.castShadow = false; wet.scale.setScalar(.01); }
    found['valve' + i] = { x: v.x, y: v.y + .8, z: v.z }; return { g, m, wet, leak: 0, turn: water.valves[i] * PI / 2, blink: 0, at: cut[i] };
  });
  bake(still);
  return {
    found, cliffRuns: () => out > .2, twist(i) { valves[i].blink = 1; },
    settle() { gone = water.spring ? 1 : 0; out = water.spring ? 9 : 0; },
    update(dt, clock) {
      gone = Math.max(0, Math.min(1, gone + (water.spring ? dt / 2.4 : -dt)));
      for (const q of rocks) { const k = smooth(q.late, q.late + .4, gone), d = smooth(q.late + .34, q.late + .58, gone); q.g.position.set(lerp(lerp(q.home[0], face + .3, k), q.end[0], d), lerp(q.home[1], q.end[1], d * d), lerp(q.home[2], q.end[2], k * .4 + d * .6)); q.g.rotation.z = -k * 5 - d * 2; }
      out = water.spring ? out + dt : 0; runs[0].head.value = Math.max(0, out - .5) * 5; runs[1].head.value = Math.max(0, out - 2.3) * 4; fall.update(dt, out > 1.7);
      pool.visible = water.fed('tank'); read.value = 0;
      valves.forEach((v, i) => { v.turn += (water.valves[i] * PI / 2 - v.turn) * (1 - Math.exp(-dt * 4)); v.g.rotation.y = v.turn; v.blink = Math.max(0, v.blink - dt); v.m.set(v.blink, clock + i); if (v.wet) { v.leak += ((water.leak === i ? 1 : 0) - v.leak) * Math.min(1, dt * .8); v.wet.visible = v.leak > .02; v.wet.scale.set(Math.max(.01, v.leak * (1 + .03 * Math.sin(clock * 5))), 1, Math.max(.01, v.leak)); } });
    },
  };
}
