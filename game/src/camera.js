// Third-person camera: orbits ERIS, pulls in when something is in the way, and swings round to the face while the menu is open.
import * as T from 'three';
import { clamp } from './level.js';
import { heightAt, land } from './land.js';
import { covers, topAt } from './physics.js';

const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const blocked = (x, y, z) => (land.inside ? land.inside(x, y, z) : y < heightAt(x, z) + .22) || land.roofAt && y > land.roofAt(x, z) - .22 || land.solids.some(s => s.kind === 'tree'
  ? y > s.ground + 3.1 * s.size && y < s.ground + 6.2 * s.size && Math.hypot(x - s.x, z - s.z) < 2.1 * s.size      // the canopy; a trunk is too thin to matter
  : y > s.y0 && covers(s, x, z, .22) && y < topAt(s, x, z) + .22);

export function makeCamera() {
  const cam = new T.PerspectiveCamera(46, 1, .1, 420), at = new T.Vector3(), aim = new T.Vector3();
  // How far the camera can back away in a direction before something is in the way
  const space = (yaw, pitch, want) => { const c = Math.cos(pitch), dx = Math.sin(yaw) * c, dy = Math.sin(pitch), dz = Math.cos(yaw) * c; let free = .7; while (free < want && !blocked(at.x + dx * (free + .1), at.y + dy * (free + .1), at.z + dz * (free + .1))) free += .1; return Math.min(free, want); };
  let side = null;       // the way the menu looks at ERIS: close to the front, wherever there is room
  const o = {
    cam, yaw: 0, pitch: .13, zoom: 5, dist: 4, idle: 9, shift: [0, 0],
    size(w, h) { cam.aspect = w / h; o.w = w; o.h = h; o.tall = cam.aspect < .8; cam.fov = o.fov = o.tall ? 58 : 46; cam.updateProjectionMatrix(); },
    look(dx, dy) { if (!dx && !dy) return; o.yaw -= dx; o.pitch = clamp(o.pitch + dy, -.35, 1.25); o.idle = 0; },
    // p: { x, y, z, yaw, speed }, menu: { open, side, bottom } in pixels covered by the panel
    update(p, dt, follow, menu, snap) {
      const f = r => snap ? 1 : 1 - Math.exp(-dt * r); o.idle += dt;
      let want = o.zoom;
      if (menu.open !== 'menu') side = null; else if (side === null) { const ways = [.4, -.4, .9, -.9, 1.5, -1.5, 2.2, -2.2], room = ways.map(a => space(p.yaw + a, .1, 3)); side = ways[room.findIndex(r => r >= Math.max(...room) - .15)]; }
      if (menu.open === 'menu') { o.yaw += turn(o.yaw, p.yaw + side) * f(4); o.pitch += (.1 - o.pitch) * f(4); want = o.tall ? 4 : 3.4; }
      else if (follow && o.idle > .9 && p.speed > .8) { o.yaw += Math.sin(turn(o.yaw, p.yaw + Math.PI)) * Math.min(1, dt * 1.3); o.pitch += (.17 - o.pitch) * Math.min(1, dt * .8); }
      aim.set(p.x, p.y + 1.12, p.z); at.x = aim.x; at.z = aim.z; at.y += (aim.y - at.y) * f(12); if (Math.abs(aim.y - at.y) > 1.5) at.y = aim.y;
      const c = Math.cos(o.pitch), dx = Math.sin(o.yaw) * c, dy = Math.sin(o.pitch), dz = Math.cos(o.yaw) * c;
      const free = space(o.yaw, o.pitch, want); o.dist += (free - o.dist) * (free < o.dist ? f(22) : f(4));
      cam.position.set(at.x + dx * o.dist, at.y + dy * o.dist, at.z + dz * o.dist); cam.lookAt(at);
      const sx = menu.open ? menu.side / 2 : 0, sy = menu.open ? menu.bottom / 2 : 0, k = f(7); o.shift[0] += (sx - o.shift[0]) * k; o.shift[1] += (sy - o.shift[1]) * k;
      if (Math.abs(o.shift[0]) + Math.abs(o.shift[1]) > .5) cam.setViewOffset(o.w, o.h, ...o.shift, o.w, o.h); else if (cam.view?.enabled) cam.clearViewOffset();
    },
  };
  return o;
}
