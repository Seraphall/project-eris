// What lives in an ecodome. It starts as bare soil and gains a small living copy of everything in the collection log.
// makeGarden is the inside of any dome, on a planet or in the ship's observatory. buildDome is the one at the base.
import * as T from 'three';
import ERIS from './eris.js';
import { smooth } from './level.js';
import { domeSize } from './pack.js';
import { land } from './land.js';
import { bake } from './living.js';
import { sound } from './sound.js';

const { mat, add, group, cyl } = ERIS;
export const FLOOR = .34;       // how high the soil lies in the dome's shell
// places: where each entry lives, as [angle around the dome, distance from the middle, size, how it moves].
// Ways to move: { walk: metres a second, side: true if it walks sideways }, { fly: height } or { hop: true }.
// r is the dome's radius. name keeps the soil of two domes in one scene apart.
export function makeGarden(root, r, { places: PLACES, modelOf, green: lush = '#86b35c', name = '' }) {
  const soil = mat('#80634a', { rough: 1, id: 'soil' + name }), bare = new T.Color('#80634a'), rich = new T.Color(lush), items = {}, here = [], share = () => here.length / (Object.keys(PLACES).length || 1); let green = 0;
  soil.color.copy(bare); add(root, cyl(r - .24, r - .24, .06, 48), soil, [0, .02, 0]).castShadow = false;
  function place(id, grown) {
    const [a, r, size, move = {}] = PLACES[id], { g, pose } = modelOf(id), spot = group(root, [Math.sin(a) * r, .05, Math.cos(a) * r], id); if (!pose) bake(g); spot.rotation.y = a;
    if (id === 'lily') { add(spot, cyl(.58, .58, .02, 12), mat('#4fbcc0', { rough: .15, glow: .15 }), [0, .012, 0]); add(spot, new T.TorusGeometry(.6, .05, 4, 12), mat('#8fa08a', { rough: .95 }), [0, .01, 0], [Math.PI / 2, 0, 0]); g.position.y = .04; }
    g.scale.setScalar(size); spot.add(g); spot.traverse(o => { o.castShadow = false; }); here.push(id); items[id] = { spot, g, pose, size, r, move, age: grown ? 9 : 0, walked: 0 };
  }
  return {
    here, items, place, settle(log) { for (const id of log) if (!items[id]) place(id, true); green = share(); },
    // still: nobody is close enough to see the animals move
    update(dt, t, still) {
      green += (share() - green) * Math.min(1, dt); soil.color.lerpColors(bare, rich, green); if (still) return;
      for (const id of here) {
        const q = items[id]; q.age += dt; const k = Math.min(1, q.age / .7); q.spot.scale.setScalar(Math.max(.01, smooth(0, .7, k) * (1 + Math.sin(k * Math.PI) * .25)));
        if (q.move.walk) {      // stroll round the dome, stopping now and then
          const pace = q.move.walk * smooth(-.2, .3, Math.sin(t * .45 + q.r * 5)); q.walked += pace * dt; const a = q.walked / q.r;
          q.spot.position.set(Math.sin(a) * q.r, .05, Math.cos(a) * q.r); q.spot.rotation.y = a + (q.move.side ? 0 : Math.PI / 2); q.pose(t, pace / q.size, { walked: q.walked / q.size, down: pace < .02 });
        } else if (q.move.fly) { const a = t * .7 + q.move.fly * 9; q.spot.position.set(Math.sin(a) * q.r * 1.3, q.move.fly + Math.sin(t * 1.3) * .25, Math.cos(a * 1.2) * q.r); q.spot.rotation.y = a + 1.6; q.pose(t); }
        else if (q.move.hop) q.pose(t, 0, { hop: Math.max(0, (t % 5) - 4.45) / .55 * .8 });
        else q.pose?.(t, 0, { walked: 0 });
      }
    },
  };
}
// The dome at the base. New arrivals wait until ERIS is near enough to watch them appear.
export function buildDome(scene, options) {
  const { base: BASE, dome } = land, root = group(scene, [dome.x, BASE.y + FLOOR, dome.z], 'ecodome'), garden = makeGarden(root, dome.r, options), { here, items } = garden; let wait = 0, on = null;
  return {
    here, settle: garden.settle,
    // k: how far the pod has opened up while the base is being packed or unpacked, null once it stands
    fold(k) { on = k === null ? null : domeSize(k); const { wide, tall } = on || { wide: 1, tall: 1 }; root.scale.set(Math.max(.01, wide), Math.max(.01, tall), Math.max(.01, wide)); root.position.y = BASE.y + FLOOR * tall; },
    update(dt, t, body, log, built) {
      root.visible = on ? on.tall > .01 : built; if (!root.visible) return; const d = Math.hypot(body.x - dome.x, body.z - dome.z); wait -= dt;
      if (d < 11 && wait < 0 && !on) { const next = [...log].find(id => !items[id]); if (next) { garden.place(next); wait = .55; sound.play('pop', { at: dome, pitch: 1 + here.length * .03 }); } }
      garden.update(dt, t, d > 45);
    },
  };
}
