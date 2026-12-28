// The ring of light over the bay's table. It goes along the patient from nose to tail and always fits around it: narrow at the neck, wide at the belly, and shut at both ends.
import * as T from 'three';
import { clamp, lerp } from '../level.js';

const PI = Math.PI, SLICES = 28, SIDES = 28, ROOM = .035, END = .72;       // cuts through the animal, corners of the ring, metres between it and the animal, and how far from the middle of the table it goes at most
const ANGLE = Array.from({ length: SIDES + 1 }, (_, i) => i / SIDES * PI), LOW = .012;       // from one side over the top to the other. LOW: how far its flat lower side is over the table

// points: places on the animal as it lies there, [along the table, up, across it]. Returns { from, to, at(x): how far the ring is from the middle of the table there, for every angle }
export function outline(points) {
  let from = 9, to = -9; for (const [x] of points) { from = Math.min(from, x); to = Math.max(to, x); } from = Math.max(from, -END); to = Math.min(to, END); const wide = (to - from) / SLICES || 1;
  // How far the animal reaches in each direction, for every cut. A point counts for the cuts beside it as well, so that nothing sticks out in between
  const reach = Array.from({ length: SLICES + 1 }, () => ANGLE.map(() => 0)); for (const [x, y, z] of points) { const i = Math.round((x - from) / wide); for (let k = i - 1; k <= i + 1; k++) if (reach[k]) ANGLE.forEach((a, n) => { reach[k][n] = Math.max(reach[k][n], z * Math.cos(a) + y * Math.sin(a)); }); }
  const cuts = reach.map(r => ANGLE.map(a => ANGLE.reduce((low, b, n) => Math.cos(a - b) > .05 ? Math.min(low, (r[n] + ROOM) / Math.cos(a - b)) : low, 9))), soft = cuts.map((c, i) => c.map((v, n) => Math.max(v, (v + (cuts[i - 1] || c)[n] + (cuts[i + 1] || c)[n]) / 3)));
  return { from, to, at(x) { const p = clamp((x - from) / wide, 0, SLICES), i = Math.min(SLICES - 1, Math.floor(p)); return soft[i].map((v, n) => lerp(v, soft[i + 1][n], p - i)); } };
}

// Every line of it: [metres along the table from the middle, metres further out, how bright]. The bright edge in the middle, and light that fades on both sides and outward
const BANDS = [[[-.1, 0, 0], [-.011, 0, .3]], [[-.011, 0, 1], [.011, 0, 1]], [[.011, 0, .3], [.1, 0, 0]], [[0, 0, .75], [0, .05, 0]]], CALM = new T.Color('#7cc8ff'), WELL = new T.Color('#ffcf6a');
export function makeHolo(parent) {
  const lines = BANDS.flat(), n = SIDES + 2, at = new Float32Array(lines.length * n * 3), tint = new Float32Array(lines.length * n * 4), faces = []; BANDS.forEach((_, b) => { for (let i = 0; i < n - 1; i++) { const p = b * 2 * n + i, q = p + n; faces.push(p, q, p + 1, q, q + 1, p + 1); } });
  lines.forEach(([, , k], l) => { for (let i = 0; i < n; i++) tint.set([1, 1, 1, k], (l * n + i) * 4); }); const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(at, 3).setUsage(T.DynamicDrawUsage)); geo.setAttribute('color', new T.BufferAttribute(tint, 4)); geo.setIndex(faces);
  const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ color: CALM.clone(), vertexColors: true, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide })); mesh.name = 'holo'; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = false; mesh.visible = false; parent.add(mesh); let shown = 0, last = 0;
  // fit: an outline, or null when nobody is on the table. It takes a moment to light up, and grows out of the table while it does
  return { mesh, update(t, fit, well) {
    const dt = clamp(t - last, 0, .1); last = t; shown = fit ? Math.min(1, shown + dt / .7) : 0; mesh.visible = shown > 0; if (!fit) return; const k = shown * shown * (3 - 2 * shown), u = .5 - .5 * Math.cos(t * .75), x = lerp(fit.from, fit.to, u); mesh.material.color.copy(well ? WELL : CALM); mesh.material.opacity = k * (.86 + Math.sin(t * 9) * .05);
    lines.forEach(([side, out], l) => { const r = fit.at(x + side); for (let i = 0; i < n; i++) { const a = ANGLE[i % (SIDES + 1)], d = (r[i % (SIDES + 1)] + out) * k, p = (l * n + i) * 3; at[p] = x + side; at[p + 1] = LOW + Math.max(0, Math.sin(a) * d); at[p + 2] = Math.cos(a) * d; } }); geo.attributes.position.needsUpdate = true;
  } };
}
