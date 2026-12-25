// Walking, running, jumping, and climbing ledges and notched walls, for one upright body. No renderer needed.
import { clamp, lerp, smooth } from './level.js';
import { heightAt, land } from './land.js';

export const RADIUS = .24, TALL = 1.6, STEP_UP = .34, GRAVITY = 15, JUMP = 5.9, STEEP = 1.05;
// The glider: how fast it sinks and flies in metres a second, and how much air it needs under it to open
export const SINK = 1.15, FLY = 6.2, ROOM = .5;
// Under water, with the dive seal: how far the surface is above ERIS's feet when it floats and when swimming begins, and how fast it rises and sinks
export const FLOAT = 1.06, SWIM = 1.02, UP = 2.5, DOWN = 1.7;

const local = (s, x, z) => { const dx = x - s.x, dz = z - s.z, c = Math.cos(s.yaw), n = Math.sin(s.yaw); return [dx * c - dz * n, dx * n + dz * c]; };
export function topAt(s, x, z) {
  if (s.low == null) return s.y1;
  const [lx] = local(s, x, z); return s.low + (s.y1 - s.low) * clamp((lx + s.hx) / (2 * s.hx));
}
// Is a point over the solid's footprint, grown by `pad`?
export function covers(s, x, z, pad = 0) {
  if (s.off) return false;
  if (s.type === 'cyl') return Math.hypot(x - s.x, z - s.z) < s.r + pad;
  const [lx, lz] = local(s, x, z); return Math.abs(lx) < s.hx + pad && Math.abs(lz) < s.hz + pad;
}
// Highest surface under a point that a body with its feet at `feet` can stand on
export function floorAt(x, z, feet, solids = land.solids) {
  let y = heightAt(x, z);
  for (const s of solids) if (covers(s, x, z, .08)) { const t = topAt(s, x, z); if (t <= feet + STEP_UP && t > y) y = t; }
  return y;
}
function pushOut(b, s) {
  if (s.type === 'cyl') {
    const dx = b.x - s.x, dz = b.z - s.z, d = Math.hypot(dx, dz) || 1e-6, over = s.r + RADIUS - d;
    return over > 0 ? [dx / d * over, dz / d * over] : null;
  }
  const [lx, lz] = local(s, b.x, b.z), nx = clamp(lx, -s.hx, s.hx), nz = clamp(lz, -s.hz, s.hz); let ox, oz;
  if (nx === lx && nz === lz) {        // centre is inside: leave by the nearest side
    const px = s.hx - Math.abs(lx), pz = s.hz - Math.abs(lz);
    [ox, oz] = px < pz ? [(px + RADIUS) * (Math.sign(lx) || 1), 0] : [0, (pz + RADIUS) * (Math.sign(lz) || 1)];
  } else {
    const dx = lx - nx, dz = lz - nz, d = Math.hypot(dx, dz); if (d >= RADIUS) return null;
    ox = dx / d * (RADIUS - d); oz = dz / d * (RADIUS - d);
  }
  const c = Math.cos(s.yaw), n = Math.sin(s.yaw); return [ox * c + oz * n, -ox * n + oz * c];
}

