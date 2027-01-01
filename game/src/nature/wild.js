// What the animals of beasts.js do. Each has one way of living, set in worlds.js:
//   wade: hunts in the shallows of a pool and flies to another when it is startled
//   creep, dash, leap, drift: comes out for one kind of weather, close to ERIS, and is gone when that ends
//   nest: moves in on a patch that has been replanted, and can become a friend
//   fierce: stands its ground around its home, warns, and shoves ERIS if it stays close, see danger/temper.js. An animal with `hurt` set never does
//   flock: circles high up and lands every now and then, where it can be scanned
import { mended } from '../mend/rules.js';
import { pose } from '../lively.js';
import ERIS from '../eris.js';
import { clamp, lerp, smooth } from '../level.js';
import { covers } from '../physics.js';
import { sound } from '../sound.js';
import { beastOf } from './beasts.js';
import { KINDS, STRIKE, makeRage } from '../danger/temper.js';

const PITCH = { rootboar: .7, galewarden: 1.6, rimehorn: .8, thunderhare: 2, gateclaw: .6 };       // how deep each hostile animal threatens
const { group } = ERIS, PI = Math.PI, SEEN = 52, any = (a, b) => a + Math.random() * (b - a), turn = (a, want, k) => { const d = want - a.yaw; a.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * k; };
const TALK = { heron: [14, 30, 26], cupsnail: [6, 14, 9], tuftling: [4, 10, 12], ridgeclaw: [6, 13, 20], rootboar: [5, 12, 24], galewarden: [6, 14, 30], rimehorn: [7, 15, 28], thunderhare: [4, 11, 18], gateclaw: [7, 15, 22], mistback: [6, 13, 12], capling: [5, 12, 12], veilswift: [3, 8, 34], sailback: [5, 12, 14], dunepip: [4, 9, 12], foamgull: [4, 11, 44], flurrykin: [4, 9, 14], mosshare: [6, 14, 10], thawgoose: [4, 10, 46], drizzlebell: [4, 10, 14], rootpup: [5, 12, 14], kitefinch: [2, 6, 32], gutterfrog: [3, 8, 16], sillmarten: [5, 12, 13], rooftern: [5, 12, 40] };       // seconds between calls (least, most), and how far they carry

