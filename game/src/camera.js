// Third-person camera: orbits ERIS and swings round to the face while the menu is open. When something is in the way it first looks
// over it, as far as straight down from above ERIS's head, and only pulls in for what is left. That way it never ends up in ERIS's neck.
import * as T from 'three';
import { clamp } from './level.js';
import { heightAt, land } from './land.js';
import { covers, topAt } from './physics.js';

const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const PAD = .16, THIN = .35;                      // how close the camera gets to a wall, and the radius of a post it may look past
const COMFORT = 2.6, STEEPEST = 1.54, TILT = 1.3; // the distance it tries to keep from ERIS, how far over ERIS it may climb for that, and how far down it looks at most
const NEAREST = .45, FARTHEST = 2;                // zoom, as a share of a place's usual distance
const ramp = Math.log(NEAREST / FARTHEST), hits = (s, x, y, z) => s.kind === 'tree'
  ? y > s.ground + 3.1 * s.size && y < s.ground + 6.2 * s.size && Math.hypot(x - s.x, z - s.z) < 2.1 * s.size      // the canopy; a trunk is too thin to matter
  : y > s.y0 && covers(s, x, z, PAD) && y < topAt(s, x, z) + .22;

export function makeCamera() {
  const cam = new T.PerspectiveCamera(46, 1, .1, 420), at = new T.Vector3(), aim = new T.Vector3();
  let close = [];        // the solids within reach of the camera, picked once per frame
  const gather = far => { close = land.solids.filter(s => !s.clear && Math.hypot(s.x - at.x, s.z - at.z) < far + (s.kind === 'tree' ? 2.1 * s.size : s.type === 'cyl' ? s.r : Math.hypot(s.hx, s.hz)) + PAD); };
  // How far the camera can back away in a direction before something is in the way
  function space(yaw, pitch, want) {
    const c = Math.cos(pitch), dx = Math.sin(yaw) * c, dy = Math.sin(pitch), dz = Math.cos(yaw) * c; let free = .2, clear = .2;
    while (free < want) {
      free = Math.min(want, free + .1); const x = at.x + dx * free, y = at.y + dy * free, z = at.z + dz * free; if ((land.inside ? land.inside(x, y, z) : y < heightAt(x, z) + .22) || land.roofAt && !land.glass?.(x, z) && y > land.roofAt(x, z) - .22) break;
      let post = false, wall = false; for (const s of close) if (hits(s, x, y, z)) { if (s.type === 'cyl' && s.r <= THIN) post = true; else { wall = true; break; } }
      if (wall) break; if (!post) clear = free;
    }
    return clear;
  }
  // The pitch closest to the player's own that leaves enough room. It leans toward the one in use, so it doesn't flicker between two.
  function clearest(want) {
    const need = Math.min(want, Math.max(COMFORT, want * .5)), own = space(o.yaw, o.pitch, want); if (own >= need) return [0, own]; let best = 0, free = own, low = 99;
    for (let i = -6; i <= 20; i++) {
      const lift = i < 0 && o.pitch + i * .1 < .05 ? 0 : Math.min(i * .1, STEEPEST - o.pitch), room = lift ? space(o.yaw, o.pitch + lift, want) : own, cost = Math.max(0, 1 - room / need) * 3 + Math.abs(lift) * (lift < 0 ? .8 : .6) + Math.abs(lift - o.lift) * .15;
      if (cost < low) { low = cost; best = lift; free = room; } if (lift === STEEPEST - o.pitch) break;
    }
    return [best, free];
  }
  let side = null;       // the way the menu looks at ERIS: close to the front, wherever there is room
  const o = {
    cam, yaw: 0, pitch: .13, lift: 0, usual: 5, scale: 1, dist: 4, idle: 9, zoomed: 9, peek: 0, shift: [0, 0],       // usual: the distance at no zoom, for this place. lift: how much steeper than asked it looks right now
    size(w, h) { cam.aspect = w / h; o.w = w; o.h = h; o.tall = cam.aspect < .8; cam.fov = o.fov = o.tall ? 58 : 46; cam.updateProjectionMatrix(); },
    look(dx, dy) { if (!dx && !dy) return; o.yaw -= dx; o.pitch = clamp(o.pitch + dy, -.35, 1.25); o.idle = 0; },
    // Zoom, from 0 for far away to 1 for close by
    get zoom() { return Math.log(o.scale / FARTHEST) / ramp; }, set zoom(k) { o.zoomBy(FARTHEST * Math.exp(ramp * k) / o.scale); o.peek = 1.5; },
    zoomBy(k) { o.scale = clamp(o.scale * k, NEAREST, FARTHEST); o.zoomed = 0; },
    // p: { x, y, z, yaw, speed }, menu: { open, side, bottom } in pixels covered by the panel
    update(p, dt, follow, menu, snap) {
      const f = r => snap ? 1 : 1 - Math.exp(-dt * r); o.idle += dt; o.zoomed += dt; o.peek -= dt;
      let want = o.usual * o.scale; aim.set(p.x, p.y + 1.12, p.z); at.x = aim.x; at.z = aim.z; at.y += (aim.y - at.y) * f(12); if (Math.abs(aim.y - at.y) > 1.5) at.y = aim.y; gather(Math.max(want, 4));
      if (menu.open !== 'menu') side = null; else if (side === null) { const ways = [.4, -.4, .9, -.9, 1.5, -1.5, 2.2, -2.2], room = ways.map(a => space(p.yaw + a, .1, 3)); side = ways[room.findIndex(r => r >= Math.max(...room) - .15)]; }
      if (menu.open === 'menu') { o.yaw += turn(o.yaw, p.yaw + side) * f(4); o.pitch += (.1 - o.pitch) * f(4); if (o.peek <= 0) want = o.tall ? 4 : 3.4; }       // moving the zoom slider shows the zoom for a moment
      else if (follow && o.idle > .9 && p.speed > .8) { o.yaw += Math.sin(turn(o.yaw, p.yaw + Math.PI)) * Math.min(1, dt * 1.3); o.pitch += (.17 - o.pitch) * Math.min(1, dt * .8); }
      const [lift, free] = clearest(want); const rise = (lift - o.lift) * f(lift > o.lift ? 7 : 2.5); o.lift += snap ? rise : clamp(rise, -2.5 * dt, 3.5 * dt);
      const pitch = Math.min(STEEPEST, o.pitch + o.lift);
      const room = Math.min(free, Math.max(space(o.yaw, pitch, free), 1.6));       // on the way to a new pitch it may brush past a corner, rather than jump in close
      o.dist += (room - o.dist) * (room < o.dist ? f(22) : f(o.zoomed < .6 ? 12 : 4));
      const c = Math.cos(pitch) * o.dist; cam.position.set(at.x + Math.sin(o.yaw) * c, at.y + Math.sin(pitch) * o.dist, at.z + Math.cos(o.yaw) * c); cam.rotation.set(-Math.min(pitch, TILT), o.yaw, 0, 'YXZ');
      const sx = menu.open ? menu.side / 2 : 0, sy = menu.open ? menu.bottom / 2 : 0, k = f(7); o.shift[0] += (sx - o.shift[0]) * k; o.shift[1] += (sy - o.shift[1]) * k;
      if (Math.abs(o.shift[0]) + Math.abs(o.shift[1]) > .5) cam.setViewOffset(o.w, o.h, ...o.shift, o.w, o.h); else if (cam.view?.enabled) cam.clearViewOffset();
    },
  };
  return o;
}
