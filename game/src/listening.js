// Doors that listen: a stone niche whose slab only sinks when it hears its own tune. ERIS learns that at the door, and plays it back, once it has the sound emitter. The tunes are in hearing.js.
// Any planet can have one. Its level needs a solid from nicheSolid() in station/places.js, its machines call buildNiche() and its uses listen().
import * as T from 'three';
import ERIS from './eris.js';
import { smooth } from './level.js';
import { bake } from './living.js';
import { sound } from './sound.js';
import { DOORS, doorKey, lasts, ringing, sing, tuneOf } from './hearing.js';

const { mat, add, group, box } = ERIS;
// at: { x, z, y, yaw }, facing +z before the turn. inside(g) puts something in the niche. colours: [stone, cap, glyph]
export function buildNiche(scene, at, [stone, cap, glyph], inside) {
  const g = group(scene, [at.x, at.y, at.z], 'niche'), still = group(g); g.rotation.y = at.yaw;
  for (const s of [-1, 1]) add(still, box(.95, 3, 2, .08), stone, [s * 1.22, 1.3, 0]); add(still, box(1.6, 3, .5, .05), stone, [0, 1.3, -.72]); add(still, box(3.7, .42, 2.2, .06), cap, [0, 2.88, 0]); add(still, box(2.2, .26, 1.5, .05), stone, [0, 3.2, -.1]); add(still, box(1.7, .3, 1.5, .03), cap, [0, .02, .2]); bake(still);
  const lit = [0, 1, 2].map(i => mat(glyph, { glow: .7, id: `listen${at.x} ${i}` })), slab = group(g, [0, 0, .62], 'slab'); add(slab, box(1.52, 2.6, .22, .03), cap, [0, 1.42, 0]); [.54, .36, .18].forEach((r, i) => add(slab, new T.TorusGeometry(r, .03, 4, 20), lit[i], [0, 1.45, .115])); add(slab, new T.OctahedronGeometry(.07, 0), lit[2], [0, 1.45, .13]);
  const niche = group(g, [0, .17, -.05], 'inside'); inside(niche); let open = 0;
  return {
    settle(on) { open = on ? 1 : 0; },
    update(dt, t, on) { const ring = ringing(at, dt); if (ring === null || !on) open = Math.min(1, Math.max(0, open + (on ? dt / 2.2 : -dt))); slab.position.y = -smooth(.15, 1, open) * 2.72; slab.visible = open < .995; niche.visible = open > .1; shine(lit, ring, on, t); },
  };
}
// Its rings: the one whose note sounds is bright. ring comes from ringing()
export const shine = (lit, ring, on, t) => lit.forEach((m, i) => { m.emissiveIntensity = ring !== null ? i === ring ? 3.2 : .25 : on ? 2 : .55 + .25 * Math.sin(t * 1.7); });
// What ERIS can do at the door: listen to its tune, play it back, or find out that it can't yet. The spot to tap is the point its rings are cut around:
// out is how far that is from the middle of the door, and up how high.
export function listen(id, at, { isOpen, onOpen, out = .75, up = 1.45 }, { kit, ui, feel, store }) {
  const spot = { x: at.x + Math.sin(at.yaw) * out, y: at.y + up, z: at.z + Math.cos(at.yaw) * out }, key = doorKey(id), notes = tuneOf(id), hum = wait => { sound.play('tune', { at, notes, wait }); sing(at, DOORS[id].order, wait); };
  return [
    { text: 'Play its tune', only: id, at: spot, r: 3, on: () => kit.has('emitter') && kit.knows(key) && !isOpen(), run() { sound.play('tune', { notes, played: true }); sing(at, DOORS[id].order); sound.play('sink', { at, wait: lasts(notes) + .2 }); feel('happy', 3, 1.6); onOpen(); store(); } },
    { text: 'Listen to the door', at: spot, r: 3, on: () => kit.has('emitter') && !kit.knows(key) && !isOpen(), run() { hum(.1); kit.learn(key); feel('alert', 2.4, 1.4); ui.tell('The door has a tune', 'Three notes, and a ring lights up for each. ERIS knows them now, and can play them back.', { sec: 7 }); store(); } },
    { text: 'Try the door', only: `${id}-shut`, at: { ...spot }, r: 3, on: () => !kit.has('emitter') && !isOpen(), run() { sound.play('knock', { at }); hum(.5); feel('confused', 2.6, 1.6); ui.tell('A door that listens', 'There is no handle, only rings cut around a small point. When ERIS taps them they hum three notes, and then it is quiet. It seems to be waiting to hear them back.', { sec: 9 }); } },
  ];
}
