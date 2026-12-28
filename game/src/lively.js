// Small movements that every animal shares, on top of its own pose: it stands along the slope, leans into turns, rocks when it starts and stops,
// breathes, turns its head to watch ERIS, starts when it is frightened, shakes itself now and then, and keeps its nose and tail out of trees and rocks (berth.js). No planet has to know about it.
import { clamp } from './level.js';
import { heightAt } from './land.js';
import { giveWay } from './berth.js';

const WATCH = 7, TURN = 1.05;                                  // how near ERIS has to be to be watched, and how far a head turns
const ease = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-dt * rate));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// Everything here is a pure function of the numbers it is given, so it can be tested without drawing. a: the animal, q: its own notes, y: the ground at (x, z).
export function stir(a, q, dt, t, body, y = heightAt) {
  const v = a.v || 0, size = a.size || 1, still = v < .08, asleep = a.sleep > .3 || a.rest > .5 || a.hide > .3, busy = !!a.call || !!a.treat;
  // The slope under it, unless it flies, swims or stands on something
  let up = 0, side = 0; const here = y(a.x, a.z);
  if (Math.abs(a.y - here) < .3) { const r = .45 * size, s = Math.sin(a.yaw) * r, c = Math.cos(a.yaw) * r, f = y(a.x + s, a.z + c) - y(a.x - s, a.z - c), w = y(a.x + c, a.z - s) - y(a.x - c, a.z + s); if (Math.abs(f) < 1.2 * r * 2 && Math.abs(w) < 1.2 * r * 2) { up = -Math.atan2(f, r * 2) * .8; side = Math.atan2(w, r * 2) * .8; } }
  const turn = clamp(wrap(a.yaw - q.yaw) / Math.max(dt, .001), -4, 4), push = clamp((v - q.v) / Math.max(dt, .001), -6, 6); q.yaw = a.yaw; q.v = v;
  q.pitch = ease(q.pitch, clamp(up, -.5, .5) - push * .018, 7, dt); q.roll = ease(q.roll, clamp(side, -.4, .4) - turn * Math.min(1, v) * .07, 6, dt);
  // Fright: a jump, and a wobble that dies down
  const fright = (a.scare || a.rush || 0) > .4; if (fright && !q.fright && !asleep) q.kick = 1; q.fright = fright;
  q.speed += ((q.kick > .5 ? .22 : 0) - q.squash) * 240 * dt - q.speed * 13 * dt; q.squash = clamp(q.squash + q.speed * dt, -.2, .25); q.kick = Math.max(0, q.kick - dt * 3.2);
  q.hop = q.kick ? Math.sin(q.kick * Math.PI) * .11 * size : 0;
  // A shake from nose to tail, when nothing else is going on
  if ((q.next -= dt) < 0) { q.next = 9 + (a.seed * 7.3 + t) % 11; if (still && !asleep && !busy && !a.down) q.shake = 1; } q.shake = Math.max(0, q.shake - dt * 1.3);
  q.wag = q.shake ? Math.sin(q.shake * 34) * Math.sin(q.shake * Math.PI) : 0;
  // Watching ERIS
  const dx = body.x - a.x, dz = body.z - a.z, d = Math.hypot(dx, dz), to = wrap(Math.atan2(dx, dz) - a.yaw), sees = d < WATCH * Math.max(1, size) && d > .3 && Math.abs(to) < 1.9 && !asleep && !a.down && !busy;
  q.see = ease(q.see, sees ? 1 : 0, 3, dt); if (sees) q.look = ease(q.look, clamp(to, -TURN, TURN), 6, dt);
  q.breath = Math.sin(t * (asleep ? 1.3 : 2.1)) * (asleep ? .03 : .014);
  return q;
}
export const notes = a => ({ yaw: a.yaw, v: 0, pitch: 0, roll: 0, kick: 0, fright: true, squash: 0, speed: 0, hop: 0, next: 4 + (a.seed || 0) % 9, shake: 0, wag: 0, see: 0, look: 0, breath: 0, turned: 0, tipped: 0 });

// After a scene (acts/stage.js) an animal slips from where the scene left it back into what it does by itself
function settle(a, dt) {
  const e = a.ease, p = a.g.position; if (!e.sec) { Object.assign(e, { dx: e.x - p.x, dy: e.y - p.y, dz: e.z - p.z, dw: wrap(e.yaw - a.yaw) }); e.sec = Math.max(1, Math.hypot(e.dx, e.dy, e.dz) / 2.2); } e.t += dt; if (e.t >= e.sec) a.ease = null;
}
// Call this in place of a.pose(t, a.v, a), after the animal has been put where it is.
export function pose(a, dt, t, body) {
  if (a.ease) settle(a, dt);
  let q = a.life; if (!q) { q = a.life = notes(a); a.g.rotation.order = 'YXZ'; q.head = a.g.getObjectByName('head'); q.tall = a.g.scale.y / a.g.scale.x; }
  giveWay(a, dt); a.g.position.x = a.x; a.g.position.z = a.z; a.g.rotation.y = a.yaw;
  const h = q.head; if (h) { h.rotation.y -= q.turned; h.rotation.z -= q.tipped; }
  a.g.rotation.x = 0; a.pose(t, a.v, a); if (!a.g.visible && !a.on) { q.turned = q.tipped = 0; q.yaw = a.yaw; return; }
  stir(a, q, dt, t, body); a.g.rotation.x += q.pitch; a.g.rotation.z = (a.bank || 0) + q.roll + q.wag * .1;
  if (a.ease) { const { dx, dy, dz, dw, t: s, sec } = a.ease, k = .5 + .5 * Math.cos(s / sec * Math.PI); a.g.position.x += dx * k; a.g.position.z += dz * k; a.g.rotation.y += dw * k; q.hop += dy * k; }
  a.g.scale.y = a.g.scale.x * q.tall * (1 + q.breath + q.squash); a.g.position.y += q.hop;
  if (h) { q.turned = (q.look - h.rotation.y) * q.see; q.tipped = q.wag * .3 + Math.sin(t * .6) * .12 * q.see; h.rotation.y += q.turned; h.rotation.z += q.tipped; }
}