// --- Ledges. Solids marked `grab` have edges ERIS can hold. A jump that falls short catches the edge: pushing on climbs up,
// letting go of the controls hangs there, and pulling away drops.
export const HANG = 1.24;                                        // how far the feet hang below the edge
const REACH = 1.32, LOW = .35, INSET = .3, CATCH = .1;          // highest and lowest edge the hands can catch, where the climb ends, and the pause before it starts
const blocked = (solids, but, x, z, from, to) => solids.some(q => q !== but && covers(q, x, z, RADIUS - .02) && topAt(q, x, z) > from && q.y0 < to);
// The edge in front of an airborne body: { s, nx, nz: away from the wall, x, z: on the edge, top }
export function findLedge(b, wish, vx = b.vx, vz = b.vz) {
  for (const s of b.solids) {
    if (!s.grab || s.type !== 'box' || !covers(s, b.x, b.z, RADIUS + .06)) continue;
    const [lx, lz] = local(s, b.x, b.z), alongZ = Math.abs(lx) - s.hx > Math.abs(lz) - s.hz, c = Math.cos(s.yaw), n = Math.sin(s.yaw), world = (x, z) => [x * c + z * n, -x * n + z * c];
    const [nx, nz] = alongZ ? world(Math.sign(lx), 0) : world(0, Math.sign(lz)), push = -(wish.x * nx + wish.z * nz), speed = -(vx * nx + vz * nz);
    if (push < -.1 || !(push > .4 && push > .45 * Math.hypot(wish.x, wish.z)) && !(speed > .8 && speed > .45 * Math.hypot(vx, vz))) continue;       // only when heading for the wall
    const fit = (v, h) => clamp(v, -Math.max(0, h - .2), Math.max(0, h - .2)), ex = alongZ ? Math.sign(lx) * s.hx : fit(lx, s.hx), ez = alongZ ? fit(lz, s.hz) : Math.sign(lz) * s.hz;       // both hands have to fit
    const [ox, oz] = world(ex, ez), x = s.x + ox, z = s.z + oz, top = topAt(s, x, z), lip = top - b.y; if (lip < LOW || lip > REACH) continue;
    const hx = x + nx * RADIUS, hz = z + nz * RADIUS, tx = x - nx * INSET, tz = z - nz * INSET;
    if (top - floorAt(hx, hz, b.y) < .5 || Math.abs(floorAt(tx, tz, top) - top) > .15) continue;       // low enough to step onto, or no floor up there
    if (blocked(b.solids, s, hx, hz, b.y + .12, top + TALL) || blocked(b.solids, s, tx, tz, top + STEP_UP, top + TALL)) continue;
    return { s, nx, nz, x, z, top, half: (alongZ ? s.hz : s.hx) - .25 };
  }
  // The rim of an island can be held too
  const r = land.rim?.(b); if (!r) return null; const push = -(wish.x * r.nx + wish.z * r.nz), speed = -(vx * r.nx + vz * r.nz), lip = r.top - b.y;
  if (push < -.1 || !(push > .4) && !(speed > .8) || lip < LOW || lip > REACH || blocked(b.solids, null, r.x, r.z, r.top + STEP_UP, r.top + TALL)) return null;
  return { ...r, s: { type: 'box', x: r.x, z: r.z, yaw: 0, hx: 1, hz: 1, y0: r.top - 1, y1: r.top } };
}
// --- Notched walls. Boxes marked `climb` have faces a body with grips can hold anywhere: `b.climber` says it has them.
// Pushing on goes up, pulling back goes down, sideways follows the wall, and a jump leaps off. Near the top it becomes a ledge.
const RISE = 1.7, SHUFFLE = 1.2;                                // metres a second, up and sideways
const LEAN = .12;                                               // seconds of pushing before ERIS takes hold from the ground
export function findWall(b, wish) {
  for (const s of b.solids) {
    if (!s.climb || !covers(s, b.x, b.z, RADIUS + .06) || s.y1 - b.y < HANG || b.y + HANG < s.y0) continue;
    const [lx, lz] = local(s, b.x, b.z), alongZ = Math.abs(lx) - s.hx > Math.abs(lz) - s.hz, c = Math.cos(s.yaw), n = Math.sin(s.yaw), world = (x, z) => [x * c + z * n, -x * n + z * c];
    const [nx, nz] = alongZ ? world(Math.sign(lx), 0) : world(0, Math.sign(lz)), push = -(wish.x * nx + wish.z * nz); if (push < .4 || push < .6 * Math.hypot(wish.x, wish.z)) continue;
    const half = (alongZ ? s.hz : s.hx) - .25, u = clamp(alongZ ? lz : lx, -half, half), [ox, oz] = alongZ ? world(Math.sign(lx) * s.hx, u) : world(u, Math.sign(lz) * s.hz);
    return { s, nx, nz, x: s.x + ox, z: s.z + oz, top: s.y1, half, wall: true, went: 0 };
  }
  return null;
}
function stepWall(b, wish, dt) {
  const g = b.grip, s = g.s, push = -(wish.x * g.nx + wish.z * g.nz), side = wish.z * g.nx - wish.x * g.nz, part = v => Math.abs(v) < .35 ? 0 : clamp(v / 1.5, -1, 1); g.t += dt; b.vx = b.vy = b.vz = 0;
  if (wish.jump) { b.grip = null; b.regrab = .3; b.vx = g.nx * 3.2; b.vz = g.nz * 3.2; b.vy = 4.4; b.jumped = true; return b; }
  const free = (x, y, z) => !blocked(b.solids, s, x + g.nx * RADIUS, z + g.nz * RADIUS, y + .12, y + TALL);
  // Sideways, as far as both hands fit
  const at = (g.x - s.x) * -g.nz + (g.z - s.z) * g.nx, to = clamp(at + part(side) * SHUFFLE * dt, -g.half, g.half), x = g.x - g.nz * (to - at), z = g.z + g.nx * (to - at); let moved = 0;
  if (to !== at && free(x, b.y, z)) { g.x = x; g.z = z; moved = Math.abs(to - at); }
  const k = 1 - Math.exp(-18 * dt); b.x += (g.x + g.nx * RADIUS - b.x) * k; b.z += (g.z + g.nz * RADIUS - b.z) * k;
  const up = part(push) * RISE * dt, y = Math.min(b.y + up, g.top - HANG); if (up < 0 || free(g.x, y, g.z)) { moved += Math.abs(y - b.y); b.y = y; } g.went += moved;
  let floor = heightAt(b.x, b.z); for (const q of b.solids) if (q !== s && covers(q, b.x, b.z, RADIUS - .03)) { const t = topAt(q, b.x, b.z); if (t <= b.y + STEP_UP) floor = Math.max(floor, t); }
  if (b.y <= floor + .02 && push < .35) { b.y = floor; b.grip = null; b.regrab = .35; b.grounded = true; b.jumped = false; return b; }       // back on the ground
  b.y = Math.max(b.y, floor);
  // Hands on the edge: climb over it, if there is room up there
  const tx = g.x - g.nx * INSET, tz = g.z - g.nz * INSET; if (b.y >= g.top - HANG - .001 && push > .35 && !blocked(b.solids, s, tx, tz, g.top + STEP_UP, g.top + TALL)) g.wall = false;
  return b;
}
function stepGrip(b, wish, dt) {
  if (b.grip.wall) return stepWall(b, wish, dt);
  const g = b.grip, push = -(wish.x * g.nx + wish.z * g.nz); g.t += dt; b.vx = b.vy = b.vz = 0;
  const letGo = () => { b.grip = null; b.regrab = .35; b.vx = g.nx * .8; b.vz = g.nz * .8; };
  if (!g.climb) {
    if (push < -.4) { if (b.climber && g.s.climb) Object.assign(g, { wall: true, went: g.went || 0 }); else letGo(); return b; }
    const k = 1 - Math.exp(-18 * dt); b.x += (g.x + g.nx * RADIUS - b.x) * k; b.z += (g.z + g.nz * RADIUS - b.z) * k;
    if (g.t > CATCH && push > .4 || wish.jump) { g.climb = 1e-6; g.from = [b.x, b.y, b.z]; g.time = .24 + .2 * (g.top - b.y); return b; }
    if (push > .4) return b;
    let floor = heightAt(b.x, b.z); for (const q of b.solids) if (q !== g.s && covers(q, b.x, b.z, RADIUS - .03)) { const t = topAt(q, b.x, b.z); if (t <= b.y + .12) floor = Math.max(floor, t); }
    b.y += (g.top - HANG - b.y) * (1 - Math.exp(-11 * dt)); if (b.y < floor) { b.y = floor; letGo(); b.vx = b.vz = 0; }       // the ground is close enough to stand on
    return b;
  }
  g.climb = Math.min(1, g.climb + dt / g.time); const up = smooth(0, .66, g.climb), over = smooth(.42, 1, g.climb), [x, y, z] = g.from;       // up first, then over the edge
  b.x = lerp(x, g.x - g.nx * INSET, over); b.z = lerp(z, g.z - g.nz * INSET, over); b.y = lerp(y, g.top, up);
  if (g.climb === 1) { b.grip = null; b.y = floorAt(b.x, b.z, g.top); b.grounded = true; b.jumped = false; b.buffer = 0; const v = Math.min(1.6, Math.max(0, push)); b.vx = -g.nx * v; b.vz = -g.nz * v; }
  return b;
}

