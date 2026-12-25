// What the rooms on the ship look like, and the things in them.
import * as T from 'three';
import ERIS from '../eris.js';
import { bake } from '../living.js';
import { podModel } from '../waterworks.js';
import { DOOR, DOORS, FLOOR, ROOMS, TALL, WALLS, doorWide } from './rooms.js';

const { mat, add, group, loft, box, cyl } = ERIS, PI = Math.PI;
const shell = () => mat('#e2e7f0', { rough: .5, metal: .05, rim: .12 }), panel = () => mat('#b9c3cf', { rough: .7, rim: .1 }), deep = () => mat('#7f8a98', { rough: .6, metal: .15, rim: .15 }), dark = () => mat('#2b3138', { rough: .85, rim: .2 }), deck = () => mat('#59646f', { rough: .9, rim: .08 });
const glow = () => mat('#80c0ff', { glow: 1.1 }), stone = () => mat('#5d6b69', { rough: .9 }), bronze = () => mat('#b98a4e', { rough: .45, metal: .35, rim: .3 }), old = (k = 1) => mat('#35d9b0', { glow: k });       // old: the colour of everything the ancients left

// The mark on the ancient machines, small enough to miss
function mark(g, size, k) { add(g, new T.TorusGeometry(size, size * .09, 4, 20, PI * 1.55), old(k), [0, 0, 0], [0, 0, .9]); for (const [x, y] of [[0, 0], [.62, -.62]]) add(g, new T.OctahedronGeometry(size * .17, 0), old(k), [x * size, y * size, 0]); }

// Things that can be scanned. Each stands on y = 0 and faces +z.
export const THINGS = {
  cradle(g) {
    add(g, cyl(.85, .95, .16, 20), deep(), [0, .08, 0]); add(g, cyl(.68, .68, .03, 20), dark(), [0, .165, 0]); add(g, new T.TorusGeometry(.75, .025, 4, 28), glow(), [0, .17, 0], [PI / 2, 0, 0]);
    add(g, loft([[-.18, 1.9, 2.2, .3], [.05, 1.75, 2.1, .28], [.1, 1.5, 1.86, .24]]), shell(), [0, 1.1, -.85]); add(g, box(1.02, 1.55, .06, .02), dark(), [0, 1.1, -.72]); for (const s of [-1, 1]) { add(g, box(.06, 1.3, .05, .01), glow(), [s * .62, 1.1, -.735]); add(g, loft([[0, .2, .5, .05], [.62, .14, .26, .04]]), deep(), [s * .82, .5, -.82]); }
    const m = group(g, [0, 1.62, -.675]); mark(m, .13, .75);
  },
  starmap(g) {
    add(g, cyl(1.02, .7, .7, 8), deep(), [0, .4, 0]); add(g, cyl(1.12, 1.08, .12, 24), shell(), [0, .8, 0]); add(g, cyl(.96, .96, .03, 24), dark(), [0, .86, 0]); add(g, new T.TorusGeometry(.98, .022, 4, 32), glow(), [0, .87, 0], [PI / 2, 0, 0]); add(g, cyl(1.2, 1.3, .08, 24), dark(), [0, .04, 0]);
    bake(g); const holo = group(g, [0, 1.42, 0], 'holo'), at = [[-.62, .02, .22, .17], [-.12, .2, -.28, .135], [.34, -.06, .2, .2], [.68, .16, -.16, .145]];
    const worlds = at.map(([x, y, z, r], i) => { const m = add(holo, new T.IcosahedronGeometry(r, 1), mat(['#d9ab5e', '#e8c477', '#4f8a96', '#a5827c'][i], { glow: .55, id: 'holo' + i }), [x, y, z]); m.castShadow = false; return m; });
    for (let i = 0; i < 3; i++) { const a = new T.Vector3(...at[i]), b = new T.Vector3(...at[i + 1]), d = b.clone().sub(a), n = d.length(); for (let k = at[i][3] + .05; k < n - at[i + 1][3] - .04; k += .07) { const m = add(holo, box(.012, .012, .035, .003), old(1.2), a.clone().addScaledVector(d, k / n).toArray()); m.lookAt(holo.localToWorld(b.clone())); m.castShadow = false; } }
    const light = add(g, cyl(1.02, .5, .75, 24, true), ERIS.shader('varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', 'varying vec2 vUv;uniform float uTime;void main(){gl_FragColor=vec4(.5,.78,1.,(1.-vUv.y)*(1.-vUv.y)*.3*(.9+.1*sin(uTime*3.)));\n#include <colorspace_fragment>\n}', {}, { side: T.DoubleSide, blending: T.AdditiveBlending }), [0, 1.24, 0]); light.renderOrder = 2;
    return { holo, worlds };
  },
  archive(g) {
    add(g, loft([[-.42, 1.1, .8, .08], [.42, 1.1, .8, .08]]), deep(), [0, .42, 0]); add(g, box(1.26, .1, .95, .03), shell(), [0, .85, 0]); const s = group(g, [0, 1.06, -.05]); s.rotation.x = -.85; add(s, box(1.1, .66, .07, .03), dark()); add(s, box(1, .56, .02, .005), mat('#12303a', { rough: .3, glow: .7 }), [0, 0, .04]);
    for (let i = 0; i < 5; i++) add(s, box([.7, .5, .78, .34, .6][i], .028, .012, .003), i ? glow() : old(.9), [[-.1, -.2, -.06, -.28, -.15][i], .18 - i * .09, .052]);
  },
  droppod(g) { podModel(g)(0, 0); bake(g); },
  sealed(g) {
    add(g, box(2.5, 2.9, .16, .05), stone(), [0, 1.45, .04]); add(g, cyl(1.12, 1.18, .16, 16), mat('#6f7f7b', { rough: .9 }), [0, 1.42, .14], [PI / 2, 0, 0]); add(g, new T.TorusGeometry(1.14, .06, 5, 32), bronze(), [0, 1.42, .2]); add(g, new T.TorusGeometry(.62, .035, 5, 24), bronze(), [0, 1.42, .23]); add(g, cyl(.2, .26, .14, 8), bronze(), [0, 1.42, .25], [PI / 2, 0, 0]); add(g, new T.IcosahedronGeometry(.13, 1), mat('#a9d8ff', { rough: .1, rim: .9 }), [0, 1.42, .3]);
    for (let i = 0; i < 16; i++) { const a = i * PI / 8; add(g, box(.03, i % 3 ? .12 : .22, .02, .004), mat('#6b8f86', { glow: .12 }), [Math.sin(a) * .88, 1.42 + Math.cos(a) * .88, .235], [0, 0, -a]); }       // writing, almost worn away
  },
  cockpit(g) {
    add(g, box(2.6, 3, .2, .06), deep(), [0, 1.5, .02]); add(g, box(2.1, 2.75, .12, .04), dark(), [0, 1.4, .12]);
    for (const s of [-1, 1]) { add(g, loft([[0, .96, 2.6, .08], [.1, .88, 2.5, .08]]), panel(), [s * .5, 1.36, .16]); for (const y of [.55, 1.36, 2.17]) add(g, box(.62, .1, .06, .02), deep(), [s * .52, y, .28]); }
    add(g, box(.05, 2.6, .05, .01), dark(), [0, 1.36, .25]);
  },
};
export function modelOf(id) { const g = new T.Group(); THINGS[id](g); return { g }; }

