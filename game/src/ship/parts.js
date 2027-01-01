// What the rooms on the ship look like, and the things in them.
import * as T from 'three';
import ERIS from '../eris.js';
import { bake } from '../living.js';
import { podModel } from '../pod.js';
import { CRATES, DOOR, DOORS, FITTINGS, FLOOR, HATCH, ROOMS, SPOTS, TALL, WALLS, doorWide, postsOf } from './rooms.js';
import { buildHull, depth, hatchAt, steps } from './hull.js';

const { mat, add, group, loft, box, cyl } = ERIS, PI = Math.PI;
const shell = () => mat('#e2e7f0', { rough: .5, metal: .05, rim: .12 }), panel = () => mat('#b9c3cf', { rough: .7, rim: .1 }), deep = () => mat('#7f8a98', { rough: .6, metal: .15, rim: .15 }), dark = () => mat('#2b3138', { rough: .85, rim: .2 }), deck = () => mat('#59646f', { rough: .9, rim: .08 });
const glow = () => mat('#80c0ff', { glow: 1.1 }), stone = () => mat('#5d6b69', { rough: .9 }), bronze = () => mat('#b98a4e', { rough: .45, metal: .35, rim: .3 }), old = (k = 1) => mat('#35d9b0', { glow: k });       // old: the colour of everything the ancients left

// The mark on the ancient machines, small enough to miss
function mark(g, size, k) { add(g, new T.TorusGeometry(size, size * .09, 4, 20, PI * 1.55), old(k), [0, 0, 0], [0, 0, .9]); for (const [x, y] of [[0, 0], [.62, -.62]]) add(g, new T.OctahedronGeometry(size * .17, 0), old(k), [x * size, y * size, 0]); }

