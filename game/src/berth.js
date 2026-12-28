// Room for the whole animal. Each planet's own code moves the middle of an animal and keeps only that clear of trees and rocks. This looks after the rest of it,
// from its nose to the tip of its tail: where a part would go into something, the animal gives way and turns aside. No planet has to know about it, see pose() in lively.js.
import * as T from 'three';
import { clamp } from './level.js';
import { heightAt, land } from './land.js';
import { STEP_UP, topAt } from './physics.js';

const BINS = 8, LOOK = 1.05, BRISK = .9, GIVE_UP = .8, SQUEEZE = .8, SPARE = .3;       // slices from tail to nose. LOOK: how far a head turns, see lively.js. BRISK: metres a second it gives way, on top of its own speed. Seconds until it stops pushing on, and until one that is called squeezes past. SPARE: metres it may still shift to reach ERIS's hand, see join() in pals.js
const known = {};

// How much room an animal takes: upright cylinders { x, z, r, lo, hi }, seen from its middle, in the size it was built in. Measured on its own model while it stands, walks, swims, eats from the ground and looks around, so that a head can go down or turn next to a tree.
export function roomOf(a) {
  if (known[a.id]) return known[a.id];
  const { g, pose } = a, head = g.getObjectByName('head'), inv = new T.Matrix4(), M = new T.Matrix4(), v = new T.Vector3(), pivot = new T.Vector3(), bodies = [], heads = [], parts = [];
  g.updateWorldMatrix(true, false); g.traverse(m => { const p = m.isMesh && m.geometry.attributes.position; if (!p) return; let up = m; while (up && up !== head && up !== g) up = up.parent; parts.push({ m, p, on: !!head && up === head }); });
  for (const now of [{ down: true }, { alert: true }, { v: 1 }, { slide: 1, swim: 1 }, {}]) {
    for (let i = 0; i < 90; i++) pose?.(i * .3, now.v || 0, { ...a, walked: i * .1, sleep: 0, rest: 0, scare: 0, hide: 0, fury: 0, lash: 0, hop: 0, slide: 0, swim: 0, wake: 1, call: null, treat: '', down: false, alert: false, ...now });
    g.updateMatrixWorld(true); inv.copy(g.matrixWorld).invert(); let turn = null; if (head) { M.multiplyMatrices(inv, head.matrixWorld); pivot.setFromMatrixPosition(M); turn = { x: pivot.x, z: pivot.z, r: 0, lo: 99, hi: -99 }; heads.push(turn); }
    for (const { m, p, on } of parts) { M.multiplyMatrices(inv, m.matrixWorld); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); if (on) { turn.r = Math.max(turn.r, Math.hypot(v.x - turn.x, v.z - turn.z)); turn.lo = Math.min(turn.lo, v.y); turn.hi = Math.max(turn.hi, v.y); } else bodies.push(v.x, v.y, v.z); } }
  }
  let z0 = Infinity, z1 = -Infinity; for (let i = 2; i < bodies.length; i += 3) { z0 = Math.min(z0, bodies[i]); z1 = Math.max(z1, bodies[i]); }
  const deep = (z1 - z0) / BINS || 1, bins = Array.from({ length: BINS }, () => ({ x0: Infinity, x1: -Infinity, lo: Infinity, hi: -Infinity }));
  for (let i = 0; i < bodies.length; i += 3) { const b = bins[Math.min(BINS - 1, Math.floor((bodies[i + 2] - z0) / deep))]; b.x0 = Math.min(b.x0, bodies[i]); b.x1 = Math.max(b.x1, bodies[i]); b.lo = Math.min(b.lo, bodies[i + 1]); b.hi = Math.max(b.hi, bodies[i + 1]); }
  return known[a.id] = [...bins.map((b, i) => ({ x: (b.x0 + b.x1) / 2, z: z0 + (i + .5) * deep, r: (b.x1 - b.x0) / 2, lo: b.lo, hi: b.hi })), ...heads].filter(c => c.hi >= c.lo && c.r > 0);
}

