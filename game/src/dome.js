// The ecodome at the base. It starts as bare soil and gains a small living copy of everything in the collection log.
// New arrivals wait until ERIS is near enough to watch them appear.
import * as T from 'three';
import ERIS from './eris.js';
import { BASE, dome, smooth } from './level.js';
import { bake } from './living.js';
import { modelOf } from './life.js';
import { sound } from './sound.js';

const { mat, add, group, cyl } = ERIS, FLOOR = .34;
// Where each entry lives: angle around the dome, distance from the middle, size
const PLACES = {
  belltree: [0, 0, .33], bellfern: [.5, .95, .72], threadgrass: [2.2, .95, .62], thirstbulb: [3.5, 1, .85], lily: [5, 1.05, .62],
  gate: [1.3, 1.75, .2], pump: [2.85, 1.75, .19], turbine: [4.15, 1.72, .14], tablet: [6.05, 1.8, .42],
  dewback: [0, 1.42, .36], skitter: [0, .62, .75], hopper: [5.45, 1.5, .8], petalwing: [0, .7, .8],
};
export function buildDome(scene) {
  const root = group(scene, [dome.x, BASE.y + FLOOR, dome.z], 'ecodome'), soil = mat('#80634a', { rough: 1, id: 'soil' }), bare = new T.Color('#80634a'), rich = new T.Color('#86b35c'), items = {}, here = []; let wait = 0, green = 0;
  add(root, cyl(dome.r - .16, dome.r - .16, .06, 16), soil, [0, .02, 0]).castShadow = false;
  function place(id, grown) {
    const [a, r, size] = PLACES[id], { g, pose } = modelOf(id), spot = group(root, [Math.sin(a) * r, .05, Math.cos(a) * r], id); if (!pose) bake(g); spot.rotation.y = a;
    if (id === 'lily') { add(spot, cyl(.58, .58, .02, 12), mat('#4fbcc0', { rough: .15, glow: .15 }), [0, .012, 0]); add(spot, new T.TorusGeometry(.6, .05, 4, 12), mat('#8fa08a', { rough: .95 }), [0, .01, 0], [Math.PI / 2, 0, 0]); g.position.y = .04; }
    g.scale.setScalar(size); spot.add(g); spot.traverse(o => { o.castShadow = false; }); here.push(id); items[id] = { spot, g, pose, size, r, age: grown ? 9 : 0, walked: 0 };
  }
  return {
    here, settle(log) { for (const id of log) if (!items[id]) place(id, true); green = here.length / Object.keys(PLACES).length; },
    update(dt, t, body, log, built) {
      root.visible = built; if (!built) return; const d = Math.hypot(body.x - dome.x, body.z - dome.z); wait -= dt;
      if (d < 11 && wait < 0) { const next = [...log].find(id => !items[id]); if (next) { place(next); wait = .55; sound.play('pop', { at: dome, pitch: 1 + here.length * .03 }); } }
      green += (here.length / Object.keys(PLACES).length - green) * Math.min(1, dt); soil.color.lerpColors(bare, rich, green);
      if (d > 45) return;
      for (const id of here) {
        const q = items[id]; q.age += dt; const k = Math.min(1, q.age / .7); q.spot.scale.setScalar(Math.max(.01, smooth(0, .7, k) * (1 + Math.sin(k * Math.PI) * .25)));
        if (id === 'dewback' || id === 'skitter') {      // stroll round the dome, stopping now and then
          const pace = (id === 'dewback' ? .2 : .32) * smooth(-.2, .3, Math.sin(t * .45 + q.r * 5)); q.walked += pace * dt; const a = q.walked / q.r;
          q.spot.position.set(Math.sin(a) * q.r, .05, Math.cos(a) * q.r); q.spot.rotation.y = a + (id === 'dewback' ? Math.PI / 2 : 0); q.pose(t, pace / q.size, { walked: q.walked / q.size, down: pace < .02 });
        } else if (id === 'petalwing') { const a = t * .7; q.spot.position.set(Math.sin(a) * q.r * 1.3, 1.25 + Math.sin(t * 1.3) * .25, Math.cos(a * 1.2) * q.r); q.spot.rotation.y = a + 1.6; q.pose(t); }
        else if (id === 'hopper') q.pose(t, 0, { hop: Math.max(0, (t % 5) - 4.45) / .55 * .8 });
      }
    },
  };
}