export const doorWriting = () => mat('#6b8f86', { glow: .12, id: 'doorwriting' });
// Things that can be scanned. Each stands on y = 0 and faces +z.
export const THINGS = {
  cradle(g) {
    add(g, cyl(.85, .95, .16, 20), deep(), [0, .08, 0]); add(g, cyl(.68, .68, .03, 20), dark(), [0, .165, 0]); add(g, new T.TorusGeometry(.75, .025, 4, 28), glow(), [0, .17, 0], [PI / 2, 0, 0]);
    add(g, loft([[-.18, 1.9, 2.2, .3], [.05, 1.75, 2.1, .28], [.1, 1.5, 1.86, .24]]), shell(), [0, 1.1, -.85]); add(g, box(1.02, 1.55, .06, .02), dark(), [0, 1.1, -.72]); for (const s of [-1, 1]) { add(g, box(.06, 1.3, .05, .01), glow(), [s * .62, 1.1, -.735]); add(g, loft([[0, .2, .5, .05], [.62, .14, .26, .04]]), deep(), [s * .82, .5, -.82]); }
    const m = group(g, [0, 1.62, -.675]); mark(m, .13, .75);
  },
  starmap(g) {
    add(g, cyl(1.02, .7, .7, 8), deep(), [0, .4, 0]); add(g, cyl(1.12, 1.08, .12, 24), shell(), [0, .8, 0]); add(g, cyl(.96, .96, .03, 24), dark(), [0, .86, 0]); add(g, new T.TorusGeometry(.98, .022, 4, 32), glow(), [0, .87, 0], [PI / 2, 0, 0]); add(g, cyl(1.2, 1.3, .08, 24), dark(), [0, .04, 0]);
    bake(g); const holo = group(g, [0, 1.42, 0], 'holo'), at = [[-.62, .02, .22, .17], [-.12, .2, -.28, .135], [.3, -.06, .2, .19], [.42, .27, -.2, .12], [.02, -.25, .42, .115], [.72, .1, -.02, .14]], chain = [0, 1, 2, 5];       // the fourth and fifth are not on the line
    const worlds = at.map(([x, y, z, r], i) => { const m = add(holo, new T.IcosahedronGeometry(r, 1), mat(['#d9ab5e', '#e8c477', '#4f8a96', '#c3d6e2', '#a08aa0', '#a5827c'][i], { glow: .55, id: 'holo' + i }), [x, y, z]); m.castShadow = false; return m; });
    for (let i = 0; i < 3; i++) { const p = at[chain[i]], q = at[chain[i + 1]], a = new T.Vector3(...p), b = new T.Vector3(...q), d = b.clone().sub(a), n = d.length(); for (let k = p[3] + .05; k < n - q[3] - .04; k += .07) { const m = add(holo, box(.012, .012, .035, .003), old(1.2), a.clone().addScaledVector(d, k / n).toArray()); m.lookAt(holo.localToWorld(b.clone())); m.castShadow = false; } }
    const light = add(g, cyl(1.02, .5, .75, 24, true), ERIS.shader('varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', 'varying vec2 vUv;uniform float uTime;void main(){gl_FragColor=vec4(.5,.78,1.,(1.-vUv.y)*(1.-vUv.y)*.3*(.9+.1*sin(uTime*3.)));\n#include <colorspace_fragment>\n}', {}, { side: T.DoubleSide, blending: T.AdditiveBlending }), [0, 1.24, 0]); light.renderOrder = 2;
    return { holo, worlds };
  },
  archive(g) {
    add(g, loft([[-.42, 1.1, .8, .08], [.42, 1.1, .8, .08]]), deep(), [0, .42, 0]); add(g, box(1.26, .1, .95, .03), shell(), [0, .85, 0]); const s = group(g, [0, 1.06, -.05]); s.rotation.x = -.85; add(s, box(1.1, .66, .07, .03), dark()); add(s, box(1, .56, .02, .005), mat('#12303a', { rough: .3, glow: .7 }), [0, 0, .04]);
    for (let i = 0; i < 5; i++) add(s, box([.7, .5, .78, .34, .6][i], .028, .012, .003), i ? glow() : old(.9), [[-.1, -.2, -.06, -.28, -.15][i], .18 - i * .09, .052]);
  },
  droppod(g) { podModel(g)(0, 0); bake(g); },
  sealed(g) {
    add(g, box(2.5, 3.06, .16, .05), stone(), [0, 1.53, .04]); add(g, cyl(1.12, 1.18, .16, 16), mat('#6f7f7b', { rough: .9 }), [0, 1.42, .14], [PI / 2, 0, 0]); add(g, new T.TorusGeometry(1.14, .06, 5, 32), bronze(), [0, 1.42, .2]); add(g, new T.TorusGeometry(.62, .035, 5, 24), bronze(), [0, 1.42, .23]); add(g, cyl(.2, .26, .14, 8), bronze(), [0, 1.42, .25], [PI / 2, 0, 0]); add(g, new T.IcosahedronGeometry(.13, 1), mat('#a9d8ff', { rough: .1, rim: .9 }), [0, 1.42, .3]);
    for (let i = 0; i < 16; i++) { const a = i * PI / 8; add(g, box(.03, i % 3 ? .12 : .22, .02, .004), doorWriting(), [Math.sin(a) * .88, 1.42 + Math.cos(a) * .88, .235], [0, 0, -a]); }       // writing, almost worn away
  },
  // Set into the wall, in the same frame as the open doorways. Its lights are amber where theirs are blue.
  cockpit(g) {
    const amber = mat('#ffb454', { glow: .9 }); for (const s of [-1, 1]) { add(g, box(.16, DOOR, .5, .03), shell(), [s * (doorWide + .03), DOOR / 2, -.13]); add(g, box(.03, DOOR - .5, .02, .005), amber, [s * (doorWide + .06), DOOR / 2, .125]); }
    add(g, box(doorWide * 2 + .3, .18, .5, .04), shell(), [0, DOOR, -.13]); add(g, box(doorWide * 2, .03, .4, .005), dark(), [0, .016, -.14]); add(g, box(doorWide * 2 + .1, DOOR, .08, .01), dark(), [0, DOOR / 2, -.32]);
    for (const s of [-1, 1]) { add(g, loft([[0, .88, 2.8, .07], [.08, .82, 2.74, .07]]), panel(), [s * .45, 1.43, -.28]); add(g, box(.6, .62, .05, .06), deep(), [s * .45, 2.2, -.19]); add(g, box(.6, 1.2, .05, .06), deep(), [s * .45, .86, -.19]); add(g, box(.44, .05, .03, .01), dark(), [s * .45, 2.2, -.16]); for (const y of [.5, .86, 1.22]) add(g, box(.44, .05, .03, .01), dark(), [s * .45, y, -.16]); }
    add(g, box(1.72, .2, .07, .03), dark(), [0, 1.7, -.17]); add(g, box(.34, .3, .1, .05), deep(), [0, 1.7, -.13]); add(g, box(.16, .05, .03, .01), amber, [0, 1.7, -.075]);
  },
};
export function modelOf(id) { const g = new T.Group(); THINGS[id](g); return { g }; }

