// Where the cloudwhale swims: round and round, far out, and closer for a while when ERIS plays its call. It only comes in over open air, and never nearer to land than CLEAR,
// so nobody can lead it through an island. No rendering.
import { clamp, lerp, smooth } from '../level.js';
import { ISLES, bridges, isleAt } from './level.js';

export const ROUND = 67, CLEAR = 5, STAY = 50;       // metres from the middle of the islands to its usual round, how far its middle keeps from any rim or bridge, and seconds it stays once it is there
const PACE = .034, HURRY = 12, CAREFUL = 4.5, SWIM = 5, ASIDE = 4, AWAY = 1.2, OFF = 5.5;       // PACE: radians a second on its round. HURRY, CAREFUL: metres a second when it is called, and while it dives under an island. AWAY: how far ERIS may go round the islands, in radians, before it gives up. OFF: how far it keeps from ERIS itself
const LOW = [ISLES.far, ISLES.perch], wrap = a => Math.atan2(Math.sin(a), Math.cos(a));       // the two islands that its round leads under

export function round(w, show = 1) {
  const x = Math.cos(w) * ROUND, z = Math.sin(w) * ROUND, under = Math.max(...LOW.map(i => smooth(26, 14, Math.hypot(x - i.x, z - i.z))));
  return { x, z, y: lerp(3.6 + Math.sin(w * 3) * 1.4 - (1 - show) * 14, -10.5, under), yaw: Math.atan2(-Math.sin(w), Math.cos(w)) };
}
// Is there room for all of it here, next to the islands and the bridges?
export function roomAt(w, r) {
  const x = Math.cos(w) * r, z = Math.sin(w) * r; if (isleAt(x, z, CLEAR)) return false;
  return bridges.every(({ a, b }) => { const dx = b.x - a.x, dz = b.z - a.z, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - a.x - dx * t, z - a.z - dz * t) > CLEAR + 1; });
}
// How far in it can come from its round in this direction, or null when there is an island in the way from the start
export function closest(w) { if (!roomAt(w, ROUND)) return null; let r = ROUND; while (r > 20 && roomAt(w, r - .25)) r -= .25; return r; }
// The direction to come in from: straight out from ERIS, or the nearest one that is open
export function wayTo(body) { const w = Math.atan2(body.z, body.x); for (let k = 0; k < 1.2; k += .04) for (const s of [1, -1]) if (roomAt(w + k * s, ROUND)) return w + k * s; return w; }

// One visit. a: the whale, with `w`, how far along its round it is. step() moves it, and returns false once it is back on its round.
export function makeVisit(a) {
  const v = { mode: 'go', r: ROUND, t: 0, stay: 0, look: 0, goal: a.w, near: ROUND };
  const face = (want, dt) => { a.yaw += clamp(wrap(want - a.yaw), -dt * 1.1, dt * 1.1); }, place = () => { a.x = Math.cos(a.w) * v.r; a.z = Math.sin(a.w) * v.r; };
  v.step = (dt, body) => {
    v.t += dt; if (v.mode !== 'out' && (v.look -= dt) < 0) { v.look = .3; v.goal = wayTo(body); }
    const turn = wrap(v.goal - a.w), side = Math.sign(turn) || 1, along = Math.atan2(-Math.sin(a.w), Math.cos(a.w));
    if (v.mode === 'go') {       // along its round, whichever way is shorter
      const p = round(a.w), diving = LOW.some(i => Math.hypot(p.x - i.x, p.z - i.z) < 30), pace = (diving ? CAREFUL : HURRY) * smooth(0, 2.5, v.t) * clamp(Math.abs(turn) * 4, .15, 1);
      a.w += clamp(turn, -pace / ROUND * dt, pace / ROUND * dt); Object.assign(a, { x: p.x, z: p.z, y: p.y }); face(side < 0 ? along + Math.PI : along, dt); if (Math.abs(turn) < .02 && roomAt(a.w, ROUND)) v.mode = 'in'; return true;
    }
    if (v.mode === 'in') {
      if (Math.abs(turn) > AWAY || (v.stay > STAY)) { v.mode = 'out'; return true; }
      // Every step is checked, so it goes back out around whatever is in the way
      const go = clamp(turn, -ASIDE / v.r * dt, ASIDE / v.r * dt), ahead = Math.abs(turn) > .01 ? [0, .04, .08].map(k => closest(a.w + Math.min(k, Math.abs(turn)) * side) ?? ROUND) : [closest(a.w) ?? ROUND];
      v.near = Math.min(ROUND, Math.max(...ahead, Math.hypot(body.x, body.z) + OFF)); const left = v.near - v.r, r = v.r + clamp(left, -dt * Math.min(SWIM, .3 + Math.abs(left) * .6), dt * SWIM);
      if (roomAt(a.w, r)) v.r = r; if (roomAt(a.w + go, v.r)) a.w += go; if (Math.abs(left) < 1.5) v.stay += dt;
      place(); a.y += clamp(clamp(body.y, 1, 8) + 1.4 + Math.sin(v.t * .5) * .3 - a.y, -dt * 2.5, dt * 2.5); face(left < -10 ? Math.atan2(-Math.cos(a.w), -Math.sin(a.w)) : along, dt); return true;
    }
    // Back out the way it came, and then on along its round
    const r = Math.min(ROUND, v.r + dt * SWIM * smooth(0, 2, v.back = (v.back || 0) + dt)); if (roomAt(a.w, r)) v.r = r; place(); const { y } = round(a.w), up = y - a.y; if (v.r > ROUND - .01) a.y += clamp(up, -dt * 2.5, dt * 2.5);
    face(v.r < ROUND - 8 ? Math.atan2(Math.cos(a.w), Math.sin(a.w)) : along, dt); return v.r < ROUND - .01 || Math.abs(up) > .05 || Math.abs(wrap(along - a.yaw)) > .05;
  };
  return v;
}
export const swim = (a, dt) => { a.w += dt * PACE; Object.assign(a, round(a.w, a.show)); };
