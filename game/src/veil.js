// Turns what stands between the camera and ERIS see-through. This picks what fades and how much; the materials in kit.js do the fading.
import ERIS from './eris.js';
import { clamp } from './level.js';
import { heightAt, land } from './land.js';
import { covers, topAt } from './physics.js';
import { through } from './sight.js';

const U = ERIS.uniforms, MOST = .75, SLOTS = 4, STEP = .25, NEAR = .9;        // how see-through it gets, how many things can fade at once, how finely to look for them, and how close to the camera anything fades away completely
const canopy = (s, x, y, z) => s.kind === 'tree' && y > s.ground + 2.8 * s.size && y < s.ground + 6.4 * s.size && Math.hypot(x - s.x, z - s.z) < 2.2 * s.size;
const size = s => s.kind === 'tree' ? 2.2 * s.size : s.type === 'cyl' ? s.r : Math.hypot(s.hx, s.hz);

// What is on the way from the camera to ERIS's head, middle or legs. Solids marked `shell` are walls of a room, which land.room takes care of.
export function between(eye, p) {
  const far = Math.hypot(eye.x - p.x, eye.z - p.z), near = land.solids.filter(s => !s.off && !s.shell && Math.hypot(s.x - p.x, s.z - p.z) < far + size(s) + .2), found = new Set();
  if (near.length) for (const h of [1.4, 1, .5]) { const dx = eye.x - p.x, dy = eye.y - p.y - h, dz = eye.z - p.z, n = Math.ceil(Math.hypot(dx, dy, dz) / STEP); for (let i = 1; i <= n; i++) { const k = i / n, x = p.x + dx * k, y = p.y + h + dy * k, z = p.z + dz * k; for (const s of near) if (!found.has(s) && (y > s.y0 && covers(s, x, z, .1) && y < topAt(s, x, z) + .1 || canopy(s, x, y, z))) found.add(s); } }
  return found;
}
// Is there a wall or a shut door between the camera and ERIS, seen from above, or is the camera so close to one that it cuts into it? Then it is not looking through a doorway, and what is behind the wall stays dark.
export function walled(eye, p) {
  const x = p.x - eye.x, z = p.z - eye.z, far = Math.hypot(x, z); if (far < .01) return false; const from = { x: eye.x, y: p.y + 1, z: eye.z }, way = { x: x / far, y: 0, z: z / far };
  return land.solids.some(s => { if (s.off || s.kind !== 'wall' && s.kind !== 'sealed') return false; if (covers(s, eye.x, eye.z, .3)) return true; const hit = through(s, from, way); return !!hit && hit[0] < far; });
}
// ERIS itself and what it wears never fade. Materials that the world is made of too get a copy for ERIS.
const own = new Map();
export const keep = root => root.traverse(o => {
  let m = o.material; if (!m?.defines || 'KEEP' in m.defines) return;
  if (m.userData.shared) { if (!own.has(m)) { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.defines = { ...m.defines }; own.set(m, c); } m = o.material = own.get(m); }
  if (!('KEEP' in m.defines)) { m.defines.KEEP = ''; m.alphaToCoverage = false; m.needsUpdate = true; }
});

export function makeVeil() {
  const faded = new Map(), room = { lo: null, hi: null }; let reach = NEAR, dark = 0;
  return {
    faded,
    // eye: the camera, p: ERIS's feet. close: the camera is meant to be right up to something, which then stays. inside: how far it is into ERIS's head, 0 to 1
    update(eye, p, dt, snap, close = false, inside = 0) {
      reach += ((close ? 0 : NEAR) - reach) * (snap ? 1 : 1 - Math.exp(-dt * 6)); U.uNear.value = reach * clamp(1 - inside * 2);
      const now = between(eye, p); for (const s of now) if (!faded.has(s)) faded.set(s, 0);
      for (const [s, k] of faded) { const to = clamp(k + (now.has(s) ? 6 : -3) * (snap ? 9 : dt)); if (to > 0) faded.set(s, to); else faded.delete(s); }
      const top = [...faded].sort((a, b) => b[1] - a[1]).slice(0, SLOTS);
      for (let i = 0; i < SLOTS; i++) {
        const [s, k] = top[i] || [], A = U.uVeilA.value[i], B = U.uVeilB.value[i]; if (!s) { B.w = 0; continue; }
        const tree = s.kind === 'tree', ground = heightAt(s.x, s.z) + (land.room ? .05 : -.5); if (s.type === 'cyl') A.set(s.x, s.z, tree ? size(s) : s.r + .35, -1); else A.set(s.x, s.z, s.hx + .35, s.hz + .35);
        B.set(s.yaw || 0, Math.max(s.y0, ground), tree ? s.ground + 6.6 * s.size : s.y1 + .6, k * MOST);
      }
      U.uVeilAt.value.set(p.x, p.y, p.z, 1);
      const r = land.room?.(p.x, p.z); U.uRoomLo.value.w = r ? 1 : 0; if (!r) return;
      const shut = +walled(eye, p); dark += (shut - dark) * (snap ? 1 : 1 - Math.exp(-dt * (shut ? 30 : 6)));       // quick to go dark, so that turning fast shows nothing either
       U.uDark.value = dark; const k = snap || !room.lo ? 1 : 1 - Math.exp(-dt * 9); room.lo ||= [...r.lo]; room.hi ||= [...r.hi]; for (let i = 0; i < 3; i++) { room.lo[i] += (r.lo[i] - room.lo[i]) * k; room.hi[i] += (r.hi[i] - room.hi[i]) * k; }
      U.uRoomLo.value.set(...room.lo, 1); U.uRoomHi.value.set(...room.hi);
    },
    off() { U.uVeilAt.value.w = 0; },
  };
}
// Draws something else, such as a portrait, with nothing faded
export function unveiled(draw) { const { w } = U.uVeilAt.value, shade = U.uShade.value, glow = U.uHaze.value.getHex(); U.uVeilAt.value.w = U.uShade.value = 0; U.uHaze.value.set(0); draw(); U.uVeilAt.value.w = w; U.uShade.value = shade; U.uHaze.value.set(glow); }