export const makeBody = (x = 0, z = 0) => ({ x, z, y: floorAt(x, z, 99), vx: 0, vy: 0, vz: 0, grounded: true, coyote: 0, buffer: 0, landed: 0, grip: null, regrab: 0, climber: false, glider: false, gliding: false, diver: false, swimming: false, safe: { x, z }, trap: null, carry: null, lean: 0, solids: land.solids });

// Where the ground ends in nothing (land.fall), a body that has dropped far enough is carried back up to the last place it stood safely
const CARRY = 1.9;
function stepCarry(b, dt) {
  const c = b.carry, k = Math.min(1, (c.t += dt) / CARRY), over = smooth(.3, .92, k), top = Math.max(c.to.y, c.from[1]) + 2.4; b.vx = b.vy = b.vz = 0; b.grounded = false;
  b.x = lerp(c.from[0], c.to.x, over); b.z = lerp(c.from[2], c.to.z, over); b.y = k < .62 ? lerp(c.from[1], top, smooth(0, .62, k)) : lerp(top, c.to.y + .15, smooth(.62, 1, k)); if (k === 1) b.carry = null; return b;
}
const sturdy = (x, z, y) => [[.8, 0], [-.8, 0], [0, .8], [0, -.8]].every(([dx, dz]) => Math.abs(floorAt(x + dx, z + dz, y + .4) - y) < .6);