function sign(text, k) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 72; const x = c.getContext('2d'); x.font = '600 50px Oxanium, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(text, 256, 40);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return new T.Mesh(new T.PlaneGeometry(2.6, .366), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, color: new T.Color('#cfe6ff').multiplyScalar(k) }));
}
// Windows: which wall they are in, and from where to where along it
const WINDOWS = [['nav', 'x', 1, -4.55, -1.45], ['charge', 'z', -1, -35.9, -32.1], ['archive', 'z', -1, -22.9, -19.6], ['bay', 'x', 1, 4.3, 10.7], ['bay', 'z', 1, -24.2, -18.3]], LOW = .95, HIGH = 2.8;

// The rooms themselves. Returns the lights of each room, so they can be turned up and down.
export function buildRooms(root) {
  const fixed = group(root), lamps = {}, W = (p, q, lo, hi, y0, y1, along, m, c = .01) => add(fixed, box(along === 'x' ? q - p : hi - lo, y1 - y0, along === 'x' ? hi - lo : q - p, c), m, along === 'x' ? [(p + q) / 2, FLOOR + (y0 + y1) / 2, (lo + hi) / 2] : [(lo + hi) / 2, FLOOR + (y0 + y1) / 2, (p + q) / 2]);
  for (const id in ROOMS) {
    const r = ROOMS[id], w = r.x1 - r.x0, d = r.z1 - r.z0, x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2, top = r.low ? DOOR : TALL, lamp = lamps[id] = mat('#dcefff', { glow: 1.1, id: 'lamp-' + id });
    add(fixed, box(w + 1, .3, d + 1, .01), deck(), [x, FLOOR - .15, z]); add(fixed, box(w + 1, .2, d + 1, .01), panel(), [x, FLOOR + top + .1, z]);
    // Seams in the deck, and long lights in the ceiling
    for (let i = 1; i < Math.round(w / 1.4); i++) add(fixed, box(.035, .012, d, .002), dark(), [r.x0 + i * w / Math.round(w / 1.4), FLOOR + .002, z]); for (let i = 1; i < Math.round(d / 1.4); i++) add(fixed, box(w, .012, .035, .002), dark(), [x, FLOOR + .002, r.z0 + i * d / Math.round(d / 1.4)]);
    if (!r.low) for (const s of w > 5 ? [-1, 1] : [0]) { add(fixed, box(.5, .1, d * .74, .03), deep(), [x + s * w * .27, FLOOR + top - .03, z]); add(fixed, box(.26, .05, d * .7, .01), lamp, [x + s * w * .27, FLOOR + top - .09, z]).castShadow = false; }
  }
  for (const w of WALLS) {
    const { along, at, out, room } = w, top = ROOMS[room].low ? DOOR : TALL, lo = Math.min(at, at + out * .5), hi = Math.max(at, at + out * .5), face = (a, b) => [Math.min(at - out * a, at - out * b), Math.max(at - out * a, at - out * b)], win = WINDOWS.find(v => v[0] === room && v[1] === along && v[2] === out);
    for (const [p, q] of w.parts) {
      const hole = win && win[3] > p && win[4] < q ? win : null, a = Math.max(p, w.from), b = Math.min(q, w.to), solid = hole ? [[p, hole[3], 0, top], [hole[4], q, 0, top], [hole[3], hole[4], 0, LOW], [hole[3], hole[4], HIGH, top]] : [[p, q, 0, top]];
      for (const [m, n, y0, y1] of solid) W(m, n, lo, hi, y0, y1, along, panel());
      W(a, b, ...face(0, .05), 0, .16, along, dark()); W(a, b, ...face(0, .035), .16, .82, along, deep()); W(a, b, ...face(0, .06), .82, .88, along, shell()); W(a, b, ...face(0, .09), top - .2, top, along, shell()); W(a + .06, b - .06, ...face(.02, .07), top - .26, top - .22, along, lamps[room]).castShadow = false;
      const n = Math.max(1, Math.round((b - a) / 1.75)); for (let i = 0; i <= n; i++) { const c = a + (b - a) * i / n; if (!hole || c < hole[3] - .1 || c > hole[4] + .1) W(Math.max(a, c - .06), Math.min(b, c + .06), ...face(0, .08), 0, top, along, shell()); }
      if (hole) { const [, , , m, n] = hole; for (const [p, q, y0, y1] of [[m - .08, n + .08, LOW - .07, LOW + .05], [m - .08, n + .08, HIGH - .05, HIGH + .07], [m - .08, m + .05, LOW, HIGH], [n - .05, n + .08, LOW, HIGH]]) W(p, q, Math.min(...face(.09, 0), lo), Math.max(...face(.09, 0), hi), y0, y1, along, shell()); const k = Math.round((n - m) / 1.6); for (let i = 1; i < k; i++) { const c = m + (n - m) * i / k; W(c - .035, c + .035, (lo + hi) / 2 - .05, (lo + hi) / 2 + .05, LOW, HIGH, along, deep()); } }
    }
    for (const g of w.gaps) W(g - doorWide, g + doorWide, lo, hi, DOOR, Math.max(top, DOOR + .02), along, panel());
  }
  // Frames round the doorways, with the name of the room on the side of the navigation room
  for (const d of DOORS) {
    const g = group(root, [d.x, FLOOR, d.z]); if (d.along === 'z') g.rotation.y = PI / 2; const f = group(g);
    for (const s of [-1, 1]) { add(f, box(.16, DOOR, .74, .03), shell(), [s * (doorWide + .03), DOOR / 2, 0]); for (const q of [-1, 1]) add(f, box(.03, DOOR - .5, .02, .005), glow(), [s * (doorWide + .06), DOOR / 2, q * .375]); } add(f, box(doorWide * 2 + .3, .18, .74, .04), shell(), [0, DOOR, 0]); add(f, box(doorWide * 2, .02, .5, .005), dark(), [0, .012, 0]); bake(f);
    if (d.sign) { const s = sign(d.sign, 1), back = d.to === 'neck' ? PI : d.to === 'archive' ? 0 : PI; s.position.set(0, DOOR + .3, back ? -.4 : .4); s.rotation.y = back; g.add(s); if (d.to === 'archive') { s.position.z = .4; } }
  }
  bake(fixed); return lamps;
}
export { sign, dark, deep, glow, shell };
