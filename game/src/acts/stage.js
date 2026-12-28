// Where the scenes happen. The stage borrows animals from their planet for a few seconds, looks for a place with room, brings the others over, and plays one of the scenes of cue.js.
// A borrowed animal has `play` set, and its planet leaves it alone until it is given back. What is missing for a scene comes from outside: a visitor walks up and leaves again.
// An observation counts when the player has really seen it: most of the key part, on the screen, close enough and standing still.
import * as T from 'three';
import ERIS from '../eris.js';
import { fits } from '../berth.js';
import { byId } from '../entries.js';
import { KINDS } from '../danger/temper.js';
import { clamp, smooth } from '../level.js';
import { covers, topAt } from '../physics.js';
import { ACTS, SIDEWAYS, keyOf, makeCue, rest } from './cue.js';
import { propOf } from './props.js';

const PI = Math.PI, NEAR = 20, FAR = 30, MOST = 2, WIND = .9;       // metres from ERIS in which animals act by themselves, and beyond which a scene stops. MOST: scenes at a time. WIND: where it blows to
const FACE = { glintmole: [.21, .46], duskwing: [.02, .12], capling: [.15, .1], skitter: [.12, .18], hopper: [.17, .16], tilecrab: [.14, .32], gutterfrog: [.12, .17], knockshell: [.15, .28], wren: [.2, .14], glassfin: [.1, .24], drifteel: [0, .62], ribbonray: [0, .14], cinderwing: [.02, .1], thrumble: [0, .14], hoopray: [0, .22], wellnewt: [.07, .22], cupsnail: [.14, .3] };       // the mouth of those without a head of their own: how high, and how far forward
const LOW = ['skitter', 'cupsnail', 'tuftling', 'gutterfrog', 'tilecrab'];       // too low to be seen well under water
const DRAFT = { hopper: .06, rillotter: .2, bellyskid: .05, lullseal: .22 }, SPEED = { mufflox: 1, slumberback: .6, gardenback: .7, cupsnail: .25, mistback: .6, knockshell: .6 };       // how deep the swimmers lie, and how fast somebody comes over
const CALM = { down: false, alert: false, treat: '', call: null, near: false, hop: 0, up: 0, hide: 0, scare: 0, rest: 0, sleep: 0, fury: 0, lash: 0, fly: 0, air: 0, tuck: 0, hush: 0, sing: 0, slide: 0, stab: 0, dive: 0 };
const WIDE = { cloudwhale: 70 };       // so large that it is seen from far away
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), V = new T.Vector3(), W = new T.Vector3();

