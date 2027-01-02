// Where the scenes happen. The stage borrows animals from their planet for a few seconds, looks for a place with room, brings the others over, and plays one of the scenes of cue.js.
// Scenes begin by themselves, at random, with animals that ERIS could see from where it stands. Nobody is made up for one: who is missing walks over from wherever it lives, and goes home again later.
// A borrowed animal has `play` set, and its planet leaves it alone until it is given back. An observation counts when the player has really seen it: most of the key part, on the screen and close enough.
// Animals that never become friends also come over when ERIS calls or greets them, see visit() below, and do one small thing of their own, see moments.js.
import * as T from 'three';
import ERIS from '../eris.js';
import { fits } from '../berth.js';
import { byId } from '../entries.js';
import { KINDS } from '../danger/temper.js';
import { clamp, smooth } from '../level.js';
import { covers, topAt } from '../physics.js';
import { ACTS, SIDEWAYS, STRIDE, keyOf, makeCue, rest } from './cue.js';
import { MOMENTS } from './moments.js';
import { propOf } from './props.js';
import { findWay } from './route.js';
import { placeSets, spotOf } from './sets.js';

const PI = Math.PI, NEAR = 20, FAR = 30, MOST = 3, WIND = .9;       // metres from ERIS in which animals act by themselves, and beyond which a scene stops. MOST: scenes at a time. WIND: where it blows to
const FACE = { glintmole: [.21, .46], duskwing: [.02, .12], capling: [.15, .1], skitter: [.12, .18], hopper: [.17, .16], tilecrab: [.14, .32], gutterfrog: [.12, .17], knockshell: [.15, .28], wren: [.2, .14], glassfin: [.1, .24], drifteel: [0, .62], ribbonray: [0, .14], cinderwing: [.02, .1], thrumble: [0, .14], hoopray: [0, .22], wellnewt: [.07, .22], cupsnail: [.14, .3] };       // the mouth of those without a head of their own: how high, and how far forward
const LOW = ['skitter', 'cupsnail', 'tuftling', 'gutterfrog', 'tilecrab'];       // too low to be seen well under water
const DRAFT = { hopper: .06, rillotter: .2, bellyskid: .05, lullseal: .22 }, SPEED = { mufflox: 1, slumberback: .6, gardenback: .7, cupsnail: .25, mistback: .6, knockshell: .6 };       // how deep the swimmers lie, and how fast somebody comes over
const CALM = { down: false, alert: false, treat: '', call: null, near: false, hop: 0, up: 0, hide: 0, scare: 0, rest: 0, sleep: 0, fury: 0, lash: 0, fly: 0, air: 0, tuck: 0, hush: 0, sing: 0, slide: 0, stab: 0, dive: 0 };
const WIDE = { cloudwhale: 70 };       // so large that it is seen from far away
// Who flies or swims straight to where it wants to be, and who keeps to its own place whatever ERIS does
const FLIES = ['heron', 'wren', 'petalwing', 'hushowl', 'emberfly', 'veilswift', 'duskwing', 'thrumble', 'foamgull', 'galewarden', 'cinderwing', 'thawgoose', 'ribbonray', 'dripnewt', 'kitefinch', 'drizzlebell', 'hoopray', 'lamplet', 'rooftern', 'drifteel'], NEARBY = { heron: 9 };       // NEARBY: closer than this, it walks
const JOIN = 12, BRING = 95, CALLED = 45, PARTY = 22, TALL = 1.1;       // metres from which a partner just walks over, and from which one is brought. Seconds a called animal tries to get to ERIS, and between two scenes that somebody is brought for. TALL: how high ERIS's chest is
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), V = new T.Vector3(), W = new T.Vector3();

