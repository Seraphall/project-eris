// Third-person camera: orbits ERIS and swings round to the face while the menu is open. It keeps the distance and angle the player chose:
// what gets in the way turns see-through instead (veil.js). Only the ground stops it, because there is nothing to see from below.
import * as T from 'three';
import { clamp } from './level.js';
import { heightAt, land } from './land.js';
import { covers, topAt } from './physics.js';

const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const NEAREST = .45, FARTHEST = 2, ramp = Math.log(NEAREST / FARTHEST);       // zoom, as a share of a place's usual distance
export const USUAL = Math.log(1 / FARTHEST) / ramp;       // where the zoom slider stands until the player moves it
const CLOSE = 2.4;                                // on a steep slope, the camera rides up over the ground rather than come closer than this
const buried = (x, y, z) => land.inside ? land.inside(x, y, z) : y < heightAt(x, z) + .22;
const taken = (x, y, z) => land.solids.some(s => s.kind !== 'tree' && y > s.y0 && covers(s, x, z, .2) && y < topAt(s, x, z) + .2);

export function makeCamera() {
  const cam = new T.PerspectiveCamera(46, 1, .1, 420), at = new T.Vector3(), aim = new T.Vector3();
  // How far the camera can back away in a direction before it meets the ground, or anything at all when clear is set
  function space(yaw, pitch, want, clear) {
    const c = Math.cos(pitch), dx = Math.sin(yaw) * c, dy = Math.sin(pitch), dz = Math.cos(yaw) * c; let free = .5;
    while (free < want) { const to = Math.min(want, free + .1), x = at.x + dx * to, y = at.y + dy * to, z = at.z + dz * to; if (buried(x, y, z) || clear && taken(x, y, z)) break; free = to; }
    return free;
  }
  let side = null;       // the way the menu looks at ERIS: close to the front, wherever there is room
  const o = {
    cam, yaw: 0, pitch: .13, lift: 0, usual: 5, scale: 1, dist: 4, idle: 9, zoomed: 9, peek: 0, shift: [0, 0],       // usual: the distance at no zoom, for this place. lift: how much steeper than asked it looks, on a slope
    size(w, h) { cam.aspect = w / h; o.w = w; o.h = h; o.tall = cam.aspect < .8; cam.fov = o.fov = o.tall ? 58 : 46; cam.updateProjectionMatrix(); },
    look(dx, dy) { if (!dx && !dy) return; o.yaw -= dx; o.pitch = clamp(o.pitch + dy, -.35, 1.25); o.idle = 0; },
    // Zoom, from 0 for far away to 1 for close by
    get zoom() { return Math.log(o.scale / FARTHEST) / ramp; }, set zoom(k) { o.zoomBy(FARTHEST * Math.exp(ramp * k) / o.scale); o.peek = 1.5; },
    zoomBy(k) { o.scale = clamp(o.scale * k, NEAREST, FARTHEST); o.zoomed = 0; },
    // p: { x, y, z, yaw, speed }, menu: { open, side, bottom } in pixels covered by the panel
    update(p, dt, follow, menu, snap) {
      const f = r => snap ? 1 : 1 - Math.exp(-dt * r); o.idle += dt; o.zoomed += dt; o.peek -= dt;
      let want = o.usual * o.scale; aim.set(p.x, p.y + 1.12, p.z); at.x = aim.x; at.z = aim.z; at.y += (aim.y - at.y) * f(12); if (Math.abs(aim.y - at.y) > 1.5) at.y = aim.y;
      if (menu.open !== 'menu') side = null; else if (side === null) { const ways = [.4, -.4, .9, -.9, 1.5, -1.5, 2.2, -2.2], room = ways.map(a => space(p.yaw + a, .1, 3, true)); side = ways[room.findIndex(r => r >= Math.max(...room) - .15)]; }
      if (menu.open === 'menu') { o.yaw += turn(o.yaw, p.yaw + side) * f(4); o.pitch += (.1 - o.pitch) * f(4); if (o.peek <= 0) want = o.tall ? 4 : 3.4; }       // moving the zoom slider shows the zoom for a moment
      else if (follow && o.idle > .9 && p.speed > .8) { o.yaw += Math.sin(turn(o.yaw, p.yaw + Math.PI)) * Math.min(1, dt * 1.3); o.pitch += (.17 - o.pitch) * Math.min(1, dt * .8); }
      const need = Math.min(want, CLOSE); let lift = 0; while (lift < 1.2 && o.pitch + lift < 1.4 && space(o.yaw, o.pitch + lift, need) < need) lift += .05;
      o.lift += (lift - o.lift) * f(7); const pitch = o.pitch + o.lift, room = Math.max(space(o.yaw, pitch, want), Math.min(need, 1.6));
      o.dist += (room - o.dist) * (room < o.dist ? f(22) : f(o.zoomed < .6 ? 12 : 4));
      const c = Math.cos(pitch) * o.dist; cam.position.set(at.x + Math.sin(o.yaw) * c, at.y + Math.sin(pitch) * o.dist, at.z + Math.cos(o.yaw) * c); cam.rotation.set(-pitch, o.yaw, 0, 'YXZ');
      const sx = menu.open ? menu.side / 2 : 0, sy = menu.open ? menu.bottom / 2 : 0, k = f(7); o.shift[0] += (sx - o.shift[0]) * k; o.shift[1] += (sy - o.shift[1]) * k;
      if (Math.abs(o.shift[0]) + Math.abs(o.shift[1]) > .5) cam.setViewOffset(o.w, o.h, ...o.shift, o.w, o.h); else if (cam.view?.enabled) cam.clearViewOffset();
    },
  };
  return o;
}
