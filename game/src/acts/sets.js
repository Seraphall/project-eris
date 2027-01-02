// The lasting things that some scenes need: a doorstep, a chimney, a mushroom ring, a stone with salt on it. They stand on the planet from the start, in the same places every time,
// and an animal that wants to use one goes there. A scene says what it needs with `set`, see cue.js. Nothing large may turn up just because an animal is about to do something.
import { hash, random } from '../level.js';
import { covers } from '../physics.js';

const PI = Math.PI, MOST = 9, APART = 13, ROOFS = 16, BETWEEN = 7, FLUSH = .25;       // sets for one scene, metres between two of those, the same for those on roofs, and how close to its wall a place may be without being checked
const gap = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
// From a set's own metres ahead and to the left to the world
export const spotOf = ({ x, z, yaw }, f, s) => ({ x: x + Math.sin(yaw) * f + Math.cos(yaw) * s, z: z + Math.cos(yaw) * f - Math.sin(yaw) * s });

// The roof of a house, as it is built in city/world.js. Those that are `whole` have a pointed one, the others are flat. pitched: metres from the eaves to the tip
const EAVES = 1.1036, pitched = h => h.whole > .42 ? 1 + h.whole : 0;       // EAVES: how far a pointed roof sticks out, times half the width of the house
const slope = h => (x, z) => { const c = Math.cos(h.yaw), n = Math.sin(h.yaw), dx = x - h.x, dz = z - h.z; return h.y1 + .02 + pitched(h) * (1 - Math.min(1, Math.max(Math.abs(dx * c - dz * n) / (h.hx * EAVES), Math.abs(dx * n + dz * c) / (h.hz * EAVES)))); };
// How high its walls go, or null for a high house, and for a flat one whose top storey is missing
function topOf(h) {
  const ground = h.ground ?? h.y0 + 1; if (h.y1 - ground > 7) return null; if (pitched(h)) return h.y1; let y = ground - .8; while (y < h.y1 - .4) y += Math.min(2.5, h.y1 - y); return h.y1 - y > .05 ? null : y + .05;
}

// scenes: [{ id, line, act, print }] with a set, print from stage.js. homes: { id: [{ x, z }] }, where its animals live, tried first. clear(x, z): does the planet keep nothing else there?
export function placeSets(scenes, { homes = {}, base, edge = 43, height, solids, targets = [], clear = () => true }) {
  const all = [], houses = solids.filter(s => s.kind === 'house' && !s.off).sort((a, b) => hash(a.x, a.z) - hash(b.x, b.z));
  for (const { id, line, act, print } of scenes) {
    const { roof, edge: rim = .1, parts, wall, side, mid = 0, solid = [] } = act.set, rnd = random([...id].reduce((n, c) => n * 31 + c.charCodeAt(0) | 0, line + 7)), mine = [];
    const spots = [...parts.map(([, f, s]) => ({ f, s, r: .1 })), ...print.spots, ...solid.map(([f, s, r]) => ({ f, s, r }))];
    // Level, open ground for everything and everybody in the scene. host: the house that it stands against
    const room = (x, z, yaw, host) => {
      const y = height(x, z); if (y < -40 || base && gap(base, { x, z }) < 9 || all.some(o => !o.act.set.roof && gap(o, { x, z }) < 3) || mine.some(o => gap(o, { x, z }) < APART)) return null;
      for (const q of spots) {
        const p = spotOf({ x, z, yaw }, q.f, q.s), far = Math.hypot(q.f, q.s); if (Math.abs(height(p.x, p.z) - y) > .08 + far * .12 || !clear(p.x, p.z) || targets.some(t => t.on !== false && !t.a && Math.abs(t.y - y) < 4 && gap(t, p) < .9)) return null;
        const atWall = host && (wall !== undefined ? q.f > wall - FLUSH : (q.s - side) * Math.sign(side) > -FLUSH); if (solids.some(s => !s.off && !(atWall && s === host) && covers(s, p.x, p.z, Math.min(.2, q.r)))) return null;
      }
      return { id, line, act, print, x, y, z, yaw };
    };
    const keep = o => { if (o) { mine.push(o); all.push(o); } return !!o; };
    if (roof) {       // only on low houses, see topOf: from the street, nobody can see what happens high up
      for (const h of houses) {
        const y = topOf(h), rise = pitched(h) ? slope(h) : null; if (mine.length >= ROOFS) break; if (y === null) continue; for (const q of rnd() < .5 ? [0, 2] : [2, 0]) {       // the sides above the streets
          const a = h.yaw + q * PI / 2, nx = Math.sin(a), nz = Math.cos(a), yaw = roof === 'out' ? a : Math.atan2(nz, -nx), on = rise ? h.hz * EAVES - rim - .12 : h.hz - rim, x = h.x + nx * on - (roof === 'out' ? Math.cos(yaw) : Math.sin(yaw)) * mid, z = h.z + nz * on - (roof === 'out' ? -Math.sin(yaw) : Math.cos(yaw)) * mid, o = { id, line, act, print, x, y: rise ? rise(x, z) : y, z, yaw, rise };
          const fits = [...print.start, ...parts.map(([, f, s]) => ({ f, s })), ...solid.map(([f, s]) => ({ f, s }))].every(q => { const p = spotOf(o, q.f, q.s); return covers(h, p.x, p.z, rise ? .1 : -.02) && !houses.some(b => b !== h && b.y1 > y && covers(b, p.x, p.z, .2)); }); if (!fits || all.some(b => b.act.set.roof && gap(b, o) < 1.6) || mine.some(b => gap(b, o) < BETWEEN)) continue; keep(o); break;
        }
      } continue;
    }
    if (wall !== undefined || side !== undefined) {
      for (const h of houses) { if (mine.length >= MOST) break; for (let k = 0, q0 = Math.floor(rnd() * 4); k < 4; k++) {
        const q = (q0 + k) % 4, a = h.yaw + q * PI / 2, nx = Math.sin(a), nz = Math.cos(a), deep = q % 2 ? h.hx : h.hz, px = h.x + nx * deep, pz = h.z + nz * deep; let o;       // the middle of this side of the house, and the way out from it
        if (wall !== undefined) { const yaw = Math.atan2(-nx, -nz); o = { x: px + nx * wall - Math.cos(yaw) * mid, z: pz + nz * wall + Math.sin(yaw) * mid, yaw }; }
        else { const to = Math.sign(side), yaw = Math.atan2(nz * to, -nx * to); o = { x: px + nx * Math.abs(side) - Math.sin(yaw) * mid, z: pz + nz * Math.abs(side) - Math.cos(yaw) * mid, yaw }; }
        if (keep(room(o.x, o.z, o.yaw, h))) break;
      } } continue;
    }
    for (const home of homes[id] || []) for (let i = 0; i < 70 && mine.length < MOST; i++) { const w = rnd() * 2 * PI, r = 1.5 + rnd() * 9; if (keep(room(home.x + Math.cos(w) * r, home.z + Math.sin(w) * r, rnd() * 2 * PI))) break; }
    for (let i = 0; i < 320 && mine.length < MOST; i++) { const w = rnd() * 2 * PI, r = Math.sqrt(rnd()) * edge; keep(room(Math.cos(w) * r, Math.sin(w) * r, rnd() * 2 * PI)); }
  }
  return all;
}