// animals: what lives on the planet, with those of its extra area. modelOf: its models. targets: what can be scanned. floor(x, z, y): what stands under a place. wet(x, z): the water there. sound(name, options). busy(a): is it needed for something else?
export function makeStage(scene, { animals, modelOf, targets, solids, floor, height, wet, dust, sound, body, busy = () => false, rnd = Math.random }) {
  const on = [], tried = new Map(), pools = {}, prints = new Map(), idle = [], guests = {};       // guests: models of visitors, to be used again
  let next = 2, clock = 0;
  const pick = list => list[Math.floor(rnd() * list.length)], dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  // --- What a scene needs: where everybody and everything in it goes, seen from where the first one stands. Found by playing it once without anybody.
  function printOf(act, id, size, extra) {
    const key = act; if (!extra && prints.has(key)) return prints.get(key);
    const at = { x: 0, y: 0, z: 0 }, spots = new Map(), mark = (f, s, r, up) => { const k = `${Math.round(f * 4)},${Math.round(s * 4)},${r > .15}`; if (!spots.has(k)) spots.set(k, { f, s, r, up }); };
    const on = (p, f, s, up = 0) => { const c = Math.cos(p.turn), n = Math.sin(p.turn); return { ...at, x: p.f + f * c - s * n, z: p.s + f * n + s * c, y: p.up + up }; }, world = (f, s, up) => ({ x: f, z: s, y: up }), cast = [{}, ...(act.cast || [])].map((m, i) => ({ id: m.id || id, size: size * (m.size || 1), mark: marks(m), at: i * 100, wakes: 1, now: 0 }));
    const cue = makeCue({ world, on, mouth: (p, out) => on(p, .3 * p.size + out, 0, .2), prop: (name, i, q, o) => { if (q.y < .3 && (o.size ?? 1) > .02 && !['wisp', 'cloud', 'spore', 'drop'].includes(name)) mark(q.x, q.z, .05, q.y); }, head: () => ({ ...at }), trunk: () => ({ ...at }), ride: () => ({ ...at, yaw: 0 }), ...extra });
    const start = [], climb = []; let was = 0; for (let t = 0; t <= act.sec; t += .25) { for (const p of cast) { rest(p); p.arc = p.high = 0; } cue.set(t, was); act.play(t, cue, ...cast); was = t; cast.forEach((p, i) => { if (act.at === 'trunk') climb.push({ arc: p.arc, high: p.high }); if (!t) start.push({ f: p.f, s: p.s, up: p.up, turn: p.turn, st: p.st }); mark(p.f, p.s, act.pad ?? .24 * p.size, p.up); }); }
    const out = { spots: [...spots.values()], start, climb }; if (!extra) prints.set(key, out); return out;
  }
  const marks = ({ f = 0, s = 0, turn = 0, up = 0 }) => ({ f, s, turn, up });

  // --- A place for it
  function site(a, act, eager) {
    const act0 = act.at, here = { x: a.g.position.x, y: a.g.position.y, z: a.g.position.z }, seen = Math.atan2(body.x - here.x, body.z - here.z); if (act0 === 'trunk') { const w = a.trunk; return w && printOf(act, a.id, 1).climb.every(q => w.ok(w.u() + q.arc / w.r, w.y() + q.high)) ? { ...here, yaw: 0 } : null; } if (act0 === 'pool') return a.pool ? { x: a.pool.x, y: here.y, z: a.pool.z, yaw: PI / 2, start: a.pool.start(), radius: a.pool.radius } : null;
    if (act.ride) return a.ride ? { ...here, yaw: 0 } : null; const print = act.by ? null : printOf(act, a.id, a.size || 1); if (act.keep) return { ...here, yaw: a.yaw ?? a.g.rotation.y, print };
    if (act0 === 'home') { const h = a.homes?.[a.i]; return h && height(h[0], h[1]) > -40 ? { x: h[0], z: h[1], y: height(h[0], h[1]), yaw: WIND + (act.dir === 'into' ? PI : 0), print, bare: true } : null; }
    const depth = (x, z) => wet(x, z) - height(x, z), deep = act0 === 'water', own = Math.max(0, depth(here.x, here.z)), swims = DRAFT[a.id] !== undefined, close = solids.filter(s => !s.off && Math.abs(s.x - here.x) < 18 + (s.r || s.hx || 0) && Math.abs(s.z - here.z) < 18 + (s.r || s.hz || 0));
    const green = act.air || act.fixed || deep ? [] : targets.filter(t => byId[t.id]?.kind === 'Plant' && Math.abs(t.x - here.x) < 9 && Math.abs(t.z - here.z) < 9); const low = !deep && LOW.includes(a.id); let tidy = green.length > 0 || low;
    const fit = (x, z, yaw, spots) => {
      if (a.within) return spots.every(q => a.within(x + Math.sin(yaw) * q.f + Math.cos(yaw) * q.s, z + Math.cos(yaw) * q.f - Math.sin(yaw) * q.s));
      const base = act.fixed ? here.y : act.air ? Math.max(height(x, z), wet(x, z)) : Math.max(floor(x, z, here.y + (deep ? .2 : .6)), swims ? wet(x, z) - DRAFT[a.id] : -99), c = Math.cos(yaw), n = Math.sin(yaw); if (base < -40 || !act.fixed && Math.abs(base - here.y) > (act.air ? 14 : 1.4) || deep && (depth(x, z) < act.depth[0] || depth(x, z) > act.depth[1])) return false;
      for (const q of spots) {
        const X = x + n * q.f + c * q.s, Z = z + c * q.f - n * q.s; if (q.r > .1 && Math.hypot(X - body.x, Z - body.z) < q.r + .55 && Math.abs(base - body.y) < 2) return false; const lo = base + (act.air || act.fixed ? q.up : 0);
        if (close.some(s => covers(s, X, Z, q.r) && topAt(s, X, Z) > lo + .22 && s.y0 < lo + .7 + q.r)) return false; if (act.air || act.fixed) { if (height(X, Z) > base + .5) return false; continue; }
        const y = floor(X, Z, base), d = depth(X, Z); if (Math.abs(Math.max(y, swims ? wet(X, Z) - DRAFT[a.id] : -99) - base) > .16 + Math.hypot(q.f, q.s) * .17) return false; if (deep ? q.r > .1 && depth(X, Z) < Math.min(.02, act.depth[0]) : Math.abs(Math.max(0, d) - own) > .28) return false;
      }
      if (tidy && low && depth(x, z) > .05) return false; if (tidy && print.start.some(q => green.some(t => Math.hypot(t.x - x - n * q.f - c * q.s, t.z - z - c * q.f + n * q.s) < .3))) return false; return act.air || act.fixed || a.critter || fits(a, x, z, yaw, solids, base);
    };
    const yaws = act.dir ? [0, .3, -.3, .6, -.6].map(k => k + WIND + (act.dir === 'into' ? PI : 0)) : [PI / 2, -PI / 2, PI / 2 + .6, -PI / 2 - .6, PI / 2 - .6, -PI / 2 + .6, 0, PI].map(k => seen + k).sort((p, q) => (Math.abs(Math.sin(q - seen)) - Math.abs(Math.sin(p - seen))) || Math.abs(wrap(p - a.yaw)) - Math.abs(wrap(q - a.yaw)));
    if (act.by) {       // beside plants of its own
      const [from, to] = act.far || [0, 9], list = targets.filter(t => act.by.includes(t.id) && t.on !== false && Math.hypot(t.x - here.x, t.z - here.z) < to + 5 && Math.abs(t.y - here.y) < 6).sort((p, q) => dist(p, here) - dist(q, here)); if (list.length < (act.spots || 1)) return null; const near = act.far ? list.find(t => dist(t, here) > from && dist(t, here) < to) : list[0]; if (!near) return null;
      const x = act.far || act.spots > 1 ? here.x : near.x + Math.sin(seen) * .9, z = act.far || act.spots > 1 ? here.z : near.z + Math.cos(seen) * .9, y = Math.max(height(x, z), wet(x, z)), yaw = Math.atan2(near.x - x, near.z - z), c = Math.cos(yaw), n = Math.sin(yaw); if (y < -40) return null;
      const spots = [near, ...list.filter(t => t !== near && Math.hypot(t.x - near.x, t.z - near.z) > .4)].slice(0, act.spots || 1).map(t => ({ f: (t.x - x) * n + (t.z - z) * c, s: (t.x - x) * c - (t.z - z) * n, up: t.y - y })); return spots.length < (act.spots || 1) ? null : { x, y, z, yaw, spots, print: printOf(act, a.id, a.size || 1, { spots }) };
    }
    const rings = act.fixed ? [0] : deep ? [0, 1.5, 3, 5, 8, 11] : eager ? [0, 1.2, 2.4, 3.8] : [0, 1.5];
    for (; ; tidy = false) { let count = 0; for (const r of rings) for (let i = 0; i < (r ? r > 4 ? 12 : 8 : 1); i++) { const w = i * 2.4 + clock, x = here.x + Math.sin(w) * r, z = here.z + Math.cos(w) * r; for (const yaw of r ? yaws.slice(0, 4) : yaws) { if (count++ > 170) break; if (fit(x, z, yaw, print.spots)) return { x, z, y: act.fixed ? here.y : act.air ? Math.max(height(x, z), wet(x, z)) : floor(x, z, here.y + .6), yaw, print }; } } if (!tidy) return null; }
  }

  // --- The things in a scene
  const get = name => { const o = (pools[name] ||= []).pop() || propOf(name); if (!o.own && o.material.transparent) { o.material = o.material.clone(); o.own = o.material.opacity; } scene.add(o); return o; };
  const give = (name, o) => { o.removeFromParent(); if (o.lit) { o.material.dispose(); o.material = o.lit; o.lit = null; } pools[name].push(o); };
  function copyOf(m) { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.defines = { ...m.defines }; return c; }
  function shade(own, m, k) { own.color?.copy(m.color).multiplyScalar(1 - k * .55); if (own.emissive) { own.emissive.copy(m.emissive); own.emissiveIntensity = m.emissiveIntensity * (1 - k); } }
  // An animal goes dark by itself, although it shares its colours with the others of its kind
  function dim(p, k) {
    if (!p.lamps) { if (k < .01) return; const made = new Map(); p.lamps = []; p.a.g.traverse(o => { if (!o.isMesh || o.name === 'prop' || Array.isArray(o.material)) return; const m = o.material; if (!made.has(m)) made.set(m, copyOf(m)); p.lamps.push({ o, m, own: made.get(m) }); o.material = made.get(m); }); }
    for (const { m, own } of p.lamps) shade(own, m, k);
  }
  const light = p => { if (!p.lamps) return; for (const { o, m, own } of p.lamps) { o.material = m; own.dispose(); } p.lamps = null; };

  // --- One scene
  function begin(a, line, act, where) {
    const q = { a, id: a.id, line, act, where, t: 0, was: 0, phase: 'come', props: new Map(), ps: [], seen: 0, all: 0, done: false, close: where.bare || act.keep ? [] : solids.filter(s => !s.off && Math.abs(s.x - where.x) < 9 + (s.r || s.hx || 0) && Math.abs(s.z - where.z) < 9 + (s.r || s.hz || 0)) };
    const start = where.print?.start || printOf({ ...act }, a.id, a.size || 1, where.spots && { spots: where.spots }).start, c = Math.cos(where.yaw), n = Math.sin(where.yaw), local = (x, z) => ({ f: (x - where.x) * n + (z - where.z) * c, s: (x - where.x) * c - (z - where.z) * n }), world = (f, s) => ({ x: where.x + n * f + c * s, z: where.z + c * f - n * s });
    const clear = (p, r) => { const d = Math.hypot(p.x - r.x, p.z - r.z); for (let k = 0; k <= d; k += .4) { const X = p.x + (r.x - p.x) * k / (d || 1), Z = p.z + (r.z - p.z) * k / (d || 1); if (Math.hypot(X - body.x, Z - body.z) < .9 || height(X, Z) < -40 || !act.air && (Math.abs(floor(X, Z, where.y) - where.y) > .9 || q.close.some(s => covers(s, X, Z, .2) && topAt(s, X, Z) > where.y + .3 && s.y0 < where.y + .6))) return false; } return true; };
    const cast = [{}, ...(act.cast || [])]; for (let i = 0; i < cast.length; i++) {
      const m = cast[i], id = m.id || a.id, size = m.size || 1, s0 = start[i], goal = world(s0.f, s0.s); let b = i ? null : a, guest = false;
      if (i && !m.start && !(m.size < .6 && !act.ride)) b = animals.filter(o => o.id === id && !q.ps.some(p => p.a === o) && ready(o) && !o.trunk && dist(o.g.position, goal) < Math.min(a.critter ? 9 : 12, (SPEED[id] || 1.4) * 8) && Math.abs(o.g.position.y - where.y) < (act.air ? 9 : 1.6) && (act.ride || act.fixed || a.critter || clear(o.g.position, goal))).sort((x, y) => dist(x.g.position, goal) - dist(y.g.position, goal))[0];
      if (i && !b) {
        if (m.only === 'real') { if (i > 1) continue; return null; } const made = (guests[id] ||= []).pop() || (id === a.id && a.twin ? a.twin() : modelOf(id)); if (!made?.pose) return null; const g = made.g; g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); guest = true; const k = (id === a.id ? a.size || 1 : 1) * size; g.scale.setScalar(.01); scene.add(g);
        let from = goal; if (!m.start && !act.ride && act.at !== 'trunk') for (const w of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.4, -2.4, PI]) { const far = Math.atan2(goal.x - body.x, goal.z - body.z) + w, r = act.fixed || a.critter ? 2 : 6, p = { x: goal.x + Math.sin(far) * r, z: goal.z + Math.cos(far) * r }; if (clear(p, goal)) { from = p; break; } from = world(s0.f * 1.2, s0.s * 1.2); }
        b = { id, g, pose: made.pose, put: made.put, made, size: k, seed: rnd() * 20, guest: true, yaw: Math.atan2(goal.x - from.x, goal.z - from.z) + (SIDEWAYS.includes(id) ? PI / 2 : 0), swim: a.swim, trunk: a.trunk, ride: a.ride, friend: true, critter: a.critter, show: 0 }; g.position.set(from.x, where.y + (act.air ? 1.2 : 0), from.z);
      }
      const at = local(b.g.position.x, b.g.position.z), yaw = b.yaw ?? b.g.rotation.y, y0 = b.g.position.y - (act.ride || act.at ? where.y : grounded(q, b, b.g.position.x, b.g.position.z)), far = act.ride || act.at === 'trunk' || act.at === 'pool' ? 0 : Math.hypot(at.f - s0.f, at.s - s0.s, (act.air ? y0 : 0) - s0.up), speed = act.air ? 2.6 : SPEED[id] || 1.25;
      const p = { id, a: b, guest, size: b.size || 1, mark: marks(m), lag: m.lag || 0, at: i * 100, wakes: b.wake ?? 1, now: 0, time: clock + (b.seed || 0), walked: b.walked || 0, from: { ...at, up: act.air || act.fixed || act.at === 'water' ? y0 : 0, turn: wrap(yaw - where.yaw) }, goal: s0, need: far > .06 ? Math.min(9, far / speed) + .5 : .5, afloat: b.swim > .5, tall: (b.life?.tall || 1), lift: b.target ? b.target.y - b.g.position.y : 0, x: b.g.position.x, z: b.g.position.z }; p.home = p.from; if (guest && m.start) p.from = { ...s0 };
      if (b.life) { const h = b.life.head; if (h) { h.rotation.y -= b.life.turned; h.rotation.z -= b.life.tipped; } b.life.turned = b.life.tipped = 0; } p.head = b.g.getObjectByName('head'); p.nod = [0, 0, 0]; b.play = q; q.ps.push(p);
    }
    q.come = Math.max(...q.ps.map(p => p.need)); q.cue = makeCue({
      wind: act.dir === 'into' ? PI : act.dir ? 0 : WIND - where.yaw, spots: where.spots || [], world: (f, s, up) => { const p = world(f, s); return { ...p, y: (act.fixed || act.air || act.keep || act.at === 'pool' ? where.y : Math.max(under(q, p.x, p.z), act.at || DRAFT[a.id] !== undefined ? wet(p.x, p.z) : -99)) + up }; },
      on: (p, f, s, up) => { const o = stand(q, p), c = Math.cos(o.yaw), n = Math.sin(o.yaw); return { x: o.x + n * f + c * s, y: o.y + up, z: o.z + c * f - n * s }; },
      mouth: (p, out) => { if (p.head) return point(p.head, 0, 0, out); const [y, z] = FACE[p.id] || [.15, .2], o = stand(q, p), k = p.size; return { x: o.x + Math.sin(o.yaw) * (z * k + out), y: o.y + y * k, z: o.z + Math.cos(o.yaw) * (z * k + out) }; },
      head: (p, x, y, z) => point(p.head || p.a.g, x, y, z), trunk: (p, ahead, out) => { const { trunk } = p.a, u = p.u + (Math.sin(p.dir || 0) * ahead) / trunk.r, y = p.y + Math.cos(p.dir || 0) * ahead, r = trunk.skin(u, y) + out; return { x: trunk.x + Math.sin(u) * r, y, z: trunk.z + Math.cos(u) * r }; }, ride: (u, up) => { const r = a.ride(u); return { ...r, y: r.y + up, yaw: r.yaw - where.yaw }; },
      prop(name, i, place, o) { const key = `${name}:${i}`, size = o.size ?? 1; if (size < .012) return; let m = q.props.get(key); if (!m) q.props.set(key, m = Object.assign(get(name), { kind: name })); m.live = q.frame; m.visible = true; m.position.set(place.x, place.y, place.z); const thin = o.thinx ?? 1; if (o.to) { W.set(o.to.x, o.to.y, o.to.z); m.lookAt(W); m.scale.set(1, 1, Math.max(.01, m.position.distanceTo(W))); } else { m.rotation.set(o.pitch || 0, where.yaw + (o.turn || 0), o.roll || 0); m.scale.set(size * thin, size * (o.sy ?? 1), size * thin); } if (m.own) m.material.opacity = m.own * (o.thin ?? 1); if (o.dim !== undefined) { if (!m.lit) { m.lit = m.material; m.material = copyOf(m.lit); } shade(m.material, m.lit, o.dim); } },
      dust: (p, n, power) => dust?.puff(p.x, p.y, p.z, n, power), play: (name, { at: p, ...o }) => { const at = p?.a ? p.a.g.position : p; sound?.(name, { reach: 14, ...o, at: at ? { x: at.x, y: at.y, z: at.z } : undefined }); },
    });
    on.push(q); return q;
  }
  const point = (o, x, y, z) => { V.set(x, y, z); o.localToWorld(V); return { x: V.x, y: V.y, z: V.z }; };
  const under = (q, x, z) => { let f = height(x, z); for (const s of q.close) if (covers(s, x, z, .05)) { const y = topAt(s, x, z); if (y <= q.where.y + .45 && y > f) f = y; } return f; };
  const grounded = (q, a, x, z) => q.act.fixed || q.act.air || q.act.keep || q.act.at === 'pool' ? q.where.y : Math.max(under(q, x, z), DRAFT[a.id] !== undefined ? wet(x, z) - DRAFT[a.id] * (a.size || 1) : -99);
  // Where somebody in a scene is right now
  function stand(q, p) {
    const { where, act } = q; if (act.ride) { const r = p.a.ride(p.ride ?? p.lag); return { x: r.x, y: r.y + p.up, z: r.z, yaw: r.yaw + p.turn, pitch: r.pitch || 0, roll: r.roll || 0 }; }
    const c = Math.cos(where.yaw), n = Math.sin(where.yaw), x = where.x + n * p.f + c * p.s, z = where.z + c * p.f - n * p.s; return { x, z, y: grounded(q, p.a, x, z) + p.up, yaw: where.yaw + p.turn, pitch: 0, roll: 0 };
  }
  const travel = (q, p, from, to, k, speed) => {       // somebody on the way to or from its place
    const far = Math.hypot(to.f - from.f, to.s - from.s), u = clamp((q.t - .1) / Math.max(.3, p.need - .3)); q.cue.set(q.t, q.t); if (far > .06) q.cue.path(p, [[0, from.f, from.s], [.1, from.f, from.s], [Math.max(.4, p.need - .3), to.f, to.s], [99, to.f, to.s]]); else { p.f = to.f; p.s = to.s; p.turn = from.turn; } p.turn = from.turn + wrap(p.turn - from.turn) * smooth(0, .4, q.t); p.turn += wrap(to.turn - p.turn) * smooth(p.need - .45, p.need, q.t); if (q.act.air || q.act.fixed) { p.up += from.up + (to.up - from.up) * smooth(0, 1, u); p.st.fly = p.st.air = 1; } else p.up += from.up + (to.up - from.up) * smooth(.6, 1, u);
  };
  function step(q, dt, look) {
    q.was = q.t; q.t += dt; q.frame = (q.frame || 0) + 1; const { act, ps, where } = q; for (const p of ps) { rest(p); p.arc = p.high = p.dir = p.swing = 0; p.ride = undefined; p.slow = 1; p.freeze = p.go = false; p.time0 = p.time; }
    if (q.phase === 'come') { for (const p of ps) { if (act.ride) p.ride = p.lag; else if (act.at === 'trunk') p.arc = 0; else travel(q, p, p.from, p.goal); if (p.guest) p.a.show = smooth(0, .6, q.t); } if (act.at === 'pool') { q.cue.start = where.start; q.cue.radius = where.radius; act.play(0, q.cue, ...ps); } if (q.t >= q.come) { q.phase = 'play'; q.t = 0; q.was = -1; } }
    else if (q.phase === 'play') {
      q.cue.start = where.start; q.cue.radius = where.radius; for (const p of ps) p.now = p.time; q.cue.set(q.t, q.was); act.play(Math.min(q.t, act.sec), q.cue, ...ps); const [from, to] = keyOf(act); if (q.t > from && q.t <= to) { q.all += dt; if (look?.(q)) q.seen += dt; } if (!q.done && q.t > to) { q.done = true; if (q.seen > (to - from) * .7) q.good = true; }
      for (const p of ps) if (p.guest) p.a.show = 1; if (q.t >= act.sec) { q.phase = 'go'; q.t = 0; for (const p of ps) { p.from = { f: p.f, s: p.s, up: p.up, turn: p.turn }; p.end = p.ride; p.tip = [p.arc, p.high, p.dir]; const away = homing(p, act) ? p.home : p.guest && !act.ride && act.at !== 'trunk' ? { f: p.f + Math.cos(p.turn) * 2.4, s: p.s + Math.sin(p.turn) * 2.4, up: p.up + (act.air ? 1 : 0), turn: p.turn } : p.from; p.goal = away; p.need = 2.2; } finish(q); return; }
    } else { for (const p of ps) { if (act.ride) p.ride = p.end + q.t; else if (act.at === 'trunk') [p.arc, p.high, p.dir] = p.tip; else travel(q, p, p.from, p.goal); p.a.show = 1 - smooth(1.2, 2.1, q.t); } if (q.t > 2.2) { drop(q); return; } }
    for (const p of ps) place(q, p, dt); for (const [key, m] of q.props) if (m.live !== q.frame) { q.props.delete(key); give(m.kind, m); }
  }
  function place(q, p, dt) {
    const { a } = p, o = stand(q, p), { g } = a, v = p.still ? 0 : Math.min(4, Math.hypot(o.x - p.x, o.z - p.z) / Math.max(dt, .001)); p.v = (p.v || 0) + (v - (p.v || 0)) * Math.min(1, dt * 9); if (p.v < .05) p.v = 0; p.walked += p.v * dt; p.x = o.x; p.z = o.z; if (!p.freeze) p.time += dt * p.slow;
    if (p.head) { p.head.rotation.x -= p.nod[0]; p.head.rotation.y -= p.nod[1]; p.head.rotation.z -= p.nod[2]; } g.rotation.x = 0; const state = Object.assign({}, CALM, { swim: a.swim, wake: a.wake, friend: a.friend, seed: a.seed, size: p.size, log: a.guest && a.id === 'slumberback' }, p.st, { v: p.v, walked: p.walked }); if (p.go) state.v = 1; const pt = p.id === 'emberfly' && p.st.seed === 0 ? q.t : p.time; a.pose(pt, state.v, state);
    if (p.head) { p.nod = [p.hp, p.hy, p.hr]; p.head.rotation.x += p.hp; p.head.rotation.y += p.hy; p.head.rotation.z += p.hr; }
    if (a.trunk && q.act.at === 'trunk') { if (p.u0 === undefined) { const w = a.guest ? q.ps[0] : p; p.u0 = a.guest ? w.u0 : a.trunk.u(); p.y0 = a.guest ? w.y0 : a.trunk.y(); } p.u = p.u0 + p.arc / a.trunk.r; p.y = p.y0 + p.high; a.put(p.u, p.y, p.dir, p.swing); o.x = g.position.x; o.y = p.y; o.z = g.position.z; g.scale.setScalar(p.size * (a.guest ? Math.max(.01, a.show) : 1)); }
    else {
      let up = 0, side = 0; const r = .4 * p.size; if (!q.act.air && !q.act.fixed && !q.act.keep && !q.act.ride && p.up < .15 && r > .15 && q.act.at !== 'pool' && DRAFT[p.id] === undefined) { const s = Math.sin(o.yaw) * r, c = Math.cos(o.yaw) * r; up = -Math.atan2(under(q, o.x + s, o.z + c) - under(q, o.x - s, o.z - c), r * 2) * .8; side = Math.atan2(under(q, o.x + c, o.z - s) - under(q, o.x - c, o.z + s), r * 2) * .8; if (Math.abs(up) > .5) up = 0; if (Math.abs(side) > .5) side = 0; }
      p.up_ = (p.up_ || 0) + (up - (p.up_ || 0)) * Math.min(1, dt * 7); p.side_ = (p.side_ || 0) + (side - (p.side_ || 0)) * Math.min(1, dt * 7); g.rotation.order = 'YXZ'; g.position.set(o.x, o.y, o.z); g.rotation.x += p.pitch + o.pitch + p.up_; g.rotation.y = o.yaw; g.rotation.z = p.roll + o.roll + p.side_; const k = p.size * (a.guest ? Math.max(.01, a.show) : 1); g.scale.set(k * p.sx, k * p.sy * p.tall, k * p.sz);
    }
    g.visible = !p.gone; dim(p, p.dim); g.updateMatrixWorld(true); if (!a.guest) { if (!a.critter) { a.x = o.x; a.y = o.y; a.z = o.z; a.yaw = o.yaw; a.v = 0; a.walked = p.walked; } if (a.target) Object.assign(a.target, { x: o.x, y: o.y + p.lift, z: o.z }); }
  }
  // Everybody goes back to what they were doing. Visitors take their leave.
  function giveBack(q, p) {
    const { a } = p; light(p); if (p.head) { p.head.rotation.x -= p.nod[0]; p.head.rotation.y -= p.nod[1]; p.head.rotation.z -= p.nod[2]; p.nod = [0, 0, 0]; } if (a.guest) return; const { g } = a; if (g.scale) g.scale.setScalar(p.size); if (g.position && a.life) { Object.assign(a.life, { yaw: a.yaw, v: 0, pitch: 0, roll: 0, squash: 0, speed: 0, hop: 0, see: 0 }); }
    g.rotation.x = g.rotation.z = 0; if (!a.critter) { a.ease = { x: g.position.x, y: g.position.y, z: g.position.z, yaw: g.rotation.y, t: 0 }; a.tx = a.fx = a.hx = a.x; a.tz = a.fz = a.hz = a.z; a.v = 0; a.hop = 0; a.wait = Math.max(a.wait || 0, 1.5); a.down = false; if (a.cx !== undefined) { a.cx = a.x; a.cz = a.z; } if (a.way === 'flock' && q.act.air) { a.up = true; a.vx = a.vz = 0; a.perch = null; } } if (q.act.ride) a.skip?.(p.ride ?? p.end ?? p.lag ?? 0); a.released?.(p); a.play = null; a.rested = clock + 5 + rnd() * 8;
  }
  const homing = (p, act) => p.a.critter && !p.guest && !p.a.released && !act.ride;       // those that live on a round or a perch of their own go back to it first
  function finish(q) { for (const p of q.ps) if (!p.guest && !homing(p, q.act)) giveBack(q, p); q.ps = q.ps.filter(p => p.guest || homing(p, q.act)); if (!q.ps.length) drop(q); }
  function drop(q) { for (const p of q.ps) { if (!p.guest) giveBack(q, p); else { giveBack(q, p); p.a.g.removeFromParent(); p.a.g.rotation.set(0, 0, 0); guests[p.id].push(p.a.made); } } q.ps = []; for (const [, m] of q.props) give(m.kind, m); q.props.clear(); q.over = true; const i = on.indexOf(q); if (i >= 0) on.splice(i, 1); }

  // --- Who acts, and what
  const ready = a => !a.play && a.on !== false && a.target?.on !== false && (a.show ?? 1) > .9 && a.g.visible && !a.call && !a.treat && !a.near && !a.hurt && !(a.scare > 0) && !(a.fury > .05) && !a.leg && !(a.id === 'hushowl' && a.fly > 0) && !a.duty && !(a.id === 'anchorback' && a.hold > .1) && !(a.id === 'gardenback' && a.sleep > .1) && !busy(a);
  const canDo = (a, act, line) => !(act.only && !act.only(a)) && !(a.id === 'slumberback' && line !== 1 && a.wake < .9) && (act.air || act.keep || act.fixed || !(a.aloft && a.y - height(a.x, a.z) > .3));
  function start(a, lines, eager) { for (const line of lines) { const act = ACTS[a.id]?.[line]; if (!act || !canDo(a, act, line)) continue; const where = site(a, act, eager); if (where) { const q = begin(a, line, act, where); if (q) return q; for (const p of on.filter(q => q.over)) drop(p); a.play = null; } } return null; }
  const noise = () => body.hush ? 0 : Math.hypot(body.vx, body.vz);
  function spoiled(q) {       // ERIS is too close or too loud for a wild one, or somebody is called away
    return q.ps.some(p => { const { a } = p; if (p.guest) return false; if (a.call || a.treat || a.hurt || a.on === false && !a.critter || busy(a)) return true; const d = Math.hypot(a.g.position.x - body.x, a.g.position.z - body.z, (a.g.position.y - body.y) * .5), n = noise(), kind = KINDS[a.id]; if (a.friend) return false; if (kind) return d < kind.near || n > kind.run && d < kind.loud; return d < 2.4 && n > 1.6 || d < 5.5 && n > 3.4; }) || Math.hypot(q.a.g.position.x - body.x, q.a.g.position.z - body.z) > (WIDE[q.id] || FAR);
  }
  return {
    on, start, ready, step, drop, site, floor, height,
    stop() { while (on.length) drop(on[0]); },
    // want: { a, lines } of the animal that ERIS is watching, or null. look(q): does the player see it right now? onSeen(id, line): an observation. calm: nothing is to begin
    update(dt, t, { want, look, onSeen, calm }) {
      clock = t; for (const q of [...on]) { if (q.phase !== 'go' && spoiled(q)) { drop(q); continue; } step(q, dt, look); if (q.good) { q.good = false; onSeen?.(q.id, q.line); } } if (calm) return; next -= dt;
      if (want && ready(want.a) && !(want.a.tryAt > t)) { const last = tried.get(want.a.id) ?? -1, lines = [...want.lines].sort((p, q) => (p <= last) - (q <= last) || p - q), q = start(want.a, lines, true); if (q) tried.set(q.id, q.line); else want.a.tryAt = t + 2.5; }
      if (next < 0) { next = 1.6 + rnd() * 2.4; if (on.length >= MOST) return; idle.length = 0; for (const a of animals) if (ACTS[a.id] && !(a.rested > t) && Math.hypot(a.g.position.x - body.x, a.g.position.z - body.z) < (WIDE[a.id] || NEAR) && ready(a) && !(want && want.a.id === a.id)) idle.push(a); if (idle.length) { const a = pick(idle), first = Math.floor(rnd() * 3); start(a, [first], false); } }
    },
  };
}
