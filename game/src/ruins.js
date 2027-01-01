// What ancient stonework looks like up close: walls of fitted stones, paving, writing cut into a band, leaning pillars, and the plants that have moved in.
// Nothing here changes what is solid. Tops stay exactly where level.js has them, walls keep within a few centimetres of their solid, and rubble is low enough to step over.
// Everything is flat pieces without backs, sorted by colour, so a whole ruin is a handful of meshes before bake() joins them.
import * as T from 'three';
import ERIS from './eris.js';
import { random } from './level.js';
import { living } from './living.js';

const { mat, add, group, loft, box } = ERIS, PI = Math.PI, LIP = .16, DEEP = .1;      // how thick the paving on top is, and how far the joints go in
// The colours of one world's ruins: a few of each, so that no two stones beside each other have to match
export const MEADOW = { wall: ['#697875', '#77867f', '#5f6d69', '#6f7d69'], foot: ['#586a55', '#4f6152'], top: ['#93a39c', '#a0ada0', '#87978f', '#98a384'], joint: '#36413f', glyph: '#35d9b0', leaf: '#6db257' };

// One letter is a few strokes: [across, up, width, height], in a field of about .3 by .4
const LETTERS = [
  [[0, .14, .3, .07], [.08, -.04, .07, .28]], [[0, .14, .3, .07], [-.08, -.04, .07, .28], [.1, -.06, .07, .07]], [[-.1, 0, .07, .38], [.07, .09, .2, .07], [.07, -.09, .2, .07]],
  [[0, 0, .07, .38], [-.11, .1, .07, .18], [.11, -.1, .07, .18]], [[0, -.15, .3, .07], [-.1, .05, .07, .24], [.1, .05, .07, .24]], [[0, .15, .07, .07], [0, -.05, .07, .26], [0, -.15, .28, .07]],
];
const rect = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
// The part of a flat shape that is under the line v = at(u)
function under(poly, at) {
  const out = []; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], a = at(p[0]) - p[1], b = at(q[0]) - q[1]; if (a >= 0) out.push(p); if (a * b < 0) { const k = a / (a - b); out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); } });
  return out;
}
const size = poly => Math.abs(poly.reduce((n, p, i) => { const q = poly[(i + 1) % poly.length]; return n + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;

export function ruin(parent, look, seed) {
  const rnd = random(seed), stones = {}, leaves = [], pick = list => list[Math.floor(rnd() * list.length)];
  const wallFrame = (r, out) => { const c = Math.cos(r), s = Math.sin(r); return (u, v, n) => [u * c + (out + n) * s, v, (out + n) * c - u * s]; };
  // A stone with worn edges. poly runs against the clock, seen from the front; frame turns (across, up, outward) into a place
  function plate(color, poly, frame, { out = 0, deep = DEEP, worn = .03, chip = 0, glow = 0 } = {}) {
    if (poly.length < 3 || size(poly) < .004) return;
    if (chip) poly = poly.flatMap((p, i) => { if (rnd() > chip) return [p]; const a = poly[(i + poly.length - 1) % poly.length], b = poly[(i + 1) % poly.length], cut = q => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.min(.4, (.06 + rnd() * .14) / l); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; }; return [cut(a), cut(b)]; });
    const n = poly.length, mid = [0, 1].map(k => poly.reduce((s, p) => s + p[k], 0) / n), v = stones[`${color}|${glow}`] ||= [];
    const face = poly.map(p => { const k = Math.min(.4, worn * 1.4 / Math.hypot(mid[0] - p[0], mid[1] - p[1])); return frame(p[0] + (mid[0] - p[0]) * k, p[1] + (mid[1] - p[1]) * k, out); });
    const edge = poly.map(p => frame(...p, out - worn)), back = poly.map(p => frame(...p, out - deep)), tri = (...t) => { for (const p of t) v.push(...p); };
    for (let i = 1; i < n - 1; i++) tri(face[0], face[i], face[i + 1]);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(edge[i], edge[j], face[j]); tri(edge[i], face[j], face[i]); if (deep > worn) { tri(back[i], back[j], edge[j]); tri(back[i], edge[j], edge[i]); } }
  }
  // Cuts a length into pieces of about `about`, never one much shorter than the rest
  function cuts(len, about) { const n = Math.max(1, Math.round(len / about)), at = [0]; for (let i = 1; i < n; i++) at.push((i + (rnd() - .5) * .5) / n * len); return [...at, len].map(u => u - len / 2); }
  // One side of a block, from lo up to the paving, which follows top(u)
  function wall(frame, len, lo, top, band) {
    const high = Math.max(top(-len / 2), top(len / 2)), rows = []; let y = high - LIP;
    if (band) { rows.push([y - .24, y, 0], [y - .84, y - .24, 1]); y -= .84; }
    while (y > lo) { const h = y - lo < .75 ? y - lo : .42 + rnd() * .16; rows.push([y - h, y, 0]); y -= h; }
    for (const [a, b, script] of rows) {
      if (script) {            // writing, in a band that lies a little deeper than the rest. Some letters have gone out.
        const u = cuts(len, 1.9); for (let i = 1; i < u.length; i++) plate(look.wall[2], rect(u[i - 1] + .006, a + .03, u[i] - .006, b - .03), frame, { out: -.045, deep: .07, worn: .015 });
        const n = Math.max(1, Math.floor((len - .3) / .44));
        for (let i = 0; i < n; i++) { const at = (i - (n - 1) / 2) * .44, on = rnd() > .3; for (const [x, v, w, h] of pick(LETTERS)) plate(on ? look.glyph : look.joint, rect(at + x - w / 2, (a + b) / 2 + v - h / 2, at + x + w / 2, (a + b) / 2 + v + h / 2), frame, { out: on ? -.02 : -.035, deep: .04, worn: .008, glow: on ? 1.1 : 0 }); }
        continue;
      }
      const u = cuts(len, .72 + rnd() * .3), foot = a < lo + .2;
      for (let i = 1; i < u.length; i++) { const ends = i === 1 || i === u.length - 1; if (!ends && b - a > .3 && rnd() < .05) continue; plate(pick(foot && rnd() < .7 ? look.foot : look.wall), under(rect(u[i - 1] + .008, a + .008, u[i] - .008, b - .008), x => top(x) - LIP), frame, { out: ends ? 0 : -rnd() * .04, chip: .14 }); }
    }
  }

  return {
    // A block of level.js. ground: how high the earth stands around it. mark: the sides, as quarter turns, that carry the valley's sign
    block(s, ground, { mark = [] } = {}) {
      const g = group(parent, [s.x, 0, s.z], 'block'), w = s.hx * 2, d = s.hz * 2, low = s.low ?? s.y1, top = x => low + (s.y1 - low) * (x + s.hx) / w, lo = Math.max(s.y0, ground - .12), band = s.low == null && s.y1 - s.y0 > 2.2; g.rotation.y = s.yaw;
      // What shows in the joints
      const inside = look.joint, side = (r, half, len, at) => plate(inside, under(rect(-len / 2 + .05, lo, len / 2 - .05, s.y1), u => at(u) - .07), wallFrame(r, half), { out: -DEEP + .01, deep: .01, worn: 0 });
      side(0, s.hz, w, top); side(PI, s.hz, w, u => top(-u)); side(PI / 2, s.hx, d, () => s.y1); if (s.low == null) side(-PI / 2, s.hx, d, () => low);
      plate(inside, rect(-s.hx + .04, -s.hz + .04, s.hx - .04, s.hz - .04), (u, v, n) => [u, top(u) + n, -v], { out: -.06, deep: .06, worn: 0 });
      wall(wallFrame(0, s.hz), w, lo, top, band); wall(wallFrame(PI, s.hz), w, lo, u => top(-u), band); wall(wallFrame(PI / 2, s.hx), d, lo, () => s.y1, band); if (s.low == null) wall(wallFrame(-PI / 2, s.hx), d, lo, () => low, band);
      // Paving: rows across, each cut somewhere else
      const rows = cuts(w, s.low == null ? 1.05 : .7); for (let i = 1; i < rows.length; i++) { const v = cuts(d, .95); for (let j = 1; j < v.length; j++) plate(pick(look.top), rect(rows[i - 1] + .01, v[j - 1] + .01, rows[i] - .01, v[j] - .01), (u, v, n) => [u, top(u) + n, -v], { deep: i === 1 || i === rows.length - 1 || j === 1 || j === v.length - 1 ? LIP : .025, worn: .025, chip: .1 }); }
      for (const q of mark) {            // a round stone with a drop of water on it, in a ring that is not closed
        const f = wallFrame(q * PI / 2, q % 2 ? s.hx : s.hz), y = s.y1 - 1.95, circle = (r, n) => [...Array(n)].map((_, i) => [Math.cos(i / n * 2 * PI) * r, y + Math.sin(i / n * 2 * PI) * r]);
        plate(look.top[0], circle(.62, 14), f, { out: .05, deep: .15, worn: .05 }); const glow = { out: .065, deep: .03, worn: .006, glow: 1.1 };
        for (let i = 0; i < 15; i++) { const a = -PI / 2 + .35 + i * .375, b = a + .375, p = (r, t) => [Math.cos(t) * r, y + Math.sin(t) * r]; plate(look.glyph, [p(.42, a), p(.48, a), p(.48, b), p(.42, b)], f, glow); }
        plate(look.glyph, [[0, .28], ...[...Array(9)].map((_, i) => { const a = PI - .35 + i * (PI + .7) / 8; return [Math.cos(a) * .16, Math.sin(a) * .16 - .08]; })].map(([u, v]) => [u, y + v]), f, glow);
      }
      flush(g);
    },
    // A leaning pillar, in the same outline as the plain ones: stones on a foot, each a little off from the one below, and a broken tip
    pillar(s, ground) {
      const h = s.y1 - s.y0, w = s.r * 1.75, g = group(parent, [s.x, s.y0, s.z], 'pylon'), up = [-PI / 2, 0, 0], wide = t => w * (1 - .361 * t), M = c => mat(c, { rough: .9, rim: .15 }), earth = ground - s.y0; g.rotation.set(s.lean, -s.lean * 9, s.lean * .5);
      add(g, loft([[0, w * .88, w * .88, w * .1], [h * .8, wide(.8) * .88, wide(.8) * .88, w * .1]]), M(look.joint), [0, 0, 0], up);
      add(g, loft([[earth - .3, w * 1.34, w * 1.34, w * .1], [earth + .1, w * 1.34, w * 1.34, w * .1], [earth + .14, w * 1.28, w * 1.28, w * .1]]), M(look.top[2]), [0, 0, 0], up);
      add(g, loft([[earth + .14, w * 1.16, w * 1.16, w * .1], [earth + .42, w * 1.16, w * 1.16, w * .1], [earth + .5, w * 1.04, w * 1.04, w * .1]]), M(look.foot[0]), [0, 0, 0], up);
      const at = [(earth + .5) / h, .215, .4, .605, .79]; for (let i = 1; i < at.length; i++) {
        const a = at[i - 1] + .004, b = at[i] - .004, e = .035 / h, r = [[a, .96], [a + e, 1], [b - e, 1], [b, .96]].map(([t, k]) => [t * h, wide(t) * k, wide(t) * k, w * .12]), turn = (rnd() - .5) * .05, c = group(g, [(rnd() - .5) * .03, 0, (rnd() - .5) * .03]); c.rotation.y = turn; add(c, loft(r), M(look.wall[i % 3]), [0, 0, 0], up);
      }
      add(g, loft([[h * .795, wide(.8) * .97, wide(.8) * .97, w * .12], [h * .9, w * .6, w * .52, w * .12], [h, w * .34, w * .2, w * .06]]), M(look.wall[1]), [w * .03, 0, 0], up);
      for (let q = 0; q < 4; q++) for (let i = 0; i < 5; i++) {
        const t = .255 + i * .1, k = wide(t), f = wallFrame(q * PI / 2, k / 2 + .012), v = t * h, half = k * (.2 - i * .02), tall = h * .013, on = rnd() > .22;
        plate(look.joint, rect(-half - .05, v - tall - .05, half + .05, v + tall + .05), f, { out: .014, deep: .05, worn: .01 });
        plate(on ? look.glyph : look.wall[2], rect(-half, v - tall, half, v + tall), f, { out: .035, deep: .03, worn: .01, glow: on ? 1.1 : 0 });
      }
      flush(g);
    },
    // Rings of worn flagstones in the earth around the ruin. ok(x, z): whether one may lie there
    court(x0, z0, r0, r1, heightAt, ok) {
      for (let r = r0, k = 0; r < r1; r += .95, k++) { const n = Math.round(2 * PI * r / 1.25); for (let i = 0; i < n; i++) {
        if (rnd() < .08 + .5 * ((r - r0) / (r1 - r0)) ** 2) continue; const a = (i + (k % 2) * .5) / n * 2 * PI, b = a + 2 * PI / n, g = .035 / r, p = (q, t) => [x0 + Math.cos(t) * q, -(z0 - Math.sin(t) * q)], poly = [p(r + .03, a + g), p(r + .92, a + g), p(r + .92, b - g), p(r + .03, b - g)];
        if (poly.every(([x, v]) => ok(x, -v))) plate(pick(rnd() < .25 ? look.foot : look.top), poly, (u, v, n) => [u, heightAt(u, -v) + n, -v], { out: .03, deep: .03, worn: .03, chip: .16 });
      } }
      flush(parent);
    },
    rubble(x, y, z, k) { const g = group(parent, [x, y + k * .12, z]); g.rotation.set((rnd() - .5) * .7, rnd() * 6, (rnd() - .5) * .7); add(g, box(k * (1 + rnd() * .5), k * .6, k * .8, k * .12), mat(pick(rnd() < .5 ? look.top : look.wall), { rough: .9, rim: .15 })); },
    // Creepers that hang over the edge of a block. at: how far along the side, q: which side, in quarter turns
    vine(s, q, at, len) {
      const f = wallFrame(q * PI / 2, q % 2 ? s.hx : s.hz), c = Math.cos(s.yaw), n = Math.sin(s.yaw), put = (...p) => { const [x, y, z] = f(...p); leaves.push(x * c + z * n + s.x, y, z * c - x * n + s.z); };
      for (const [side, long] of [[-.2, .6], [0, 1], [.17, .75]]) {
        const l = len * long, count = Math.round(l * 15) + 5, phase = rnd() * 6; for (let i = 0; i < count; i++) {
          const k = (i - 5) / (count - 5), y = s.y1 - Math.max(0, k) * l, out = k < 0 ? k * .8 : .03 + rnd() * .03, u = at + side + Math.sin(phase + i * .35) * .05 + (i % 2 ? .05 : -.05), w = (.05 + rnd() * .025) * (1 - Math.max(0, k) * .4), lean = i % 2 ? .07 : -.07;
          if (k < 0) { put(u - w, y + .02, out); put(u + w, y + .02, out - .03); put(u, y + .05, out + w * 2); } else { put(u - w, y, out); put(u + lean, y - w * 2.4, out + .03); put(u + w, y + .02, out + .05); }
        }
      }
    },
    tuft(x, y, z, k) { for (let i = 0; i < 4; i++) { const a = i * 1.7 + rnd(), c = Math.cos(a), s = Math.sin(a), h = k * (.14 + rnd() * .14); leaves.push(x - s * .025, y, z + c * .025, x + s * .025, y, z - c * .025, x + c * h * .5, y + h, z + s * h * .5); } },
    // The creepers and tufts of all of it. They are brown until water comes back.
    plants(scene) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(leaves, 3)); g.computeVertexNormals(); const m = add(scene, g, living(look.leaf, { rough: .9, rim: .1, double: true, id: 'creeper' })); m.name = 'creepers'; return m; },
  };
  // Puts what was gathered since the last time into a group, one mesh for each colour
  function flush(into) { for (const key of Object.keys(stones)) if (stones[key].length) mesh(into, key); }
  function mesh(into, key) { const [color, glow] = key.split('|'), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(stones[key], 3)); g.computeVertexNormals(); stones[key] = []; return add(into, g, mat(color, +glow ? { glow: +glow } : { rough: .9, rim: .15 })); }
}