// How far a cylinder of radius r around (x, z), from lo to hi, is inside a solid, and the way out: writes { x, z } and returns metres, or 0
function into(s, x, z, r, lo, hi, out) {
  if (s.off || s.kind === 'channel') return 0;       // the water channels are low, and are walked over
  if (s.crown) { const [w, from, to, lean = 0] = s.crown, k = s.size; if (s.ground + from * k < hi && s.ground + to * k > lo) { const d = round(x - s.x - Math.sin(s.turn) * lean * k, z - s.z - Math.cos(s.turn) * lean * k, w * k + r, out); if (d) return d; } }       // low branches
  if (s.y0 > hi) return 0;
  if (s.type === 'cyl') return s.y1 > lo ? round(x - s.x, z - s.z, s.r + r, out) : 0;
  const c = Math.cos(s.yaw), n = Math.sin(s.yaw), dx = x - s.x, dz = z - s.z, lx = dx * c - dz * n, lz = dx * n + dz * c, nx = clamp(lx, -s.hx, s.hx), nz = clamp(lz, -s.hz, s.hz); let ox = lx - nx, oz = lz - nz, d = Math.hypot(ox, oz), over;
  if (d >= r || topAt(s, x, z) <= lo) return 0;
  if (d > 1e-6) { over = r - d; ox /= d; oz /= d; } else { const px = s.hx - Math.abs(lx), pz = s.hz - Math.abs(lz); ox = px < pz ? Math.sign(lx) || 1 : 0; oz = px < pz ? 0 : Math.sign(lz) || 1; over = Math.min(px, pz) + r; }       // its middle is inside: out by the nearest side
  out.x = (ox * c + oz * n) * over; out.z = (oz * c - ox * n) * over; return over;
}
function round(dx, dz, r, out) { const d = Math.hypot(dx, dz) || 1e-6, over = r - d; if (over <= 0) return 0; out.x = dx / d * over; out.z = dz / d * over; return over; }

const way = { x: 0, z: 0 }, wide = s => s.reach ??= (s.type === 'cyl' ? s.r : Math.hypot(s.hx, s.hz)) + (s.crown ? (s.crown[0] + (s.crown[3] || 0)) * s.size : 0), far = room => room.far ??= Math.max(...room.map(c => Math.hypot(c.x, c.z) + c.r));
const close = (solids, x, z, r) => solids.filter(s => { const d = r + wide(s); return Math.abs(s.x - x) < d && Math.abs(s.z - z) < d; });
// What is low enough to step onto doesn't count, but nobody lies down half in a rock. The deepest that an animal standing there would be in something: { deep, x, z: the way out, at: which part }
function worst(room, solids, x, y, z, yaw, size, pad = 0) {
  const c = Math.cos(yaw), s = Math.sin(yaw), step = Math.min(STEP_UP, Math.max(...room.map(p => p.hi)) * size * .45), most = { deep: 0, x: 0, z: 0, rx: 0, rz: 0 };
  for (const p of room) { const rx = (p.x * c + p.z * s) * size, rz = (p.z * c - p.x * s) * size, low = y + p.lo * size, hi = y + p.hi * size; for (const q of solids) { const lo = Math.max(low, y + (q.kind === 'rock' ? Math.min(step, .1) : step)), d = hi > lo && into(q, x + rx, z + rz, p.r * size + pad, lo, hi, way); if (d > most.deep) Object.assign(most, { deep: d, x: way.x, z: way.z, rx, rz, s: q }); } }
  return most;
}
// Would the whole animal fit there, with `pad` metres to spare?
export function fits(a, x, z, yaw, solids = land.solids, y = heightAt(x, z), pad = 0) { const room = roomOf(a), size = a.size || 1; return worst(room, close(solids, x, z, far(room) * size + pad), x, y, z, yaw, size, pad).deep < .04; }
// Where should an animal stand that comes up to somebody? put(yaw) says where it would be when they face that way, { x, z }. Returns the way to face closest to `yaw` that has room for it, or `yaw` itself when there is none.
export function facing(a, yaw, put, solids = land.solids, y = heightAt) {
  const first = put(yaw), level = y(first.x, first.z);
  for (const pad of [SPARE, 0]) for (const turn of [0, .25, -.25, .5, -.5, .8, -.8, 1.1, -1.1, 1.5, -1.5, 2, -2, 2.5, -2.5]) { const { x, z } = put(yaw + turn), h = y(x, z); if (Math.abs(h - level) < .8 && fits(a, x, z, yaw + turn + Math.PI, solids, h, pad)) return yaw + turn; }
  return yaw;
}