function sign(text, k) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 72; const x = c.getContext('2d'); x.font = '600 50px Oxanium, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(text, 256, 40);
  const t = new T.CanvasTexture(c); document.fonts?.load('600 50px Oxanium').then(() => { x.clearRect(0, 0, 512, 72); x.fillText(text, 256, 40); t.needsUpdate = true; }, () => {});       // drawn again once the font is there
  t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return new T.Mesh(new T.PlaneGeometry(2.6, .366), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, color: new T.Color('#cfe6ff').multiplyScalar(k) }));
}
// Windows: which wall they are in, from where to where along it, and where the bars are, if they aren't evenly spaced. The wide pane in the pod bay is the frost window.
const WINDOWS = [['nav', 'x', 1, -4.9, -1.95], ['nav', 'x', 1, 1.95, 4.9], ['charge', 'z', -1, -35.9, -32.1], ['archive', 'z', -1, -24.2, -18.3], ['bay', 'x', 1, 7.3, 13.7, [8, 10.4, 12.05]], ['bay', 'z', 1, -24.2, -18.3], ['beyond', 'z', 1, -29.1, -26.9]], LOW = .95, HIGH = 2.8;
const NICHES = [['charge', 'x', -1, SPOTS.cockpit.x - doorWide - .04, SPOTS.cockpit.x + doorWide + .04]];       // where a closed door is set into the wall
const cutout = (list, w) => list.filter(v => v[0] === w.room && v[1] === w.along && v[2] === w.out);

