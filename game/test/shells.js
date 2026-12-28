// Takes a model apart into the closed pieces it is made of, whatever was joined together, and measures how they fit: pieces that touch nothing, and faces that lie in one plane and flicker.
import * as T from 'three';

const NEAR = .006;       // pieces closer than this count as touching, in metres
const a = new T.Vector3(), M = new T.Matrix4(), sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], len = p => Math.sqrt(dot(p, p));

// Every piece: { tris: [[p, q, r]...], lo, hi, look: what its surface is like, name }
export function shells(root) {
  const out = []; root.updateMatrixWorld(true);
  root.traverseVisible(m => {
    const v = m.isMesh && m.geometry.attributes.position; if (!v || m.material.transparent && m.material.opacity < .02) return; const ix = m.geometry.index, n = ix ? ix.count : v.count, tint = m.geometry.attributes.color, look = m.geometry.attributes.look, mt = m.material; let at = m, name = ''; while (at && !name) { name = at.name; at = at.parent; }
    const by = new Map(), key = p => `${Math.round(p[0] * 5000)},${Math.round(p[1] * 5000)},${Math.round(p[2] * 5000)}`;
    for (let q = 0; q < (m.isInstancedMesh ? m.count : 1); q++) {
      if (m.isInstancedMesh) { m.getMatrixAt(q, M); M.premultiply(m.matrixWorld); } else M.copy(m.matrixWorld); const id = new Map(), up = [], find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, tris = [];
      for (let i = 0; i + 2 < n; i += 3) { const t = [0, 1, 2].map(k => a.fromBufferAttribute(v, ix ? ix.getX(i + k) : i + k).applyMatrix4(M).toArray()), ids = t.map(p => { const k = key(p); if (!id.has(k)) { id.set(k, up.length); up.push(up.length); } return id.get(k); }); up[find(ids[0])] = find(ids[1]); up[find(ids[1])] = find(ids[2]); const c = ix ? ix.getX(i) : i;
        t.look = tint ? [tint.getX(c), tint.getY(c), tint.getZ(c), look ? look.getX(c) + look.getY(c) * 7 + look.getZ(c) * 31 + look.getW(c) * 101 : 0].map(x => x.toFixed(3)).join() : mt.uuid; t.root = ids[0]; if (len(cross(sub(t[1], t[0]), sub(t[2], t[0]))) > 1e-9) tris.push(t); }
      const sets = new Map(); for (const t of tris) { const r = find(t.root) + '|' + t.look; sets.has(r) ? sets.get(r).push(t) : sets.set(r, [t]); }
      for (const ts of sets.values()) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const t of ts) for (const p of t) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); } out.push({ tris: ts, lo, hi, look: ts[0].look, name, colour: tint ? '#' + new T.Color(...ts[0].look.split(',').map(Number)).getHexString() : mt.color ? '#' + mt.color.getHexString() : 'shader', clear: !!mt.transparent, both: mt.side === T.DoubleSide, shader: !!mt.isShaderMaterial, moves: !!mt.defines?.SWAY }); }
    }
  });
  return out;
}

// How far apart two triangles are
const hits = (p, q, t) => { const d = sub(q, p), e1 = sub(t[1], t[0]), e2 = sub(t[2], t[0]), h = cross(d, e2), k = dot(e1, h); if (Math.abs(k) < 1e-14) return false; const s = sub(p, t[0]), u = dot(s, h) / k; if (u < 0 || u > 1) return false; const w = cross(s, e1), v = dot(d, w) / k; if (v < 0 || u + v > 1) return false; const f = dot(e2, w) / k; return f >= 0 && f <= 1; };
const lines = (p, q, r, s) => { const u = sub(q, p), v = sub(s, r), w = sub(p, r), A = dot(u, u), B = dot(u, v), C = dot(v, v), D = dot(u, w), E = dot(v, w), n = A * C - B * B; let x = n > 1e-14 ? Math.min(1, Math.max(0, (B * E - C * D) / n)) : 0, y = C > 0 ? (B * x + E) / C : 0; if (y < 0) { y = 0; x = Math.min(1, Math.max(0, -D / A)); } else if (y > 1) { y = 1; x = Math.min(1, Math.max(0, (B - D) / A)); } return len([w[0] + u[0] * x - v[0] * y, w[1] + u[1] * x - v[1] * y, w[2] + u[2] * x - v[2] * y]); };
const face = (p, t) => { const e = sub(t[1], t[0]), f = sub(t[2], t[0]), n = cross(e, f), l = len(n), w = sub(p, t[0]), d = dot(w, n) / l, g = cross(e, w), h = cross(w, f), v = dot(g, n) / (l * l), u = dot(h, n) / (l * l); return u >= 0 && v >= 0 && u + v <= 1 ? Math.abs(d) : Infinity; };
function apart(s, t) { let d = Infinity; for (let i = 0; i < 3; i++) { if (hits(s[i], s[(i + 1) % 3], t) || hits(t[i], t[(i + 1) % 3], s)) return 0; d = Math.min(d, face(s[i], t), face(t[i], s)); for (let j = 0; j < 3; j++) d = Math.min(d, lines(s[i], s[(i + 1) % 3], t[j], t[(j + 1) % 3])); } return d; }
const box = t => t.box ||= [0, 1, 2].map(k => [Math.min(t[0][k], t[1][k], t[2][k]), Math.max(t[0][k], t[1][k], t[2][k])]);
const off = (p, q) => { let s = 0; for (let k = 0; k < 3; k++) { const d = Math.max(0, p[k][0] - q[k][1], q[k][0] - p[k][1]); s += d * d; } return Math.sqrt(s); }, whole = s => s.box ||= s.lo.map((l, k) => [l, s.hi[k]]);
// How far apart two pieces are, or `most` if it is at least that. A piece inside another is 0 away.
export function gap(s, t, most = NEAR) {
  if (off(whole(s), whole(t)) >= most) return most; let d = most; const near = s.tris.filter(q => off(box(q), whole(t)) < most), other = t.tris.filter(q => off(box(q), whole(s)) < most);
  for (const q of near) for (const r of other) if (off(box(q), box(r)) < d) { d = Math.min(d, apart(q, r)); if (d < 1e-5) return 0; } return within(s.tris[0][0], t) || within(t.tris[0][0], s) ? 0 : d;
}
// Is a point inside a piece? Counts the faces above it, on a line that is a little askew.
const UP = [.0123, 1, .0171]; export function within(p, s) { for (let k = 0; k < 3; k++) if (p[k] < s.lo[k] || p[k] > s.hi[k]) return false; const q = [p[0] + UP[0] * 99, p[1] + 99, p[2] + UP[2] * 99]; let n = 0; for (const t of s.tris) if (hits(p, q, t)) n++; return n % 2 === 1; }