// The others on the ground nearby are in the way as well, as upright cylinders like everything else. Those in the air pass each other.
const crowd = new Set();
function others(a, reach) {
  crowd.add(a); const list = []; if (a.berth.air) return list;
  for (const b of crowd) { if (b === a || Math.abs(b.x - a.x) > 6 || Math.abs(b.z - a.z) > 6) continue; if (!b.g.parent) { crowd.delete(b); continue; } if (!b.on || !b.g.visible || b.led || b.berth.air) continue;
    const room = roomOf(b), k = b.size || 1; if (Math.hypot(b.x - a.x, b.z - a.z) > reach + far(room) * k) continue; const c = Math.cos(b.yaw), s = Math.sin(b.yaw);
    for (const p of room) list.push({ type: 'cyl', x: b.x + (p.x * c + p.z * s) * k, z: b.z + (p.z * c - p.x * s) * k, r: p.r * k, y0: b.y + p.lo * k, y1: b.y + p.hi * k }); } return list;
}

// Moves the animal out of whatever it is in. Not while it is with ERIS, whose hands are on it, and not one that sleeps, does a job or keeps to a path or a perch of its own (`led`). `onto`: the kind of solid that an animal is meant to climb onto, like the lullseal's flat rock. On the way there the others make room for it.
export function giveWay(a, dt, solids = land.solids, y = heightAt) {
  const q = a.berth ||= { pressed: 0, air: false, side: a.seed % 1 < .5 ? -1 : 1, x: a.x, z: a.z }, cx = a.x - q.x, cz = a.z - q.z, came = Math.hypot(cx, cz) > 12 * dt ? 0 : Math.hypot(cx, cz);       // how far it got since the last time, or nothing when it was put somewhere else
   q.x = a.x; q.z = a.z; if (!a.call) q.squeeze = false;
  if (a.up === true) q.air = true; else if (a.v > .05 || a.hop > 0 || a.lash) q.air = false; else if (came > .1 * dt) q.air = true;       // whoever gets about without walking flies
  if (a.led || a.near || a.treat || a.job?.lift !== undefined || a.hurt || a.sleep > .5 || a.hold > .5 || q.squeeze) return;
  const room = roomOf(a), size = a.size || 1, reach = far(room) * size, near = [...close(solids, a.x, a.z, reach + .3).filter(s => !a.onto || s.kind !== a.onto), ...(a.onto ? [] : others(a, reach))]; let x = a.x, z = a.z, turn = 0, deep = 0;
  if (near.length) for (let i = 0; i < 4; i++) { const w = worst(room, near, x, a.y, z, a.yaw, size); if (w.deep < .01) break; deep = Math.max(deep, w.deep);
    const d = into(w.s, x, z, 9, -99, 99, way); if (d && w.x * way.x + w.z * way.z < 0) { w.x = way.x / d * .4; w.z = way.z / d * .4; }       // it always leaves on the side that its middle is on, also when its nose is through to the other
    x += w.x; z += w.z; if (!i) turn = (w.rz * w.x - w.rx * w.z) / w.deep; }
  if (!deep) { q.pressed = Math.max(0, q.pressed - dt * (a.call ? .3 : 2)); return; }
  // Never off an edge or up a wall
  const out = Math.hypot(x - a.x, z - a.z) || .001, go = Math.min(1, (came + BRISK * dt) / out); let dx = (x - a.x) * go, dz = (z - a.z) * go;
  if (q.air) { const nx = (x - a.x) / out, nz = (z - a.z) / out, on = cx * nz - cz * nx, k = came * (Math.abs(on) > .1 * came ? Math.sign(on) : q.side) * .8; dx += nz * k; dz -= nx * k; }       // one that flies has no feet to turn on, so it slides past
  if (!q.air && Math.abs(y(a.x + dx, a.z + dz) - y(a.x, a.z)) > .3) return;
  a.x += dx; a.z += dz; q.x = a.x; q.z = a.z; if (a.hop > 0 || a.lash) for (const [m, n] of [['fx', 'fz'], ['hx', 'hz'], ['tx', 'tz']]) if (a[m] !== undefined) { a[m] += dx; a[n] += dz; } if (a.cx !== undefined) { a.cx += dx; a.cz += dz; }
  // It walks round: away from what it touches, or to its own side when it meets it head on
  const v = a.v || 0; if (v > .1) { if (Math.abs(turn) > .08) q.side = Math.sign(turn); a.yaw += (a.dodge ? a.side : q.side) * Math.min(1, v) * 3.2 * dt; } else if (Math.abs(turn) > .08) a.yaw += clamp(turn, -1, 1) * dt;
  q.pressed += dt; if (a.call) { if (q.pressed > SQUEEZE) q.squeeze = true; } else if (q.pressed > GIVE_UP && !a.helper) { a.tx = a.x; a.tz = a.z; q.pressed = 0; if (a.wait > 1) a.wait = 1; }       // and soon it goes somewhere else
}