// The rooms themselves. The walls, decks and ceilings go into `body`, which can also be seen from outside. Returns the lights of each room, so they can be turned up and down, `secret` for what stands past the sealed door, and unseal(on), which puts that room there.
export function buildRooms(root, body) {
  const fixed = group(root), lamps = {}, hidden = [new T.Group(), new T.Group()]; let main = body, trim = fixed; const pick = id => { [main, trim] = id === 'beyond' ? hidden : [body, fixed]; }, put = (g, geo, p, q, lo, hi, y0, y1, along, m) => add(g, geo(along === 'x' ? q - p : hi - lo, y1 - y0, along === 'x' ? hi - lo : q - p), m, along === 'x' ? [(p + q) / 2, FLOOR + (y0 + y1) / 2, (lo + hi) / 2] : [(lo + hi) / 2, FLOOR + (y0 + y1) / 2, (p + q) / 2]);
  const S = (...a) => put(main, (w, h, d) => new T.BoxGeometry(w, h, d), ...a), W = (...a) => put(trim, (w, h, d) => box(w, h, d, .01), ...a), slab = (w, h, d, m, p) => add(main, new T.BoxGeometry(w, h, d), m, p);
  for (const id in ROOMS) {
    pick(id);
    const r = ROOMS[id], w = r.x1 - r.x0, d = r.z1 - r.z0, x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2, lamp = lamps[id] = mat('#dcefff', { glow: 1.1, id: 'lamp-' + id }); if (r.low) continue;
    slab(w + .5, .3, d + .5, deck(), [x, FLOOR - .15, z]); const bay = id === 'bay', [h0, h1] = hatchAt(.09, 0); if (bay) add(main, steps([hatchAt(0, TALL), [r.x0 - .25, r.x1 + .25, r.z0 - .25, r.z1 + .25, FLOOR + TALL]]), panel()); else slab(w + .5, .2, d + .5, panel(), [x, FLOOR + TALL + .1, z]);       // each reaches halfway to the next room
    // Seams in the deck, a darker border along the walls, beams and long lights on the ceiling
    const nx = Math.round(w / 1.4), nz = Math.round(d / 1.4); for (let i = 1; i < nx; i++) add(trim, box(.035, .012, d, .002), dark(), [r.x0 + i * w / nx, FLOOR + .002, z]); for (let i = 1; i < nz; i++) add(trim, box(w, .01, .035, .002), dark(), [x, FLOOR + .002, r.z0 + i * d / nz]);
    const beams = Math.max(1, Math.round(d / 2.2)); for (let i = 0; i < beams; i++) { const c = r.z0 + (i + .5) * d / beams, cut = bay && Math.abs(c - HATCH.z) < HATCH.half + .1; for (const [p, q] of cut ? [[r.x0, h0], [h1, r.x1]] : [[r.x0, r.x1]]) add(trim, box(q - p, .16, .2, .04), shell(), [(p + q) / 2, FLOOR + TALL - .05, c]); }
    for (const s of w > 5 ? [-1, 1] : [0]) { const lx = bay ? s < 0 ? 7.9 : 14.2 : x + s * w * .27; add(trim, box(.5, .1, d * .74, .03), deep(), [lx, FLOOR + TALL - .13, z]); add(trim, box(.26, .05, d * .7, .01), lamp, [lx, FLOOR + TALL - .19, z]).castShadow = false; }
    if (bay) add(trim, steps([hatchAt(-.02, TALL + .05), hatchAt(-.02, TALL - .14), hatchAt(.24, TALL - .1), hatchAt(.24, TALL + .05)]), deep()); else if (w > 5) { add(trim, box(w * .3, .06, d * .62, .02), deep(), [x, FLOOR + TALL - .01, z]); for (const s of [-1, 1]) add(trim, new T.CylinderGeometry(.05, .05, d - .1, 6), panel(), [x + s * w * .13, FLOOR + TALL - .19, z], [PI / 2, 0, 0]); }
  }
  for (const w of WALLS) {
    const { along, at, out, room } = w; if (room === 'neck') continue; pick(room); const thick = depth(w), lo = Math.min(at, at + out * thick), hi = Math.max(at, at + out * thick), face = (a, b) => [Math.min(at - out * a, at - out * b), Math.max(at - out * a, at - out * b)], wins = cutout(WINDOWS, w), [niche] = cutout(NICHES, w), lamp = lamps[room];
    for (const [p0, q0] of w.parts) {
      const p = Math.max(p0, w.from - .25), q = Math.min(q0, w.to + .25), a = Math.max(p, w.from), b = Math.min(q, w.to), inside = v => v && v[3] > p && v[4] < q, hole = wins.find(inside), shut = inside(niche) ? niche : null, holes = [shut && [shut[3], shut[4], 0, DOOR], hole && [hole[3], hole[4], LOW, HIGH]].filter(Boolean).sort((m, n) => m[0] - n[0]);
      let from = p; for (const [m, n, y0, y1] of holes) { S(from, m, lo, hi, 0, TALL, along, panel()); if (y0) S(m, n, lo, hi, 0, y0, along, panel()); S(m, n, lo, hi, y1, TALL, along, panel()); from = n; } S(from, q, lo, hi, 0, TALL, along, panel());
      for (const [m, n] of shut ? [[a, shut[3]], [shut[4], b]] : [[a, b]]) { W(m, n, ...face(0, .05), 0, .16, along, dark()); W(m, n, ...face(0, .035), .16, .82, along, deep()); W(m, n, ...face(0, .06), .82, .88, along, shell()); }
      const free = c => !holes.some(h => c > h[0] - .14 && c < h[1] + .14); for (const c of postsOf(a, b)) { if (free(c)) W(Math.max(a, c - .06), Math.min(b, c + .06), ...face(0, .08), 0, TALL - .19, along, shell()); }
      if (hole) { const [, , , m, n, own] = hole; for (const [p, q, y0, y1] of [[m - .08, n + .08, LOW - .07, LOW + .05], [m - .08, n + .08, HIGH - .05, HIGH + .07], [m - .08, m + .05, LOW + .05, HIGH - .05], [n - .05, n + .08, LOW + .05, HIGH - .05]]) W(p, q, Math.min(...face(.09, 0), lo - (out < 0 ? .02 : 0)), Math.max(...face(.09, 0), hi + (out > 0 ? .02 : 0)), y0, y1, along, shell()); const k = Math.round((n - m) / 1.6); for (const c of own || Array.from({ length: k - 1 }, (_, i) => m + (n - m) * (i + 1) / k)) { W(c - .035, c + .035, (lo + hi) / 2 - .05, (lo + hi) / 2 + .05, LOW, HIGH, along, deep()); } }
    }
    W(w.from, w.to, ...face(0, .09), TALL - .2, TALL, along, shell()); W(w.from + .06, w.to - .06, ...face(.02, .07), TALL - .26, TALL - .2, along, lamp).castShadow = false;       // runs on above the doorways
    for (const g of w.gaps) S(g - doorWide, g + doorWide, lo, hi, DOOR, TALL, along, panel());
  }
  // Frames round the doorways, with the name of the room on the side of the navigation room
  for (const d of DOORS) {
    if (d.plain) continue;
    const g = group(root, [d.x, FLOOR, d.z]); if (d.along === 'z') g.rotation.y = PI / 2; const f = group(g);
    for (const s of [-1, 1]) { add(f, box(.16, DOOR, .74, .03), shell(), [s * (doorWide + .03), DOOR / 2, 0]); for (const q of [-1, 1]) add(f, box(.03, DOOR - .5, .02, .005), glow(), [s * (doorWide + .06), DOOR / 2, q * .375]); add(f, box(.03, DOOR - .3, .3, .01), deep(), [s * (doorWide - .055), DOOR / 2 - .02, 0]); } add(f, box(doorWide * 2 + .3, .18, .74, .04), shell(), [0, DOOR, 0]); add(f, box(doorWide * 2, .03, .56, .008), dark(), [0, .012, 0]); for (const q of [-1, 1]) add(f, box(doorWide * 2, .012, .05, .003), deep(), [0, .024, q * .2]); bake(f);
    if (d.sign) { const s = sign(d.sign, 1), back = d.to !== 'archive'; s.position.set(0, DOOR + .29, back ? -.27 : .27); s.rotation.y = back ? PI : 0; g.add(s); }
  }
  fittings(fixed); bake(fixed); buildHull(body, lamps.neck); bake(body);
  // The room past the sealed door is not there until the door opens, so that no angle and no crack can show it. Until then a closed block stands in its place, like the one on the other side of the hall.
  const r = ROOMS.beyond, x0 = r.x0 - .24, x1 = r.x1 + .225, block = add(body, new T.BoxGeometry(x1 - x0, TALL + .5, r.z1 - r.z0 + .4), panel(), [(x0 + x1) / 2, FLOOR + TALL / 2 - .05, (r.z0 + r.z1) / 2]);
  hidden.forEach((g, i) => { bake(g); (i ? root : body).add(g); }); const secret = group(root), unseal = on => { block.visible = !on; secret.visible = hidden[0].visible = hidden[1].visible = on; }; unseal(false); return { lamps, secret, unseal };
}
// Pipes, vents and lockers against the walls, and the crates, which are solid in rooms.js
function fittings(g) {
  const at = (x, z, turn) => { const o = group(g, [x, FLOOR, z]); o.rotation.y = turn; return o; };       // +z points into the room
  const vent = (x, z, turn, y = 1.9) => { const o = at(x, z, turn); add(o, box(.9, .5, .08, .03), deep(), [0, y, .03]); for (let i = 0; i < 5; i++) add(o, box(.76, .035, .05, .01), dark(), [0, y - .16 + i * .08, .065]); };
  const pipes = (x, z, turn, y1 = TALL - .2, n = 3) => { const o = at(x, z, turn); for (let i = 0; i < n; i++) add(o, new T.CylinderGeometry(.035, .035, y1 - .16, 6), i === 1 ? bronze() : panel(), [(i - (n - 1) / 2) * .11, (y1 + .16) / 2, .07]); for (const y of [.5, 1.7, 2.9]) add(o, box(n * .11 + .1, .07, .13, .02), dark(), [0, y, .05]); };
  const locker = (x, z, turn, n = 2) => { const o = at(x, z, turn); for (let i = 0; i < n; i++) { const c = (i - (n - 1) / 2) * .66; add(o, box(.62, 1.5, .14, .03), shell(), [c, 1.72, .06]); add(o, box(.5, 1.36, .03, .02), panel(), [c, 1.72, .135]); add(o, box(.05, .24, .04, .01), dark(), [c + .17, 1.7, .16]); add(o, box(.2, .03, .02, .005), glow(), [c, 2.26, .155]); } };
  for (const { kind, room, along, out, c, n, y } of FITTINGS) { const r = ROOMS[room], edge = r[(along === 'x' ? 'z' : 'x') + (out > 0 ? 1 : 0)], p = along === 'x' ? [c, edge, out > 0 ? PI : 0] : [edge, c, -out * PI / 2]; if (kind === 'vent') vent(...p, y); else if (kind === 'pipes') pipes(...p, TALL - .2, n); else locker(...p, n); }
  { const o = at(SPOTS.droppod.x, SPOTS.droppod.z, 0); add(o, cyl(2.15, 2.25, .05, 28), dark(), [0, .02, 0]); add(o, new T.TorusGeometry(2.05, .03, 4, 36), glow(), [0, .06, 0], [PI / 2, 0, 0]); }       // the ring the drop pod stands on
  for (const c of CRATES) { const o = at(c.x, c.z, c.turn); for (let i = 0; i < c.n; i++) { const k = i ? .74 : .9, o2 = group(o, [i * .06, i * .78, 0]); o2.rotation.y = i * .35; add(o2, box(k, .78, k, .05), i ? shell() : deep(), [0, .39, 0]); for (const y of [.05, .73]) add(o2, box(k + .05, .09, k + .05, .03), dark(), [0, y, 0]); add(o2, box(.22, .12, k + .04, .01), bronze(), [0, .42, 0]); } }
}
export { sign, dark, deep, glow, shell };