// A pit with only steep sides, or a current that turns back on itself, can hold a body for good. Trying to get out of one for a while without footing gets it carried out.
const TRAPPED = 4, ROAM = 2.5;                                 // seconds of trying, and how far it has to get to count as moving on
function trapped(b, wish, loose, dt) {
  if (!loose || b.swimming || b.gliding || b.grip) { b.trap = null; return false; }
  const p = b.trap; if (!p || Math.hypot(b.x - p.x, b.z - p.z, b.y - p.y) > ROAM) { b.trap = { x: b.x, y: b.y, z: b.z, t: 0 }; return false; }
  if (Math.hypot(wish.x, wish.z) > .5) p.t += dt; return p.t > TRAPPED;
}

// wish: { x, z } target velocity in m/s, jump: pressed this frame, hold: jump still held
export function stepBody(b, wish, dt) {
  b.regrab -= dt; if (b.carry) { b.landed = 0; return stepCarry(b, dt); } if (b.grip) { b.gliding = false; b.landed = 0; return stepGrip(b, wish, dt); }
  // With the glider, a jump pressed in the air opens or folds it
  if (b.grounded || !b.glider) b.gliding = false; else if (wish.jump && b.coyote <= 0 && (b.gliding || b.y - floorAt(b.x, b.z, b.y) > ROOM)) { b.gliding = !b.gliding; wish = { ...wish, jump: false }; }
  // Deep water carries a body with a dive seal. Holding jump rises, letting go sinks, and a fresh jump at the surface leaps out.
  const under = land.sea ? land.sea(b.x, b.z) - b.y : -99, swim = b.swimming = !!b.diver && under > SWIM; if (swim) b.gliding = false;
  const aim = Math.hypot(wish.x, wish.z), fast = b.gliding ? aim > .3 ? FLY / Math.max(aim, 3) : 0 : 1, grip = swim && !b.grounded ? 3.4 : b.grounded ? 14 * (land.slick?.(b) ?? 1) : b.gliding ? 1.9 : 4, k = 1 - Math.exp(-grip * dt);
  b.vx += (wish.x * fast - b.vx) * k; b.vz += (wish.z * fast - b.vz) * k;
  b.landed = 0;
  // Hills too steep to climb: lose the uphill part of the movement and slip back
  const here = heightAt(b.x, b.z), high = (x, z) => { const h = heightAt(x, z); return land.fall && h < here - 6 ? here : h; };       // an island's rim is an end, not a slope
  const e = .3, gx = (high(b.x + e, b.z) - high(b.x - e, b.z)) / (2 * e), gz = (high(b.x, b.z + e) - high(b.x, b.z - e)) / (2 * e), g = Math.hypot(gx, gz);
  const steep = g > STEEP && b.y < here + .1;
  if (steep) { const ux = gx / g, uz = gz / g, up = Math.max(0, b.vx * ux + b.vz * uz) + 1.2; b.vx -= ux * up; b.vz -= uz * up; }

  b.coyote = b.grounded && !steep ? .11 : b.coyote - dt; b.buffer = wish.jump ? .13 : b.buffer - dt;
  if (b.buffer > 0 && b.coyote > 0) { b.vy = JUMP; b.grounded = false; b.coyote = b.buffer = 0; b.jumped = true; }
  const G = GRAVITY * (land.pull ? land.pull(b.x, b.z) : 1);
  if (swim && under < 1.6 && wish.jump && !b.grounded) { b.vy = 5.2; b.jumped = true; b.buffer = 0; }
  if (swim && b.vy < 3) { const want = wish.hold ? Math.min(UP, (under - FLOAT) * 6) : -DOWN; b.vy += (want - b.vy) * (1 - Math.exp(-5 * dt)); }
  else if (b.gliding && (b.vy < 1 || land.rise?.(b))) { const lift = land.rise?.(b) || 0; b.vy += ((lift || -SINK) - b.vy) * (1 - Math.exp(-(lift ? 2.6 : 5) * dt)); }
  else b.vy -= G * dt * (b.jumped && b.vy > 0 && !wish.hold ? 2.4 : 1);      // letting go early makes a shorter hop

  const x0 = b.x, z0 = b.z; b.x += b.vx * dt; b.z += b.vz * dt; const vx = b.vx, vz = b.vz;
  for (let pass = 0; pass < 2; pass++) for (const s of b.solids) {
    if (b.y + TALL < s.y0 || !covers(s, b.x, b.z, RADIUS)) continue;
    if (topAt(s, b.x, b.z) <= b.y + (b.grounded ? STEP_UP : .12)) continue;
    const p = pushOut(b, s); if (!p) continue;
    b.x += p[0]; b.z += p[1]; const d = Math.hypot(...p); if (!d) continue;
    const nx = p[0] / d, nz = p[1] / d, into = b.vx * nx + b.vz * nz; if (into < 0) { b.vx -= nx * into; b.vz -= nz * into; }
  }
  const r = Math.hypot(b.x, b.z); if (r > land.edge) { b.x *= land.edge / r; b.z *= land.edge / r; }
  land.keep?.(b, x0, z0); if (b.carry) return b;
  if (land.fall && heightAt(b.x, b.z) > b.y + STEP_UP + .1) { b.x = x0; b.z = z0; b.vx *= .5; b.vz *= .5; }       // the side of an island

  // Near the top of a jump, or falling: catch an edge in front
  const wall = b.regrab <= 0 ? findWall(b, wish) : null; b.lean = wall ? b.lean + dt : 0;       // without grips, `lean` says how long ERIS has been pushing at a wall it can't hold
  if (!b.grounded && b.vy < (swim ? 3 : .8) && b.regrab <= 0 && under < 1.6) { const g = findLedge(b, wish, vx, vz); if (g) { b.grip = { ...g, t: 0, climb: 0 }; b.vx = b.vy = b.vz = 0; return b; } }
  if (wall && b.climber && b.vy < 2.5 && b.lean > (b.grounded ? LEAN : 0)) { b.grip = { ...wall, t: 0, climb: 0 }; b.vx = b.vy = b.vz = b.lean = 0; b.grounded = false; return b; }

  b.y += b.vy * dt;
  const floor = floorAt(b.x, b.z, b.grounded ? b.y : b.y - STEP_UP + .12 + Math.max(0, -b.vy * dt));
  if (b.vy <= 0 && b.y <= floor + (b.grounded ? .3 : 0) || b.y < floor) {
    if (!b.grounded) b.landed = Math.max(.01, -b.vy);
    b.y = floor; b.vy = 0; b.grounded = true; b.jumped = b.gliding = false;
    if (Math.hypot(b.x - b.safe.x, b.z - b.safe.z) > .4 && !steep && sturdy(b.x, b.z, b.y)) b.safe = { x: b.x, y: b.y, z: b.z };
    if (land.sea && under < .8) b.dry = { x: b.x, y: b.y, z: b.z };
  } else b.grounded = false;
  if (trapped(b, wish, steep || !b.grounded, dt)) { const { x, y, z } = b.safe; b.trap = null; b.gliding = false; b.carry = { from: [b.x, b.y, b.z], to: { x, z, y: floorAt(x, z, y ?? 99) }, t: 0 }; }
  if (land.fall && b.y < land.fall) { const { x, z } = b.safe; b.gliding = false; b.carry = { from: [b.x, b.y, b.z], to: { x, z, y: floorAt(x, z, 99) }, t: 0 }; }
  return b;
}
