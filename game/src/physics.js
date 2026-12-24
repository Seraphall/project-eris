// Walking, running and jumping for one upright body. No renderer needed.
import { clamp } from './level.js';
import { heightAt, land } from './land.js';

export const RADIUS = .24, TALL = 1.6, STEP_UP = .34, GRAVITY = 15, JUMP = 5.9, STEEP = 1.05;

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

export const makeBody = (x = 0, z = 0) => ({ x, z, y: floorAt(x, z, 99), vx: 0, vy: 0, vz: 0, grounded: true, coyote: 0, buffer: 0, landed: 0, solids: land.solids });

// wish: { x, z } target velocity in m/s, jump: pressed this frame, hold: jump still held
export function stepBody(b, wish, dt) {
  const grip = b.grounded ? 14 : 4, k = 1 - Math.exp(-grip * dt);
  b.vx += (wish.x - b.vx) * k; b.vz += (wish.z - b.vz) * k;
  b.landed = 0;
  // Hills too steep to climb: lose the uphill part of the movement and slip back
  const e = .3, gx = (heightAt(b.x + e, b.z) - heightAt(b.x - e, b.z)) / (2 * e), gz = (heightAt(b.x, b.z + e) - heightAt(b.x, b.z - e)) / (2 * e), g = Math.hypot(gx, gz);
  const steep = g > STEEP && b.y < heightAt(b.x, b.z) + .1;
  if (steep) { const ux = gx / g, uz = gz / g, up = Math.max(0, b.vx * ux + b.vz * uz) + 1.2; b.vx -= ux * up; b.vz -= uz * up; }

  b.coyote = b.grounded && !steep ? .11 : b.coyote - dt; b.buffer = wish.jump ? .13 : b.buffer - dt;
  if (b.buffer > 0 && b.coyote > 0) { b.vy = JUMP; b.grounded = false; b.coyote = b.buffer = 0; b.jumped = true; }
  b.vy -= GRAVITY * dt * (b.jumped && b.vy > 0 && !wish.hold ? 2.4 : 1);      // letting go early makes a shorter hop

  b.x += b.vx * dt; b.z += b.vz * dt;
  for (let pass = 0; pass < 2; pass++) for (const s of b.solids) {
    if (b.y + TALL < s.y0 || !covers(s, b.x, b.z, RADIUS)) continue;
    if (topAt(s, b.x, b.z) <= b.y + (b.grounded ? STEP_UP : .12)) continue;
    const p = pushOut(b, s); if (!p) continue;
    b.x += p[0]; b.z += p[1]; const d = Math.hypot(...p); if (!d) continue;
    const nx = p[0] / d, nz = p[1] / d, into = b.vx * nx + b.vz * nz; if (into < 0) { b.vx -= nx * into; b.vz -= nz * into; }
  }
  const r = Math.hypot(b.x, b.z); if (r > land.edge) { b.x *= land.edge / r; b.z *= land.edge / r; }

  b.y += b.vy * dt;
  const floor = floorAt(b.x, b.z, b.grounded ? b.y : b.y - STEP_UP + .12 + Math.max(0, -b.vy * dt));
  if (b.vy <= 0 && b.y <= floor + (b.grounded ? .3 : 0) || b.y < floor) {
    if (!b.grounded) b.landed = Math.max(.01, -b.vy);
    b.y = floor; b.vy = 0; b.grounded = true; b.jumped = false;
  } else b.grounded = false;
  return b;
}
