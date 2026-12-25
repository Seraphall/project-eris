// The ship's observatory: a glass-roofed room at the stern that keeps a copy of every ecodome. The domes stand on a turntable,
// and the one being looked at stops in front of its own planet.
import * as T from 'three';
import ERIS from './eris.js';
import { byId } from './entries.js';
import { clamp, lerp, smooth } from './level.js';
import { FLOOR, makeGarden } from './dome.js';
import { domeShell, podModel } from './waterworks.js';
import { TUNNEL, domeAt } from './ship/rooms.js';

const { mat, add, group, loft, box, cyl } = ERIS, PI = Math.PI, V = () => new T.Vector3(), turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const AT = [0, 3.7, -10.4], ROOM = 5.3;       // where the floor is on the ship, and how wide the room is
const RING = 3.1, STEP = .92;                 // how far the domes stand from the middle, and the angle between two of them
const SIZE = .42, R = 2.45, STAND = .5;       // the domes are smaller copies of the ones on the planets, on stands this high
const BLUE = '#80c0ff', GOLD = '#ffcf6a', MOTES = 16;

// worlds: every world on the planet select, in order. grounds: the planets that can be landed on, by id.
export function buildObservatory(ship, worlds, grounds) {
  const root = group(ship, AT, 'observatory'), shell = mat('#e2e7f0', { rough: .35, metal: .1, rim: .2 }), deep = mat('#a3abb8', { rough: .4, metal: .25 }), dark = mat('#2b3138', { rough: .85, rim: .25 }), glow = mat(BLUE, { glow: 1.1 }), warm = mat('#ffcf86', { glow: 1 });
  // --- The room, and the neck that joins it to the cabin
  add(root, loft([[-1.9, 2.4, 2.6, .6], [-.3, 3.4, 3.2, .8]]), shell, [0, 0, .2], [-PI / 2, 0, 0]);
  add(root, cyl(ROOM + .15, ROOM - 1.2, .55, 40), shell, [0, -.3, 0]); add(root, cyl(ROOM, ROOM, .06, 40), deep, [0, -.03, 0]);
  const hoop = (r, thick, sides) => { const gap = Math.asin((TUNNEL.w + .06) / r); return new T.TorusGeometry(r, thick, sides, 48, 2 * PI - 2 * gap).rotateZ(gap - PI / 2); };       // a ring with an opening for the tunnel
  add(root, hoop(ROOM + .02, .1, 6), shell, [0, .12, 0], [PI / 2, 0, 0]); add(root, hoop(ROOM - .16, .035, 4), warm, [0, .05, 0], [PI / 2, 0, 0]);
  const roof = add(root, new T.SphereGeometry(ROOM, 32, 10, 0, PI * 2, 0, PI / 2), ERIS.glass('#8fc9c9'), [0, .12, 0]);
  const { w, y1, x2, y2 } = TUNNEL, f = v => v.toFixed(3); roof.material.vertexShader = roof.material.vertexShader.replace('void main(){', 'varying vec3 vCut;void main(){vCut=position;');       // no glass where the tunnel comes through
  roof.material.fragmentShader = roof.material.fragmentShader.replace('void main(){', `varying vec3 vCut;void main(){float cx=abs(vCut.x)-${f(w + .08)},cy=vCut.y*.78+.06;if(vCut.z<0.&&cx<0.&&cy<${f(y2 + .08)}&&cx*${f(y2 - y1)}+(cy-${f(y1 + .1)})*${f(w - x2)}<0.)discard;`); roof.scale.y = .78; roof.renderOrder = 3;
  for (let i = 0; i < 4; i++) { const h = group(root, [0, .12, 0]); h.scale.y = .78; add(h, new T.TorusGeometry(ROOM + .01, .055, 4, 36, PI), shell, [0, 0, 0], [0, PI / 8 + i * PI / 4, 0]).castShadow = false; }
  const table = group(root); add(table, cyl(ROOM - .75, ROOM - .75, .06, 40), dark, [0, .03, 0]); for (let i = 0; i < 12; i++) { const a = i * PI / 6; add(table, box(.04, .02, .5, .005), deep, [Math.sin(a) * (ROOM - 1.05), .065, Math.cos(a) * (ROOM - 1.05)], [0, a, 0]); } add(table, cyl(.9, .9, .05, 24), deep, [0, .06, 0]); add(table, new T.TorusGeometry(.9, .03, 4, 28), glow, [0, .08, 0], [PI / 2, 0, 0]);

  // --- One stand and glass dome for each world
  const stands = worlds.map((w, i) => {
    const g = group(root, [Math.sin(i * STEP) * RING, .06, Math.cos(i * STEP) * RING], `dome-${w.id}`), rim = mat(BLUE, { glow: 1.1, id: 'rim' + i }); add(g, cyl(R * SIZE * .72, R * SIZE + .08, STAND, 20), dark, [0, STAND / 2, 0]); add(g, cyl(R * SIZE + .1, R * SIZE + .14, .07, 28), shell, [0, .035, 0]);
    const lab = group(g, [0, STAND, 0]); lab.scale.setScalar(SIZE); domeShell(lab, R - .13, rim); const pod = group(g, [0, STAND + .02, 0], 'pod'); pod.scale.setScalar(SIZE * 1.15); podModel(pod)(0, 0); lab.traverse(o => { if (o.material?.isShaderMaterial) o.castShadow = false; });
    const motes = new T.InstancedMesh(new T.OctahedronGeometry(.028, 0), mat(GOLD, { glow: 1.6 }), MOTES); motes.frustumCulled = false; motes.visible = false; lab.add(motes);
    return { g, lab, pod, rim, motes, spin: i * 1.3, home: null, garden: null, key: '' };
  });
  const mark = add(root, new T.TorusGeometry(1, .06, 4, 28), glow); mark.rotation.x = PI / 2; mark.visible = false; mark.castShadow = false;

  // Which way each world lies, seen from the room. Its dome stops a little to one side, so the planet shows next to it.
  const facing = worlds.map(w => Math.atan2(w.pos.x - AT[0], w.pos.z - AT[2])), o = new T.Object3D(), p = V(), q = V();
  const s = { at: -1, dome: null, item: '', pitch: .3, zoom: 1, rest: 9, calm: false, walk: 0 };       // walk: 1 while ERIS walks around in here, then back to 0 as the turntable takes over
  // A dome that hasn't been started is still packed in its drop pod, as on the planet before there is a base
  function fill(i, log) {
    const d = stands[i], w = worlds[i], ground = grounds[w.id]; d.pod.visible = !log; d.lab.visible = !!log; const known = (log || []).filter(id => ground && Object.hasOwn(ground.dome.places, id)), key = known.join(); if (d.home && key === d.key) return; d.key = key;
    if (d.home) { d.home.traverse(m => m.geometry?.dispose()); d.home.removeFromParent(); }
    d.home = group(d.lab, [0, FLOOR, 0]); d.garden = makeGarden(d.home, R, { places: {}, ...ground?.dome, modelOf: ground?.modelOf, name: w.id }); d.garden.settle(known);
    const done = !!ground && known.length === ground.entries.length; d.motes.visible = done; d.rim.color.set(done ? GOLD : BLUE); d.rim.emissive.copy(d.rim.color);
  }
  const heart = id => (byId[id]?.view[1] || .3) * s.dome.garden.items[id].size;       // height of a thing's middle, above the soil
  const middle = (id, out) => { const { spot } = s.dome.garden.items[id]; return s.dome.home.localToWorld(out.copy(spot.position).setY(spot.position.y + (s.dome.garden.items[id].move.fly ? 0 : heart(id)))); };

  return {
    state: s, room: root,
    // logs: for each world, what has been scanned there, or null when it has no dome yet
    fill(logs) { logs.forEach((log, i) => fill(i, log)); },
    // While ERIS walks through the room, the domes stand still in a half circle facing the door
    around(dt, t) { s.walk = 1; s.dome = null; s.at = -1; s.item = ''; mark.visible = false; table.rotation.y = 0; stands.forEach((d, n) => { const p = domeAt(n); d.g.position.set(p.x - AT[0], .06, p.z - AT[2]); d.g.rotation.y = d.spin; d.garden?.update(dt, t); }); root.updateWorldMatrix(true, true); },
    pick(id) { s.item = id || ''; s.rest = 0; },
    // Dragging turns the dome itself, so the planet behind it stays in view
    drag(dx, dy) { if (!s.dome) return; s.dome.spin += dx * .0085; s.pitch = clamp(s.pitch + dy * .005, .08, 1.2); s.rest = 0; },
    zoomBy(k) { s.zoom = clamp(s.zoom * k, .8, 2.6); },
    // What was tapped: the thing closest to the finger, small ones first
    itemAt(x, y, cam, w, h) {
      if (!s.dome) return ''; let best = '', low = 1e9; const near = q.copy(cam.position);
      for (const id of s.dome.garden.here) { const far = middle(id, p).distanceTo(near); p.project(cam); const off = Math.hypot((p.x + 1) / 2 * w - x, (1 - p.y) / 2 * h - y), size = Math.max(.3, (byId[id].view[0] * s.dome.garden.items[id].size) / 2) * SIZE / far * h; if (off > size + 14) continue; const score = off / (size + 14) + size / h + far * .05; if (score < low) { low = score; best = id; } }
      return best;
    },
    // open: is anyone looking? pick: the world being looked at. Writes where the camera should be into eye and look, and says where ERIS goes.
    update(dt, t, { open, pick, tall, aspect, fov, eye, look }) {
      if (!open) { s.dome = null; s.at = -1; s.item = ''; s.zoom = 1; s.pitch = .3; return null; }
      if (s.at < 0) s.at = s.walk ? 1.5 : pick; s.walk = s.calm ? 0 : Math.max(0, s.walk - dt / 1.1); const still = smooth(0, 1, s.walk); if (s.dome !== stands[pick]) { s.dome = stands[pick]; s.zoom = 1; s.pitch = .3; }
      s.at += (pick - s.at) * (s.calm ? 1 : 1 - Math.exp(-dt * 3.4)); s.rest += dt;
      const i = Math.min(worlds.length - 2, Math.floor(Math.max(0, s.at))), aim = lerp(lerp(facing[i], facing[i + 1], s.at - i) + (tall ? .12 : .2), 0, still);
      table.rotation.y = aim - s.at * STEP;
      const back = s.item && s.dome.garden.items[s.item];
      stands.forEach((d, n) => {
        const a = aim + (n - s.at) * STEP; d.g.position.set(Math.sin(a) * RING, .06, Math.cos(a) * RING); if (!d.home) return;
        if (d === s.dome && back) { const { x, z } = back.spot.position; if (Math.hypot(x, z) > .3 && s.rest > .6) d.spin += turn(d.spin, aim + PI - Math.round(Math.atan2(x, z) / (PI / 3)) * PI / 3) * (s.calm ? 1 : 1 - Math.exp(-dt * 3)); }       // bring what was picked round to the front, seen between two ribs of the glass
        else if (s.rest > 2.5 && !s.calm) d.spin += dt * .09;
        d.g.rotation.y = d.spin; d.garden.update(dt, t);
        if (d.motes.visible) { for (let k = 0; k < MOTES; k++) { const up = (t * .11 + k / MOTES) % 1, b = k * 2.4 + t * .2, r = (.5 + (k % 5) * .3) * Math.sqrt(1 - up * up * .8); o.position.set(Math.cos(b) * r, .4 + up * 1.85, Math.sin(b) * r); o.scale.setScalar(Math.sin(up * PI)); o.updateMatrix(); d.motes.setMatrixAt(k, o.matrix); } d.motes.instanceMatrix.needsUpdate = true; }
      });
      root.updateWorldMatrix(true, true);
      mark.visible = !!back; if (back) { p.copy(back.spot.position); if (!back.move.fly) p.y = .07; root.worldToLocal(s.dome.home.localToWorld(p)); mark.position.copy(p); mark.scale.setScalar(clamp(byId[s.item].view[0] * back.size * .5, .16, .55) * SIZE * (1 + Math.sin(t * 4) * .05)); }
      // The camera looks across the room, past the dome, at the planet
      const wide = tall ? 1.18 : 2.05, half = Math.tan(fov * PI / 360), far = Math.max(wide / (half * Math.min(aspect, 1.5)), tall ? 4.4 : 3.7) / (s.zoom * (back ? tall ? 1.12 : 1.3 : 1)), c = Math.cos(s.pitch);
      s.dome.home.localToWorld(look.set(0, .85, 0)); if (back) { middle(s.item, p); look.lerp(p, .6); }
      eye.set(look.x - Math.sin(aim) * c * far, look.y + Math.sin(s.pitch) * far, look.z - Math.cos(aim) * c * far);
      // ERIS stands next to the dome, on the far side, and watches
      const side = tall ? -.82 : 1.62, on = tall ? 1.2 : .5, sin = Math.sin(aim), cos = Math.cos(aim); q.set(sin * (RING + on) + cos * -side, .06, cos * (RING + on) - sin * -side);
      return { x: AT[0] + q.x, y: AT[1] + q.y, z: AT[2] + q.z, yaw: Math.atan2(sin * RING - q.x, cos * RING - q.z) };
    },
  };
}