// animals: what lives on the planet, with those of its extra area. sight(target): could ERIS see it, if it looked that way? targets: what can be scanned. floor(x, z, y): what stands under a place. wet(x, z): the water there. sound(name, options). busy(a): is it needed for something else?
export function makeStage(scene, { animals, targets, solids, floor, height, wet, dust, sound, body, sight = () => true, busy = () => false, rnd = Math.random, base, edge, clear }) {
  const on = [], decks = new Map(), pools = {}, prints = new Map(), idle = [];       // decks: the lines that each kind has still to show before it starts over
  let next = 2, clock = 0, party = null, rest0 = 12, lacking = null, lasting = null, outing = null;       // party: a scene that is waiting for somebody from further off. lacking: what the last scene had nobody for. lasting: the sets of this planet, see sets.js. outing: animals on their way to one
  const pick = list => list[Math.floor(rnd() * list.length)], dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  // --- What a scene needs: where everybody and everything in it goes, seen from where the first one stands. Found by playing it once without anybody.
  function printOf(act, id, size, extra, ids) {       // ids: who plays the others, where that can be one of several
    const key = act; if (!extra && !ids && prints.has(key)) return prints.get(key);
    const at = { x: 0, y: 0, z: 0 }, spots = new Map(), mark = (f, s, r, up) => { const k = `${Math.round(f * 4)},${Math.round(s * 4)},${r > .15}`; if (!spots.has(k)) spots.set(k, { f, s, r, up }); };
    const on = (p, f, s, up = 0) => { const c = Math.cos(p.turn), n = Math.sin(p.turn); return { ...at, x: p.f + f * c - s * n, z: p.s + f * n + s * c, y: p.up + up }; }, world = (f, s, up) => ({ x: f, z: s, y: up }), cast = [{}, ...(act.cast || [])].map((m, i) => ({ id: ids?.[i] || m.id || m.ids?.[0] || id, size: size * (m.size || 1), mark: marks(m), at: i * 100, wakes: 1, now: 0 }));
    const cue = makeCue({ world, on, mouth: (p, out) => on(p, .3 * p.size + out, 0, .2), prop: (name, i, q, o) => { if (q.y < .3 && (o.size ?? 1) > .02 && !['wisp', 'cloud', 'spore', 'drop'].includes(name)) mark(q.x, q.z, .05, q.y); }, head: () => ({ ...at }), trunk: () => ({ ...at }), ride: () => ({ ...at, yaw: 0 }), ...extra });
    const start = [], climb = []; let was = 0; for (let t = 0; t <= act.sec; t += .25) { for (const p of cast) { rest(p); p.arc = p.high = 0; } cue.set(t, was); act.play(t, cue, ...cast); was = t; cast.forEach((p, i) => { if (act.at === 'trunk') climb.push({ arc: p.arc, high: p.high }); if (!t) start.push({ f: p.f, s: p.s, up: p.up, turn: p.turn, st: p.st }); mark(p.f, p.s, act.pad ?? .24 * p.size, p.up); }); }
    const out = { spots: [...spots.values()], start, climb }; if (!extra && !ids) prints.set(key, out); return out;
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
  const flies = a => FLIES.includes(a.id) && !(Math.hypot(a.g.position.x - body.x, a.g.position.z - body.z) < (NEARBY[a.id] || 0)), rideOf = (q, p) => q.act.ride && p !== q.actors[0];
  const actor = (q, b, m, i) => { const p = { id: b.id, a: b, size: b.size || 1, mark: marks(m), lag: m.lag || 0, at: i * 100, wakes: b.wake ?? 1, now: 0, time: clock + (b.seed || 0), walked: b.walked || 0, afloat: b.swim > .5, tall: b.life?.tall || 1, lift: b.target ? b.target.y - b.g.position.y : 0, x: b.g.position.x, z: b.g.position.z, head: b.g.getObjectByName('head'), nod: [0, 0, 0] }; if (b.life) { const h = b.life.head; if (h) { h.rotation.y -= b.life.turned; h.rotation.z -= b.life.tipped; } b.life.turned = b.life.tipped = 0; } return p; };
  const nobody = (q, m, i, id) => ({ id, a: { id, g: new T.Group(), seed: 0 }, size: 1, mark: marks(m), lag: 0, at: i * 100, wakes: 1, now: 0, nod: [0, 0, 0], x: q.where.x, z: q.where.z, nobody: true });       // holds the place of somebody that a scene can do without
  const idsOf = (m, a) => m.ids || [m.id || a.id], free = (o, lead) => ready(o) || o.play?.holding === lead, fits0 = (o, m, a) => idsOf(m, a).includes(o.id) && o !== a && !(m.young && (o.size || 1) > .75) && !(m.grown && (o.size || 1) <= .75) && !!o.critter === !!a.critter;
  function begin(a, line, act, where) {
    const q = { a, id: a.id, line, act, where, t: 0, was: 0, phase: 'come', props: new Map(), ps: [], seen: 0, all: 0, done: false, moment: !!act.moment, close: where.bare || act.keep ? [] : solids.filter(s => !s.off && Math.abs(s.x - where.x) < 14 + (s.r || s.hx || 0) && Math.abs(s.z - where.z) < 14 + (s.r || s.hz || 0)) };
    const c = Math.cos(where.yaw), n = Math.sin(where.yaw), local = (x, z) => ({ f: (x - where.x) * n + (z - where.z) * c, s: (x - where.x) * c - (z - where.z) * n }), world = (f, s) => ({ x: where.x + n * f + c * s, z: where.z + c * f - n * s }), extra = where.spots && { spots: where.spots }; let start = where.print?.start || printOf(act, a.id, a.size || 1, extra, []).start;
    const clear = (p, r) => { const d = Math.hypot(p.x - r.x, p.z - r.z); for (let k = 0; k <= d; k += .4) { const X = p.x + (r.x - p.x) * k / (d || 1), Z = p.z + (r.z - p.z) * k / (d || 1); if (Math.hypot(X - body.x, Z - body.z) < .9 || height(X, Z) < -40 || !act.air && (Math.abs(floor(X, Z, where.y) - where.y) > .9 || q.close.some(s => covers(s, X, Z, .2) && topAt(s, X, Z) > where.y + .3 && s.y0 < where.y + .6))) return false; } return true; };
    // First who plays, and only then is anybody taken away from what it was doing
    const cast = [{}, ...(act.cast || [])], who = [a], out = []; for (let i = 1; i < cast.length; i++) {
      const m = cast[i], goal = act.ride ? a.ride(m.lag || 0) : world(start[i].f, start[i].s), far = o => Math.hypot(o.g.position.x - goal.x, o.g.position.z - goal.z);
      const b = animals.filter(o => fits0(o, m, a) && !who.includes(o) && free(o, a) && (act.at === 'trunk' ? o.trunk && o.trunk.x === a.trunk.x && o.trunk.z === a.trunk.z : far(o) < (a.critter ? act.ride ? 30 : 14 : Math.min(JOIN, (SPEED[o.id] || 1.4) * 8)) && Math.abs(o.g.position.y - where.y) < (act.air || act.fixed ? 9 : 1.6) && (act.ride || act.fixed || a.critter || clear(o.g.position, goal)))).sort((x, y) => far(x) - far(y))[0];
      if (!b && !m.opt) out.push(m); who.push(b || null);
    }
    if (out.length) { lacking = { act, out, who: who.filter(b => b && b !== a) }; return null; } if (cast.some((m, i) => i && m.ids && who[i] && who[i].id !== m.ids[0])) start = printOf(act, a.id, a.size || 1, extra, who.map((b, i) => b?.id || idsOf(cast[i], a)[0])).start;
    const up0 = act.ride || act.at ? where.y : null; q.actors = who.map((b, i) => {
      const m = cast[i], s0 = start[i]; if (!b) return nobody(q, m, i, idsOf(m, a)[0]); if (b.play) unhook(b);
      const at = local(b.g.position.x, b.g.position.z), yaw = b.yaw ?? b.g.rotation.y, y0 = b.g.position.y - (up0 ?? grounded(q, b, b.g.position.x, b.g.position.z)), flat = act.ride || act.at === 'trunk' || act.at === 'pool', far = flat ? 0 : Math.hypot(at.f - s0.f, at.s - s0.s, (act.air || act.fixed ? y0 : 0) - s0.up), speed = act.air ? 2.6 : SPEED[b.id] || 1.25, p = actor(q, b, m, i);
      Object.assign(p, { from: { ...at, up: act.air || act.fixed || act.at === 'water' ? y0 : 0, turn: wrap(yaw - where.yaw) }, goal: s0 }); p.home = p.from; p.need = far > .06 ? Math.min(11, far / speed) + .5 : .5; if (q.moment) p.need = Math.max(p.need, .4 + Math.abs(wrap(s0.turn - p.from.turn)) * .3);
      if (act.at === 'trunk') { const lead = a.trunk; p.u0 = lead.u(); p.y0 = lead.y(); if (i) { p.off = [wrap(b.trunk.u() - p.u0) * lead.r, b.trunk.y() - p.y0]; p.need = Math.min(7, Math.hypot(...p.off) / 1.6) + .6; } } if (act.ride && i) p.need = Math.min(8, Math.hypot(b.g.position.x - a.g.position.x, b.g.position.z - a.g.position.z) / 2.4) + .8;
      b.play = q; q.ps.push(p); return p;
    });
    q.come = Math.max(...q.ps.map(p => p.need)); q.local = local; q.cue = makeCue({
      wind: act.dir === 'into' ? PI : act.dir ? 0 : WIND - where.yaw, spots: where.spots || [], world: (f, s, up) => { const p = world(f, s); return { ...p, y: (where.rise ? where.rise(p.x, p.z) : act.fixed || act.air || act.keep || act.at === 'pool' ? where.y : Math.max(under(q, p.x, p.z), act.at || DRAFT[a.id] !== undefined ? wet(p.x, p.z) : -99)) + up }; },
      on: (p, f, s, up) => { const o = stand(q, p), c = Math.cos(o.yaw), n = Math.sin(o.yaw); return { x: o.x + n * f + c * s, y: o.y + up, z: o.z + c * f - n * s }; },
      mouth: (p, out) => { if (p.head) return point(p.head, 0, 0, out); const [y, z] = FACE[p.id] || [.15, .2], o = stand(q, p), k = p.size; return { x: o.x + Math.sin(o.yaw) * (z * k + out), y: o.y + y * k, z: o.z + Math.cos(o.yaw) * (z * k + out) }; },
      head: (p, x, y, z) => point(p.head || p.a.g, x, y, z), trunk: (p, ahead, out) => { const { trunk } = p.a, u = p.u + (Math.sin(p.dir || 0) * ahead) / trunk.r, y = p.y + Math.cos(p.dir || 0) * ahead, r = trunk.skin(u, y) + out; return { x: trunk.x + Math.sin(u) * r, y, z: trunk.z + Math.cos(u) * r }; }, ride: (u, up) => { const r = a.ride(u); return { ...r, y: r.y + up, yaw: r.yaw - where.yaw }; },
      prop(name, i, place, o) { const key = `${name}:${i}`, size = o.size ?? 1; if (size < .012) return; let m = q.props.get(key); if (!m) q.props.set(key, m = Object.assign(get(name), { kind: name })); m.live = q.frame; m.visible = true; m.position.set(place.x, place.y, place.z); const thin = o.thinx ?? 1; if (o.to) { W.set(o.to.x, o.to.y, o.to.z); m.lookAt(W); m.scale.set(1, 1, Math.max(.01, m.position.distanceTo(W))); } else { m.rotation.set(o.pitch || 0, where.yaw + (o.turn || 0), o.roll || 0); m.scale.set(size * thin, size * (o.sy ?? 1), size * thin); } if (m.own) m.material.opacity = m.own * (o.thin ?? 1); if (o.dim !== undefined) { if (!m.lit) { m.lit = m.material; m.material = copyOf(m.lit); } shade(m.material, m.lit, o.dim); } },
      fix(i, o) { const p = where.set?.parts[i]; if (!p) return; Object.assign(p.now, o); p.held = clock; }, dust: (p, n, power) => dust?.puff(p.x, p.y, p.z, n, power), play: (name, { at: p, ...o }) => { if (p?.nobody) return; const at = p?.a ? p.a.g.position : p; sound?.(name, { reach: 14, ...o, at: at ? { x: at.x, y: at.y, z: at.z } : undefined }); },
    });
    if (q.moment) { q.cue.lead = where.lead || {}; eris(q); } on.push(q); return q;
  }
  // Where ERIS is, seen from an animal that plays for it. No further off than it would be right in front of it, so that nobody runs away from its own place.
  function eris(q) { const { f, s } = q.local(body.x, body.z), d = Math.hypot(f, s) || 1, most = q.act.gap ? q.act.gap + .9 : 99, k = Math.min(1, most / d), e = { f: f * k, s: s * k, up: body.y + TALL - q.where.y }, was = q.cue.e; if (!was || !q.met) q.cue.e = e; else for (const n in e) was[n] += (e[n] - was[n]) * .08; if (q.where.tight) q.cue.e = { ...e, f: 0, s: 0 }; q.met = true; }
  const point = (o, x, y, z) => { V.set(x, y, z); o.localToWorld(V); return { x: V.x, y: V.y, z: V.z }; };
  const under = (q, x, z) => { let f = height(x, z); for (const s of q.close) if (covers(s, x, z, .05)) { const y = topAt(s, x, z); if (y <= q.where.y + .45 && y > f) f = y; } return f; };
  const grounded = (q, a, x, z) => q.where.rise ? q.where.rise(x, z) : q.act.fixed || q.act.air || q.act.keep || q.act.at === 'pool' ? q.where.y : Math.max(under(q, x, z), DRAFT[a.id] !== undefined ? wet(x, z) - DRAFT[a.id] * (a.size || 1) : -99);
  // Where somebody in a scene is right now
  function stand(q, p) {
    const { where, act } = q; if (act.ride) { const r = p.blend || q.a.ride(p.ride ?? p.lag); return { x: r.x, y: r.y + p.up, z: r.z, yaw: r.yaw + p.turn, pitch: r.pitch || 0, roll: r.roll || 0 }; }
    const c = Math.cos(where.yaw), n = Math.sin(where.yaw), x = where.x + n * p.f + c * p.s, z = where.z + c * p.f - n * p.s; return { x, z, y: grounded(q, p.a, x, z) + p.up, yaw: where.yaw + p.turn, pitch: 0, roll: 0 };
  }
  const travel = (q, p, from, to, k, speed) => {       // somebody on the way to or from its place
    const far = Math.hypot(to.f - from.f, to.s - from.s), u = clamp((q.t - .1) / Math.max(.3, p.need - .3)); q.cue.set(q.t, q.t); if (far > .06) q.cue.path(p, [[0, from.f, from.s], [.1, from.f, from.s], [Math.max(.4, p.need - .3), to.f, to.s], [99, to.f, to.s]]); else { p.f = to.f; p.s = to.s; p.turn = from.turn; } p.turn = from.turn + wrap(p.turn - from.turn) * smooth(0, .4, q.t); p.turn += wrap(to.turn - p.turn) * smooth(far > .06 ? p.need - .45 : .05, p.need, q.t); if (q.act.air || q.act.fixed) { p.up += from.up + (to.up - from.up) * smooth(0, 1, u); p.st.fly = p.st.air = 1; } else p.up += from.up + (to.up - from.up) * smooth(.6, 1, u);
  };
  // One of two that fly together comes from its own place on the round, and goes back there
  const between = (p, q, k) => ({ x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k, z: p.z + (q.z - p.z) * k, yaw: p.yaw + wrap(q.yaw - p.yaw) * k, pitch: (p.pitch || 0) + ((q.pitch || 0) - (p.pitch || 0)) * k, roll: (p.roll || 0) + ((q.roll || 0) - (p.roll || 0)) * k });
  function step(q, dt, look) {
    if (q.trip) return go(q, dt); q.was = q.t; q.t += dt; q.frame = (q.frame || 0) + 1; const { act, actors, where } = q; let { ps } = q; for (const p of actors) { rest(p); p.arc = p.high = p.dir = p.swing = 0; p.ride = p.blend = undefined; p.slow = 1; p.freeze = p.go = false; } if (q.moment) eris(q);
    if (q.phase === 'come') {
      if (act.at === 'pool' || act.at === 'trunk' && ps.length > 1) { q.cue.start = where.start; q.cue.radius = where.radius; q.cue.set(0, 0); act.play(0, q.cue, ...actors); }
      for (const p of ps) { if (act.ride) { p.ride = p.lag + q.t; if (rideOf(q, p)) p.blend = between(p.a.ride(q.t), q.a.ride(p.ride), smooth(.1, p.need - .2, q.t)); } else if (act.at === 'trunk') { if (p.off) { const k = smooth(.1, p.need - .2, q.t), dx = p.arc - p.off[0], dy = p.high - p.off[1]; p.arc = p.off[0] + dx * k; p.high = p.off[1] + dy * k; if (k < .97) { p.dir = Math.atan2(dx, dy); p.go = true; } } } else if (act.at !== 'pool') travel(q, p, p.from, p.goal); }
      if (q.t >= q.come) { for (const p of ps) place(q, p, dt); if (act.ride) for (const p of ps) p.a.skip?.(q.t); q.phase = 'play'; q.t = 0; q.was = -1; return; }
    } else if (q.phase === 'play') {
      q.cue.start = where.start; q.cue.radius = where.radius; for (const p of ps) p.now = p.time; q.cue.set(q.t, q.was); act.play(Math.min(q.t, act.sec), q.cue, ...actors); const [from, to] = keyOf(act); if (q.moment) { if (!q.told && q.t > act.sec * .4) { q.told = true; q.then?.(q.a); } } else { if (q.t > from && q.t <= to) { q.all += dt; if (look?.(q)) q.seen += dt; } if (!q.done && q.t > to) { q.done = true; if (q.seen > (to - from) * .7) q.good = true; } }
      if (q.t >= act.sec) { q.phase = 'go'; q.t = 0; for (const p of ps) { const o = stand(q, p); p.last = o; p.pace = { x: (o.x - p.x) / Math.max(dt, .001), z: (o.z - p.z) / Math.max(dt, .001) }; p.from = { f: p.f, s: p.s, up: p.up, turn: p.turn }; p.end = p.ride; p.goal = homing(q, p) ? p.home : p.from; p.need = clamp(Math.hypot(p.goal.f - p.f, p.goal.s - p.s) / 1.6, 1.6, 6) + .6; } finish(q); return; }
    } else { let left = 0; for (const p of ps) { left = Math.max(left, p.need); if (act.ride) { const { last, pace } = p, t = Math.min(q.t, 1.5); p.ride = p.end; p.blend = between({ ...last, x: last.x + pace.x * t, z: last.z + pace.z * t }, p.a.ride(q.t), smooth(0, p.need, q.t)); } else travel(q, p, p.from, p.goal); } if (q.t > left) { if (act.ride) for (const p of ps) p.ride = q.t; drop(q); return; } }
    for (const p of ps) place(q, p, dt); for (const [key, m] of q.props) if (m.live !== q.frame) { q.props.delete(key); give(m.kind, m); }
  }
  function place(q, p, dt) {
    const { a } = p, o = stand(q, p), { g } = a, v = p.still ? 0 : Math.min(4, Math.hypot(o.x - p.x, o.z - p.z) / Math.max(dt, .001)); p.v = (p.v || 0) + (v - (p.v || 0)) * Math.min(1, dt * 9); if (p.v < .05) p.v = 0; p.walked += p.v * dt; p.x = o.x; p.z = o.z; if (!p.freeze) p.time += dt * p.slow;
    if (p.head) { p.head.rotation.x -= p.nod[0]; p.head.rotation.y -= p.nod[1]; p.head.rotation.z -= p.nod[2]; } g.rotation.x = 0; const state = Object.assign({}, CALM, { swim: a.swim, wake: a.wake, friend: a.friend, seed: a.seed, size: p.size }, p.st, { v: p.v, walked: p.walked }); if (p.go) state.v = 1; const pt = p.id === 'emberfly' && p.st.seed === 0 ? q.t : p.time; a.pose(pt, state.v, state);
    if (p.head) { p.nod = [p.hp, p.hy, p.hr]; p.head.rotation.x += p.hp; p.head.rotation.y += p.hy; p.head.rotation.z += p.hr; }
    if (a.trunk && q.act.at === 'trunk') { p.u = p.u0 + p.arc / a.trunk.r; p.y = p.y0 + p.high; a.put(p.u, p.y, p.dir, p.swing); o.x = g.position.x; o.y = p.y; o.z = g.position.z; g.scale.setScalar(p.size); }
    else {
      let up = 0, side = 0; const r = .4 * p.size, { rise } = q.where; if (rise && p.up < .15 && q.phase === 'play') { const s = Math.sin(o.yaw) * .1, c = Math.cos(o.yaw) * .1; up = clamp(-Math.atan2(rise(o.x + s, o.z + c) - rise(o.x - s, o.z - c), .2) * .6, -.5, .5); side = clamp(Math.atan2(rise(o.x + c, o.z - s) - rise(o.x - c, o.z + s), .2) * .6, -.5, .5); } else if (!q.act.air && !q.act.fixed && !q.act.keep && !q.act.ride && p.up < .15 && r > .15 && q.act.at !== 'pool' && DRAFT[p.id] === undefined) { const s = Math.sin(o.yaw) * r, c = Math.cos(o.yaw) * r; up = -Math.atan2(under(q, o.x + s, o.z + c) - under(q, o.x - s, o.z - c), r * 2) * .8; side = Math.atan2(under(q, o.x + c, o.z - s) - under(q, o.x - c, o.z + s), r * 2) * .8; if (Math.abs(up) > .5) up = 0; if (Math.abs(side) > .5) side = 0; }
      p.up_ = (p.up_ || 0) + (up - (p.up_ || 0)) * Math.min(1, dt * 7); p.side_ = (p.side_ || 0) + (side - (p.side_ || 0)) * Math.min(1, dt * 7); g.rotation.order = 'YXZ'; g.position.set(o.x, o.y, o.z); g.rotation.x += p.pitch + o.pitch + p.up_; g.rotation.y = o.yaw; g.rotation.z = p.roll + o.roll + p.side_; g.scale.set(p.size * p.sx, p.size * p.sy * p.tall, p.size * p.sz);
    }
    g.visible = !p.gone; dim(p, p.dim); g.updateMatrixWorld(true); if (!a.critter) { a.x = o.x; a.y = o.y; a.z = o.z; a.yaw = o.yaw; a.v = 0; a.walked = p.walked; } if (a.target) Object.assign(a.target, { x: o.x, y: o.y + p.lift, z: o.z });
  }
  // Everybody goes back to what they were doing
  function loose(p) { light(p); if (p.head) { p.head.rotation.x -= p.nod[0]; p.head.rotation.y -= p.nod[1]; p.head.rotation.z -= p.nod[2]; p.nod = [0, 0, 0]; } const { g } = p.a; if (g.scale) g.scale.setScalar(p.size); g.visible = true; }
  function giveBack(q, p) {
    const { a } = p; loose(p); const { g } = a; if (g.position && a.life) { Object.assign(a.life, { yaw: a.yaw, v: 0, pitch: 0, roll: 0, squash: 0, speed: 0, hop: 0, see: 0 }); }
    g.rotation.x = g.rotation.z = 0; if (!a.critter) { a.ease = { x: g.position.x, y: g.position.y, z: g.position.z, yaw: g.rotation.y, t: 0 }; a.tx = a.fx = a.hx = a.x; a.tz = a.fz = a.hz = a.z; a.v = 0; a.hop = 0; a.wait = Math.max(a.wait || 0, 1.5); a.down = false; if (a.cx !== undefined) { a.cx = a.x; a.cz = a.z; } if (a.way === 'flock' && (q.act.air || q.trip || q.moment)) { a.up = true; a.vx = a.vz = 0; a.perch = null; } } if (q.act.ride) a.skip?.(p.ride ?? p.end ?? p.lag ?? 0); a.released?.(p); a.play = null; a.rested = clock + 5 + rnd() * 8;
  }
  // Takes an animal out of what it is in, to go straight on with something else
  function unhook(a) { const q = a.play, p = q.ps.find(p => p.a === a); if (p) loose(p); q.ps = q.ps.filter(o => o !== p); a.play = null; if (!q.ps.length) drop(q); }
  // Those that live on a round or a perch of their own go back to it first
  const homing = (q, p) => p.a.critter && !p.a.away && !p.a.released && (!q.act.ride || rideOf(q, p)) && q.act.at !== 'trunk';
  // Whoever came from far off goes all the way back. Weather guests and flocks have no place of their own and stay.
  const settled = a => !a.away || !a.critter && (!!a.kind && a.way !== 'nest' || a.way === 'flock') || a.on === false && !a.critter;
  function dismiss(q, p) { const { a } = p; if (settled(a) || a.call || a.treat || a.hurt || busy(a)) { a.away = null; giveBack(q, p); } else { loose(p); a.play = null; travelTo(a, a.away, { home: true }); } }
  function finish(q) { const stay = new Set(q.ps.filter(p => homing(q, p))); for (const p of [...q.ps]) if (!stay.has(p)) dismiss(q, p); q.ps = q.ps.filter(p => stay.has(p)); if (!q.ps.length) drop(q); }
  // now: at once, wherever they are
  function drop(q, now) { const i = on.indexOf(q); if (i >= 0) on.splice(i, 1); q.over = true; const { ps } = q; q.ps = []; for (const p of ps) { const { a } = p; if (now && a.away) { if (!settled(a)) { Object.assign(a.g.position, { x: a.away.x, y: a.away.y, z: a.away.z }); if (!a.critter) Object.assign(a, { x: a.away.x, y: a.away.y, z: a.away.z }); Object.assign(p, { x: a.away.x, z: a.away.z }); if (a.target) Object.assign(a.target, { x: a.away.x, y: a.away.y + p.lift, z: a.away.z }); } a.away = null; giveBack(q, p); } else dismiss(q, p); } for (const [, m] of q.props) give(m.kind, m); q.props.clear(); }

  // --- From one place to another, on foot around what stands in the way or through the air. `away` keeps where an animal came from, until it is back there.
  // to: { x, y, z }, or a function that says so again when ERIS has moved on. stop: how close is close enough. then(a, left): it is there, or as close as it gets. hold: it waits there for this animal.
  function travelTo(a, to, { stop = .5, then, hold, home, called } = {}) {
    if (a.play) unhook(a); const at = a.g.position, air = home ? FLIES.includes(a.id) : flies(a), q = { trip: true, a, id: a.id, line: 'trip', act: { air }, where: { x: 0, y: air ? 0 : at.y, z: 0, yaw: 0 }, t: 0, was: 0, phase: 'trip', props: new Map(), ps: [], close: [], to, stop, then, hold, home, called, wait: on.filter(q => q.trip && !q.legs).length * .15 }; a.away ||= { x: at.x, y: at.y, z: at.z };
    const p = actor(q, a, {}, 0); q.ps = q.actors = [p]; q.face = a.yaw ?? a.g.rotation.y; q.y = at.y; q.local = (x, z) => ({ f: z, s: x });
    q.cue = makeCue({ world: (f, s, up) => ({ x: s, y: q.y + up, z: f }), on: (p, f, s, up) => { const c = Math.cos(p.turn), n = Math.sin(p.turn); return { x: p.s + n * f + c * s, y: (air ? 0 : q.y) + p.up + up, z: p.f + c * f - n * s }; }, mouth: p => ({ x: p.s, y: q.y, z: p.f }), prop: (name, i, place, o) => { const key = `${name}:${i}`; let m = q.props.get(key); if (!m) q.props.set(key, m = Object.assign(get(name), { kind: name })); m.position.set(place.x, place.y, place.z); m.rotation.set(0, 0, 0); m.scale.setScalar(o.size ?? 1); m.visible = true; if (m.own) m.material.opacity = m.own; } });
    a.play = q; on.push(q); return q;
  }
  const lineOf = pts => { const legs = []; let far = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z); if (d > .01) legs.push({ p: pts[i - 1], q: pts[i], from: far, d }); far += d; } return { legs, far }; };
  const mark = q => q.hold ? q.hold.g.position : body;       // who it is on its way to
  function plan(q) {
    const { a } = q, g = a.g.position, from = { x: g.x, y: g.y, z: g.z }, to = typeof q.to === 'function' ? q.to() : q.to; q.aim = { x: mark(q).x, z: mark(q).z }; q.gone = 0; q.tries = (q.tries || 0) + 1; if (!to) { q.legs = []; q.far = 0; q.left = 99; return; } q.goal = to;
    if (q.act.air) {
      let end = to; const d = Math.hypot(to.x - from.x, to.z - from.z, to.y - from.y); if (q.stop > 1 && d > 0) { const k = Math.max(0, 1 - q.stop / d); end = { x: from.x + (to.x - from.x) * k, y: to.y, z: from.z + (to.z - from.z) * k }; } Object.assign(q, lineOf([from, end])); q.y0 = from.y; q.y1 = end.y; q.left = 0;
      let up = Math.min(2.5, q.far * .12); for (let i = 1; i < 14 && q.far > 3; i++) { const k = i / 14, x = from.x + (end.x - from.x) * k, z = from.z + (end.z - from.z) * k; let top = Math.max(height(x, z), wet(x, z)); for (const s of solids) if (covers(s, x, z, .5)) top = Math.max(top, topAt(s, x, z) + (s.whole > .42 ? 1 + s.whole : 0)); up = Math.max(up, (top + .6 - from.y - (end.y - from.y) * k) / Math.sin(k * PI)); } q.arc = Math.min(a.id === 'drifteel' ? 1.5 : 9, up); return;
    }
    const way = findWay(from, to, { height, wet, solids, draft: DRAFT[a.id] === undefined ? null : DRAFT[a.id] * (a.size || 1), wade: a.id === 'heron' || a.id === 'tidestilt' ? .75 : .3, pad: Math.min(.5, .22 + .16 * (a.size || 1)), stop: q.stop, keep: q.called ? body : null }); Object.assign(q, lineOf(way.pts)); q.left = way.left;
    const xs = way.pts.map(p => p.x), zs = way.pts.map(p => p.z), lo = [Math.min(...xs) - 2, Math.min(...zs) - 2], hi = [Math.max(...xs) + 2, Math.max(...zs) + 2]; q.close = solids.filter(s => { if (s.off) return false; const r = s.r || Math.hypot(s.hx, s.hz); return s.x + r > lo[0] && s.x - r < hi[0] && s.z + r > lo[1] && s.z - r < hi[1]; });
  }
  function go(q, dt) {
    q.was = q.t; q.t += dt; const [p] = q.ps, { a } = p, g = a.g.position, air = q.act.air; rest(p); p.slow = 1; p.freeze = p.go = false; q.cue.set(q.t, q.was); if (!q.legs && (q.wait -= dt) < 0) plan(q);
    // That one has walked on: it looks for a new way there, but not for ever
    if (q.legs && typeof q.to === 'function' && q.tries < 6 && !q.there && Math.hypot(mark(q).x - q.aim.x, mark(q).z - q.aim.z) > 2.5) { plan(q); q.y = g.y; }
    const far = q.far ?? 0, left = Math.max(0, far - (q.gone || 0)), seen = Math.hypot(g.x - body.x, g.z - body.z) < 26 && ((q.look = (q.look ?? 0) - dt) < 0 ? (q.look = .4, q.seen = sight(a.target || g)) : q.seen), base = air ? 3.2 : (SPEED[a.id] || 1.25) * (q.called ? 1.8 : 1.1), top = (seen ? base : base * 3) * (air ? smooth(0, 1, q.t) : 1), v = q.legs && !q.there ? Math.min(top, .35 + left * 1.8) : 0;
    q.v = (q.v || 0) + (v - (q.v || 0)) * Math.min(1, dt * 5); q.gone = Math.min(far, (q.gone || 0) + q.v * dt); let d = q.gone; const stride = STRIDE[a.id]; p.f = g.z; p.s = g.x;
    if (stride && !air) { const n = Math.floor(d / stride), k = clamp((d / stride - n) / .8); p.still = true; if (q.gone < far && d > 0) q.cue.hop(p, k); d = Math.min(far, (n + k) * stride); }
    const legs = q.legs || [], leg = legs.find(l => d <= l.from + l.d) || legs[legs.length - 1]; if (leg) { const k = clamp((d - leg.from) / leg.d); p.s = leg.p.x + (leg.q.x - leg.p.x) * k; p.f = leg.p.z + (leg.q.z - leg.p.z) * k; if (!q.there) q.face += wrap(Math.atan2(leg.q.x - leg.p.x, leg.q.z - leg.p.z) + (SIDEWAYS.includes(a.id) ? PI / 2 : 0) - q.face) * (1 - Math.exp(-dt * 6)); }
    if (q.there && q.hold) { const h = q.hold.g.position; q.face += wrap(Math.atan2(h.x - p.s, h.z - p.f) - q.face) * (1 - Math.exp(-dt * 3)); } p.turn = q.face;
    if (air) { const k = far ? clamp(q.gone / far) : 1; q.y = q.legs ? q.y0 + (q.y1 - q.y0) * smooth(0, 1, k) + Math.sin(k * PI) * q.arc : g.y; p.up += q.y; p.st.fly = p.st.air = q.there ? 0 : 1; }
    else { q.where.y = q.base ?? g.y; const y = q.base = grounded(q, a, p.s, p.f); q.y += (y - q.y) * (1 - Math.exp(-dt * 12)); p.up += q.y - y; }
    if (a.id === 'dripnewt') q.cue.put('bubble', 0, q.cue.O(p, 0, 0, .06), { size: .9 }); place(q, p, dt);
    if (q.there) { if (q.hold) a.play.holding = q.hold; return; } const late = q.called && q.t > CALLED;
    if (q.legs && (q.gone >= far - .02 || late)) { q.there = true; if (q.home) { on.splice(on.indexOf(q), 1); q.over = true; q.ps = []; for (const [, m] of q.props) give(m.kind, m); q.props.clear(); if (a.critter && q.left > .1) { g.set(a.away.x, a.away.y, a.away.z); p.x = g.x; p.z = g.z; } a.away = null; giveBack(q, p); } else q.then?.(a, late ? 99 : q.left); }
  }

  // --- A scene for which somebody has to come from further off. One at a time, and not too often.
  function invite(a, line, { act, out, who }) {
    if (party || clock < rest0 || a.alone > clock || a.critter || act.ride || act.at === 'trunk') return false; const list = []; for (const m of out) { const near = animals.filter(o => fits0(o, m, a) && !who.includes(o) && !list.includes(o) && ready(o) && !o.aloft && dist(o.g.position, a.g.position) < BRING).sort((x, y) => dist(x.g.position, a.g.position) - dist(y.g.position, a.g.position))[0]; if (!near) return false; list.push(near); }
    party = { a, line, t: 0, list, left: list.length }; rest0 = clock + PARTY; for (const o of list) travelTo(o, () => a.g.position, { stop: 2.6, hold: a, then(o, left) { if (!party || party.a !== a) return; if (left > 5) { party.t = 1e3; a.alone = clock + 180; } else party.left--; } }); return true;
  }
  function gather(dt) {
    const { a, line, list } = party; party.t += dt; if (party.left <= 0 && ready(a) && !(party.again > clock)) { party.again = clock + 1.5; const q = start(a, [line], true); if (q) { end(); return; } }
    if (party.t > 60 || a.on === false || Math.hypot(a.g.position.x - body.x, a.g.position.z - body.z) > FAR) end(); function end() { party = null; rest0 = clock + PARTY + rnd() * 10; for (const o of list) if (o.play?.trip && !o.play.home) drop(o.play); }
  }

  // --- Called or greeted by ERIS: it comes over, plays its moment and goes home
  // A spot next to ERIS with room for it, on the side it comes from
  function beside(a, { gap, air }) {
    const g = a.g.position, yaw = Math.atan2(g.x - body.x, g.z - body.z), pad = .2 + .15 * (a.size || 1); for (const w of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.3, -2.3, PI]) {
      const x = body.x + Math.sin(yaw + w) * gap, z = body.z + Math.cos(yaw + w) * gap; if (air) { const y = Math.max(body.y + 1.15, height(x, z) + .7); if (!solids.some(s => covers(s, x, z, pad) && topAt(s, x, z) > y - .3 && s.y0 < y + .5)) return { x, y, z }; continue; }
      const draft = DRAFT[a.id], ground = floor(x, z, body.y + .3), sea = wet(x, z), y = draft === undefined ? ground : Math.max(ground, sea - draft * (a.size || 1)); if (y < -40 || Math.abs(y - body.y) > 1.2 || draft === undefined && sea - ground > .3 || solids.some(s => covers(s, x, z, pad) && topAt(s, x, z) > y + .35 && s.y0 < y + .8)) continue; return { x, y, z };
    } return null;
  }
  function moment(a, then) {
    const act = MOMENTS[a.id], g = a.g.position, to = Math.atan2(body.x - g.x, body.z - g.z), where = { x: g.x, y: g.y, z: g.z, yaw: to };
    if (act.at === 'trunk') { const { trunk } = a, u = trunk.u(), y = trunk.y(); let arc = wrap(Math.atan2(body.x - trunk.x, body.z - trunk.z) - u) * trunk.r, high = clamp(body.y + 1.3 - y, -9, 9), ok = false; for (let n = 0; n < 6 && !ok; n++) { ok = true; for (let k = .1; k <= 1.001; k += .1) ok &&= trunk.ok(u + arc * k / trunk.r, y + high * k); if (!ok) { arc *= .6; high *= .6; } } if (!ok) arc = high = 0; where.yaw = 0; where.lead = { arc, high, sec: clamp(Math.hypot(arc, high) / 2, .6, 5) }; }
    else if (act.at === 'pool') { const { pool } = a, start = pool.start(), w = wrap(Math.atan2(pool.z - body.z, body.x - pool.x) - start); Object.assign(where, { x: pool.x, z: pool.z, yaw: PI / 2, start, radius: pool.radius, lead: { w, sec: clamp(Math.abs(w) * 1.6, .6, 5) } }); }
    else if (act.keep && act.fixed) where.yaw = a.yaw ?? a.g.rotation.y; else if (a.within) where.tight = ![.3, .6].every(d => a.within(g.x + Math.sin(to) * d, g.z + Math.cos(to) * d)); else if (!act.air && !act.fixed) where.y = Math.max(floor(g.x, g.z, g.y + .3), DRAFT[a.id] === undefined ? -99 : wet(g.x, g.z) - DRAFT[a.id]);
    if (a.play) unhook(a); const q = begin(a, 'moment', act, where); if (q) q.then = then; return q;
  }
  const stays = a => { const m = MOMENTS[a.id]; return !!(m.at || m.fixed); };
  // Can it be called or greeted right now? Not while it is busy with ERIS already, and those on a perch or a round of their own finish their scene first.
  const can = a => !!a && !!MOMENTS[a.id] && a.on !== false && a.target?.on !== false && a.g.visible && (a.show ?? 1) > .9 && !a.hurt && !a.leg && !(a.visit && a.id !== 'cloudwhale') && !a.duty && !busy(a) && !(a.play && (a.play.moment || a.play.called || a.critter && !a.play.trip));
  // here: it stays where it is, because ERIS has come to it
  function visit(a, then, here) {
    if (!can(a)) return false; if (a.play && !a.play.trip) { const away = a.away, q = a.play; unhook(a); if (q.ps.length) drop(q); a.away = away; } if (here || stays(a)) return !!moment(a, then); const act = MOMENTS[a.id];
    travelTo(a, () => beside(a, act), { called: true, stop: .5, then: a => { if (Math.hypot(a.g.position.x - body.x, a.g.position.z - body.z) < FAR) moment(a, then); else drop(a.play); } }); return true;
  }

  // --- Who acts, and what
  const ready = a => !a.play && !a.away && a.on !== false && a.target?.on !== false && (a.show ?? 1) > .9 && a.g.visible && !a.call && !a.treat && !a.near && !a.hurt && !(a.scare > 0) && !(a.fury > .05) && !a.leg && !(a.id === 'hushowl' && a.fly > 0) && !a.duty && !(a.id === 'anchorback' && a.hold > .1) && !(a.id === 'gardenback' && a.sleep > .1) && !busy(a);
  const canDo = (a, act, line) => !(act.only && !act.only(a)) && !(a.id === 'slumberback' && line !== 1 && a.wake < .9) && (act.air || act.keep || act.fixed || !(a.aloft && a.y - height(a.x, a.z) > .3));
  function start(a, lines, eager) { for (const line of lines) { const act = ACTS[a.id]?.[line]; if (!act || !canDo(a, act, line)) continue; if (act.set) { const q = toSet(a, line, act, eager); if (q) return q; continue; } lacking = null; const where = site(a, act, eager), q = where && begin(a, line, act, where); if (q) return q; if (lacking && eager && invite(a, line, lacking)) return null; } return null; }

  // --- Lasting things on the planet that scenes need, see sets.js
  const aimed = (id, act) => printOf(act, id, 1), SHOWN = 46, REGROW = .07, usable = s => !(s.no > clock) && wet(s.x, s.z) < s.y + .25 && !on.some(q => q.where.set === s);       // SHOWN: metres at which they are drawn. REGROW: how fast what was eaten comes back
  function layDown() {
    for (let i = solids.length; i--;) if (solids[i].kind === 'set') solids.splice(i, 1); const homes = {}, scenes = [];
    for (const a of animals) { const h = a.homes?.[a.i] || a.home, p = Array.isArray(h) ? { x: h[0], z: h[1] } : h || a.g.position; if (!a.kind && (p.x || p.z)) (homes[a.id] ||= []).push({ x: p.x, z: p.z }); }
    for (const id of new Set(animals.map(a => a.id))) (ACTS[id] || []).forEach((act, line) => { if (act.set) scenes.push({ id, line, act, print: aimed(id, act) }); }); scenes.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : a.line - b.line);
    lasting = placeSets(scenes, { homes, base, edge, height, solids, targets, clear });
    // A chimney on a slope is longer, and goes down into the roof
    for (const s of lasting) { s.parts = s.act.set.parts.map(([name, f, l, up, o]) => { const p = spotOf(s, f, l); if (s.rise) o = { ...o, sy: 1.35 }; return { name, x: p.x, y: (s.rise ? s.rise(p.x, p.z) - .36 : s.act.air || s.act.set.wall ? s.y : height(p.x, p.z)) + up, z: p.z, o, now: { ...o } }; }); for (const [f, l, r, tall] of s.act.set.solid || []) { const p = spotOf(s, f, l), y = s.rise?.(p.x, p.z) ?? s.y; solids.push({ type: 'cyl', kind: 'set', x: p.x, z: p.z, r, y0: y - .5, y1: y + tall }); } }
  }
  // Draws those close enough, and lets go back to normal what no scene is moving
  function dress(dt) {
    if (!lasting) layDown(); for (const s of lasting) {
      const near = dist(s, body) < SHOWN; if (near && !s.g) { s.g = new T.Group(); s.g.name = 'set'; for (const p of s.parts) { p.m = propOf(p.name); p.m.name = 'set'; if (p.o.dim !== undefined) { p.lit = p.m.material; p.m.material = copyOf(p.lit); } s.g.add(p.m); } scene.add(s.g); } if (!s.g) continue; s.g.visible = near; if (!near) continue;
      for (const p of s.parts) {
        const { m, now } = p; if (p.held !== clock) for (const n in now) { const d = (p.o[n] ?? (['size', 'sy', 'thinx'].includes(n) ? 1 : 0)) - now[n]; now[n] += n === 'size' ? Math.sign(d) * Math.min(Math.abs(d), dt * REGROW) : d * (1 - Math.exp(-dt * 3)); }
        const size = Math.max(.001, now.size ?? 1), thin = now.thinx ?? 1; m.visible = size > .012; m.position.set(p.x, p.y, p.z); m.rotation.set(now.pitch || 0, s.yaw + (now.turn || 0), now.roll || 0); m.scale.set(size * thin, size * (now.sy ?? 1), size * thin); if (p.lit) shade(m.material, p.lit, now.dim);
      }
    }
  }
  // A scene at one of them: at once when the animal is there already, or it goes there first, with everybody else that the scene needs
  function toSet(a, line, act, eager) {
    if (!lasting) layDown(); const g = a.g.position, set = lasting.filter(s => s.act === act && usable(s) && dist(s, body) < NEAR && dist(s, body) > 1.5 && Math.abs(s.y - g.y) < (flies(a) ? 16 : 4) && dist(s, g) < 22 * Math.min(1.3, SPEED[a.id] || 1.3)).sort((p, q) => dist(p, g) - dist(q, g))[0]; if (!set) return null;
    const { start } = set.print, where = { x: set.x, y: set.y, z: set.z, yaw: set.yaw, rise: set.rise, print: set.print, set }, at = i => { const p = spotOf(set, start[i].f, start[i].s); return { ...p, y: act.air ? (set.rise?.(p.x, p.z) ?? set.y) + start[i].up : floor(p.x, p.z, set.y + .4) }; };
    if (dist(at(0), g) < (act.air ? 3 : 1.2)) { const q = begin(a, line, act, where); if (q) return q; } if (!eager || outing || party) return null;
    const who = [[a, 0]]; for (const [i, m] of (act.cast || []).entries()) { const o = animals.filter(o => fits0(o, m, a) && !who.some(w => w[0] === o) && ready(o) && (act.air || !o.aloft) && dist(o.g.position, set) < BRING / 2).sort((p, q) => dist(p.g.position, set) - dist(q.g.position, set))[0]; if (o) who.push([o, i + 1]); else if (!m.opt) return null; }
    const me = outing = { a, line, act, where, t: 0, left: who.length, tries: 0, bad: false, list: who.map(w => w[0]) };
    for (const [o, i] of who) travelTo(o, at(i), { stop: .3, hold: i ? a : undefined, then(o, left) { if (outing !== me) return; me.left--; if (left > 1.5) me.bad = true; } }); return a.play;
  }
  function escort(dt) {
    const { a, line, act, where, list } = outing; outing.t += dt; const end = () => { outing = null; for (const o of list) if (o.play?.trip && !o.play.home) drop(o.play); };
    if (outing.bad) { where.set.no = clock + 90; return end(); } if (outing.t > 50 || list.some(o => !o.play?.trip || o.play.home) || dist(a.g.position, body) > FAR || wet(where.x, where.z) > where.y + .25) return end(); if (outing.left > 0) return;
    if (begin(a, line, act, where)) { const deck = lines(a.id), i = deck.indexOf(line); if (i >= 0) deck.splice(i, 1); outing = null; } else if (++outing.tries > 20) end();
  }
  const noise = () => body.hush ? 0 : Math.hypot(body.vx, body.vz);
  function spoiled(q) {       // ERIS is too close or too loud for a wild one, or somebody is called away
    if (q.trip) { const { a } = q; return a.call || a.treat || a.hurt || a.on === false && !a.critter || busy(a); } if (q.moment) return q.a.on === false && !q.a.critter || busy(q.a) || !stays(q.a) && Math.hypot(q.a.g.position.x - body.x, q.a.g.position.z - body.z) > FAR;
    return q.ps.some(p => { const { a } = p; if (a.call || a.treat || a.hurt || a.on === false && !a.critter || busy(a)) return true; const d = Math.hypot(a.g.position.x - body.x, a.g.position.z - body.z, (a.g.position.y - body.y) * .5), n = noise(), kind = KINDS[a.id]; if (a.friend) return false; if (kind) return d < kind.near || n > kind.run && d < kind.loud; return d < 2.4 && n > 1.6 || d < 5.5 && n > 3.4; }) || Math.hypot(q.a.g.position.x - body.x, q.a.g.position.z - body.z) > (WIDE[q.id] || FAR);
  }
  // The lines of a kind in a random order, each of them once before any comes again. One that can't be shown just now keeps its turn.
  const lines = id => { let d = decks.get(id); if (!d?.length) { d = [0, 1, 2]; for (let i = 2; i; i--) { const j = Math.floor(rnd() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } decks.set(id, d); } return d; };
  function some() {
    idle.length = 0; for (const a of animals) if (ACTS[a.id] && !(a.rested > clock) && Math.hypot(a.g.position.x - body.x, a.g.position.z - body.z) < (WIDE[a.id] || NEAR) && ready(a) && a !== party?.a && sight(a.target)) idle.push(a); if (!idle.length) return true;
    const a = pick(idle), deck = lines(a.id), all = [...deck, ...[0, 1, 2].filter(i => !deck.includes(i))], n = a.nextLine || 0, q = start(a, [all[n]], true); a.nextLine = q || n > 1 ? 0 : n + 1; if (q) { const i = deck.indexOf(q.line); if (i >= 0) deck.splice(i, 1); return true; } if (n > 1) a.rested = clock + 3; return false;
  }
  return {
    on, start, ready, step, drop, dress, get sets() { return lasting || []; }, site, floor, height, can, visit, of: t => animals.find(a => a.target === t),
    stop() { party = outing = null; while (on.length) drop(on[0], true); },
    // look(q): does the player see it right now? onSeen(id, line): an observation. calm: nothing is to begin
    update(dt, t, { look, onSeen, calm } = {}) {
      clock = t; for (const q of [...on]) { if (q.over) continue; if (q.phase !== 'go' && spoiled(q)) { drop(q); continue; } step(q, dt, look); if (q.good) { q.good = false; onSeen?.(q.id, q.line); } } if (outing) escort(dt); if (calm) return; if (party) gather(dt); next -= dt;
      if (next < 0) next = on.filter(q => !q.trip && !q.moment).length >= MOST ? 1 : some() ? 1.6 + rnd() * 2.4 : .4;
    },
  };
}