// beasts: from worlds.js. height, surface: the ground and the water on it, in metres. solids: what stands in the way. edge: how far out they go.
// plots: [x, z] of every patch, and grown(i): has it grown over?
export function makeWild(scene, { beasts, height, surface, solids, edge, plots, grown, taken }) {
  const all = [], found = [];
  for (const id in beasts) for (let i = 0; i < beasts[id].n; i++) {
    const { g, pose } = beastOf(id), a = { id, i, key: id + i, g, pose, ...beasts[id], n: 0, seed: i * 3.7 + 1, size: .92 + (i * .37 % 1) * .16, x: 0, y: 0, z: 0, yaw: i * 2.1, v: 0, walked: 0, wait: i, say: any(2, 9), show: 0, on: false, tx: 0, tz: 0, hide: 0, fly: 0, hop: 0, mode: '', t: 0 };
    a.target = { id, a, x: 0, y: 0, z: 0, on: false, live: true }; g.name = id; g.visible = false; scene.add(g); all.push(a); found.push(a.target);
  }
  // Dry, level ground with nothing on it
  const level = (x, z) => { const y = height(x, z); return y > -40 && [[.7, 0], [-.7, 0], [0, .7], [0, -.7]].every(([p, q]) => Math.abs(height(x + p, z + q) - y) < .55); };
  const free = (x, z, pad = .35) => Math.hypot(x, z) < edge && surface(x, z) < height(x, z) + .02 && level(x, z) && !solids.some(s => !s.off && covers(s, x, z, pad)) && !taken(x, z);
  // Somewhere free at a distance from a place, or null
  const near = (c, r0, r1, ok = free, tries = 14) => { for (let i = 0; i < tries; i++) { const w = any(0, 2 * PI), r = any(r0, r1), x = c.x + Math.cos(w) * r, z = c.z + Math.sin(w) * r; if (ok(x, z)) return { x, z }; } return null; };
  const put = (a, p) => { a.x = a.tx = p.x; a.z = a.tz = p.z; a.y = height(a.x, a.z); a.v = 0; }, aim = (a, p) => { if (p) { a.tx = p.x; a.tz = p.z; } };
  // Goes toward its target. Returns how far it still is.
  function walk(a, speed, dt, rate = 5, ok = free) {
    const dx = a.tx - a.x, dz = a.tz - a.z, d = Math.hypot(dx, dz); a.v += ((d > .12 ? Math.min(speed, d * 3) : 0) - a.v) * (1 - Math.exp(-dt * 7)); if (d > .12) turn(a, Math.atan2(dx, dz), 1 - Math.exp(-dt * rate));
    const x = a.x + Math.sin(a.yaw) * a.v * dt, z = a.z + Math.cos(a.yaw) * a.v * dt; if (ok(x, z) || !ok(a.x, a.z) || a.call && a.stuck > .5) { a.x = x; a.z = z; a.walked += a.v * dt; } else { a.v = 0; if (a.call) a.stuck += dt; else { a.tx = a.x; a.tz = a.z; } } return d;
  }
  // Hopping: the same, in jumps with a rest in between. far: metres a jump.
  function hop(a, dt, far, rest, sec = .42) {
    if (a.hop > 0) { a.hop += dt / sec; const k = Math.min(1, a.hop); a.x = lerp(a.fx, a.hx, k); a.z = lerp(a.fz, a.hz, k); if (a.hop >= 1) { a.hop = 0; a.pause = rest * any(.6, 1.4); } return; }
    const dx = a.tx - a.x, dz = a.tz - a.z, d = Math.hypot(dx, dz); a.v = 0; if (d > .12) turn(a, Math.atan2(dx, dz), 1 - Math.exp(-dt * 12)); if ((a.pause = (a.pause || 0) - dt) > 0 || d < .12) return;
    const s = Math.min(1, far / d), x = a.x + dx * s, z = a.z + dz * s; if (!free(x, z, .2) && free(a.x, a.z, .2) && !a.call) { a.tx = a.x; a.tz = a.z; return; } Object.assign(a, { fx: a.x, fz: a.z, hx: x, hz: z, hop: .01 });
  }

  // --- Each way of living. They set x, z, yaw, show (0 gone to 1 there), and `lift`, metres above the ground
  const WAYS = {
    wade(a, dt, c) {
      const deep = (x, z) => surface(x, z) - height(x, z), ok = (x, z) => { const d = deep(x, z); return d > .12 && d < .7; }, pools = a.pools.filter(p => deep(p.x, p.z) > .7 && !all.some(b => b !== a && b.id === a.id && b.pool === p)); a.show = a.pool ? 1 : 0;
      if (!a.pool) { const p = pools[a.i % (pools.length || 1)], q = p && near(p, p.r - 2.6, p.r + .3, ok, 30); if (q) { a.pool = p; put(a, q); a.wait = 2; } return; }
      if (a.leg) {      // in the air, from one bank to another
        const l = a.leg; l.t += dt / l.sec; const k = smooth(0, 1, l.t), px = a.x, pz = a.z; a.x = lerp(l.x0, l.x1, k); a.z = lerp(l.z0, l.z1, k); a.lift = Math.sin(Math.min(1, l.t) * PI) ** .7 * l.up; a.fly = smooth(0, .12, l.t) * smooth(1, .9, l.t); if (l.t < .97) turn(a, Math.atan2(a.x - px, a.z - pz), 1 - Math.exp(-dt * 6)); a.v = 0; if (l.t >= 1) { a.leg = null; a.lift = 0; a.wait = 3; put(a, a); } return;
      }
      if (c.d < (c.noise > 2.6 ? 6 : 1.5) && c.noise > .3 || deep(a.pool.x, a.pool.z) < .5) {
        const p = pools.length ? pools[Math.floor(any(0, pools.length))] : a.pool, q = near(p, p.r - 2.6, p.r + .3, (x, z) => ok(x, z) && Math.hypot(x - c.body.x, z - c.body.z) > 7, 40); if (q) { const far = Math.hypot(q.x - a.x, q.z - a.z); a.pool = p; a.leg = { t: 0, sec: 1.4 + far / 8, up: 1.5 + Math.min(5, far * .14), x0: a.x, z0: a.z, x1: q.x, z1: q.z }; sound.play(a.id, { at: a, reach: 34 }); return; }
      }
      a.stab = Math.max(0, (a.stab || 0) - dt * 2.4); if (a.wait < 0) { a.wait = any(3, 9); if (Math.random() < .45) { a.stab = 1; sound.play('hop', { at: a, reach: 12 }); } else aim(a, near(a, .6, 2.4, ok)); } walk(a, .45, dt, 2, ok);
    },
    creep(a, dt, c) { if (!guest(a, dt, c, 7, 13, .8)) return; const still = c.d < 2 && c.noise > 1.6; a.hide = clamp(a.hide + (still ? 4 : -.7) * dt); if (a.wait < 0) { a.wait = any(3, 8); aim(a, near(a, 1, 4)); } walk(a, a.hide > .1 ? 0 : a.id === 'cupsnail' ? .16 : .42, dt, 2); },
    dash(a, dt, c) { if (!guest(a, dt, c, 8, 15, 1.2)) return; if (a.wait < 0) { a.wait = any(1.6, 4.5); aim(a, near({ x: a.x + 2, z: a.z + 3 }, 0, 4.5) || near(a, 1, 4)); } if (c.d < 1.8 && c.noise > 1.6 && a.wait < 3) { a.wait = 4; aim(a, near({ x: a.x + c.dx * 4, z: a.z + c.dz * 4 }, 0, 2)); } a.sail = lerp(a.sail ?? 1, a.v > .5 ? 1 : .8, Math.min(1, dt * 5)); walk(a, 3.4, dt, 8); },
    leap(a, dt, c) { if (!guest(a, dt, c, 7, 13, 1.1)) return; if (a.wait < 0) { a.wait = any(2.4, 5); aim(a, near(a, 2, 5)); } if (c.d < 1.7 && c.noise > 1.6 && a.wait < 4) { a.wait = 5; aim(a, near({ x: a.x + c.dx * 4, z: a.z + c.dz * 4 }, 0, 2)); } const was = a.hop; hop(a, dt, 1.25, .16, .6); if (was > 0 && !a.hop) sound.play('step', { ground: a.kind === 'snow' ? 'snow' : 'water', at: a, reach: 12 }); },
    drift(a, dt, c) { if (!guest(a, dt, c, 5, 11, .5)) return; if (a.wait < 0) { a.wait = any(5, 9); aim(a, near(a, 1, 4)); } const dx = a.tx - a.x, dz = a.tz - a.z, d = Math.hypot(dx, dz); if (d > .2) { a.x += dx / d * .4 * dt; a.z += dz / d * .4 * dt; turn(a, Math.atan2(dx, dz), dt); } a.lift = 1.5 + Math.sin(c.t * .5 + a.seed) * .45; },
    // seat: all but the first live beside an old machine, once it runs
    nest(a, dt, c) {
      const seat = a.i ? a.seat : null, homes = seat ? mended.has(seat.id) ? [seat.home ||= [seat.x, seat.z]] : [] : plots.filter(([x, z], i) => grown(i) && surface(x, z) < height(x, z)), want = homes.length > (seat ? 0 : a.i * 2), home = homes[a.i ? homes.length - 1 : 0], rim = seat ? seat.r : 0; a.show = clamp(a.show + (want ? 1 : -1) * dt * .8); if (!want) return; const p = { x: home[0], z: home[1] };
      if (a.home !== home && !a.call) { if (a.home && c.far < 26) { /* it walks over once ERIS is somewhere else */ } else { const q = near(p, .3 + rim, 2.6 + rim); if (q) { a.home = home; put(a, q); } else { a.show = 0; return; } } }
      const jumps = a.gait === 'hop'; if (a.call) {       // called over by ERIS: go to the spot, then turn to face it
        a.hide = clamp(a.hide - dt * 4); a.tx = a.call.x; a.tz = a.call.z; const left = Math.hypot(a.tx - a.x, a.tz - a.z); if (a.near) { a.near = left < .45; a.v *= Math.exp(-dt * 8); turn(a, a.call.yaw, 1 - Math.exp(-dt * 5)); a.hop = 0; } else { if (jumps && left > .5) hop(a, dt, .8 * (a.call.haste || 1), .05, .34); else { a.hop = 0; walk(a, Math.min(1.3 * (a.call.haste || 1), .35 + left * 1.6), dt, 6); } a.near = left < .18 && !a.hop; } return;
      }
      const scared = !a.friend && c.d < (c.noise > 3 ? 4 : 1.5) && c.noise > .4; if (scared && !a.hop) { a.hide = 1; a.sat = 1.6; a.v = 0; } a.sat = (a.sat || 0) - dt; if (a.sat < 0) a.hide = clamp(a.hide - dt * 1.6);
      const out = Math.hypot(a.x - home[0], a.z - home[1]); if (a.wait < 0) { a.wait = any(2.5, 8); aim(a, near(out > 4 + rim ? p : a, .5, out > 4 + rim ? 2.2 + rim : 2.4, (x, z) => free(x, z) && Math.hypot(x - home[0], z - home[1]) < 4.5 + rim)); } if (a.hide > .1) return;
      if (jumps) hop(a, dt, .7, .35, .36); else walk(a, .7, dt); a.down = !a.hop && a.v < .05 && Math.sin(c.t * .4 + a.seed) > .1;
    },
    fierce(a, dt, c) {
      const kind = KINDS[a.id], [hx, hz] = a.homes[a.i], home = { x: hx, z: hz }, roam = a.roam || 3.5; if (surface(hx, hz) > height(hx, hz) + .3) { a.show = Math.max(0, a.show - dt); return; } if (!a.show) { put(a, near(home, 0, roam * .7, free, 40) || home); a.show = .02; } a.show = Math.min(1, a.show + dt * 2); a.rage ||= makeRage(kind);
      const does = a.rage.step(dt, { d: Math.hypot(c.far, (a.y - c.body.y) * 2), noise: c.noise, hush: c.body.hush, fed: a.friend || a.hurt || !!a.call, can: !c.safe }), { mode } = a.rage; a.fury = a.rage.rage; a.lash = mode === 'strike' ? Math.sin(Math.min(1, a.rage.t / STRIKE) * PI) : 0;
      const face = () => turn(a, Math.atan2(-c.dx, -c.dz), 1 - Math.exp(-dt * 7));
      if (does === 'warn') { sound.play('threat', { at: a, reach: 26, pitch: PITCH[a.id] || 1 }); c.onThreat?.(a); }
      if (does === 'strike') { const far = Math.min(kind.lunge, Math.max(0, c.far - 1)); sound.play('lash', { at: a, reach: 26 }); Object.assign(a, { fx: a.x, fz: a.z, hx: a.x - c.dx * far, hz: a.z - c.dz * far }); if (!free(a.hx, a.hz)) { a.hx = a.x; a.hz = a.z; } }
      if (mode === 'strike') { const k = smooth(0, 1, a.rage.t / STRIKE); a.x = lerp(a.fx, a.hx, k); a.z = lerp(a.fz, a.hz, k); a.v = 0; face(); return; }
      if (does === 'land' && c.far < kind.hits && Math.abs(a.y - c.body.y) < 1.4) c.onHit?.(a, kind, -c.dx, -c.dz);
      if (a.call) {       // it comes for the treat, step by step, and sooner when a calming partner is there
        a.tx = a.call.x; a.tz = a.call.z; const left = Math.hypot(a.tx - a.x, a.tz - a.z); if (a.near) { a.near = left < .45; a.v *= Math.exp(-dt * 8); turn(a, a.call.yaw, 1 - Math.exp(-dt * 5)); } else { walk(a, Math.min((a.friend || c.body.hush ? 1.7 : 1) * (a.call.haste || 1), .35 + left * 1.6), dt, 5); a.near = left < .2; } return;
      }
      if (mode !== 'calm') { a.v *= Math.exp(-dt * 9); face(); return; }
      if (a.wait < 0) { a.wait = any(4, 9); aim(a, near(home, 0, roam)); } walk(a, .55, dt, 2.5);
    },
    flock(a, dt, c) {
      const f = flocks[a.id]; if (!f.on) { a.show = Math.max(0, a.show - dt); return; } const T = c.t + a.seed, spin = c.t * f.spin + a.i * 2 * PI / f.n; a.show = Math.min(1, a.show + dt * .7);
      if (f.mode === 'land' && !a.perch) a.perch = near(f.spot, .3, 3.2, free, 24) || { ...f.spot };
      if (f.mode !== 'land') a.perch = null;
      const p = a.perch, X = p ? p.x : f.x + Math.cos(spin) * (f.r + Math.sin(T * .3) * 1.4), Z = p ? p.z : f.z + Math.sin(spin) * (f.r + Math.cos(T * .4) * 1.4), Y = p ? height(p.x, p.z) : f.y + Math.sin(T * .6) * .8;
      if (a.up === undefined || Math.hypot(a.x - f.x, a.z - f.z) > 90) { a.x = X; a.y = Y; a.z = Z; a.up = true; a.vx = a.vz = 0; }
      if (!a.up && !p && a.fly < .01) a.up = true;
      if (a.up) {
        const dx = X - a.x, dy = Y - a.y, dz = Z - a.z, d = Math.hypot(dx, dz), v = p ? clamp(d * .9, .9, 6.5) : clamp(d * 1.6, 2.5, 8.5), k = 1 - Math.exp(-dt * (p ? 3 : 1.7)); a.vx += (dx / (d || 1) * v - a.vx) * k; a.vz += (dz / (d || 1) * v - a.vz) * k; const was = a.yaw;
        a.x += a.vx * dt; a.z += a.vz * dt; a.y += p ? (Y + Math.min(7, d * .5) - a.y) * (1 - Math.exp(-dt * 2.4)) : clamp(dy, -3, 3.2) * dt; if (a.x !== undefined && Math.hypot(a.vx, a.vz) > .3) turn(a, Math.atan2(a.vx, a.vz), 1 - Math.exp(-dt * 5)); a.bank = lerp(a.bank || 0, clamp(-Math.atan2(Math.sin(a.yaw - was), Math.cos(a.yaw - was)) / Math.max(dt, .001) * .5, -.6, .6), Math.min(1, dt * 3));
        a.y = Math.max(a.y, Math.max(height(a.x, a.z), surface(a.x, a.z)) + Math.min(.8, d * .4));       // over the ground on the way down, too
        a.fly = p ? smooth(.15, 1.6, d) : Math.min(1, a.fly + dt * 3); if (p && d < .16) { a.up = false; a.fly = 0; a.y = Y; a.x = a.tx = p.x; a.z = a.tz = p.z; a.v = 0; a.bank = 0; a.wait = any(1, 4); } a.aloft = true;
      } else {
        a.aloft = false; if (c.d < (c.noise > 2.6 ? 4.5 : 1.4) && c.noise > .4 || surface(a.x, a.z) > a.y + .05) f.startle = true; if (a.wait < 0) { a.wait = any(2, 6); aim(a, near(a, .4, 1.4)); } walk(a, .45, dt); a.down = a.v < .06 && Math.sin(T * .5) > -.1; a.y = height(a.x, a.z);
      }
    },
  };
  // Weather animals: up out of the ground when their weather has set in, and always somewhere near ERIS. Returns false while there is none.
  function guest(a, dt, c, r0, r1, pace) {
    const want = c.kind === a.kind && c.k > .35, lost = c.far > 26; if ((!want || lost) && a.show > 0) { a.show = Math.max(0, a.show - dt * pace); if (a.show) return true; a.hide = a.hop = 0; a.v = 0; return false; }
    if (!want) return false; if (a.show === 0) { if ((a.rise = (a.rise ?? a.i * 2.5) - dt) > 0) return false; a.rise = any(.5, 3); const q = near(c.body, r0, r1); if (!q) return false; put(a, q); a.wait = any(1, 3); a.yaw = any(0, 6); }
    a.show = Math.min(1, a.show + dt * pace); return true;
  }
  // A flock decides together
  const flocks = {}; for (const id in beasts) if (beasts[id].way === 'flock') flocks[id] = { n: beasts[id].n, from: beasts[id].from, shore: beasts[id].shore, on: false, mode: 'air', t: any(6, 14), x: 0, z: 0, y: 12, r: 5.5, spin: .85, spot: null, startle: false };
  function lead(f, dt, c) {
    if (!f.on && c.health >= f.from) Object.assign(f, { on: true, x: c.body.x + 26, z: c.body.z - 20, y: c.body.y + 13, w: 0 }); if (!f.on) return; f.w = (f.w || 0) + dt * .06; f.t -= dt;
    const X = f.spot ? f.spot.x : c.body.x + Math.cos(f.w * 2.1) * 15, Z = f.spot ? f.spot.z : c.body.z + Math.sin(f.w * 1.7) * 15 - 5, dx = X - f.x, dz = Z - f.z, d = Math.hypot(dx, dz) || 1, v = Math.min(3.4, d) * dt; f.x += dx / d * v; f.z += dz / d * v; f.y += (Math.max(height(f.x, f.z), surface(f.x, f.z), c.body.y) + 9 - f.y) * Math.min(1, dt * .4);
    if (f.mode === 'land' && (f.t < 0 || f.startle || Math.hypot(f.spot.x - c.body.x, f.spot.z - c.body.z) > 60)) { f.mode = 'air'; f.spot = null; f.t = f.startle ? any(16, 26) : any(20, 36); f.startle = false; } else if (f.mode === 'air' && f.t < 0) { const ok = (x, z) => free(x, z, .8) && free(x + 1.4, z, .3) && free(x - 1.4, z, .3), s = f.shore && near(c.body, 8, 24, (x, z) => ok(x, z) && height(x, z) - surface(x, z) < .5, 60) || near(c.body, 11, 22, ok, 20); if (s) { f.mode = 'land'; f.spot = s; f.t = any(28, 44); f.startle = false; } else f.t = 4; }
  }

  return {
    all, found, flocks,
    // now: { kind, k, health, night, body, t }. kind and k are the weather, and how strong it is.
    update(dt, now) {
      const { body, t } = now, noise = body.hush ? 0 : Math.hypot(body.vx, body.vz); for (const id in flocks) lead(flocks[id], dt, now);
      for (const a of all) {
        if (a.play) continue;       // it is acting something out, see acts/stage.js
        const dx = a.x - body.x, dz = a.z - body.z, far = Math.hypot(dx, dz) || 1, c = { ...now, noise, d: Math.hypot(far, (a.y - body.y) * .5), far, dx: dx / far, dz: dz / far }; a.wait -= dt; if (!a.call) { a.near = false; a.stuck = 0; } a.lift = a.way === 'flock' ? 0 : a.lift || 0;
        WAYS[a.way](a, dt, c); a.on = a.show > .5; const seen = a.show > .01 && far < SEEN; a.g.visible = seen; a.target.on = a.on && seen; if (a.show < .01) { a.target.x = a.x; a.target.z = a.z; continue; }
        if (a.way !== 'flock') { const y = height(a.x, a.z) + a.lift; a.y = Math.abs(y - a.y) > 2.5 ? y : a.y + (y - a.y) * Math.min(1, dt * 12); }
        a.g.position.set(a.x, a.y, a.z); a.g.rotation.set(0, a.yaw, a.bank || 0); a.g.scale.setScalar(a.size * Math.max(.01, smooth(0, 1, a.show))); if (seen) pose(a, dt, t + a.seed, body); Object.assign(a.target, { x: a.x, y: a.y + a.tall * a.size, z: a.z });
        if ((a.say -= dt) < 0 && a.on) { const [least, most, reach] = TALK[a.id]; a.say = any(least, most); if (!a.treat && a.hide < .5) sound.play(a.id, { at: a, reach, pitch: any(.92, 1.08) }); }
      }
    },
  };
}
