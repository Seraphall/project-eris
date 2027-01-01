// What ancient stonework looks like up close: walls of fitted stones, paving, writing cut into a band, leaning pillars, and the plants that have moved in.
// Nothing here changes what is solid. Tops stay exactly where level.js has them, walls keep within a few centimetres of their solid, and rubble is low enough to step over.
// Everything is flat pieces without backs, sorted by colour, so a whole ruin is a handful of meshes before bake() joins them.
import * as T from 'three';
import ERIS from './eris.js';
import { random } from './level.js';
import { living } from './living.js';

const { mat, add, group, loft, box } = ERIS, PI = Math.PI, LIP = .16, DEEP = .1;      // how thick the paving on top is, and how far the joints go in
// Strokes of the writing: [across, up, width, height], or [across, up, length, width, angle] for a slanted one, in a field of about .3 by .4
const arc = (x, y, r, a0, a1, n = 5, w = .06) => [...Array(n)].map((_, i) => { const a = a0 + (a1 - a0) * (i + .5) / n; return [x + Math.cos(a) * r, y + Math.sin(a) * r, Math.abs(a1 - a0) / n * (r + w / 2) + .004, w, a + PI / 2]; });
const DROP = [[0, .28], ...[...Array(9)].map((_, i) => { const a = PI - .35 + i * (PI + .7) / 8; return [Math.cos(a) * .16, Math.sin(a) * .16 - .08]; })];
const flake = (k, w) => [0, 1, 2].map(i => [0, 0, k, w, i * PI / 3 + PI / 6]);
// The look of one world's ruins: a few colours of each kind, so that no two stones beside each other have to match, the world's own letters, and the sign
// for the round stones, as strokes. wear: how stone is made, for worlds where it changes. leafy: how creepers are made. floor: the same for what lies in the ground.
export const MEADOW = {
  wall: ['#697875', '#77867f', '#5f6d69', '#6f7d69'], foot: ['#586a55', '#4f6152'], top: ['#93a39c', '#a0ada0', '#87978f', '#98a384'], joint: '#36413f', glyph: '#35d9b0', leaf: '#6db257', rim: .15, sign: { shapes: [DROP] },
  leafy: c => living(c, { rough: .9, rim: .1, double: true, id: 'creeper' }),
  letters: [
    [[0, .14, .3, .07], [.08, -.04, .07, .28]], [[0, .14, .3, .07], [-.08, -.04, .07, .28], [.1, -.06, .07, .07]], [[-.1, 0, .07, .38], [.07, .09, .2, .07], [.07, -.09, .2, .07]],
    [[0, 0, .07, .38], [-.11, .1, .07, .18], [.11, -.1, .07, .18]], [[0, -.15, .3, .07], [-.1, .05, .07, .24], [.1, .05, .07, .24]], [[0, .15, .07, .07], [0, -.05, .07, .26], [0, -.15, .28, .07]],
  ],
};
// Gloamwold writes with suns that go down, and its sign is a closed eye
export const FOREST = {
  wall: ['#566279', '#62708a', '#4c586d', '#4f6672'], foot: ['#3f5a5c', '#3a4f58'], top: ['#76849c', '#8290a8', '#6b7990', '#6c8792'], joint: '#1f2738', glyph: '#b9a2ff', leaf: '#4fa08a', rim: .25,
  letters: [[...arc(0, 0, .14, 0, PI), [0, -.09, .34, .06]], [...arc(0, -.02, .14, PI, 2 * PI), [0, .1, .34, .06]], [[0, -.13, .34, .06], [0, .05, .06, .24], [-.13, .02, .06, .14], [.13, .02, .06, .14]], [...arc(0, .04, .13, 0, PI, 5), [0, -.04, .07, .07], [0, -.16, .2, .06]], [[-.1, 0, .06, .36], ...arc(-.02, 0, .15, -PI / 2, PI / 2)]],
  sign: { strokes: [...arc(0, .12, .28, PI * 1.08, PI * 1.92, 7), ...[-1, 0, 1].map(i => [i * .17, -.24 + Math.abs(i) * .06, .13, .05, PI / 2 + i * .5])] },
};
// Stillsound writes with rings that spread from a point
export const COAST = {
  wall: ['#78828b', '#87919a', '#6c757e', '#7d8a86'], foot: ['#5f7672', '#566c6a'], top: ['#a5adb0', '#b3babb', '#979fa4', '#a3afa4'], joint: '#3a4148', glyph: '#ffd08a', leaf: '#7fb56c', rim: .2,
  letters: [[...arc(0, -.12, .11, 0, PI, 4), ...arc(0, -.12, .23, .2, PI - .2, 5), [0, -.13, .06, .06]], [...arc(-.12, 0, .12, -PI / 2, PI / 2, 4), ...arc(-.12, 0, .24, -.9, .9, 4)], [[0, .13, .34, .06], ...arc(0, .05, .14, PI, 2 * PI)], [[-.12, 0, .06, .16], [0, 0, .06, .36], [.12, 0, .06, .24]], [[0, 0, .08, .08], ...arc(0, 0, .16, 0, 2 * PI, 8)]],
  sign: { strokes: [[0, 0, .1, .1], ...arc(0, 0, .17, .5, PI * 2 - .1, 8), ...arc(0, 0, .29, .2, PI * 2 - .5, 11, .05)] },
};
// Hoarfell writes with the points of a snowflake
export const ICE = {
  wall: ['#68738a', '#77839a', '#5d677a', '#6f8190'], foot: ['#57667a', '#4e5b6e'], top: ['#aab4c2', '#b9c3d0', '#9ca7b6', '#a9bcc4'], joint: '#2c333d', glyph: '#8fe6ff', leaf: '#7fae8c', rim: .25,
  letters: [flake(.36, .05), [[0, 0, .36, .05, PI / 2], [0, .06, .26, .05, PI / 5], [0, .06, .26, .05, -PI / 5]], [[-.07, .06, .22, .05, PI / 4], [.07, .06, .22, .05, -PI / 4], [0, -.12, .3, .05, 0]], [[-.07, 0, .3, .05, PI / 3], [.07, 0, .3, .05, -PI / 3]], [[0, .1, .3, .05, 0], [0, -.03, .2, .05, 0], [0, -.15, .07, .07]]],
  sign: { strokes: [...flake(.62, .05), ...[...Array(6)].flatMap((_, i) => { const a = i * PI / 3 + PI / 6; return [-1, 1].map(s => [Math.cos(a) * .2 + Math.cos(a + s * 1) * .05, Math.sin(a) * .2 + Math.sin(a + s * 1) * .05, .12, .04, a + s]); })] },
};
// Driftholm's harbour is built for climbing, so its light walls have notches and no writing
export const SKY = { ...MEADOW, wall: ['#756f8a', '#837d98', '#69637d', '#7a7a8c'], foot: ['#66607c', '#5d5873'], top: ['#b3abbd', '#c0b8c9', '#a59db0', '#b0aeb4'], joint: '#35314a', glyph: '#ffd76a', leaf: '#8fcf86', rim: .2 };
// Nothing in Fathomstead's stones is lit any more. Its letters are rings that don't close, like the one on ERIS's cradle.
export const CITY = { ...MEADOW, wall: ['#8a9692', '#a9b0a6', '#7f8c88', '#b9bcae'], foot: ['#6f8078', '#6f8078'], top: ['#c4c6b8', '#c4c6b8', '#b4b9ac', '#c4c6b8'], joint: '#3b4a4c', rim: .2, dead: 1, letters: [[...arc(0, 0, .15, .9, PI * 1.9, 7), [0, 0, .06, .06]], [...arc(0, -.08, .15, 0, PI, 5), [0, -.15, .07, .07]], [[-.1, 0, .06, .36], [.1, 0, .06, .36], [0, 0, .07, .07]], [[0, .14, .32, .06], ...arc(0, 0, .12, PI, 2 * PI, 4)]] };
const rect = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
// The part of a flat shape that is under the line v = at(u)
function under(poly, at) {
  const out = []; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], a = at(p[0]) - p[1], b = at(q[0]) - q[1]; if (a >= 0) out.push(p); if (a * b < 0) { const k = a / (a - b); out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); } });
  return out;
}
const stroke = ([x, y, w, h, a = 0], k = 1) => { const c = Math.cos(a), s = Math.sin(a); return [[-w, -h], [w, -h], [w, h], [-w, h]].map(([u, v]) => [(x + (u * c - v * s) / 2) * k, (y + (u * s + v * c) / 2) * k]); };
const size = poly => Math.abs(poly.reduce((n, p, i) => { const q = poly[(i + 1) % poly.length]; return n + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;

export function ruin(parent, look, seed) {
  const wear = look.wear || mat, rnd = random(seed), stones = {}, leaves = [], pick = list => list[Math.floor(rnd() * list.length)];
  const wallFrame = (r, out) => { const c = Math.cos(r), s = Math.sin(r); return (u, v, n) => [u * c + (out + n) * s, v, (out + n) * c - u * s]; };
  // A stone with worn edges. poly runs against the clock, seen from the front; frame turns (across, up, outward) into a place
  function plate(color, poly, frame, { out = 0, deep = DEEP, worn = .03, chip = 0, glow = 0, soft = 0 } = {}) {
    if (poly.length < 3 || size(poly) < .004) return;
    if (chip) poly = poly.flatMap((p, i) => { if (rnd() > chip) return [p]; const a = poly[(i + poly.length - 1) % poly.length], b = poly[(i + 1) % poly.length], cut = q => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.min(.4, (.06 + rnd() * .14) / l); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; }; return [cut(a), cut(b)]; });
    const n = poly.length, mid = [0, 1].map(k => poly.reduce((s, p) => s + p[k], 0) / n), v = stones[`${color}|${glow}|${soft}`] ||= [];
    const face = poly.map(p => { const k = Math.min(.4, worn * 1.4 / Math.hypot(mid[0] - p[0], mid[1] - p[1])); return frame(p[0] + (mid[0] - p[0]) * k, p[1] + (mid[1] - p[1]) * k, out); });
    const edge = poly.map(p => frame(...p, out - worn)), back = poly.map(p => frame(...p, out - deep)), tri = (...t) => { for (const p of t) v.push(...p); };
    for (let i = 1; i < n - 1; i++) tri(face[0], face[i], face[i + 1]);
    if (!worn) return;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(edge[i], edge[j], face[j]); tri(edge[i], face[j], face[i]); if (deep > worn) { tri(back[i], back[j], edge[j]); tri(back[i], edge[j], edge[i]); } }
  }
  // Cuts a length into pieces of about `about`, never one much shorter than the rest
  function cuts(len, about) { const n = Math.max(1, Math.round(len / about)), at = [0]; for (let i = 1; i < n; i++) at.push((i + (rnd() - .5) * .5) / n * len); return [...at, len].map(u => u - len / 2); }
  function letter(strokes, frame, x, y, k, on, out) { for (const q of strokes) plate(on ? look.glyph : look.joint, stroke(q, k).map(([u, v]) => [x + u, y + v]), frame, { out: on ? out : out - .015, deep: .04, worn: .008, glow: on ? 1.1 : 0 }); }
  // One side of a block, from lo up to the paving, which follows top(u)
  function wall(frame, len, lo, top, band, pale) {
    const face = pale ? look.top : look.wall, foot_ = pale ? look.top : look.foot;
    const high = Math.max(top(-len / 2), top(len / 2)), rows = []; let y = high - LIP;
    if (band) { rows.push([y - .24, y, 0], [y - .84, y - .24, 1]); y -= .84; }
    while (y > lo) { const h = y - lo < .75 ? y - lo : .42 + rnd() * .16; rows.push([y - h, y, 0]); y -= h; }
    for (const [a, b, script] of rows) {
      if (script) {            // writing, in a band that lies a little deeper than the rest. Some letters have gone out.
        const u = cuts(len, 1.9); for (let i = 1; i < u.length; i++) plate(look.wall[2], rect(u[i - 1] + .006, a + .03, u[i] - .006, b - .03), frame, { out: -.045, deep: .07, worn: .015 });
        const n = Math.max(1, Math.floor((len - .3) / .44));
        for (let i = 0; i < n; i++) { const at = (i - (n - 1) / 2) * .44, on = rnd() > (look.dead ?? .3); letter(pick(look.letters), frame, at, (a + b) / 2, 1, on, -.02); }
        continue;
      }
      const u = cuts(len, .72 + rnd() * .3), foot = a < lo + .2;
      for (let i = 1; i < u.length; i++) { const ends = i === 1 || i === u.length - 1; if (!ends && b - a > .3 && rnd() < .05 && !pale) continue; plate(pick(foot && rnd() < .7 ? foot_ : face), under(rect(u[i - 1] + .008, a + .008, u[i] - .008, b - .008), x => top(x) - LIP), frame, { out: ends ? 0 : -rnd() * (pale ? .02 : .04), chip: pale ? 0 : .14 }); }
    }
  }

  return {
    // A block of level.js. ground: how high the earth stands around it. mark: the sides, as quarter turns, that carry the valley's sign
    block(s, ground, { mark = [], into = parent } = {}) {
      const g = group(into, [s.x, 0, s.z], 'block'), w = s.hx * 2, d = s.hz * 2, low = s.low ?? s.y1, top = x => low + (s.y1 - low) * (x + s.hx) / w, lo = Math.max(s.y0, ground - .12), pale = !!s.climb, band = s.low == null && !pale && s.y1 - s.y0 > 2.2; g.rotation.y = s.yaw;
      if (s.y0 > ground + .1) add(g, box(w - .1, s.y1 - s.y0 - .2, d - .1, .04), wear(look.wall[2], { rough: .9, rim: look.rim }), [0, (s.y0 + s.y1) / 2 - .1, 0]);       // it hangs in the air, and can be seen from below
      // What shows in the joints
      const inside = look.joint, side = (r, half, len, at) => plate(inside, under(rect(-len / 2 + .05, lo, len / 2 - .05, s.y1), u => at(u) - .07), wallFrame(r, half), { out: -DEEP + .01, deep: .01, worn: 0 });
      side(0, s.hz, w, top); side(PI, s.hz, w, u => top(-u)); side(PI / 2, s.hx, d, () => s.y1); if (s.low == null) side(-PI / 2, s.hx, d, () => low);
      plate(inside, rect(-s.hx + .04, -s.hz + .04, s.hx - .04, s.hz - .04), (u, v, n) => [u, top(u) + n, -v], { out: -.06, deep: .06, worn: 0 });
      wall(wallFrame(0, s.hz), w, lo, top, band, pale); wall(wallFrame(PI, s.hz), w, lo, u => top(-u), band, pale); wall(wallFrame(PI / 2, s.hx), d, lo, () => s.y1, band, pale); if (s.low == null) wall(wallFrame(-PI / 2, s.hx), d, lo, () => low, band, pale);
      // Paving: rows across, each cut somewhere else
      const rows = cuts(w, s.low == null ? 1.05 : .7); for (let i = 1; i < rows.length; i++) { const v = cuts(d, .95); for (let j = 1; j < v.length; j++) plate(pick(pale ? look.wall : look.top), rect(rows[i - 1] + .01, v[j - 1] + .01, rows[i] - .01, v[j] - .01), (u, v, n) => [u, top(u) + n, -v], { deep: i === 1 || i === rows.length - 1 || j === 1 || j === v.length - 1 ? LIP : .025, worn: .025, chip: .1 }); }
      for (const q of mark) {            // a round stone with a drop of water on it, in a ring that is not closed
        const f = wallFrame(q * PI / 2, q % 2 ? s.hx : s.hz), y = s.y1 - 1.95, circle = (r, n) => [...Array(n)].map((_, i) => [Math.cos(i / n * 2 * PI) * r, y + Math.sin(i / n * 2 * PI) * r]);
        plate(look.top[0], circle(.62, 14), f, { out: .05, deep: .15, worn: .05 }); const glow = { out: .065, deep: .03, worn: .006, glow: 1.1 };
        for (let i = 0; i < 15; i++) { const a = -PI / 2 + .35 + i * .375, b = a + .375, p = (r, t) => [Math.cos(t) * r, y + Math.sin(t) * r]; plate(look.glyph, [p(.42, a), p(.48, a), p(.48, b), p(.42, b)], f, glow); }
        for (const shape of [...(look.sign.shapes || []), ...(look.sign.strokes || []).map(q => stroke(q))]) plate(look.glyph, shape.map(([u, v]) => [u, y + v]), f, glow);
      }
      if (pale) for (let q = 0; q < 4; q++) {       // rows of notches between two lines of light: the sign of a wall that grips can hold
        const W = q % 2 ? d : w, f = wallFrame(q * PI / 2, q % 2 ? s.hx : s.hz), across = Math.max(1, Math.round((W - .5) / .62));
        for (let i = 0; i <= across; i++) for (let y = s.y1 - .5, j = 0; y > lo + .2; y -= .5, j++) { const u = (i / across - .5) * (W - .7) + (j % 2 ? .1 : -.1); plate(look.joint, rect(u - .13, y - .05, u + .13, y + .05), f, { out: .006, worn: 0 }); }
        for (const e of [-1, 1]) for (const [a, b] of [[lo + .15, (lo + s.y1) / 2 - .1], [(lo + s.y1) / 2 + .1, s.y1 - .32]]) plate(look.glyph, rect(e * (W / 2 - .14) - .025, a, e * (W / 2 - .14) + .025, b), f, { out: .02, deep: .03, worn: .008, glow: 1.1 });
      }
      flush(g); return g;
    },
    // One piece of a great ring, in a group that is already turned: y runs along the ring and -x is the inside
    voussoir(g, w, h, d, i, lit = true) {
      const M = c => wear(c, { rough: .9, rim: look.rim }); add(g, box(w, h, d, .12), M(look.wall[i % look.wall.length])); add(g, box(w * .7, h * 1.13, d * .7, .05), M(look.joint)); for (const e of [-1, 1]) add(g, box(w * 1.07, h * .1, d * 1.07, .05), M(look.top[i % look.top.length]), [0, e * h * .38, 0]);
      for (let q = 0; q < 4; q++) { const wide = q % 2 ? d : w, f = wallFrame(q * PI / 2, (q % 2 ? w : d) / 2), on = rnd() > .3; plate(look.joint, rect(-wide * .3, -h * .28, wide * .3, h * .28), f, { out: .012, deep: .03, worn: .01 }); if (q === 3) lit && plate(look.glyph, rect(-.13, -h * .24, .13, h * .24), f, { out: .04, deep: .04, worn: .01, glow: 1.1 }); else letter(pick(look.letters), f, 0, 0, Math.min(1.7, wide * 1.5), on, .03); }
      flush(g);
    },
    // The fronts of a house whose plaster is coming off: cornerstones on the lowest floor, bare stones in patches, and a beam over every window.
    // floors: [bottom, height, width, depth]. holes: [side, across, up] of each window. Everything goes into the group of the house.
    front(g, floors, holes) {
      const at = (q, [, , w, d]) => wallFrame(q * PI / 2, (q % 2 ? w : d) / 2), o = { out: .045, deep: .045, worn: .02 };
      floors.forEach((f, i) => { const [y, h, w, d] = f; for (let q = 0; q < 4; q++) {
        const half = (q % 2 ? d : w) / 2, fr = at(q, f); if (!i) for (const e of [-1, 1]) for (let k = 0; k < 3; k++) { const l = (k + q) % 2 ? .46 : .28, a = e * half, b = e * (half - l), v = y + .8 + k * .5; plate(pick(look.wall), rect(Math.min(a, b), v, Math.max(a, b), v + .47), fr, o); }
        if (h > 1.7 && rnd() < .4) { const u = (rnd() - .5) * half, v = y + .1 + rnd() * .2; for (const [a, b, c] of [[-.34, 0, .32], [0, 0, .3], [-.18, .2, .34]]) plate(pick(look.wall), rect(u + a, v + b, u + a + c, v + b + .18), fr, { ...o, out: .03, deep: .03, worn: .012 }); }
      } });
      for (const [i, q, u, v] of holes) plate(look.top[2], rect(u - .36, v, u + .36, v + .13), at(q, floors[i]), { out: .1, deep: .1, worn: .02, chip: .15 });
      flush(g);
    },
    // A column in drums, each a little off from the one below
    column(x, z, r, y0, y1) {
      const g = group(parent, [x, y0, z]), h = y1 - y0 - .3, n = Math.max(2, Math.round(h / 1.5)), M = c => wear(c, { rough: .9, rim: look.rim }); for (let i = 0; i < n; i++) { const a = r * (1 - .2 * i / n), b = r * (1 - .2 * (i + 1) / n); add(g, new T.CylinderGeometry(b, a, h / n - .03, 9), M(look.top[i % 3]), [(rnd() - .5) * .05, h * (i + .5) / n, (rnd() - .5) * .05], [0, rnd() * 6, 0]); }
      add(g, new T.CylinderGeometry(r * .7, r * .8, h, 7), M(look.joint), [0, h / 2, 0]); add(g, new T.CylinderGeometry(r * 1.25, r * 1.4, .3, 9), M(look.wall[0]), [0, 1.1, 0]); add(g, new T.CylinderGeometry(r * 1.25, r * .85, .24, 9), M(look.wall[1]), [0, h - .1, 0]); add(g, box(r * 2.4, .28, r * 2.4, .05), M(look.top[2]), [0, h + .16, 0]);
    },
    // A single standing stone with writing down both faces
    standing(s, turn) {
      const g = group(parent, [s.x, s.y0, s.z]), h = s.y1 - s.y0, up = [-PI / 2, 0, 0], M = c => wear(c, { rough: .9, rim: look.rim }), i = Math.floor(rnd() * look.wall.length); g.rotation.set(s.lean, turn, s.lean);
      add(g, loft([[0, 1.3, .94, .14], [h * .62, 1.24, .9, .13], [h - .12, 1.14, .82, .16], [h, .96, .66, .14]]), M(look.wall[i]), [0, 0, 0], up); add(g, loft([[.3, 1.62, 1.26, .2], [.78, 1.56, 1.2, .2], [.86, 1.4, 1.04, .18]]), M(look.foot[0]), [0, 0, 0], up); add(g, box(1.3, .16, .96, .04), M(look.top[i]), [0, h * .88, 0]);
      for (const r of [0, PI]) { const f = wallFrame(r, .43); plate(look.joint, rect(-.34, h * .34, .34, h * .82), f, { out: .03, deep: .1, worn: .02 }); for (let k = 0; k < 4; k++) letter(pick(look.letters), f, 0, h * (.4 + k * .12), 1.1, rnd() > .25, .05); }
      flush(g);
    },
    // A leaning pillar, in the same outline as the plain ones: stones on a foot, each a little off from the one below, and a broken tip
    pillar(s, ground) {
      const h = s.y1 - s.y0, w = s.r * 1.75, g = group(parent, [s.x, s.y0, s.z], 'pylon'), up = [-PI / 2, 0, 0], wide = t => w * (1 - .361 * t), M = c => wear(c, { rough: .9, rim: look.rim }), earth = ground - s.y0; g.rotation.set(s.lean, -s.lean * 9, s.lean * .5);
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
        if (poly.every(([x, v]) => ok(x, -v))) plate(pick(rnd() < .25 ? look.foot : look.top), poly, (u, v, n) => [u, heightAt(u, -v) + n, -v], { out: .03, deep: .03, worn: .03, chip: .16, soft: look.floor ? 1 : 0 });
      } }
      flush(parent);
    },
    rubble(x, y, z, k) { const g = group(parent, [x, y + k * .12, z]); g.rotation.set((rnd() - .5) * .7, rnd() * 6, (rnd() - .5) * .7); add(g, box(k * (1 + rnd() * .5), k * .6, k * .8, k * .12), (look.floor || wear)(pick(rnd() < .5 ? look.top : look.wall), { rough: .9, rim: look.rim })); },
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
    plants(scene) { if (!leaves.length) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(leaves.splice(0), 3)); g.computeVertexNormals(); const m = add(scene, g, look.leafy(look.leaf)); m.name = 'creepers'; },
    // Everything around a ruin: flagstones out to r, creepers on some sides of the blocks in `draped` and where `hang` says, rubble and tufts. ok(x, z): where the ground is free
    grounds(scene, at, blocks, { r, heightAt, ok, seed, draped = [], hang = [], tufts = 260 }) {
      const over = (x, z, pad) => blocks.some(s => { const c = Math.cos(s.yaw), n = Math.sin(s.yaw), dx = x - s.x, dz = z - s.z; return Math.abs(dx * c - dz * n) < s.hx + pad && Math.abs(dx * n + dz * c) < s.hz + pad; }), rn = random(seed);
      this.court(at.x, at.z, .6, r + 1.6, heightAt, (x, z) => ok(x, z) && !over(x, z, -.25));
      for (const v of [...hang, ...draped.flatMap(s => [0, 1, 2, 3].filter(() => rn() < .5).map(q => [s, q, (rn() - .5) * (s.hx * 2 - .5), .7 + rn() * 1.5]))]) this.vine(...v);
      for (let i = 0; i < tufts; i++) { const a = rn() * 6.283, d = 1 + rn() * (r + .6), x = at.x + Math.cos(a) * d, z = at.z + Math.sin(a) * d; if (!over(x, z, .03) && ok(x, z)) { this.tuft(x, heightAt(x, z), z, over(x, z, .5) ? 1.5 : .8); if (i % 9 === 0 && over(x, z, .9) && !over(x, z, .25)) this.rubble(x, heightAt(x, z), z, .18 + rn() * .2); } }
      this.plants(scene);
    },
  };
  // Puts what was gathered since the last time into a group, one mesh for each colour
  function flush(into) { for (const key of Object.keys(stones)) if (stones[key].length) mesh(into, key); }
  function mesh(into, key) { const [color, glow, soft] = key.split('|'), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(stones[key], 3)); g.computeVertexNormals(); stones[key] = []; return add(into, g, +glow ? mat(color, { glow: +glow }) : (+soft ? look.floor : wear)(color, { rough: .9, rim: look.rim })); }
}