// Groups of pieces that touch each other, largest first. All but the first float, unless they are meant to.
// ground: does whatever reaches down to y = 0 stand on the same ground?
export function islands(list, ground = false, eps = NEAR) {
  const up = list.map((_, i) => i), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, low = list.findIndex(s => s.lo[1] < .03); if (ground) list.forEach((s, i) => { if (s.lo[1] < .03) up[i] = low; }); for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (find(i) !== find(j) && gap(list[i], list[j], eps) < eps) up[find(i)] = find(j);
  const sets = new Map(); list.forEach((s, i) => { const r = find(i); sets.has(r) ? sets.get(r).push(s) : sets.set(r, [s]); }); const bulk = set => Math.hypot(...[0, 1, 2].map(k => Math.max(...set.map(s => s.hi[k])) - Math.min(...set.map(s => s.lo[k])))); return [...sets.values()].sort((p, q) => bulk(q) - bulk(p));
}

// Faces of two pieces that lie in the same plane, look the same way and overlap where they can be seen. Returns { s, t, area, at } for each pair of pieces.
const LEVEL = .0009;
export function flickers(list, least = 4e-4) {
  const out = [], floor = Math.min(...list.map(s => s.lo[1])) + .01;       // nobody sees the underside of what stands on the ground
  for (const s of list) for (const t of s.tris) { if (t.n) continue; t.under = Math.max(t[0][1], t[1][1], t[2][1]) < floor; const n = cross(sub(t[1], t[0]), sub(t[2], t[0])), l = len(n); t.n = n.map(x => x / l); t.d = dot(t.n, t[0]); }
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const s = list[i], t = list[j]; if (s.look === t.look || off(whole(s), whole(t)) > LEVEL) continue; let area = 0, at = null;
    for (const q of s.tris) for (const r of t.tris) { if (q.under) continue; const c = dot(q.n, r.n); if (c < .9999 && !(c < -.9999 && (s.both || t.both)) || off(box(q), box(r)) > LEVEL || Math.max(...q.map(p => Math.abs(dot(r.n, p) - r.d))) > LEVEL && Math.max(...r.map(p => Math.abs(dot(q.n, p) - q.d))) > LEVEL) continue;
      const poly = clip(q, r); if (poly.length < 3) continue; const mid = [0, 1, 2].map(k => poly.reduce((x, p) => x + p[k], 0) / poly.length + q.n[k] * .002); if (list.some(o => !o.clear && !o.both && within(mid, o))) continue; let k = [0, 0, 0]; for (let e = 1; e + 1 < poly.length; e++) { const w = cross(sub(poly[e], poly[0]), sub(poly[e + 1], poly[0])); k = [k[0] + w[0], k[1] + w[1], k[2] + w[2]]; } area += len(k) / 2; at ||= mid; }
    if (area > least) out.push({ s, t, area, at });
  }
  return out;
}
// The part of triangle q that lies over r
function clip(q, r) { let poly = [...q]; for (let i = 0; i < 3 && poly.length; i++) { const p0 = r[i], e = cross(r.n, sub(r[(i + 1) % 3], p0)), side = p => dot(e, sub(p, p0)), next = []; for (let k = 0; k < poly.length; k++) { const p = poly[k], o = poly[(k + 1) % poly.length], x = side(p), y = side(o); if (x >= 0) next.push(p); if (x * y < 0) next.push(p.map((v, n) => v + (o[n] - v) * x / (x - y))); } poly = next; } return poly; }
